'use client';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useFirebase } from '@/firebase/provider';
import { Loader2, Scale, Landmark, Wallet, CreditCard } from 'lucide-react';
import { BulkUploadCard } from '@/components/dashboard/bulk-upload-card';
import { PageHeader } from '@/components/page-header';
import { SummaryCard } from '@/components/dashboard/summary-card';
import { BalanceChart } from '@/components/dashboard/balance-chart';
import { RecentTransactions } from '@/components/dashboard/recent-transactions';
import type { Account, Transaction } from '@/lib/types';
import { useMemo } from 'react';
import { startOfMonth, endOfMonth } from 'date-fns';
import { orderBy, query, collection, limit } from 'firebase/firestore';

export default function DashboardPage() {
  const { userProfile, isUserLoading } = useUser();
  const { firestore } = useFirebase();

  const accountsQuery = useMemo(() => firestore ? query(collection(firestore, 'accounts')) : null, [firestore]);
  const transactionsQuery = useMemo(() => firestore ? query(collection(firestore, 'transactions'), orderBy('fecha', 'desc'), limit(20)) : null, [firestore]);
  
  const { data: accounts, isLoading: isLoadingAccounts } = useCollection<Account>(accountsQuery);
  const { data: transactions, isLoading: isLoadingTransactions } = useCollection<Transaction>(transactionsQuery);
  
  const monthlyTransactions = useMemo(() => {
    if (!transactions) return [];
    
    const now = new Date();
    const startDate = startOfMonth(now);
    const endDate = endOfMonth(now);

    return transactions.filter(t => {
      const transactionDate = t.fecha.toDate();
      return transactionDate >= startDate && transactionDate <= endDate;
    });

  }, [transactions]);


  const mappedTransactions = useMemo(() => {
    if (!monthlyTransactions || !accounts) return [];
    
    const accountMap = new Map(accounts.map(acc => [acc.id, acc]));
    
    return monthlyTransactions.map(t => {
      const account = accountMap.get(t.cuentaId || '');
      return {
        id: t.id,
        description: t.descripcion,
        date: t.fecha.toDate().toISOString(),
        accountName: account?.name || 'N/A',
        accountColor: account?.color || '#9E9E9E', // Default gray
        type: t.tipoMovimiento,
        amount: t.monto
      };
    });
  }, [monthlyTransactions, accounts]);

  const summary = useMemo(() => {
    if (!accounts) return { netWorth: 0, bankAccounts: 0, cash: 0, creditsAndDebt: 0 };
    const totalAssets = accounts.filter(a => a.type !== 'deuda').reduce((sum, a) => sum + a.balance, 0);
    const totalDebts = accounts.filter(a => a.type === 'deuda').reduce((sum, a) => sum + a.balance, 0);
    
    return {
      netWorth: totalAssets + totalDebts, // Debt is negative, so it subtracts automatically
      bankAccounts: accounts.filter(a => a.type === 'bancaria' || a.type === 'inversion').reduce((s, a) => s + a.balance, 0),
      cash: accounts.filter(a => a.type === 'efectivo' || a.type === 'cartera').reduce((s, a) => s + a.balance, 0),
      creditsAndDebt: totalDebts,
    };
  }, [accounts]);


  if (isUserLoading || isLoadingAccounts || isLoadingTransactions || !userProfile) {
    return (
      <div className="flex justify-center items-center h-full">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
        <PageHeader title={`¡Hola, ${userProfile.nombre || userProfile.email}!`} />
        
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <SummaryCard title="Patrimonio Neto" value={summary.netWorth} icon={Scale} color="blue" />
            <SummaryCard title="Cuentas Bancarias" value={summary.bankAccounts} icon={Landmark} color="green" />
            <SummaryCard title="Efectivo" value={summary.cash} icon={Wallet} color="green" />
            <SummaryCard title="Deudas (Créditos)" value={summary.creditsAndDebt} icon={CreditCard} color="red" />
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <RecentTransactions transactions={mappedTransactions} />
            <BalanceChart accounts={accounts || []} />
        </div>

        {userProfile.permisos.administrarUsuarios && (
            <div className="flex justify-center">
                <BulkUploadCard />
            </div>
        )}
    </div>
  )
}
