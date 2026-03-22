'use client';

import { useState, useMemo } from 'react';
import { useCollection, useUser, useFirebase } from '@/firebase';
import type { Category } from '@/lib/types';
import { collection, query } from 'firebase/firestore';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
    Loader2, 
    PlusCircle, 
    Edit, 
    Trash2,
    Tag,
    Landmark,
    PiggyBank,
    DollarSign,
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
    Building,
    Fuel,
    HelpCircle,
    type LucideIcon
} from 'lucide-react';
import { AddCategoryDialog } from './add-category-dialog';
import { EditCategoryDialog } from './edit-category-dialog';
import { DeleteCategoryDialog } from './delete-category-dialog';

const iconMap: Record<string, LucideIcon> = {
    Landmark, PiggyBank, DollarSign, Wallet, CreditCard, Bitcoin, Briefcase,
    CircleDollarSign, Store, Factory, Truck, Wrench, UtensilsCrossed, Laptop,
    HeartPulse, Building, Fuel, HelpCircle, Tag
};


export function ManageCategories() {
    const { isAdmin } = useUser();
    const { firestore } = useFirebase();
    const [isAddOpen, setAddOpen] = useState(false);
    const [editCategory, setEditCategory] = useState<Category | null>(null);
    const [deleteCategory, setDeleteCategory] = useState<Category | null>(null);

    const categoriesQuery = useMemo(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'categories'));
    }, [firestore]);

    const { data: categories, isLoading } = useCollection<Category>(categoriesQuery);

    if (!isAdmin) return null;

    return (
        <>
            <Card>
                <CardHeader>
                    <CardTitle>Categorías de Transacciones</CardTitle>
                    <CardDescription>
                        Añade, edita o elimina las categorías para clasificar los movimientos.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex justify-center items-center h-24">
                            <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {categories?.map((cat) => {
                                const Icon = iconMap[cat.icon as keyof typeof iconMap] || Tag;
                                return (
                                <div key={cat.id} className="flex items-center justify-between rounded-md border p-3">
                                    <div className="flex items-center gap-3">
                                        <Icon className="h-5 w-5 text-muted-foreground" />
                                        <span className="font-medium">{cat.name}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditCategory(cat)}>
                                            <Edit className="h-4 w-4" />
                                        </Button>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive" onClick={() => setDeleteCategory(cat)}>
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            )})}
                             {categories?.length === 0 && (
                                <p className="text-sm text-muted-foreground text-center py-4">No hay categorías. ¡Añade la primera!</p>
                            )}
                        </div>
                    )}
                    <Button className="mt-4 w-full" variant="outline" onClick={() => setAddOpen(true)}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Añadir Categoría
                    </Button>
                </CardContent>
            </Card>

            <AddCategoryDialog open={isAddOpen} onOpenChange={setAddOpen} />

            {editCategory && (
                <EditCategoryDialog 
                    category={editCategory}
                    open={!!editCategory}
                    onOpenChange={(isOpen) => !isOpen && setEditCategory(null)}
                />
            )}

            {deleteCategory && (
                 <DeleteCategoryDialog
                    category={deleteCategory}
                    open={!!deleteCategory}
                    onOpenChange={(isOpen) => !isOpen && setDeleteCategory(null)}
                />
            )}
        </>
    );
}
