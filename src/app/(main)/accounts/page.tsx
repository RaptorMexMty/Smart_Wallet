'use client';

import { useState, useMemo, useCallback } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useFirebase } from '@/firebase/provider';
import { useCollection } from '@/firebase/firestore/use-collection';
import { collection, query, limit } from 'firebase/firestore';
import { PageHeader } from '@/components/page-header';
import { SummaryCard } from '@/components/dashboard/summary-card';
import { AddAccountDialog } from '@/components/accounts/add-account-dialog';
import { AccountCard } from '@/components/accounts/account-card';
import type { Account, AccountType, Transaction } from '@/lib/types';
import { CreditCard } from '@/components/credits/credit-card';
import { Loader2, FileText, Scale } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Banknote, CreditCardIcon, Landmark, CalendarDays } from 'lucide-react';
import { CreditCardPaymentDialog } from '@/components/credits/credit-card-payment-dialog';
import { CreditCardTransactionDialog } from '@/components/credits/credit-card-transaction-dialog';
import { TransferDialog } from '@/components/accounts/transfer-dialog';
import { externalAccount } from '@/lib/constants';
import { InstallmentPurchaseCard } from '@/components/credits/installment-purchase-card';
import { AddTransactionDialog } from '@/components/transactions/add-transaction-dialog';
import { useRouter } from 'next/navigation';


