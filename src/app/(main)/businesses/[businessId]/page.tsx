'use client';

import { useMemo } from 'react';
import { useParams } from 'next/navigation';
import { useDoc } from '@/firebase/firestore/use-doc';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useFirebase } from '@/firebase/provider';
import { doc, where, collection, query, limit } from 'firebase/firestore';
import type { Business, Transaction, FixedAsset, Account } from '@/lib/types';
import { PageHeader } from '@/components/page-header';
import { Loader2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AssetSummary } from '@/components/businesses/asset-summary';
import { BusinessTransactionsTable } from '@/components/businesses/business-transactions-table';


export default function BusinessDetailPage() {
    const params = useParams();
    const businessId = params.businessId as string;
    const { firestore } = useFirebase();

    // Fetch the business document
    const businessRef = useMemo(() => firestore ? doc(firestore, 'businesses', businessId) : null, [businessId, firestore]);
    const { data: business, isLoading: isLoadingBusiness } = useDoc<Business>(businessRef);

    // Prepare queries for sub-collections
    const assetsQuery = useMemo(() => {
        if (!firestore) return null;
        return query(
            collection(firestore, 'fixedAssets'), 
            where('businessId', '==', businessId),
            limit(100)
        );
    }, [firestore, businessId]);

    const accountsQuery = useMemo(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'accounts'));
    }, [firestore]);


    // Fetch collections using the prepared queries
    const { data: assets, isLoading: isLoadingAssets } = useCollection<FixedAsset>(assetsQuery);
    const { data: accounts, isLoading: isAccountsLoading } = useCollection<Account>(accountsQuery);
    
    const isLoading = isLoadingBusiness || isLoadingAssets || isAccountsLoading;

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-full">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!business) {
        return (
            <div className="text-center">
                <h2 className="text-2xl font-semibold">Negocio no encontrado</h2>
                <p className="mt-2 text-muted-foreground">El negocio que buscas no existe o no tienes permiso para verlo.</p>
                <Button asChild className="mt-4">
                    <Link href="/businesses">
                        <ArrowLeft className="mr-2 h-4 w-4"/>
                        Volver a Negocios
                    </Link>
                </Button>
            </div>
        )
    }

    return (
        <>
            <PageHeader title={business.name} />
            <Tabs defaultValue="transactions" className="w-full mt-6">
                <TabsList>
                    <TabsTrigger value="transactions">Movimientos</TabsTrigger>
                    <TabsTrigger value="assets">Activos Fijos</TabsTrigger>
                </TabsList>
                 <TabsContent value="transactions" className="mt-4">
                   <BusinessTransactionsTable 
                        businesses={[business]}
                        accounts={accounts || []}
                        preselectedBusinessId={business.id}
                    />
                </TabsContent>
                <TabsContent value="assets" className="mt-4">
                   <AssetSummary business={business} assets={assets || []} />
                </TabsContent>
            </Tabs>
        </>
    )
}
