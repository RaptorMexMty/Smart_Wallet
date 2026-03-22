'use client';

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { 
    Landmark, PiggyBank, DollarSign, Wallet, CreditCard, Bitcoin, Briefcase,
    CircleDollarSign, Store, Factory, Truck, Wrench, UtensilsCrossed, Laptop,
    HeartPulse, Building, Fuel, HelpCircle, Tag, type LucideIcon
} from "lucide-react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useFirebase, useUser } from '@/firebase';
import { collection, doc, serverTimestamp, setDoc, getDocs, query, where, addDoc, updateDoc } from 'firebase/firestore';
import { Loader2 } from 'lucide-react';
import { iconList } from '@/lib/options';
import { cn } from '@/lib/utils';
import type { Category } from '@/lib/types';

const categorySchema = z.object({
  name: z.string().min(1, 'El nombre de la categoría es obligatorio.'),
  icon: z.string().min(1, 'Debes seleccionar un ícono.'),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

interface CategoryFormProps {
  category?: Category;
  onSuccess: (categoryName: string) => void;
  onCancel: () => void;
}

const iconMap: Record<string, LucideIcon> = {
    Landmark, PiggyBank, DollarSign, Wallet, CreditCard, Bitcoin, Briefcase,
    CircleDollarSign, Store, Factory, Truck, Wrench, UtensilsCrossed, Laptop,
    HeartPulse, Building, Fuel, HelpCircle, Tag
};


export function CategoryForm({ category, onSuccess, onCancel }: CategoryFormProps) {
  const { toast } = useToast();
  const { user } = useUser();
  const { firestore } = useFirebase();
  const isEditMode = !!category;

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: category || {
      name: '',
      icon: 'Tag',
    },
  });

  const { isSubmitting } = form.formState;

  const onSubmit = async (data: CategoryFormValues) => {
    if (!user || !firestore) {
      toast({ variant: 'destructive', title: 'Error', description: 'Debes iniciar sesión.' });
      return;
    }

    try {
      const categoriesRef = collection(firestore, 'categories');
      
      // Prevent duplicate categories on creation
      if (!isEditMode) {
        const q = query(categoriesRef, where("name", "==", data.name.trim()));
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
          form.setError("name", {
            type: "manual",
            message: "Ya existe una categoría con este nombre.",
          });
          return;
        }
      }
      
      if (isEditMode && category.id) {
        const docRef = doc(firestore, 'categories', category.id);
        await updateDoc(docRef, { ...data, updatedAt: serverTimestamp() } as any);
        toast({ title: 'Éxito', description: `Categoría "${data.name}" actualizada.` });
      } else {
        const categoryData = {
          ...data,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
        };
        await addDoc(categoriesRef, categoryData);
        toast({ title: 'Categoría Creada', description: `La categoría "${data.name}" ha sido creada.` });
      }
      onSuccess(data.name);
    } catch (error: any) {
      console.error("Error saving category: ", error);
      toast({
        variant: "destructive",
        title: "Error al guardar",
        description: error.message || "No se pudo guardar la categoría.",
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre de la Categoría</FormLabel>
              <FormControl>
                <Input placeholder="Ej. Comida, Transporte, Servicios" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div>
            <Label className="mb-2 block">Ícono</Label>
            <Controller
                name="icon"
                control={form.control}
                render={({ field }) => (
                <div className="grid grid-cols-8 gap-2 max-h-32 overflow-y-auto border p-2 rounded-md">
                    {iconList.map((iconName) => {
                        const Icon = iconMap[iconName];
                        return (
                            <button
                                type="button"
                                key={iconName}
                                onClick={() => field.onChange(iconName)}
                                className={cn(
                                    "flex items-center justify-center p-2 rounded-lg border-2",
                                    field.value === iconName
                                    ? "border-primary bg-primary/10"
                                    : "border-transparent hover:bg-muted"
                                )}
                            >
                                <Icon className="size-5 text-foreground" />
                            </button>
                        )
                    })}
                </div>
                )}
            />
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="ghost" onClick={onCancel} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEditMode ? 'Guardar Cambios' : 'Crear Categoría'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
