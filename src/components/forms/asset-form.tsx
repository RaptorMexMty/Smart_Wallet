'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useFirebase } from '@/firebase/provider';
import { useUser } from '@/firebase/auth/use-user';
import { collection, serverTimestamp, addDoc } from 'firebase/firestore';
import { Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import type { Business } from '@/lib/types';
import { DateInput } from '@/components/ui/date-input';

const assetSchema = z.object({
  name: z.string().min(1, 'El nombre del activo es obligatorio.'),
  category: z.enum(['vehiculo', 'maquinaria', 'herramienta', 'mobiliario', 'equipo', 'otro']),
  acquisitionDate: z.string().min(1, 'La fecha de adquisición es obligatoria.'),
  acquisitionCost: z.coerce.number().positive('El costo debe ser un número positivo.'),
});

type AssetFormValues = z.infer<typeof assetSchema>;

interface AssetFormProps {
  business: Business;
  onSuccess: (assetName: string) => void;
  onCancel: () => void;
}

export function AssetForm({ business, onSuccess, onCancel }: AssetFormProps) {
  const { toast } = useToast();
  const { user } = useUser();
  const { firestore } = useFirebase();

  const form = useForm<AssetFormValues>({
    resolver: zodResolver(assetSchema),
    defaultValues: {
      name: '',
      category: 'otro',
      acquisitionDate: format(new Date(), 'yyyy-MM-dd'),
      acquisitionCost: 0,
    },
  });

  const { isSubmitting } = form.formState;

  const onSubmit = async (data: AssetFormValues) => {
    if (!user || !firestore) {
      toast({ variant: 'destructive', title: 'Error', description: 'Debes iniciar sesión.' });
      return;
    }

    try {
      const collectionRef = collection(firestore, 'fixedAssets');
      const assetData = {
        ...data,
        businessId: business.id,
        businessName: business.name,
        acquisitionDate: new Date(data.acquisitionDate),
        status: 'activo' as const,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
      };
      await addDoc(collectionRef, assetData);
      onSuccess(data.name);
    } catch (error: any) {
      console.error("Error saving asset: ", error);
      toast({
        variant: "destructive",
        title: "Error al guardar el activo",
        description: error.message || "No se pudo registrar el activo.",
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
              <FormLabel>Nombre del Activo</FormLabel>
              <FormControl>
                <Input placeholder="Ej. Laptop MacBook Pro" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="category"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Categoría</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>
                  <SelectItem value="maquinaria">Maquinaria</SelectItem>
                  <SelectItem value="vehiculo">Vehículo</SelectItem>
                  <SelectItem value="herramienta">Herramienta</SelectItem>
                  <SelectItem value="mobiliario">Mobiliario</SelectItem>
                  <SelectItem value="equipo">Equipo de Cómputo</SelectItem>
                  <SelectItem value="otro">Otro</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="acquisitionCost"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Costo de Adquisición</FormLabel>
                <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="acquisitionDate"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>Fecha de Adquisición</FormLabel>
                <FormControl><DateInput value={field.value} onChange={field.onChange} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="ghost" onClick={onCancel} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Registrar Activo
          </Button>
        </div>
      </form>
    </Form>
  );
}
