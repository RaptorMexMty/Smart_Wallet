'use client';

import { useState, useMemo } from 'react';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useUser } from '@/firebase/auth/use-user';
import { useFirebase } from '@/firebase/provider';
import { collection, query, limit } from 'firebase/firestore';
import type { Transaction, Account, Business } from '@/lib/types';
import { PageHeader } from '@/components/page-header';
import { Loader2, FileText, TrendingUp, TrendingDown, Scale, BookCheck, BookMinus } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, cn } from '@/lib/utils';
import { format, getYear } from 'date-fns';
import { es } from 'date-fns/locale';
import { SummaryCard } from '@/components/dashboard/summary-card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { PrivacyWrapper } from '@/components/privacy-wrapper';
import { TransactionActions } from '@/components/transactions/transaction-actions';

const years = Array.from({ length: 5 }, (_, i) => getYear(new Date()) - i);
const months = Array.from({ length: 12 }, (_, i) => ({
  value: i,
  label: format(new Date(2000, i), 'MMMM', { locale: es }),
}));

export default function InvoicingPage() {
  const { user } = useUser();
  const { firestore } = useFirebase();
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState<string>(new Date().getMonth().toString());
  const [typeFilter, setTypeFilter] = useState<'all' | 'ingreso' | 'gasto'>('all');

  const transactionsQuery = useMemo(() => firestore ? query(collection(firestore, 'transactions'), limit(200)) : null, [firestore]);
  const accountsQuery = useMemo(() => firestore ? query(collection(firestore, 'accounts')) : null, [firestore]);
  const businessesQuery = useMemo(() => firestore ? query(collection(firestore, 'businesses')) : null, [firestore]);

  const { data: allTransactions, isLoading: isLoadingTransactions } = useCollection<Transaction>(transactionsQuery);
  const { data: accounts, isLoading: isLoadingAccounts } = useCollection<Account>(accountsQuery);
  const { data: businesses, isLoading: isLoadingBusinesses } = useCollection<Business>(businessesQuery);

  const isLoading = isLoadingTransactions || isLoadingAccounts || isLoadingBusinesses;

  // 1. Filter for all invoiced transactions of the selected year
  const yearlyInvoicedTransactions = useMemo(() => {
    if (!allTransactions) return [];
    return allTransactions.filter(t => 
      t.facturado && 
      t.fecha.toDate().getFullYear() === year
    );
  }, [allTransactions, year]);

  // 2. Further filter for the selected month and type, and sort them
  const monthlyFilteredTransactions = useMemo(() => {
    return yearlyInvoicedTransactions.filter(t => {
      const isMonthMatch = month === 'all' || t.fecha.toDate().getMonth().toString() === month;
      const isTypeMatch = typeFilter === 'all' || t.tipoMovimiento === typeFilter;
      return isMonthMatch && isTypeMatch;
    }).sort((a, b) => b.fecha.seconds - a.fecha.seconds);
  }, [yearlyInvoicedTransactions, month, typeFilter]);
  
  // 3. Calculate KPIs based on the monthly filtered data
  const kpis = useMemo(() => {
    const sales = monthlyFilteredTransactions
      .filter(t => t.tipoMovimiento === 'ingreso')
      .reduce((sum, t) => sum + t.monto, 0);
    const purchases = monthlyFilteredTransactions
      .filter(t => t.tipoMovimiento === 'gasto')
      .reduce((sum, t) => sum + t.monto, 0);
    const net = sales - purchases;
    const salesVat = sales * 0.16;
    const purchasesVat = purchases * 0.16;
    return { sales, purchases, net, salesVat, purchasesVat };
  }, [monthlyFilteredTransactions]);

  // 4. Prepare data for the yearly chart
  const chartData = useMemo(() => {
    return months.map(m => {
      const monthTransactions = yearlyInvoicedTransactions.filter(
        t => t.fecha.toDate().getMonth() === m.value
      );
      const sales = monthTransactions
        .filter(t => t.tipoMovimiento === 'ingreso')
        .reduce((sum, t) => sum + t.monto, 0);
      const purchases = monthTransactions
        .filter(t => t.tipoMovimiento === 'gasto')
        .reduce((sum, t) => sum + t.monto, 0);
      
      return {
        name: m.label.substring(0, 3),
        Ventas: sales,
        Compras: purchases,
      };
    });
  }, [yearlyInvoicedTransactions]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-48">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <>
      <PageHeader title="Gestión de Facturación">
        <div className="flex items-center gap-2">
          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Mes" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all"><span className="capitalize">Todo el Año</span></SelectItem>
              {months.map(m => <SelectItem key={m.value} value={m.value.toString()}><span className="capitalize">{m.label}</span></SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={year.toString()} onValueChange={(y) => setYear(parseInt(y))}>
            <SelectTrigger className="w-[120px]">
              <SelectValue placeholder="Año" />
            </SelectTrigger>
            <SelectContent>
              {years.map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
        <SummaryCard title="Ventas Facturadas (subtotal)" value={kpis.sales} icon={TrendingUp} color="green" />
        <SummaryCard title="Compras Facturadas (subtotal)" value={kpis.purchases} icon={TrendingDown} color="red" />
        <SummaryCard title="Balance Neto Facturado" value={kpis.net} icon={Scale} color="blue" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <SummaryCard title="IVA en Ventas (16%)" value={kpis.salesVat} icon={BookCheck} color="green" />
        <SummaryCard title="IVA en Compras (16%)" value={kpis.purchasesVat} icon={BookMinus} color="red" />
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Resumen Anual de Facturación ({year})</CardTitle>
          <CardDescription>Comparativa mensual de ventas y compras facturadas.</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis tickFormatter={(val) => formatCurrency(val as number)} />
              <Tooltip formatter={(val) => formatCurrency(val as number)} />
              <Legend />
              <Bar dataKey="Ventas" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Compras" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
                <CardTitle>Registros Facturados</CardTitle>
                <CardDescription>
                Movimientos de compras y ventas con factura del periodo seleccionado.
                </CardDescription>
            </div>
             <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as any)}>
                <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filtrar tipo" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    <SelectItem value="ingreso">Ventas</SelectItem>
                    <SelectItem value="gasto">Compras</SelectItem>
                </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Folio / Factura</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Descripción</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead className="text-right">Monto</TableHead>
                  <TableHead className="text-center">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {monthlyFilteredTransactions.length > 0 ? (
                  monthlyFilteredTransactions.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell>
                        <div className="font-mono text-xs">{t.folio}</div>
                        {t.invoiceNumber && <div className="font-mono text-xs text-muted-foreground">{t.invoiceNumber}</div>}
                      </TableCell>
                      <TableCell>{t.fecha.toDate().toLocaleDateString('es-ES')}</TableCell>
                      <TableCell>{t.descripcion}</TableCell>
                      <TableCell>
                        <Badge variant={t.tipoMovimiento === 'ingreso' ? 'default' : 'destructive'}>
                          {t.tipoMovimiento === 'ingreso' ? 'Venta' : 'Compra'}
                        </Badge>
                      </TableCell>
                      <TableCell className={cn('text-right font-bold', t.tipoMovimiento === 'ingreso' ? 'text-green-600' : 'text-red-600')}>
                        <PrivacyWrapper>{formatCurrency(t.monto)}</PrivacyWrapper>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-2">
                            <Button variant="outline" size="icon" asChild disabled={!t.invoiceUrl}>
                                <a href={t.invoiceUrl || '#'} target="_blank" rel="noopener noreferrer">
                                <FileText className="h-4 w-4" />
                                </a>
                            </Button>
                             <TransactionActions 
                                key={`actions-${t.id}`}
                                transaction={t} 
                                accounts={accounts} 
                                businesses={businesses} 
                              />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      No se encontraron registros facturados para este periodo.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