function AccountsGrid({ accounts, accountType }: { accounts: Account[]; accountType: AccountType | 'deuda' | 'otro' | 'externa' }) {
  const allAccounts = accountType === 'bancaria' ? [externalAccount, ...accounts] : accounts;

  if (allAccounts.length === 0) {
    let message = { title: '', description: '' };
    switch (accountType) {
        case 'bancaria':
            message = { title: 'No hay cuentas', description: 'Agrega tu primera cuenta bancaria o de efectivo para comenzar.' };
            break;
        case 'deuda':
            message = { title: 'No hay tarjetas de crédito', description: 'Agrega tu primera tarjeta de crédito para llevar un control.' };
            break;
        case 'otro':
             message = { title: 'No hay otros créditos', description: 'Agrega tu primer crédito ordinario.' };
             break;
    }

    return (
      <div className="mt-6 border-2 border-dashed border-muted-foreground/30 rounded-lg p-12 text-center">
        <h3 className="text-lg font-semibold">{message.title}</h3>
        <p className="text-sm text-muted-foreground mt-2">
          {message.description}
        </p>
        <div className="mt-4">
          <AddAccountDialog preselectedType={accountType} />
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 mt-6">
      {allAccounts.map((account) =>
        account.type === 'deuda' ? (
          <CreditCard key={account.id} credit={account} />
        ) : (
          <AccountCard key={account.id} account={account} />
        )
      )}
    </div>
  );
}


export default function AccountsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'accounts' | 'credit-cards' | 'other-credits'>('accounts');
  const { firestore } = useFirebase();
  
  const accountsQuery = useMemo(() => firestore ? query(collection(firestore, 'accounts')) : null, [firestore]);
  const transactionsQuery = useMemo(() => firestore ? query(collection(firestore, 'transactions'), limit(100)) : null, [firestore]);

  const { data: allAccounts, isLoading: isLoadingAccounts } = useCollection<Account>(accountsQuery);
  const { data: allTransactions, isLoading: isLoadingTransactions } = useCollection<Transaction>(transactionsQuery);

  const { regularAccounts, creditCards, otherCredits } = useMemo(() => {
    const regular = allAccounts?.filter(acc => !['deuda', 'otro'].includes(acc.type)) || [];
    const cards = allAccounts?.filter(acc => acc.type === 'deuda') || [];
    const others = allAccounts?.filter(acc => acc.type === 'otro') || [];
    return { regularAccounts: regular, creditCards: cards, otherCredits: others };
  }, [allAccounts]);
  
  const installmentPurchases = useMemo(() => {
    return allTransactions?.filter(t => t.paymentMethod === 'meses') || [];
  }, [allTransactions]);


  const summary = useMemo(() => {
    const totalRegular = regularAccounts.reduce((sum, acc) => sum + acc.balance, 0);
    const totalCredits = creditCards.reduce((sum, cred) => sum + cred.balance, 0);
    const totalOtherCredits = otherCredits.reduce((sum, cred) => sum + cred.balance, 0);
    
    const netWorth = totalRegular + totalCredits + totalOtherCredits;
    const bankAccounts = regularAccounts?.filter(a => a.type === 'bancaria' || a.type === 'inversion' || a.type === 'ahorro').reduce((sum, acc) => sum + acc.balance, 0) || 0;
    const cash = regularAccounts?.filter(a => a.type === 'efectivo' || a.type === 'cartera').reduce((sum, acc) => sum + acc.balance, 0) || 0;

    return {
      netWorth,
      bankAccounts,
      cash,
      creditsAndDebt: totalCredits,
      otherCredits: totalOtherCredits
    };
  }, [regularAccounts, creditCards, otherCredits]);

  const handleKpiClick = useCallback((accountTypes: string[]) => {
    const params = new URLSearchParams();
    if (accountTypes.length > 0) {
      params.set('accountTypes', accountTypes.join(','));
    }
    router.push(`/registros?${params.toString()}`);
  }, [router]);

  if (isLoadingAccounts || isLoadingTransactions) {
    return (
      <div className="flex justify-center items-center h-48">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const getPreselectedType = (): AccountType => {
      switch (activeTab) {
          case 'credit-cards': return 'deuda';
          case 'other-credits': return 'otro';
          default: return 'bancaria';
      }
  }

  return (
    <>
      <PageHeader title="Cuentas y Créditos">
        <div className="flex items-center gap-2">
            <TransferDialog accounts={regularAccounts} />
            <AddTransactionDialog accounts={allAccounts} businesses={null} />
            <CreditCardPaymentDialog credits={creditCards} accounts={regularAccounts} transactions={allTransactions} />
            <AddAccountDialog preselectedType={getPreselectedType()} />
        </div>
      </PageHeader>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
        <SummaryCard title="Patrimonio Neto" value={summary.netWorth} icon={Scale} color="blue" onClick={() => handleKpiClick([])} />
        <SummaryCard title="Cuentas" value={summary.bankAccounts + summary.cash} icon={Landmark} color="blue" onClick={() => handleKpiClick(['bancaria', 'inversion', 'ahorro', 'efectivo', 'cartera'])} />
        <SummaryCard title="Tarjetas de Crédito" value={summary.creditsAndDebt} icon={CreditCardIcon} color="orange" onClick={() => handleKpiClick(['deuda'])} />
        <SummaryCard title="Otros Créditos" value={summary.otherCredits} icon={FileText} color="red" onClick={() => handleKpiClick(['otro'])} />
      </div>
      
      <Tabs defaultValue="accounts" onValueChange={(value) => setActiveTab(value as any)}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="accounts"><Landmark className="mr-2" />Cuentas</TabsTrigger>
          <TabsTrigger value="credit-cards"><CreditCardIcon className="mr-2" />Tarjetas de Crédito</TabsTrigger>
          <TabsTrigger value="other-credits"><Banknote className="mr-2" />Otros Créditos</TabsTrigger>
        </TabsList>
        <TabsContent value="accounts">
            <AccountsGrid accounts={regularAccounts || []} accountType='bancaria' />
        </TabsContent>
        <TabsContent value="credit-cards">
            <Tabs defaultValue="cards-view">
              <TabsList>
                <TabsTrigger value="cards-view"><CreditCardIcon className="mr-2 h-4 w-4" /> Tarjetas</TabsTrigger>
                <TabsTrigger value="installments-view"><CalendarDays className="mr-2 h-4 w-4" /> Compras a Meses</TabsTrigger>
              </TabsList>
              <TabsContent value="cards-view">
                <AccountsGrid accounts={creditCards || []} accountType='deuda' />
              </TabsContent>
              <TabsContent value="installments-view">
                <div className="grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 mt-6">
                  {installmentPurchases.length > 0 ? (
                    installmentPurchases.map((purchase) => (
                      <InstallmentPurchaseCard key={purchase.id} purchase={purchase} accounts={allAccounts} />
                    ))
                  ) : (
                    <div className="col-span-full mt-6 border-2 border-dashed border-muted-foreground/30 rounded-lg p-12 text-center">
                      <h3 className="text-lg font-semibold">No hay compras a meses</h3>
                      <p className="text-sm text-muted-foreground mt-2">
                        Cuando registres un gasto con tarjeta a meses, aparecerá aquí.
                      </p>
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>
        </TabsContent>
        <TabsContent value="other-credits">
            <AccountsGrid accounts={otherCredits || []} accountType='otro' />
        </TabsContent>
      </Tabs>
    </>
  );
}
