'use client';

import { useMemo, useState } from 'react';
import { useCollection, useUser, useFirestore } from '@/firebase';
import { collection, where, query } from 'firebase/firestore';
import { PageHeader } from '@/components/page-header';
import { Loader2, FilterX } from 'lucide-react';
import type { Transaction, Business, Account } from '@/lib/types';
import {
  Table,
  TableBody,
  TableCell,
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
import { format, subDays, startOfMonth, endOfMonth } from 'date-fns';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { DateInput } from '@/components/ui/date-input';
import { TransactionActions } from '@/components/transactions/transaction-actions';
import { PrivacyWrapper } from '../privacy-wrapper';


export default function RegistrosPage() {
  const { user } = useUser();
  const firestore = useFirestore();

  const [filters, setFilters] = useState<{
    dateFrom: string | undefined,
    dateTo: string | undefined,
    type: 'all' | 'ingreso' | 'gasto',
    source: 'all' | 'personal' | string, // 'all', 'personal', or a businessId
  }>({
    dateFrom: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
    dateTo: format(endOfMonth(new Date()), 'yyyy-MM-dd'),
    type: 'all',
    source: 'all',
  });

  const transactionsQuery = useMemo(() => {
    if (!user?.uid || !firestore) return null;
    return query(collection(firestore, 'transactions'), where('userId', '==', user.uid));
  }, [user?.uid, firestore]);
  
  const businessesQuery = useMemo(() => {
    if (!firestore) return null;
    return collection(firestore, 'businesses');
  }, [firestore]);
  
  const accountsQuery = useMemo(() => {
    if (!firestore) return null;
    return collection(firestore, 'accounts');
  }, [firestore]);
  
  const { data: transactions, isLoading: isTransactionsLoading } = useCollection<Transaction>(transactionsQuery);
  const { data: businesses, isLoading: isBusinessesLoading } = useCollection<Business>(businessesQuery);
  const { data: accounts, isLoading: isAccountsLoading } = useCollection<Account>(accountsQuery);

  const isLoading = isTransactionsLoading || isBusinessesLoading || isAccountsLoading;

  const filteredTransactions = useMemo(() => {
    if (!transactions) return [];
    return transactions.filter(t => {
      const transactionDate = t.fecha.toDate();
      const { dateFrom, dateTo, type, source } = filters;

      if (dateFrom && transactionDate < new Date(dateFrom + 'T00:00:00')) return false;
      if (dateTo && transactionDate > new Date(dateTo + 'T23:59:59')) return false;
      if (type !== 'all' && t.tipoMovimiento !== type) return false;
      
      if (source !== 'all') {
        if (source === 'personal' && t.fuenteTipo !== 'personal') return false;
        if (source !== 'personal' && t.negocioId !== source) return false;
      }
      
      return true;
    }).sort((a, b) => b.fecha.seconds - a.fecha.seconds);
  }, [transactions, filters]);

  if (isLoading) {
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
    setFilters({
        dateFrom: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
        dateTo: format(endOfMonth(new Date()), 'yyyy-MM-dd'),
        type: 'all',
        source: 'all',
    });
  }

  const getSourceBadgeClass = (sourceType: Transaction['fuenteTipo']) => {
    switch (sourceType) {
        case 'personal': return 'bg-blue-100 text-blue-800';
        case 'negocio': return 'bg-green-100 text-green-800';
        default: return 'bg-gray-100 text-gray-800';
    }
  }
  
  const getAmountClass = (type: Transaction['tipoMovimiento']) => {
    return type === 'ingreso' ? 'text-green-600' : 'text-red-600';
  }
  
  const formatTransactionAmount = (transaction: Transaction) => {
    const prefix = transaction.tipoMovimiento === 'ingreso' ? '+' : '-';
    return `${prefix}${formatCurrency(transaction.monto)}`;
  }

  return (
    <>
      <PageHeader title="Registros">
        <AddTransactionDialog accounts={accounts} businesses={businesses} />
      </PageHeader>
      
      <Card>
        <CardHeader>
             <div className="flex flex-col sm:flex-row gap-2 items-center">
                <div className='flex items-center gap-2 w-full sm:w-auto'>
                    <DateInput value={filters.dateFrom || ''} onChange={(value) => handleFilterChange('dateFrom', value)} />
                    <span className="text-muted-foreground">-</span>
                    <DateInput value={filters.dateTo || ''} onChange={(value) => handleFilterChange('dateTo', value)} />
                </div>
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
                <Button variant="ghost" onClick={clearFilters} className="w-full sm:w-auto">
                    <FilterX className="mr-2 h-4 w-4" /> Limpiar
                </Button>
            </div>
        </CardHeader>
        <CardContent>
            {!transactions || transactions.length === 0 ? (
                <div className="mt-6 border-2 border-dashed border-muted-foreground/30 rounded-lg p-12 text-center">
                    <h3 className="text-lg font-semibold">No hay registros</h3>
                    <p className="text-sm text-muted-foreground mt-2">
                        Agrega tu primer movimiento financiero para comenzar.
                    </p>
                    <div className="mt-4">
                        <AddTransactionDialog accounts={accounts} businesses={businesses} />
                    </div>
                </div>
            ) : (
                <div className="border rounded-lg">
                <Table>
                    <TableHeader>
                    <TableRow>
                        <TableHead className="w-[100px]">Folio</TableHead>
                        <TableHead>Descripción</TableHead>
                        <TableHead>Fuente</TableHead>
                        <TableHead>Categoría</TableHead>
                        <TableHead>Fecha</TableHead>
                        <TableHead className="text-right">Monto</TableHead>
                        <TableHead><span className="sr-only">Acciones</span></TableHead>
                    </TableRow>
                    </TableHeader>
                    <TableBody>
                    {filteredTransactions.length > 0 ? filteredTransactions.map((transaction) => (
                        <TableRow key={transaction.id}>
                        <TableCell className="font-mono text-xs">{transaction.folio}</TableCell>
                        <TableCell className="font-medium">
                            <div>{transaction.descripcion}</div>
                            <div className="text-xs text-muted-foreground">{transaction.emisorReceptor}</div>
                        </TableCell>
                        <TableCell>
                            <Badge variant={'outline'} className={cn('capitalize', getSourceBadgeClass(transaction.fuenteTipo))}>
                            {transaction.fuenteTipo === 'personal' ? '👤 Personal' : `🏢 ${transaction.negocioNombre}`}
                            </Badge>
                        </TableCell>
                        <TableCell>{transaction.categoriaNombre}</TableCell>
                        <TableCell>
                            {transaction.fecha ? transaction.fecha.toDate().toLocaleDateString('es-ES') : 'N/A'}
                        </TableCell>
                        <TableCell className={cn('text-right font-bold', getAmountClass(transaction.tipoMovimiento))}>
                            <PrivacyWrapper>{formatTransactionAmount(transaction)}</PrivacyWrapper>
                        </TableCell>
                        <TableCell>
                            <TransactionActions transaction={transaction} accounts={accounts} businesses={businesses} />
                        </TableCell>
                        </TableRow>
                    )) : (
                        <TableRow>
                            <TableCell colSpan={7} className="h-24 text-center">
                                No se encontraron registros para los filtros seleccionados.
                            </TableCell>
                        </TableRow>
                    )}
                    </TableBody>
                </Table>
                </div>
            )}
        </CardContent>
      </Card>
    </>
  );
}

    
