'use client';

import { useState, useMemo, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useFirebase } from '@/firebase/provider';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useDoc } from '@/firebase/firestore/use-doc';
import { collection, query, where, doc, updateDoc, writeBatch, serverTimestamp, setDoc } from 'firebase/firestore';
import type { DailyCut, Business, UserBusinessPreferences } from '@/lib/types';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Loader2, CheckCircle2, XCircle, AlertCircle, ListFilter } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { DateInput } from '../ui/date-input';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuCheckboxItem } from '@/components/ui/dropdown-menu';


const statusConfig = {
    pending: { label: 'Pendiente', icon: XCircle, color: 'text-red-500 bg-red-100/50 dark:bg-red-900/20' },
    completed: { label: 'Completado', icon: AlertCircle, color: 'text-yellow-500 bg-yellow-100/50 dark:bg-yellow-900/20' },
    verified: { label: 'Verificado', icon: CheckCircle2, color: 'text-green-500 bg-green-100/50 dark:bg-green-900/20' },
};


interface BusinessDailyCutStatusProps {
    businesses: Business[];
}

export function BusinessDailyCutStatus({ businesses }: BusinessDailyCutStatusProps) {
    const { user } = useUser();
    const { firestore } = useFirebase();
    const { toast } = useToast();
    const [selectedDate, setSelectedDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
    const [updatingId, setUpdatingId] = useState<string | null>(null);

    // Fetch user preferences for visible businesses
    const preferencesRef = useMemo(() => {
        if (!user) return null;
        return doc(firestore, 'userBusinessPreferences', user.uid);
    }, [user, firestore]);
    const { data: preferences, isLoading: isLoadingPreferences } = useDoc<UserBusinessPreferences>(preferencesRef);

    const dailyCutsQuery = useMemo(() => {
        if (!user?.uid || !firestore) return null;
        return query(
            collection(firestore, 'dailyCuts'),
            where('userId', '==', user.uid),
            where('date', '==', selectedDate)
        );
    }, [user?.uid, firestore, selectedDate]);

    const { data: dailyCuts, isLoading: isLoadingCuts } = useCollection<DailyCut>(dailyCutsQuery);
    
    const isLoading = isLoadingCuts || isLoadingPreferences;

    // Determine which businesses are visible based on user preference
    const visibleBusinessNames = useMemo(() => {
        if (preferences === undefined || preferences === null || !preferences.visibleDailyCutBusinesses) {
            return new Set(businesses.map(b => b.name));
        }
        return new Set(preferences.visibleDailyCutBusinesses);
    }, [preferences, businesses]);

    // Automatically create missing dailyCut documents for all businesses for the selected date
    useEffect(() => {
        if (!user || !firestore || businesses.length === 0 || isLoadingCuts || dailyCuts === null) return;
        
        const cutsMap = new Map(dailyCuts.map(cut => [cut.businessName, cut]));
        const businessesWithoutCut = businesses.filter(b => !cutsMap.has(b.name));
        
        if (businessesWithoutCut.length > 0) {
            const batch = writeBatch(firestore);
            businessesWithoutCut.forEach(business => {
                const newCutRef = doc(collection(firestore, 'dailyCuts'));
                batch.set(newCutRef, {
                    userId: user.uid,
                    businessName: business.name,
                    date: selectedDate,
                    status: 'pending',
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                });
            });
            batch.commit().catch(e => console.error("Error creating missing daily cuts", e));
        }

    }, [dailyCuts, businesses, selectedDate, user, firestore, isLoadingCuts]);
    
    
    const handleStatusChange = async (cutId: string, newStatus: DailyCut['status']) => {
        setUpdatingId(cutId);
        try {
            const cutRef = doc(firestore, 'dailyCuts', cutId);
            await updateDoc(cutRef, {
                status: newStatus,
                updatedAt: serverTimestamp()
            });
            toast({ title: 'Estado Actualizado', description: `El estado del corte ha sido cambiado a ${newStatus}.` });
        } catch (error) {
            console.error(error);
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo actualizar el estado del corte.' });
        } finally {
            setUpdatingId(null);
        }
    }
    
    // Function to update visibility preferences in Firestore
    const handleVisibilityChange = async (businessName: string, isVisible: boolean) => {
        if (!user) return;
        const currentVisible = Array.from(visibleBusinessNames);
        const newVisibleBusinesses = isVisible
            ? [...currentVisible, businessName]
            : currentVisible.filter(name => name !== businessName);

        const prefRef = doc(firestore, 'userBusinessPreferences', user.uid);
        try {
            await setDoc(prefRef, {
                userId: user.uid,
                visibleDailyCutBusinesses: newVisibleBusinesses,
                updatedAt: serverTimestamp()
            }, { merge: true });
        } catch (error) {
            console.error("Failed to update business visibility preferences:", error);
            toast({
                variant: "destructive",
                title: "Error al guardar preferencia",
                description: "No se pudo actualizar la visibilidad del negocio."
            });
        }
    };

    const cutsForDate = useMemo(() => {
        return businesses
            .filter(business => visibleBusinessNames.has(business.name))
            .map(business => {
                const cut = dailyCuts?.find(c => c.businessName === business.name);
                return {
                    businessName: business.name,
                    cut: cut || null
                }
            });
    }, [businesses, dailyCuts, visibleBusinessNames]);

    const visibilitySelector = (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-9 gap-1">
                    <ListFilter className="h-3.5 w-3.5" />
                    <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                        Filtrar Negocios
                    </span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuLabel>Negocios Visibles</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {businesses.map(business => (
                    <DropdownMenuCheckboxItem
                        key={business.id}
                        checked={visibleBusinessNames.has(business.name)}
                        onCheckedChange={(checked) => handleVisibilityChange(business.name, checked as boolean)}
                    >
                        {business.name}
                    </DropdownMenuCheckboxItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                    <div>
                        <CardTitle>Estado de Cortes Diarios</CardTitle>
                        <CardDescription>Verifica y gestiona el estado de los cortes de cada negocio.</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                        {visibilitySelector}
                        <DateInput
                            value={selectedDate}
                            onChange={setSelectedDate}
                        />
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <div className="flex justify-center items-center h-24">
                        <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    </div>
                ) : (
                    <div className="space-y-3">
                        {cutsForDate.length > 0 ? cutsForDate.map(({ businessName, cut }) => {
                            const currentStatus = cut?.status || 'pending';
                            const Icon = statusConfig[currentStatus].icon;
                            
                            return (
                                <div key={businessName} className="flex items-center justify-between p-3 rounded-lg border">
                                    <div className="flex items-center gap-4">
                                        <Badge className={cn("flex-shrink-0 h-10 w-10 p-0 items-center justify-center", statusConfig[currentStatus].color)}>
                                            <Icon className="h-5 w-5" />
                                        </Badge>
                                        <div>
                                            <p className="font-semibold">{businessName}</p>
                                            <p className="text-sm text-muted-foreground">{statusConfig[currentStatus].label}</p>
                                        </div>
                                    </div>
                                    {updatingId === cut?.id ? (
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                    ) : (
                                        <Select
                                            value={currentStatus}
                                            onValueChange={(newStatus) => handleStatusChange(cut!.id, newStatus as DailyCut['status'])}
                                            disabled={!cut || !!updatingId}
                                        >
                                            <SelectTrigger className="w-[180px]">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="pending">Pendiente</SelectItem>
                                                <SelectItem value="completed">Completado</SelectItem>
                                                <SelectItem value="verified">Verificado</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                </div>
                            )
                        }) : (
                            <p className="text-center text-sm text-muted-foreground py-4">Selecciona al menos un negocio para ver su estado.</p>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
