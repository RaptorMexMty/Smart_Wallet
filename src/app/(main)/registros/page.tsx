'use client';

import { useMemo, useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useFirebase } from '@/firebase/provider';
import { writeBatch, doc, query, where, orderBy, Timestamp, QueryConstraint, collection, limit } from 'firebase/firestore';
import { PageHeader } from '@/components/page-header';
import { Loader2, FilterX, Trash2, FileText } from 'lucide-react';
import type { Transaction, Business, Account } from '@/lib/types';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, cn } from '@/lib/utils';
import { AddTransactionDialog } from '@/components/transactions/add-transaction-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { es } from 'date-fns/locale';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { TransactionActions } from '@/components/transactions/transaction-actions';
import { PrivacyWrapper } from '@/components/privacy-wrapper';
import { Checkbox } from '@/components/ui/checkbox';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';

const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);
const months = Array.from({ length: 12 }, (_, i) => ({
  value: i,
  label: format(new Date(2000, i), 'MMMM', { locale: es }),
}));


export default function RegistrosPage() {
  const { userProfile, isAdmin, user, accounts, businesses, isUserLoading: isAppLoading } = useUser();
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [isDeleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth());

  const [filters, setFilters] = useState<{
    type: 'all' | 'ingreso' | 'gasto',
    source: 'all' | 'personal' | string,
    accountId: 'all' | string,
    emisorReceptor: 'all' | string,
  }>({
    type: 'all',
    source: 'all',
    accountId: 'all',
    emisorReceptor: 'all',
  });
  
  const accountTypesParam = searchParams.get('accountTypes');
  const accountIdParam = searchParams.get('accountId');

  useEffect(() => {
    if (accountTypesParam || accountIdParam) {
      setFilters({
        type: 'all',
        source: 'all',
        accountId: accountIdParam || 'all',
        emisorReceptor: 'all',
      });
    }
  }, [accountTypesParam, accountIdParam]);

  const urlHasFilter = !!(accountTypesParam || accountIdParam);

  const transactionsQuery = useMemo(() => {
    if (!firestore || !user) return null;

    const constraints: QueryConstraint[] = [];

    if (!isAdmin) {
      constraints.push(where('userId', '==', user.uid));
    }
    
    // Apply filters from state
    const { type, source, accountId, emisorReceptor } = filters;
    if (type !== 'all') constraints.push(where('tipoMovimiento', '==', type));
    if (source === 'personal') constraints.push(where('fuenteTipo', '==', 'personal'));
    else if (source !== 'all') constraints.push(where('negocioId', '==', source));
    if (accountId !== 'all') constraints.push(where('cuentaId', '==', accountId));
    if (emisorReceptor !== 'all') constraints.push(where('emisorReceptor', '==', emisorReceptor));

    // Handle special URL-based filters last
    if (urlHasFilter) {
      const accountTypeMap = new Map(accounts?.map(a => [a.id, a.type]));
      const filterAccountTypes = accountTypesParam ? accountTypesParam.split(',') : [];

      if (accountIdParam) {
        constraints.push(where('cuentaId', '==', accountIdParam));
      } else if (filterAccountTypes.length > 0) {
        const targetAccountIds = accounts?.filter(a => filterAccountTypes.includes(a.type)).map(a => a.id) || [];
        if (targetAccountIds.length > 0) {
          constraints.push(where('cuentaId', 'in', targetAccountIds));
        } else {
            // No accounts match the type, so return a query that finds nothing
            constraints.push(where('cuentaId', '==', 'no-account-matches-type'));
        }
      }
    } else {
      // Regular date filter when not using URL filters
      const startDate = startOfMonth(new Date(year, month));
      const endDate = endOfMonth(new Date(year, month));
      constraints.push(where('fecha', '>=', Timestamp.fromDate(startDate)));
      constraints.push(where('fecha', '<=', Timestamp.fromDate(endDate)));
    }


    constraints.push(orderBy('fecha', 'desc'));
    constraints.push(limit(100)); // Safety limit

    return query(collection(firestore, 'transactions'), ...constraints);
  }, [firestore, user, isAdmin, year, month, urlHasFilter, filters, accountIdParam, accountTypesParam, accounts]);

  const { data: transactions, isLoading: isTransactionsLoading, error: transactionsError } = useCollection<Transaction>(transactionsQuery);
  
  const isLoading = isAppLoading || isTransactionsLoading;

  const uniqueEmisoresReceptores = useMemo(() => {
    if (!transactions) return [];
    const allValues = transactions
        .map(t => t.emisorReceptor)
        .filter((value): value is string => !!value && value.trim() !== '' && value !== 'N/A');
    return [...new Set(allValues)].sort();
  }, [transactions]);

  const accountMap = useMemo(() => {
    if (!accounts) return new Map<string, Account>();
    const map = new Map<string, Account>();
    accounts.forEach(account => {
      map.set(account.id, account);
    });
    return map;
  }, [accounts]);

  const businessMap = useMemo(() => {
    if (!businesses) return new Map<string, Business>();
    const map = new Map<string, Business>();
    businesses.forEach(business => {
      map.set(business.id, business);
    });
    return map;
  }, [businesses]);
  
  const selectionSummary = useMemo(() => {
    if (selectedRows.length === 0 || !transactions) {
      return { ingresos: 0, gastos: 0, neto: 0 };
    }

    const selectedTransactions = transactions.filter(t => selectedRows.includes(t.id));

    const ingresos = selectedTransactions
      .filter(t => t.tipoMovimiento === 'ingreso')
      .reduce((sum, t) => sum + t.monto, 0);

    const gastos = selectedTransactions
      .filter(t => t.tipoMovimiento === 'gasto')
      .reduce((sum, t) => sum + t.monto, 0);
    
    const neto = ingresos - gastos;

    return { ingresos, gastos, neto };
  }, [selectedRows, transactions]);
  
  const totalSummary = useMemo(() => {
    if (!transactions) {
      return { ingresos: 0, gastos: 0, neto: 0 };
    }

    const ingresos = transactions
      .filter(t => t.tipoMovimiento === 'ingreso')
      .reduce((sum, t) => sum + t.monto, 0);

    const gastos = transactions
      .filter(t => t.tipoMovimiento === 'gasto')
      .reduce((sum, t) => sum + t.monto, 0);
    
    const neto = ingresos - gastos;

    return { ingresos, gastos, neto };
  }, [transactions]);
  
  const summary = selectedRows.length > 0 ? selectionSummary : totalSummary;
  const showBreakdown = summary.ingresos > 0 && summary.gastos > 0;

  const activeAccountFilter = useMemo(() => {
      if(!accountIdParam || !accountMap) return null;
      return accountMap.get(accountIdParam);
  }, [accountIdParam, accountMap]);

  useEffect(() => {
    if (transactionsError) {
        toast({
            variant: "destructive",
            title: "Error al Cargar Registros",
            description: transactionsError.message || "No se pudieron cargar las transacciones.",
        });
    }
  }, [transactionsError, toast]);


  const handleSelectRow = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedRows(prev => [...prev, id]);
    } else {
      setSelectedRows(prev => prev.filter(rowId => rowId !== id));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedRows(transactions?.map(t => t.id) || []);
    } else {
      setSelectedRows([]);
    }
  }

  const handleBulkDelete = async () => {
    if (!userProfile || selectedRows.length === 0 || !transactions || !accounts || !firestore) return;
    setIsDeleting(true);

    const transactionsToDelete = transactions.filter(t => selectedRows.includes(t.id));
    const accountAdjustments = new Map<string, number>();

    transactionsToDelete.forEach(t => {
        if (t.cuentaId) {
            const currentAdjustment = accountAdjustments.get(t.cuentaId) || 0;
            const adjustment = t.tipoMovimiento === 'ingreso' ? -t.monto : t.monto;
            accountAdjustments.set(t.cuentaId, currentAdjustment + adjustment);
        }
    });

    const batch = writeBatch(firestore);

    for (const [accountId, adjustment] of accountAdjustments.entries()) {
        const accountRef = doc(firestore, 'accounts', accountId);
        const account = accounts.find(a => a.id === accountId);
        if (account) {
            batch.update(accountRef, { balance: account.balance + adjustment });
        }
    }

    selectedRows.forEach(id => {
        const transactionRef = doc(firestore, 'transactions', id);
        batch.delete(transactionRef);
    });

    try {
        await batch.commit();
        toast({
            title: 'Registros Eliminados',
            description: `${selectedRows.length} registros han sido eliminados y los saldos ajustados.`
        });
        setSelectedRows([]);
    } catch (error) {
        console.error("Bulk delete failed:", error);
        toast({
            variant: 'destructive',
            title: 'Error en la eliminación masiva',
            description: 'No se pudieron eliminar los registros.'
        });
    } finally {
        setIsDeleting(false);
        setDeleteDialogOpen(false);
    }
};


  if (isLoading && !transactions) { // Show loader only on initial load
    return (
      <div className="flex justify-center items-center h-48">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const handleFilterChange = <K extends keyof typeof filters>(key: K, value: (typeof filters)[K]) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setYear(new Date().getFullYear());
    setMonth(new Date().getMonth());
    setFilters({
        type: 'all',
        source: 'all',
        accountId: 'all',
        emisorReceptor: 'all',
    });
    router.replace(pathname, { scroll: false });
  }

  const getSourceBadgeStyle = (transaction: Transaction) => {
    if (transaction.fuenteTipo === 'personal') {
        return {
            backgroundColor: 'hsl(var(--primary))',
            color: 'hsl(var(--primary-foreground))',
            borderColor: 'hsl(var(--primary))',
        };
    }
    if (transaction.fuenteTipo === 'negocio' && transaction.negocioId) {
      const business = businessMap.get(transaction.negocioId);
      if (business) {
        return {
          backgroundColor: business.color,
          color: 'white',
          borderColor: business.color,
        };
      }
    }
    return {};
  };

  const getAccountBadgeStyle = (transaction: Transaction) => {
    if (transaction.cuentaId) {
      const account = accountMap.get(transaction.cuentaId);
      if (account) {
        return {
          backgroundColor: account.color,
          color: 'white',
          borderColor: account.color,
        };
      }
    }
    return {};
  };
  
  const getAmountClass = (type: Transaction['tipoMovimiento']) => {
    return type === 'ingreso' ? 'text-green-600' : 'text-red-600';
  }
  
  const formatTransactionAmount = (transaction: Transaction) => {
    const prefix = transaction.tipoMovimiento === 'ingreso' ? '+' : '-';
    return `${prefix}${formatCurrency(transaction.monto)}`;
  }

  return (
    <>
      <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur-sm -mx-4 -mt-4 mb-6 px-4 pt-4 lg:-mx-6 lg:-mt-6 lg:px-6">
        <PageHeader title="Registros" className="mb-4">
          <AddTransactionDialog accounts={accounts} businesses={businesses} />
        </PageHeader>
      </header>
      
      <Card>
        <CardHeader>
             <div className="flex flex-wrap gap-2 items-center">
                <div className='flex items-center gap-2'>
                  <Select value={month.toString()} onValueChange={(v) => setMonth(parseInt(v))} disabled={urlHasFilter}>
                      <SelectTrigger className="w-full sm:w-[180px]">
                          <SelectValue placeholder="Mes" />
                      </SelectTrigger>
                      <SelectContent>
                          {months.map(m => <SelectItem key={m.value} value={m.value.toString()}><span className="capitalize">{m.label}</span></SelectItem>)}
                      </SelectContent>
                  </Select>
                  <Select value={year.toString()} onValueChange={(v) => setYear(parseInt(v))} disabled={urlHasFilter}>
                      <SelectTrigger className="w-full sm:w-[120px]">
                          <SelectValue placeholder="Año" />
                      </SelectTrigger>
                      <SelectContent>
                          {years.map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}
                      </SelectContent>
                  </Select>
                </div>
                 <Select value={filters.emisorReceptor} onValueChange={(value) => handleFilterChange('emisorReceptor', value)}>
                    <SelectTrigger className="w-full sm:w-[220px]">
                        <SelectValue placeholder="Emisor/Receptor" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Todos</SelectItem>
                        {uniqueEmisoresReceptores.map(item => <SelectItem key={item} value={item}>{item}</SelectItem>)}
                    </SelectContent>
                </Select>
                <Select value={filters.type} onValueChange={(value) => handleFilterChange('type', value as any)}>
                    <SelectTrigger className="w-full sm:w-[180px]">
                        <SelectValue placeholder="Tipo" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Todos los Tipos</SelectItem>
                        <SelectItem value="ingreso">Ingresos</SelectItem>
                        <SelectItem value="gasto">Gastos</SelectItem>
                    </SelectContent>
                </Select>
                <Select value={filters.source} onValueChange={(value) => handleFilterChange('source', value)}>
                    <SelectTrigger className="w-full sm:w-[180px]">
                        <SelectValue placeholder="Fuente" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Todas las Fuentes</SelectItem>
                        <SelectItem value="personal">Personal</SelectItem>
                        {businesses?.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                    </SelectContent>
                </Select>
                 <Select value={filters.accountId} onValueChange={(value) => handleFilterChange('accountId', value)}>
                    <SelectTrigger className="w-full sm:w-[180px]">
                        <SelectValue placeholder="Cuenta" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Todas las Cuentas</SelectItem>
                        {accounts?.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
                    </SelectContent>
                </Select>
                <Button variant="ghost" onClick={clearFilters} className="w-full sm:w-auto">
                    <FilterX className="mr-2 h-4 w-4" /> Limpiar
                </Button>
                {(accountTypesParam || accountIdParam) && (
                  <Badge variant="secondary" className="ml-auto">
                      Filtro Activo: {activeAccountFilter ? activeAccountFilter.name : "Múltiples Cuentas"}
                  </Badge>
                )}
            </div>
             {selectedRows.length > 0 && (
                <div className="mt-4 flex items-center justify-between p-2 bg-muted/50 rounded-lg">
                    <span className="text-sm font-medium">{selectedRows.length} registro(s) seleccionado(s)</span>
                    <Button variant="destructive" size="sm" onClick={() => setDeleteDialogOpen(true)}>
                        <Trash2 className="mr-2 h-4 w-4" />
                        Eliminar ({selectedRows.length}) Registros
                    </Button>
                </div>
            )}
        </CardHeader>
        <CardContent>
            {isLoading && <div className="flex justify-center items-center h-24"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>}
            {!isLoading && (!transactions || transactions.length === 0) && (
                <div className="mt-6 border-2 border-dashed border-muted-foreground/30 rounded-lg p-12 text-center">
                    <h3 className="text-lg font-semibold">No se encontraron registros</h3>
                    <p className="text-sm text-muted-foreground mt-2">
                        No hay movimientos que coincidan con los filtros seleccionados.
                    </p>
                </div>
            )}
            {!isLoading && transactions && transactions.length > 0 && (
                <div className="border rounded-lg">
                <Table>
                    <TableHeader>
                    <TableRow>
                        <TableHead className="w-12">
                           <Checkbox
                                onCheckedChange={(checked) => handleSelectAll(checked as boolean)}
                                checked={transactions.length > 0 && selectedRows.length === transactions.length}
                                aria-label="Seleccionar todo"
                            />
                        </TableHead>
                        <TableHead className="w-[100px]">Folio</TableHead>
                        <TableHead>Descripción</TableHead>
                        <TableHead>Emisor/Receptor</TableHead>
                        <TableHead>Fuente</TableHead>
                        <TableHead>Cuenta</TableHead>
                        <TableHead>Categoría</TableHead>
                        <TableHead>Fecha</TableHead>
                        <TableHead className="text-right">Monto</TableHead>
                        <TableHead className="text-center">Factura</TableHead>
                        <TableHead><span className="sr-only">Acciones</span></TableHead>
                    </TableRow>
                    </TableHeader>
                    <TableBody>
                    {transactions.map((transaction) => {
                        const business = transaction.negocioId ? businessMap.get(transaction.negocioId) : null;
                        const sourceName = business ? business.name : transaction.negocioNombre;

                        return (
                        <TableRow 
                            key={transaction.id}
                            data-state={selectedRows.includes(transaction.id) && "selected"}
                        >
                          <TableCell>
                                <Checkbox
                                    checked={selectedRows.includes(transaction.id)}
                                    onCheckedChange={(checked) => handleSelectRow(transaction.id, checked as boolean)}
                                    aria-label={`Seleccionar registro ${transaction.folio}`}
                                />
                            </TableCell>
                        <TableCell className="font-mono text-xs">{transaction.folio}</TableCell>
                        <TableCell className="font-medium">
                            {transaction.descripcion}
                        </TableCell>
                        <TableCell>{transaction.emisorReceptor}</TableCell>
                         <TableCell>
                            <Badge variant={'default'} className="font-bold" style={getSourceBadgeStyle(transaction)}>
                                {transaction.fuenteTipo === 'personal' ? '👤 Personal' : `🏢 ${sourceName || 'Negocio Desconocido'}`}
                            </Badge>
                        </TableCell>
                        <TableCell>
                            <Badge variant="default" className="font-bold" style={getAccountBadgeStyle(transaction)}>
                                {accountMap.get(transaction.cuentaId || '')?.name || 'N/A'}
                            </Badge>
                        </TableCell>
                        <TableCell>{transaction.categoriaNombre}</TableCell>
                        <TableCell>
                            {transaction.fecha ? transaction.fecha.toDate().toLocaleDateString('es-ES') : 'N/A'}
                        </TableCell>
                        <TableCell className={cn('text-right font-bold', getAmountClass(transaction.tipoMovimiento))}>
                            <PrivacyWrapper>{formatTransactionAmount(transaction)}</PrivacyWrapper>
                        </TableCell>
                        <TableCell className="text-center">
                            {transaction.facturado && (
                                <a href={transaction.invoiceUrl || '#'} target="_blank" rel="noopener noreferrer" title={transaction.invoiceNumber || 'Ver factura'}>
                                    <FileText className="h-5 w-5 text-primary mx-auto" />
                                </a>
                            )}
                        </TableCell>
                        <TableCell>
                            <TransactionActions 
                                key={`actions-${transaction.id}`}
                                transaction={transaction} 
                                accounts={accounts} 
                                businesses={businesses} 
                              />
                        </TableCell>
                        </TableRow>
                    )})}
                    </TableBody>
                    <TableFooter>
                        <TableRow className="bg-muted/50 hover:bg-muted/50 font-bold">
                        <TableCell colSpan={8} className="text-right text-base">
                            {selectedRows.length > 0 ? `Total de la Selección (${selectedRows.length} filas):` : 'Total de la Lista:'}
                        </TableCell>
                        <TableCell className="text-right">
                            <PrivacyWrapper>
                                <div className="flex flex-col items-end text-sm font-semibold">
                                    {showBreakdown && (
                                        <>
                                            <div className="text-green-600">+{formatCurrency(summary.ingresos)}</div>
                                            <div className="text-red-600">-{formatCurrency(summary.gastos)}</div>
                                        </>
                                    )}
                                    <div className={cn(
                                        "font-bold",
                                        showBreakdown && "border-t-2 mt-1 pt-1",
                                        summary.neto >= 0 ? 'text-primary' : 'text-destructive'
                                    )}>
                                        {formatCurrency(summary.neto)}
                                    </div>
                                </div>
                            </PrivacyWrapper>
                        </TableCell>
                        <TableCell colSpan={2} />
                        </TableRow>
                    </TableFooter>
                </Table>
                </div>
            )}
        </CardContent>
      </Card>
      
       <AlertDialog open={isDeleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>¿Estás absolutamente seguro?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Esta acción es irreversible. Se eliminarán {selectedRows.length} registros y los saldos de las cuentas afectadas serán recalculados.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
                    <AlertDialogAction
                        onClick={handleBulkDelete}
                        disabled={isDeleting}
                        className="bg-destructive hover:bg-destructive/90"
                    >
                        {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        Sí, eliminar registros
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </>
  );
}
