'use client';

import { useMemo, useState } from 'react';
import type { Business, FixedAsset, Account } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { SummaryCard } from '@/components/dashboard/summary-card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, cn } from '@/lib/utils';
import { PlusCircle, Building, DollarSign, PiggyBank, MoreHorizontal } from 'lucide-react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useFirebase } from '@/firebase/provider';
import { AddAssetDialog } from '@/components/dialogs/add-asset-dialog';
import { SellAssetDialog } from '@/components/dialogs/sell-asset-dialog';
import { collection, query } from 'firebase/firestore';

interface AssetSummaryProps {
    business: Business;
    assets: FixedAsset[];
}

export function AssetSummary({ business, assets }: AssetSummaryProps) {
    const { isAdmin } = useUser();
    const [isAddAssetOpen, setAddAssetOpen] = useState(false);
    const [assetToSell, setAssetToSell] = useState<FixedAsset | null>(null);

    const { firestore } = useFirebase();
    const accountsQuery = useMemo(() => firestore ? query(collection(firestore, 'accounts')) : null, [firestore]);
    const { data: accounts } = useCollection<Account>(accountsQuery);

    const kpis = useMemo(() => {
        const activeInvestment = assets.filter(a => a.status === 'activo').reduce((sum, a) => sum + a.acquisitionCost, 0);
        const recoveredCapital = assets.filter(a => a.status === 'vendido').reduce((sum, a) => sum + (a.saleAmount || 0), 0);
        const netInvestment = activeInvestment - recoveredCapital;
        return { activeInvestment, recoveredCapital, netInvestment };
    }, [assets]);

    return (
        <>
            <div className="grid gap-4 md:grid-cols-3 mb-6">
                <SummaryCard title="Inversión Activa" value={kpis.activeInvestment} icon={Building} color="blue" />
                <SummaryCard title="Capital Recuperado" value={kpis.recoveredCapital} icon={PiggyBank} color="green" />
                <SummaryCard title="Inversión Neta" value={kpis.netInvestment} icon={DollarSign} color="orange" />
            </div>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>Activos Fijos del Negocio</CardTitle>
                        <CardDescription>Lista de activos, su costo y estado actual.</CardDescription>
                    </div>
                    {isAdmin && (
                        <Button size="sm" onClick={() => setAddAssetOpen(true)}>
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Agregar Activo
                        </Button>
                    )}
                </CardHeader>
                <CardContent>
                    <div className="border rounded-lg">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Nombre</TableHead>
                                    <TableHead>Categoría</TableHead>
                                    <TableHead>Fecha Adquisición</TableHead>
                                    <TableHead>Costo Adquisición</TableHead>
                                    <TableHead>Estado</TableHead>
                                    <TableHead className="text-right">Acciones</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {assets.length > 0 ? (
                                    assets.map(asset => (
                                        <TableRow key={asset.id}>
                                            <TableCell className="font-medium">{asset.name}</TableCell>
                                            <TableCell className="capitalize">{asset.category}</TableCell>
                                            <TableCell>{asset.acquisitionDate.toDate().toLocaleDateString()}</TableCell>
                                            <TableCell>{formatCurrency(asset.acquisitionCost)}</TableCell>
                                            <TableCell>
                                                <Badge variant={asset.status === 'activo' ? 'default' : 'secondary'}>
                                                    {asset.status}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {asset.status === 'activo' && isAdmin && (
                                                    <Button variant="outline" size="sm" onClick={() => setAssetToSell(asset)}>Vender</Button>
                                                )}
                                                {asset.status === 'vendido' && (
                                                     <span className="text-xs text-muted-foreground">Vendido por {formatCurrency(asset.saleAmount || 0)}</span>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-24 text-center">
                                            No hay activos registrados para este negocio.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            {isAdmin && (
                <AddAssetDialog
                    business={business}
                    open={isAddAssetOpen}
                    onOpenChange={setAddAssetOpen}
                />
            )}
            {assetToSell && isAdmin && accounts && (
                 <SellAssetDialog
                    asset={assetToSell}
                    accounts={accounts}
                    open={!!assetToSell}
                    onOpenChange={(isOpen) => !isOpen && setAssetToSell(null)}
                />
            )}
        </>
    );
}
