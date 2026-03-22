'use client';
import { useState, useMemo } from 'react';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useFirebase } from '@/firebase/provider';
import { collection, query, where, limit } from 'firebase/firestore';
import type { Transaction, Business } from '@/lib/types';
import { PageHeader } from '@/components/page-header';
import { Loader2, TrendingUp, TrendingDown, Scale, BarChart3, Briefcase } from 'lucide-react';
import { startOfMonth, endOfMonth, format, subMonths } from 'date-fns';
import { es } from 'date-fns/locale';
import { SummaryCard } from '@/components/dashboard/summary-card';
import { MonthYearPicker } from '@/components/analysis/date-picker-with-presets';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { formatCurrency } from '@/lib/utils';
import { PrivacyWrapper } from '@/components/privacy-wrapper';
import { FinancialHealth } from '@/components/analysis/financial-health';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MonthlyComparisonChart } from '@/components/analysis/monthly-comparison-chart';


export default function BusinessAnalysisPage() {
  const [date, setDate] = useState(new Date());
  const [selectedBusinessId, setSelectedBusinessId] = useState('all');
  const { firestore } = useFirebase();

  const transactionsQuery = useMemo(() => {
    if (!firestore) return null;
    return query(
      collection(firestore, 'transactions'), 
      where('fuenteTipo', '==', 'negocio'),
      limit(500) // Safety limit for analysis
    );
  }, [firestore]);

  const businessesQuery = useMemo(() => firestore ? query(collection(firestore, 'businesses')) : null, [firestore]);
  
  const { data: businessTransactions, isLoading: isLoadingTransactions } = useCollection<Transaction>(transactionsQuery);
  const { data: businesses, isLoading: isLoadingBusinesses } = useCollection<Business>(businessesQuery);
  
  const isLoading = isLoadingTransactions || isLoadingBusinesses;

  const monthData = useMemo(() => {
    if (!businessTransactions || !businesses) return null;

    const processTransactionsForPeriod = (start: Date, end: Date) => {
        const filteredByDate = businessTransactions.filter(t => {
            const txDate = t.fecha.toDate();
            return txDate >= start && txDate <= end;
        });

        const filteredByBusiness = selectedBusinessId === 'all'
            ? filteredByDate
            : filteredByDate.filter(t => t.negocioId === selectedBusinessId);

        const totalIncome = filteredByBusiness.filter(t => t.tipoMovimiento === 'ingreso').reduce((sum, t) => sum + t.monto, 0);
        const totalExpenses = filteredByBusiness.filter(t => t.tipoMovimiento === 'gasto').reduce((sum, t) => sum + t.monto, 0);
        const netProfit = totalIncome - totalExpenses;
        
        return { totalIncome, totalExpenses, netProfit, transactions: filteredByBusiness };
    }

    const currentMonthStart = startOfMonth(date);
    const currentMonthEnd = endOfMonth(date);
    const currentMonthData = processTransactionsForPeriod(currentMonthStart, currentMonthEnd);

    const prevMonthStart = startOfMonth(subMonths(date, 1));
    const prevMonthEnd = endOfMonth(subMonths(date, 1));
    const prevMonthData = processTransactionsForPeriod(prevMonthStart, prevMonthEnd);
    
    const relevantBusinesses = selectedBusinessId === 'all' ? businesses : businesses.filter(b => b.id === selectedBusinessId);
    const byBusiness = relevantBusinesses.map(business => {
        const txs = currentMonthData.transactions.filter(t => t.negocioId === business.id);
        const income = txs.filter(t => t.tipoMovimiento === 'ingreso').reduce((sum, t) => sum + t.monto, 0);
        const expenses = txs.filter(t => t.tipoMovimiento === 'gasto').reduce((sum, t) => sum + t.monto, 0);
        const net = income - expenses;
        return {
            name: business.name,
            Ingresos: income,
            Gastos: expenses,
            Neto: net
        };
    });

    return { current: { ...currentMonthData, byBusiness }, previous: prevMonthData };
  }, [businessTransactions, businesses, date, selectedBusinessId]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-48">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!monthData || monthData.current.transactions.length === 0) {
     return (
       <>
        <PageHeader title="Análisis de Negocios">
            <div className="flex items-center gap-2">
                <Select value={selectedBusinessId} onValueChange={setSelectedBusinessId}>
                    <SelectTrigger className="w-[200px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Todos los Negocios</SelectItem>
                        {businesses?.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                    </SelectContent>
                </Select>
                <MonthYearPicker date={date} setDate={setDate} />
            </div>
        </PageHeader>
        <div className="flex flex-col items-center justify-center h-64 border-2 border-dashed border-muted-foreground/30 rounded-lg">
            <Briefcase className="w-16 h-16 text-muted-foreground/50" />
            <h3 className="mt-4 text-lg font-semibold">No hay datos de negocios para analizar</h3>
            <p className="mt-2 text-sm text-muted-foreground">Registra transacciones de negocios para ver el análisis.</p>
        </div>
       </>
     )
  }
  
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="p-2 bg-popover text-popover-foreground border rounded-lg shadow-lg text-sm">
          <p className="font-bold">{label}</p>
          <p className="text-green-500">{`Ingresos: `}<PrivacyWrapper>{formatCurrency(payload.find(p => p.dataKey === 'Ingresos')?.value || 0)}</PrivacyWrapper></p>
          <p className="text-red-500">{`Gastos: `}<PrivacyWrapper>{formatCurrency(payload.find(p => p.dataKey === 'Gastos')?.value || 0)}</PrivacyWrapper></p>
          <p className="text-blue-500">{`Neto: `}<PrivacyWrapper>{formatCurrency(payload.find(p => p.dataKey === 'Neto')?.value || 0)}</PrivacyWrapper></p>
        </div>
      );
    }
    return null;
  };

  return (
    <>
      <PageHeader title="Análisis de Negocios">
        <div className="flex items-center gap-2">
            <Select value={selectedBusinessId} onValueChange={setSelectedBusinessId}>
                <SelectTrigger className="w-[200px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">Todos los Negocios</SelectItem>
                    {businesses?.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                </SelectContent>
            </Select>
            <MonthYearPicker date={date} setDate={setDate} />
        </div>
      </PageHeader>
      
      <FinancialHealth netFlow={monthData.current.netProfit} />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 my-6">
        <SummaryCard title="Ingresos Totales" value={monthData.current.totalIncome} icon={TrendingUp} color="green" />
        <SummaryCard title="Gastos Totales" value={monthData.current.totalExpenses} icon={TrendingDown} color="red" />
        <SummaryCard title="Beneficio Neto" value={monthData.current.netProfit} icon={Scale} color="blue" />
      </div>

       <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            <div className="lg:col-span-3">
                <Card>
                    <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <BarChart3 className="h-6 w-6" /> Rendimiento por Negocio
                    </CardTitle>
                    <CardDescription>
                        Comparativa de ingresos, gastos y beneficio neto para {format(date, 'MMMM yyyy', { locale: es })}.
                    </CardDescription>
                    </CardHeader>
                    <CardContent>
                    <ResponsiveContainer width="100%" height={400}>
                        <BarChart data={monthData.current.byBusiness}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} angle={-10} textAnchor="end" height={50} />
                        <YAxis tickFormatter={(val) => formatCurrency(val as number)} />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend />
                        <Bar dataKey="Ingresos" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Gastos" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Neto" fill="hsl(217.2,91.2%,59.8%)" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>
            <div className="lg:col-span-2">
                 <MonthlyComparisonChart 
                    currentMonth={{ totalIncome: monthData.current.totalIncome, totalExpenses: monthData.current.totalExpenses }}
                    previousMonth={{ totalIncome: monthData.previous.totalIncome, totalExpenses: monthData.previous.totalExpenses }}
                />
            </div>
       </div>
    </>
  );
}
