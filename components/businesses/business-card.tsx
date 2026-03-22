
'use client';

import { useState, useMemo } from 'react';
import type { Business, Transaction, FixedAsset } from '@/lib/types';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ArrowUpRight, MoreVertical, TrendingUp, TrendingDown, DollarSign, Building } from 'lucide-react';
import { isColorDark, cn, formatCurrency } from '@/lib/utils';
import * as Icons from 'lucide-react';
import { EditBusinessDialog } from './edit-business-dialog';
import { DeleteBusinessDialog } from './delete-business-dialog';
import { PrivacyWrapper } from '../privacy-wrapper';
import { useCollection } from '@/firebase';


interface BusinessCardProps {
    business: Business;
    transactions: Transaction[];
}

export function BusinessCard({ business, transactions }: BusinessCardProps) {
    const [isEditDialogOpen, setEditDialogOpen] = useState(false);
    const [isDeleteDialogOpen, setDeleteDialogOpen] = useState(false);
    
    const { data: assets, isLoading: assetsLoading } = useCollection<FixedAsset>('fixedAssets', [
        { fieldPath: 'businessId', opStr: '==', value: business.id }
    ]);
    
    const statusVariant = business.status === 'active' ? 'default' : 'secondary';
    const isDark = isColorDark(business.color);
    const Icon = Icons[business.icon] || Icons.HelpCircle;

    const summary = useMemo(() => {
        const income = transactions.filter(t => t.tipoMovimiento === 'ingreso').reduce((sum, t) => sum + t.monto, 0);
        const expense = transactions.filter(t => t.tipoMovimiento === 'gasto').reduce((sum, t) => sum + t.monto, 0);
        const net = income - expense;
        const assetInvestment = assets?.filter(a => a.status === 'activo').reduce((sum, a) => sum + a.acquisitionCost, 0) || 0;
        return { income, expense, net, assetInvestment };
    }, [transactions, assets]);

    const cardStyle = {
        background: business.color,
        color: isDark ? 'white' : 'inherit',
    };

    return (
        <>
            <Card className="flex flex-col" style={cardStyle}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <div className="p-3 rounded-md bg-white/20">
                        <Icon className={cn("size-6", isDark ? "text-white" : "text-primary-foreground")} />
                    </div>
                    <div className="flex items-center gap-2">
                        <Badge variant={statusVariant} className={cn(isDark ? 'bg-white/90 text-black' : '')}>
                            {business.status === 'active' ? 'Activo' : 'Inactivo'}
                        </Badge>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className={cn("size-8 focus-visible:ring-offset-0 focus-visible:ring-2 focus-visible:ring-white/50", isDark ? "hover:bg-white/20 text-white" : "")}>
                                <MoreVertical className="size-4" />
                            </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                                <DropdownMenuItem onSelect={() => setEditDialogOpen(true)}>Editar</DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => setDeleteDialogOpen(true)} className="text-red-500 focus:text-red-500">Eliminar</DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </CardHeader>
                <CardContent className="flex-grow">
                    <CardTitle className="text-lg font-bold">{business.name}</CardTitle>
                    <CardDescription className={cn('line-clamp-2 text-xs', isDark ? 'text-gray-300' : '')}>
                        {business.type}
                    </CardDescription>
                     <div className="mt-4 space-y-2 text-sm">
                        <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1 text-green-400 font-medium"><TrendingUp className="size-4" /> Ingresos</span>
                            <span className="font-semibold text-green-400"><PrivacyWrapper>{formatCurrency(summary.income)}</PrivacyWrapper></span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1 text-red-400 font-medium"><TrendingDown className="size-4" /> Gastos</span>
                            <span className="font-semibold text-red-400"><PrivacyWrapper>{formatCurrency(summary.expense)}</PrivacyWrapper></span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1 font-medium"><Building className="size-4" /> Inversión Activos</span>
                            <span className="font-semibold"><PrivacyWrapper>{formatCurrency(summary.assetInvestment)}</PrivacyWrapper></span>
                        </div>
                         <div className="flex items-center justify-between pt-1 border-t border-white/20">
                            <span className="flex items-center gap-1 font-bold"><DollarSign className="size-4" /> Beneficio Neto</span>
                            <span className="font-bold text-base"><PrivacyWrapper>{formatCurrency(summary.net)}</PrivacyWrapper></span>
                        </div>
                    </div>
                </CardContent>
                <CardFooter>
                     <div className="text-xs opacity-80">
                        {business.createdAt ? <p>Registrado: {business.createdAt.toDate().toLocaleDateString()}</p> : ''}
                    </div>
                </CardFooter>
            </Card>

            <EditBusinessDialog 
                business={business}
                open={isEditDialogOpen}
                onOpenChange={setEditDialogOpen}
            />
            <DeleteBusinessDialog
                business={business}
                open={isDeleteDialogOpen}
                onOpenChange={setDeleteDialogOpen}
            />
        </>
    )
}

    

    