'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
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
import { DateInput } from '@/components/ui/date-input';
import { useToast } from '@/hooks/use-toast';
import { useFirebase } from '@/firebase/provider';
import { useUser } from '@/firebase/auth/use-user';
import { runTransaction, doc, collection, serverTimestamp, Timestamp } from 'firebase/firestore';
import { Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import type { FixedAsset, Account } from '@/lib/types';

interface SellAssetDialogProps {
  asset: FixedAsset;
  accounts: Account[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SellAssetDialog({ asset, accounts, open, onOpenChange }: SellAssetDialogProps) {
  const { toast } = useToast();
  const { user } = useUser();
  const { firestore } = useFirebase();

  const sellAssetSchema = z.object({
    saleAmount: z.coerce.number().min(0, 'El monto de venta no puede ser negativo.'),
    saleDate: z.string().min(1, 'La fecha de venta es obligatoria.'),
    depositAccountId: z.string().min(1, 'Debes seleccionar una cuenta para depositar.'),
  }).refine(data => new Date(data.saleDate) >= asset.acquisitionDate.toDate(), {
    message: 'La fecha de venta no puede ser anterior a la de adquisición.',
    path: ['saleDate'],
  });

  type SellAssetFormValues = z.infer<typeof sellAssetSchema>;

  const form = useForm<SellAssetFormValues>({
    resolver: zodResolver(sellAssetSchema),
    defaultValues: {
      saleAmount: 0,
      saleDate: format(new Date(), 'yyyy-MM-dd'),
    },
  });

  const { isSubmitting } = form.formState;

  const onSubmit = async (data: SellAssetFormValues) => {
    if (!user) {
      toast({ variant: 'destructive', title: 'Error', description: 'Debes iniciar sesión.' });
      return;
    }

    try {
      await runTransaction(firestore, async (transaction) => {
        const assetRef = doc(firestore, 'fixedAssets', asset.id);
        const accountRef = doc(firestore, 'accounts', data.depositAccountId);
        
        // --- READS FIRST ---
        const assetDoc = await transaction.get(assetRef);
        const accountDoc = await transaction.get(accountRef);

        if (!assetDoc.exists()) throw new Error('El activo que intentas vender ya no existe.');
        if (assetDoc.data()?.status === 'vendido') throw new Error('Este activo ya ha sido vendido.');
        if (!accountDoc.exists()) throw new Error('La cuenta de depósito seleccionada no existe.');

        const currentAccountBalance = accountDoc.data().balance;
        const newAccountBalance = currentAccountBalance + data.saleAmount;

        // --- WRITES ---

        // 1. Update Asset Status
        transaction.update(assetRef, {
          status: 'vendido',
          saleAmount: data.saleAmount,
          saleDate: Timestamp.fromDate(new Date(data.saleDate)),
        });

        // 2. Update Account Balance
        transaction.update(accountRef, { balance: newAccountBalance });

        // 3. Create an extraordinary income transaction
        const incomeTransactionRef = doc(collection(firestore, 'transactions'));
        const folio = `AST-SELL-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

        transaction.set(incomeTransactionRef, {
          id: incomeTransactionRef.id,
          folio,
          userId: user.uid,
          tipoMovimiento: 'ingreso',
          fuenteTipo: 'negocio',
          negocioId: asset.businessId,
          negocioNombre: asset.businessName,
          tipoOrigenDestino: 'cuenta',
          cuentaId: data.depositAccountId,
          descripcion: `Venta de activo: ${asset.name}`,
          emisorReceptor: 'Venta de Activo',
          categoriaId: 'SYSTEM_ASSET_SALE', // Special category
          categoriaNombre: 'Venta de Activos',
          monto: data.saleAmount,
          fecha: Timestamp.fromDate(new Date(data.saleDate)),
          facturado: false,
          recurrente: false,
          saldoAnterior: currentAccountBalance,
          saldoPosterior: newAccountBalance,
          createdAt: serverTimestamp(),
        });
      });

      toast({
        title: 'Activo Vendido',
        description: `La venta de "${asset.name}" se ha registrado y se ha generado un ingreso.`,
      });
      onOpenChange(false);

    } catch (error: any) {
      console.error("Error selling asset:", error);
      toast({
        variant: "destructive",
        title: "Error al vender el activo",
        description: error.message || "No se pudo completar la operación.",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Vender Activo Fijo</DialogTitle>
          <DialogDescription>
            Registra la venta del activo "{asset.name}". Esto actualizará su estado y generará un ingreso extraordinario.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="saleAmount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Monto de Venta</FormLabel>
                  <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="saleDate"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Fecha de Venta</FormLabel>
                  <FormControl><DateInput value={field.value} onChange={field.onChange} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="depositAccountId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Depositar Ingreso en la Cuenta</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Selecciona una cuenta..." /></SelectTrigger></FormControl>
                    <SelectContent>
                      {accounts.filter(a => a.type !== 'deuda').map(acc => (
                        <SelectItem key={acc.id} value={acc.id}>{acc.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className="pt-4">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Confirmar Venta
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
