'use client';
import { useState, useMemo, useEffect } from 'react';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useFirebase } from '@/firebase/provider';
import { collection, query, limit } from 'firebase/firestore';
import type { Transaction, Account } from '@/lib/types';
import { PageHeader } from '@/components/page-header';
import { Loader2, TrendingUp, TrendingDown, Scale, BadgeAlert, BarChart3, GitCompareArrows, Wallet, CircleHelp } from 'lucide-react';
import {
  startOfMonth,
  endOfMonth,
  subMonths,
  format,
  getDaysInMonth,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { FinancialHealth } from '@/components/analysis/financial-health';
import { SummaryCard } from '@/components/dashboard/summary-card';
import { CashFlowChart } from '@/components/analysis/cash-flow-chart';
import { MonthlyComparisonChart } from '@/components/analysis/monthly-comparison-chart';
import { CategorySpendChart } from '@/components/analysis/category-spend-chart';
import { MonthYearPicker } from '@/components/analysis/date-picker-with-presets';

export default function AnalysisPage() {
  const [date, setDate] = useState(new Date());
  const { firestore } = useFirebase();

  const transactionsQuery = useMemo(() => firestore ? query(collection(firestore, 'transactions'), limit(500)) : null, [firestore]);
  const accountsQuery = useMemo(() => firestore ? query(collection(firestore, 'accounts')) : null, [firestore]);

  const { data: transactions, isLoading: isLoadingTransactions } = useCollection<Transaction>(transactionsQuery);
  const { data: accounts, isLoading: isLoadingAccounts } = useCollection<Account>(accountsQuery);

  const isLoading = isLoadingTransactions || isLoadingAccounts;

  const monthData = useMemo(() => {
    if (!transactions) return null;

    const currentMonthStart = startOfMonth(date);
    const currentMonthEnd = endOfMonth(date);
    const prevMonthStart = startOfMonth(subMonths(date, 1));
    const prevMonthEnd = endOfMonth(subMonths(date, 1));

    const processTransactions = (start: Date, end: Date) => {
        const filtered = transactions.filter(t => {
            const txDate = t.fecha instanceof Date ? t.fecha : t.fecha.toDate();
            return txDate >= start && txDate <= end;
        });

        const income = filtered.filter(t => t.tipoMovimiento === 'ingreso').reduce((sum, t) => sum + t.monto, 0);
        const expenses = filtered.filter(t => t.tipoMovimiento === 'gasto').reduce((sum, t) => sum + t.monto, 0);
        
        return {
            transactions: filtered,
            totalIncome: income,
            totalExpenses: expenses,
            netFlow: income - expenses
        };
    };

    const currentMonthData = processTransactions(currentMonthStart, currentMonthEnd);
    const prevMonthData = processTransactions(prevMonthStart, prevMonthEnd);
    
    const totalDebt = accounts?.filter(a => a.type === 'deuda').reduce((sum, a) => sum + a.balance, 0) || 0;

    return { current: currentMonthData, previous: prevMonthData, totalDebt };

  }, [transactions, accounts, date]);
  
  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-48">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!monthData) return null;

  return (
    <>
      <PageHeader title="Análisis Financiero">
        <MonthYearPicker date={date} setDate={setDate} />
      </PageHeader>
      
      <FinancialHealth netFlow={monthData.current.netFlow} />
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 my-6">
        <SummaryCard title="Ingresos del Mes" value={monthData.current.totalIncome} icon={TrendingUp} color="green" />
        <SummaryCard title="Gastos del Mes" value={monthData.current.totalExpenses} icon={TrendingDown} color="red" />
        <SummaryCard title="Flujo Neto Mensual" value={monthData.current.netFlow} icon={Scale} color={monthData.current.netFlow >= 0 ? "blue" : "orange"} />
        <SummaryCard title="Deuda Total" value={monthData.totalDebt} icon={BadgeAlert} color="red" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3">
          <CashFlowChart transactions={monthData.current.transactions} date={date} />
        </div>
        <div className="lg:col-span-2">
          <MonthlyComparisonChart currentMonth={monthData.current} previousMonth={monthData.previous} />
        </div>
      </div>
       <div className="mt-6">
          <CategorySpendChart transactions={monthData.current.transactions} />
       </div>
    </>
  );
}
