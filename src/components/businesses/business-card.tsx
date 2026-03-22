'use client';

import { useState, useMemo } from 'react';
import type { Business, Transaction, FixedAsset } from '@/lib/types';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { 
    MoreVertical, 
    TrendingUp, 
    TrendingDown, 
    DollarSign, 
    Building, 
    Share2, 
    HelpCircle,
    Landmark,
    PiggyBank,
    Wallet,
    CreditCard,
    Bitcoin,
    Briefcase,
    CircleDollarSign,
    Store,
    Factory,
    Truck,
    Wrench,
    UtensilsCrossed,
    Laptop,
    HeartPulse,
    Fuel,
    type LucideIcon
} from 'lucide-react';
import { isColorDark, cn, formatCurrency } from '@/lib/utils';
import { EditBusinessDialog } from './edit-business-dialog';
import { DeleteBusinessDialog } from './delete-business-dialog';
import { PrivacyWrapper } from '../privacy-wrapper';
import Link from 'next/link';
import { useUser } from '@/firebase/auth/use-user';
import { ShareBusinessDialog } from './share-business-dialog';
import { query, collection, where } from 'firebase/firestore';

const iconMap: Record<string, LucideIcon> = {
    Landmark, PiggyBank, DollarSign, Wallet, CreditCard, Bitcoin, Briefcase,
    CircleDollarSign, Store, Factory, Truck, Wrench, UtensilsCrossed, Laptop,
    HeartPulse, Building, Fuel, HelpCircle
};

interface BusinessCardProps {
    business: Business;
    transactions: Transaction[];
    assets: FixedAsset[];
}

export function BusinessCard({ business, transactions, assets }: BusinessCardProps) {
    const { user, isAdmin } = useUser();
    const [isEditDialogOpen, setEditDialogOpen] = useState(false);
    const [isDeleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [isShareDialogOpen, setShareDialogOpen] = useState(false);

    const isOwner = user?.uid === business.userId;
    const canManage = isOwner || isAdmin;
    
    const statusVariant = business.status === 'active' ? 'default' : 'secondary';
    const isDark = isColorDark(business.color);
    const Icon = iconMap[business.icon as keyof typeof iconMap] || HelpCircle;

    const summary = useMemo(() => {
        const income = transactions.reduce((sum, t) => t.tipoMovimiento === 'ingreso' ? sum + t.monto : sum, 0);
        const expense = transactions.reduce((sum, t) => t.tipoMovimiento === 'gasto' ? sum + t.monto : sum, 0);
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
            <Link href={`/businesses/${business.id}`} className="flex flex-col h-full">
                <Card className="flex flex-col flex-grow" style={cardStyle}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <div className="p-3 rounded-md bg-white/20">
                            <Icon className={cn("size-6", isDark ? "text-white" : "text-primary-foreground")} />
                        </div>
                        <div className="flex items-center gap-2">
                            <Badge variant={statusVariant} className={cn(isDark ? 'bg-white/90 text-black' : '')}>
                                {business.status === 'active' ? 'Activo' : 'Inactivo'}
                            </Badge>
                             {canManage && (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className={cn("size-8 focus-visible:ring-offset-0 focus-visible:ring-2 focus-visible:ring-white/50", isDark ? "hover:bg-white/20 text-white" : "")} onClick={(e) => e.preventDefault()}>
                                        <MoreVertical className="size-4" />
                                    </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent>
                                        <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setEditDialogOpen(true); }}>Editar</DropdownMenuItem>
                                        <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setShareDialogOpen(true); }}>
                                            <Share2 className="mr-2 h-4 w-4" />
                                            Compartir
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setDeleteDialogOpen(true); }} className="text-red-500 focus:text-red-500">Eliminar</DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                             )}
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
            </Link>

            {canManage && (
                <>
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
                    <ShareBusinessDialog
                        business={business}
                        open={isShareDialogOpen}
                        onOpenChange={setShareDialogOpen}
                    />
                </>
            )}
        </>
    )
}
