'use client';

import { useState, useMemo } from 'react';
import type { Transaction, Business, Account } from '@/lib/types';
import { useUser } from '@/firebase/auth/use-user';
import { useFirebase } from '@/firebase/provider';
import { useCollection } from '@/firebase/firestore/use-collection';
import { collection, query, where, orderBy, Timestamp, QueryConstraint, limit } from 'firebase/firestore';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { FilterX, FileText, Loader2 } from 'lucide-react';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { es } from 'date-fns/locale';
import { formatCurrency, cn } from '@/lib/utils';
import { Badge } from '../ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { TransactionActions } from '../transactions/transaction-actions';
import { PrivacyWrapper } from '../privacy-wrapper';

const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);
const months = Array.from({ length: 12 }, (_, i) => ({
  value: i,
  label: format(new Date(2000, i), 'MMMM', { locale: es }),
}));

interface BusinessTransactionsTableProps {
  businesses: Business[];
  accounts: Account[];
  preselectedBusinessId?: string;
}

export function BusinessTransactionsTable({ businesses, accounts, preselectedBusinessId }: BusinessTransactionsTableProps) {
  const { user } = useUser();
  const { firestore } = useFirebase();

  const [filters, setFilters] = useState<{
    year: number,
    month: number,
    type: 'all' | 'ingreso' | 'gasto',
    businessId: 'all' | string,
    emisorReceptor: 'all' | string,
  }>({
    year: new Date().getFullYear(),
    month: new Date().getMonth(),
    type: 'all',
    businessId: preselectedBusinessId || 'all',
    emisorReceptor: 'all',
  });

  const transactionsQuery = useMemo(() => {
    if (!firestore || !user) return null;

    const constraints: QueryConstraint[] = [];
    constraints.push(where('userId', '==', user.uid));
    constraints.push(where('fuenteTipo', '==', 'negocio'));

    const { year, month, type, businessId, emisorReceptor } = filters;
    const startDate = startOfMonth(new Date(year, month));
    const endDate = endOfMonth(new Date(year, month));

    constraints.push(where('fecha', '>=', Timestamp.fromDate(startDate)));
    constraints.push(where('fecha', '<=', Timestamp.fromDate(endDate)));

    if (type !== 'all') {
      constraints.push(where('tipoMovimiento', '==', type));
    }
    if (businessId !== 'all') {
      constraints.push(where('negocioId', '==', businessId));
    }
    if (emisorReceptor !== 'all') {
      constraints.push(where('emisorReceptor', '==', emisorReceptor));
    }
    
    constraints.push(orderBy('fecha', 'desc'));
    constraints.push(limit(150)); // Safety limit

    return query(collection(firestore, 'transactions'), ...constraints);
  }, [firestore, user, filters]);
  
  const { data: filteredTransactions, isLoading } = useCollection<Transaction>(transactionsQuery);

  const businessColorMap = useMemo(() => {
    const map = new Map<string, string>();
    businesses.forEach(b => {
        map.set(b.id, b.color);
    });
    return map;
  }, [businesses]);

  const accountMap = useMemo(() => {
    const map = new Map<string, Account>();
    accounts.forEach(account => {
      map.set(account.id, account);
    });
    return map;
  }, [accounts]);

  const uniqueEmisoresReceptores = useMemo(() => {
    if (!filteredTransactions) return [];
    const allValues = filteredTransactions
        .map(t => t.emisorReceptor)
        .filter((value): value is string => !!value && value.trim() !== '' && value !== 'N/A');
    return [...new Set(allValues)].sort();
  }, [filteredTransactions]);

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

  const handleFilterChange = <K extends keyof typeof filters>(key: K, value: (typeof filters)[K]) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
        year: new Date().getFullYear(),
        month: new Date().getMonth(),
        type: 'all',
        businessId: preselectedBusinessId || 'all',
        emisorReceptor: 'all',
    });
  }

  const getAmountClass = (type: Transaction['tipoMovimiento']) => {
    return type === 'ingreso' ? 'text-green-600' : 'text-red-600';
  }
  
  const formatTransactionAmount = (transaction: Transaction) => {
    const prefix = transaction.tipoMovimiento === 'ingreso' ? '+' : '-';
    return `${prefix}${formatCurrency(transaction.monto)}`;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Movimientos de Negocios</CardTitle>
        <div className="flex flex-wrap gap-2 pt-4 items-center">
            <Select value={String(filters.month)} onValueChange={(v) => handleFilterChange('month', parseInt(v))}>
                <SelectTrigger className="w-full sm:w-[180px]">
                    <SelectValue placeholder="Mes" />
                </SelectTrigger>
                <SelectContent>
                    {months.map(m => <SelectItem key={m.value} value={String(m.value)}><span className="capitalize">{m.label}</span></SelectItem>)}
                </SelectContent>
            </Select>
            <Select value={String(filters.year)} onValueChange={(v) => handleFilterChange('year', parseInt(v))}>
                <SelectTrigger className="w-full sm:w-[120px]">
                    <SelectValue placeholder="Año" />
                </SelectTrigger>
                <SelectContent>
                    {years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
                </SelectContent>
            </Select>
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
            <Select value={filters.businessId} onValueChange={(value) => handleFilterChange('businessId', value)} disabled={!!preselectedBusinessId}>
                <SelectTrigger className="w-full sm:w-[180px]">
                    <SelectValue placeholder="Negocio" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">Todos los Negocios</SelectItem>
                    {businesses.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                </SelectContent>
            </Select>
            <Button variant="ghost" onClick={clearFilters} className="w-full sm:w-auto">
                <FilterX className="mr-2 h-4 w-4" /> Limpiar
            </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Descripción</TableHead>
                <TableHead>Emisor/Receptor</TableHead>
                <TableHead>Negocio</TableHead>
                <TableHead>Cuenta</TableHead>
                <TableHead>Categoría</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead className="text-right">Monto</TableHead>
                <TableHead className="text-center">Factura</TableHead>
                <TableHead><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                  <TableRow>
                      <TableCell colSpan={9} className="h-24 text-center">
                          <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
                      </TableCell>
                  </TableRow>
              )}
              {!isLoading && filteredTransactions && filteredTransactions.length > 0 ? (
                filteredTransactions.map((transaction) => {
                  const businessColor = businessColorMap.get(transaction.negocioId || '');
                  const badgeStyle = businessColor ? {
                      backgroundColor: businessColor,
                      color: 'white'
                  } : {};
                  return (
                    <TableRow key={transaction.id}>
                      <TableCell className="font-medium">
                        {transaction.descripcion}
                      </TableCell>
                      <TableCell>{transaction.emisorReceptor}</TableCell>
                      <TableCell>
                          <Badge variant={'default'} className="font-bold" style={badgeStyle}>
                          🏢 {transaction.negocioNombre}
                          </Badge>
                      </TableCell>
                      <TableCell>
                          <Badge variant="default" className="font-bold" style={getAccountBadgeStyle(transaction)}>
                              {accountMap.get(transaction.cuentaId || '')?.name || 'N/A'}
                          </Badge>
                      </TableCell>
                      <TableCell>{transaction.categoriaNombre}</TableCell>
                      <TableCell>
                          {transaction.fecha ? new Date(transaction.fecha.seconds * 1000).toLocaleDateString('es-ES') : 'N/A'}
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
                        <TransactionActions transaction={transaction} accounts={accounts} businesses={businesses} />
                      </TableCell>
                    </TableRow>
                  )
                })
              ) : (
                !isLoading && (
                  <TableRow>
                    <TableCell colSpan={9} className="h-24 text-center">
                      No se encontraron movimientos para los filtros seleccionados.
                    </TableCell>
                  </TableRow>
                )
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
