'use client';

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { 
    Landmark, PiggyBank, DollarSign, Wallet, CreditCard, Bitcoin, Briefcase,
    CircleDollarSign, Store, Factory, Truck, Wrench, UtensilsCrossed, Laptop,
    HeartPulse, Building, Fuel, HelpCircle, type LucideIcon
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
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useFirebase } from '@/firebase/provider';
import { useUser } from '@/firebase/auth/use-user';
import { collection, doc, serverTimestamp, addDoc, updateDoc } from 'firebase/firestore';
import { Loader2 } from 'lucide-react';
import { iconList, colorPalette } from '@/lib/options';
import { cn } from '@/lib/utils';
import type { Business } from '@/lib/types';

const businessSchema = z.object({
  name: z.string().min(1, 'El nombre del negocio es obligatorio.'),
  type: z.string().min(1, 'El tipo de negocio es obligatorio.'),
  description: z.string().optional(),
  icon: z.string().min(1, 'Debes seleccionar un ícono.'),
  color: z.string().min(1, 'Debes seleccionar un color.'),
});

type BusinessFormValues = z.infer<typeof businessSchema>;

interface BusinessFormProps {
  business?: Business;
  onSuccess: (businessName: string) => void;
  onCancel: () => void;
}

const iconMap: Record<string, LucideIcon> = {
    Landmark, PiggyBank, DollarSign, Wallet, CreditCard, Bitcoin, Briefcase,
    CircleDollarSign, Store, Factory, Truck, Wrench, UtensilsCrossed, Laptop,
    HeartPulse, Building, Fuel, HelpCircle
};

export function BusinessForm({ business, onSuccess, onCancel }: BusinessFormProps) {
  const { toast } = useToast();
  const { user } = useUser();
  const { firestore } = useFirebase();
  const isEditMode = !!business;

  const form = useForm<BusinessFormValues>({
    resolver: zodResolver(businessSchema),
    defaultValues: business ? {
        name: business.name,
        type: business.type,
        description: business.description || '',
        icon: business.icon,
        color: business.color,
    } : {
      name: '',
      type: '',
      description: '',
      icon: 'Briefcase',
      color: '#66BB6A',
    },
  });

  const { isSubmitting } = form.formState;

  const onSubmit = async (data: BusinessFormValues) => {
    if (!user || !firestore) {
      toast({ variant: 'destructive', title: 'Error', description: 'Debes iniciar sesión.' });
      return;
    }

    try {
      if (isEditMode && business.id) {
        const docRef = doc(firestore, `businesses`, business.id);
        await updateDoc(docRef, data as any);
      } else {
        const collectionRef = collection(firestore, `businesses`);
        const businessData = {
          ...data,
          userId: user.uid,
          status: 'active' as const,
          createdAt: serverTimestamp(),
        };
        await addDoc(collectionRef, businessData);
      }
      onSuccess(data.name);
    } catch (error: any) {
      console.error("Error saving business: ", error);
      toast({
        variant: "destructive",
        title: "Error al guardar negocio",
        description: error.message || "No se pudo guardar el negocio.",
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
              <FormLabel>Nombre del Negocio</FormLabel>
              <FormControl>
                <Input placeholder="Ej. Cafetería El Buen Sabor" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tipo de Negocio</FormLabel>
              <FormControl>
                <Input placeholder="Ej. Restaurante, Tienda, Servicios" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Descripción (Opcional)</FormLabel>
              <FormControl>
                <Textarea placeholder="Describe brevemente tu negocio." {...field} />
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
                <div className="grid grid-cols-8 gap-2">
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
        
        <div>
            <Label className="mb-2 block">Color</Label>
            <Controller
                name="color"
                control={form.control}
                render={({ field }) => (
                    <div className="grid grid-cols-9 gap-2">
                        {colorPalette.map((color) => (
                            <button
                                type="button"
                                key={color}
                                onClick={() => field.onChange(color)}
                                className="h-8 w-8 rounded-full border-2"
                                style={{ 
                                    background: color,
                                    borderColor: field.value === color ? 'hsl(var(--primary))' : 'transparent'
                                }}
                            />
                        ))}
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
            {isEditMode ? 'Guardar Cambios' : 'Agregar Negocio'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
