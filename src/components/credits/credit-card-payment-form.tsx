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
import { collection, runTransaction, doc, Timestamp, writeBatch } from 'firebase/firestore';
import { Loader2 } from 'lucide-react';
import type { Account, Transaction } from '@/lib/types';
import { DateInput } from '@/components/ui/date-input';
import { format } from 'date-fns';
import { formatCurrency } from '@/lib/utils';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';

const paymentSchema = z.object({
  fromAccountId: z.string().min(1, 'Debes seleccionar la cuenta de origen.'),
  toCreditId: z.string().min(1, 'Debes seleccionar la tarjeta a pagar.'),
  amount: z.coerce.number().positive('El monto debe ser mayor a cero.'),
  date: z.string().min(1, 'La fecha es obligatoria.'),
  paymentType: z.enum(['abono', 'total'], { required_error: 'Debes seleccionar el tipo de pago.' }),
});

type PaymentFormValues = z.infer<typeof paymentSchema>;

interface CreditCardPaymentFormProps {
  credits: Account[];
  accounts: Account[];
  transactions: Transaction[] | null;
  onSuccess: (folio: string) => void;
  onCancel: () => void;
}

export function CreditCardPaymentForm({ credits, accounts, transactions, onSuccess, onCancel }: CreditCardPaymentFormProps) {
  const { toast } = useToast();
  const { user } = useUser();
  const { firestore } = useFirebase();
  
  const form = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      amount: 0,
      date: format(new Date(), 'yyyy-MM-dd'),
      paymentType: 'abono',
    },
  });

  const { isSubmitting } = form.formState;

  const onSubmit = async (data: PaymentFormValues) => {
    if (!user) {
      toast({ variant: 'destructive', title: 'Error', description: 'Debes iniciar sesión.' });
      return;
    }

    const folio = `PAY-${new Date().toISOString().slice(0,10).replace(/-/g,'')}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    
    try {
        await runTransaction(firestore, async (transaction) => {
            const amount = data.amount;

            // 1. Get refs and current balances
            const fromAccountRef = doc(firestore, 'accounts', data.fromAccountId);
            const toCreditRef = doc(firestore, 'accounts', data.toCreditId);

            const fromAccountDoc = await transaction.get(fromAccountRef);
            const toCreditDoc = await transaction.get(toCreditRef);

            if (!fromAccountDoc.exists()) throw new Error("La cuenta de origen no existe.");
            if (!toCreditDoc.exists()) throw new Error("La tarjeta de crédito no existe.");

            const fromAccountData = fromAccountDoc.data() as Account;
            const toCreditData = toCreditDoc.data() as Account;

            // 2. Calculate new balances
            const newFromAccountBalance = fromAccountData.balance - amount;
            // Paying credit reduces debt, so we add to the (usually negative) balance
            const newToCreditBalance = toCreditData.balance + amount; 

            // 3. Create two transaction records in the root collection
            const transactionCollectionRef = collection(firestore, 'transactions');
            const expenseTransactionRef = doc(transactionCollectionRef);
            const incomeTransactionRef = doc(transactionCollectionRef);
            
            const commonData = {
                folio,
                userId: user.uid, // The user performing the action
                monto: amount,
                fecha: Timestamp.fromDate(new Date(data.date + "T00:00:00")),
                fuenteTipo: 'personal' as const,
                facturado: false,
                recurrente: false,
                createdAt: Timestamp.now(),
            };

            // Record 1: Gasto from Account
            transaction.set(expenseTransactionRef, {
                ...commonData,
                id: expenseTransactionRef.id,
                tipoMovimiento: 'gasto',
                tipoOrigenDestino: 'cuenta',
                cuentaId: data.fromAccountId,
                descripcion: `Pago a T.C. ${toCreditData.name}`,
                emisorReceptor: toCreditData.bank || 'N/A',
                categoriaNombre: 'Pagos de Tarjetas',
                saldoAnterior: fromAccountData.balance,
                saldoPosterior: newFromAccountBalance,
            });
            
            // Record 2: Ingreso to Credit Account
            transaction.set(incomeTransactionRef, {
                ...commonData,
                id: incomeTransactionRef.id,
                tipoMovimiento: 'ingreso',
                tipoOrigenDestino: 'cuenta', // It's still a type of account
                cuentaId: data.toCreditId,
                descripcion: `Pago desde Cta. ${fromAccountData.name}`,
                emisorReceptor: 'Pago Propio',
                categoriaNombre: 'Pagos Recibidos',
                saldoAnterior: toCreditData.balance,
                saldoPosterior: newToCreditBalance,
            });

            // 4. Update balances in their respective documents
            transaction.update(fromAccountRef, { balance: newFromAccountBalance });
            
            const creditUpdateData: { balance: number; lastPaymentDate?: Timestamp } = {
                balance: newToCreditBalance
            };

            if (data.paymentType === 'total') {
                creditUpdateData.lastPaymentDate = Timestamp.fromDate(new Date(data.date));
            }
            transaction.update(toCreditRef, creditUpdateData);
        });

        let msiUpdatedCount = 0;
        if (data.paymentType === 'total' && transactions) {
            const batch = writeBatch(firestore);
            const msiPurchasesToUpdate = transactions.filter(t => 
                t.cuentaId === data.toCreditId &&
                t.paymentMethod === 'meses' &&
                (t.paidInstallments || 0) < (t.installments || 1)
            );

            if (msiPurchasesToUpdate.length > 0) {
                msiUpdatedCount = msiPurchasesToUpdate.length;
                msiPurchasesToUpdate.forEach(purchase => {
                    const purchaseRef = doc(firestore, 'transactions', purchase.id);
                    const newPaidInstallments = (purchase.paidInstallments || 0) + 1;
                    batch.update(purchaseRef, { paidInstallments: newPaidInstallments });
                });

                await batch.commit();
            }
        }
        
        onSuccess(folio);

        if (msiUpdatedCount > 0) {
            toast({
                title: "Compras a Meses Actualizadas",
                description: `Se abonó un pago a ${msiUpdatedCount} compra(s) a meses.`,
            });
        }

    } catch (error: any) {
        console.error("Payment transaction failed: ", error);
        toast({
            variant: "destructive",
            title: "Error en el Pago",
            description: error.message || "No se pudo registrar el pago.",
        });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="fromAccountId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Pagar desde</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl><SelectTrigger><SelectValue placeholder="Selecciona una cuenta" /></SelectTrigger></FormControl>
                <SelectContent>{accounts.map(acc => <SelectItem key={acc.id} value={acc.id}>{acc.name} ({formatCurrency(acc.balance)})</SelectItem>)}</SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="toCreditId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Pagar a la Tarjeta</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl><SelectTrigger><SelectValue placeholder="Selecciona una tarjeta" /></SelectTrigger></FormControl>
                <SelectContent>{credits.map(c => <SelectItem key={c.id} value={c.id}>{c.name} ({formatCurrency(c.balance)})</SelectItem>)}</SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="amount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Monto a Pagar</FormLabel>
                <FormControl>
                  <Input type="number" step="0.01" placeholder="0.00" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="date"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>Fecha del Pago</FormLabel>
                <FormControl>
                   <DateInput value={field.value} onChange={field.onChange} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        
        <FormField
          control={form.control}
          name="paymentType"
          render={({ field }) => (
            <FormItem className="space-y-3">
              <FormLabel>Tipo de Pago</FormLabel>
              <FormControl>
                <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex space-x-4">
                  <FormItem className="flex items-center space-x-2">
                    <FormControl><RadioGroupItem value="abono" /></FormControl>
                    <FormLabel className="font-normal">Abono a la deuda</FormLabel>
                  </FormItem>
                  <FormItem className="flex items-center space-x-2">
                    <FormControl><RadioGroupItem value="total" /></FormControl>
                    <FormLabel className="font-normal">Pago total del mes</FormLabel>
                  </FormItem>
                </RadioGroup>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="ghost" onClick={onCancel} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Confirmar Pago
          </Button>
        </div>
      </form>
    </Form>
  );
}
