'use client';

import { useMemo, useState } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useFirebase } from '@/firebase/provider';
import { collection, query, where, limit } from 'firebase/firestore';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { PlusCircle, Loader2, BookCheck } from 'lucide-react';
import type { Business, Account, FixedAsset } from '@/lib/types';
import { AddBusinessDialog } from '@/components/businesses/add-business-dialog';
import { BusinessCard } from '@/components/businesses/business-card';
import { BusinessTransactionsTable } from '@/components/businesses/business-transactions-table';
import { AddTransactionDialog } from '@/components/transactions/add-transaction-dialog';
import { DailyCutDialog } from '@/components/businesses/daily-cut-dialog';
import { BusinessSummaryChart } from '@/components/businesses/business-summary-chart';
import { BusinessDailyCutStatus } from '@/components/businesses/business-daily-cut-status';


export default function BusinessesPage() {
  const { userProfile, isAdmin, user } = useUser();
  const { firestore } = useFirebase();
  const [isDailyCutDialogOpen, setDailyCutDialogOpen] = useState(false);
  
  const businessesQuery = useMemo(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'businesses'), 
      where('userId', '==', user.uid)
    );
  }, [firestore, user]);

  const accountsQuery = useMemo(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'accounts'), 
      where('createdBy', '==', user.uid)
    );
  }, [firestore, user]);

  const assetsQuery = useMemo(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'fixedAssets'), 
      where('createdBy', '==', user.uid),
      limit(100)
    );
  }, [firestore, user]);
  
  const { data: businesses, isLoading: isBusinessesLoading } = useCollection<Business>(businessesQuery);
  const { data: accounts, isLoading: isAccountsLoading } = useCollection<Account>(accountsQuery);
  const { data: assets, isLoading: isAssetsLoading } = useCollection<FixedAsset>(assetsQuery);
  
  // Transactions are now fetched inside BusinessTransactionsTable and BusinessCard
  const { data: businessTransactions } = useCollection(
    useMemo(() => {
        if (!firestore || !user) return null;
        return query(
            collection(firestore, 'transactions'),
            where('userId', '==', user.uid),
            where('fuenteTipo', '==', 'negocio'),
            limit(250) // Limit for card summaries
        );
    }, [firestore, user])
  );


  const isLoading = isBusinessesLoading || isAccountsLoading || isAssetsLoading;
  
  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-48">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!userProfile?.permisos?.verNegocios) {
    return (
        <div className="text-center">
            <h2 className="text-2xl font-semibold">Acceso Denegado</h2>
            <p className="mt-2 text-muted-foreground">No tienes permiso para ver esta sección.</p>
        </div>
    )
  }
  
  return (
    <>
      <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur-sm -mx-4 -mt-4 mb-6 px-4 pt-4 lg:-mx-6 lg:-mt-6 lg:px-6">
        <PageHeader title="Negocios" className="mb-4">
            <div className="flex items-center gap-2">
                <AddTransactionDialog accounts={accounts || []} businesses={businesses || []} preselectedFuente="negocio" />
                <Button size="sm" className="h-8 gap-1" onClick={() => setDailyCutDialogOpen(true)} disabled={!businesses || businesses.length === 0}>
                    <BookCheck className="h-3.5 w-3.5" />
                    <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">Hacer Corte</span>
                </Button>
                {isAdmin && (
                    <AddBusinessDialog>
                        <Button size="sm" className="h-8 gap-1">
                            <PlusCircle className="h-3.5 w-3.5" />
                            <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                            Negocio
                            </span>
                        </Button>
                    </AddBusinessDialog>
                )}
            </div>
        </PageHeader>
      </header>
      
      {!businesses || businesses.length === 0 ? (
        <div className="mt-6 border-2 border-dashed border-muted-foreground/30 rounded-lg p-12 text-center">
            <h3 className="text-lg font-semibold">No hay negocios disponibles</h3>
            <p className="text-sm text-muted-foreground mt-2">
                No hay negocios registrados. Solo los administradores pueden agregar nuevos negocios.
            </p>
            {isAdmin && (
                <AddBusinessDialog>
                    <Button className="mt-4">
                        <PlusCircle className="h-4 w-4 mr-2" />
                        Agregar Negocio
                    </Button>
                </AddBusinessDialog>
            )}
        </div>
      ) : (
        <div className="space-y-8">
            <BusinessDailyCutStatus businesses={businesses} />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {businesses.map((business) => (
                <BusinessCard 
                    key={business.id} 
                    business={business} 
                    transactions={businessTransactions?.filter(t => t.negocioId === business.id) || []}
                    assets={assets?.filter(a => a.businessId === business.id) || []}
                />
            ))}
            </div>
            <div className="mt-8">
                <BusinessSummaryChart businesses={businesses} transactions={businessTransactions || []} />
            </div>
        </div>
      )}

      <div className="mt-8">
        <BusinessTransactionsTable 
            businesses={businesses || []}
            accounts={accounts || []}
        />
      </div>
      
      <DailyCutDialog
        open={isDailyCutDialogOpen}
        onOpenChange={setDailyCutDialogOpen}
        businesses={businesses || []}
      />
    </>
  );
}
