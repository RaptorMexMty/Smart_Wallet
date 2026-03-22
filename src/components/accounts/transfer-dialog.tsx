"use client";

import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { ArrowRightLeft, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Account } from "@/lib/types";
import { useUser } from '@/firebase/auth/use-user';
import { useFirebase } from '@/firebase/provider';
import {
  runTransaction,
  doc,
  collection,
  Timestamp,
} from "firebase/firestore";
import { format } from "date-fns";
import { DateInput } from "@/components/ui/date-input";
import { formatCurrency } from "@/lib/utils";


const transferSchema = z.object({
  fromAccountId: z.string().min(1, "Debes seleccionar una cuenta de origen."),
  toAccountId: z.string().min(1, "Debes seleccionar una cuenta de destino."),
  amount: z.coerce.number().positive("El monto debe ser mayor que cero."),
  date: z.string().min(1, "La fecha es obligatoria."),
}).refine(data => data.fromAccountId !== data.toAccountId, {
    message: "La cuenta de origen y destino no pueden ser la misma.",
    path: ["toAccountId"],
});


type TransferFormValues = z.infer<typeof transferSchema>;

type TransferDialogProps = {
  accounts: Account[];
};

export function TransferDialog({ accounts }: TransferDialogProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const { user } = useUser();
  const { firestore } = useFirebase();

  const form = useForm<TransferFormValues>({
    resolver: zodResolver(transferSchema),
    defaultValues: {
      fromAccountId: "",
      toAccountId: "",
      amount: 0,
      date: format(new Date(), 'yyyy-MM-dd'),
    },
  });

  const { isSubmitting } = form.formState;

  const onSubmit = async (data: TransferFormValues) => {
    if (!user || !firestore) {
      toast({ variant: 'destructive', title: 'Error', description: 'No se pudo conectar con la base de datos.' });
      return;
    }

    const fromAccount = accounts.find((acc) => acc.id === data.fromAccountId);
    const toAccount = accounts.find((acc) => acc.id === data.toAccountId);

    if (!fromAccount || !toAccount) {
        toast({ title: "Error", description: "Cuentas no válidas.", variant: "destructive" });
        return;
    }
    
    try {
      const folio = `TRN-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

      await runTransaction(firestore, async (transaction) => {
        const amount = data.amount;

        const fromAccountRef = doc(firestore, 'accounts', data.fromAccountId);
        const toAccountRef = doc(firestore, 'accounts', data.toAccountId);

        const fromAccountDoc = await transaction.get(fromAccountRef);
        const toAccountDoc = await transaction.get(toAccountRef);

        if (!fromAccountDoc.exists()) throw new Error("La cuenta de origen no existe.");
        if (!toAccountDoc.exists()) throw new Error("La cuenta de destino no existe.");

        const fromAccountData = fromAccountDoc.data() as Account;
        const toAccountData = toAccountDoc.data() as Account;

        const newFromAccountBalance = fromAccountData.balance - amount;
        const newToAccountBalance = toAccountData.balance + amount;

        const transactionCollectionRef = collection(firestore, 'transactions');
        const expenseTransactionRef = doc(transactionCollectionRef);
        const incomeTransactionRef = doc(transactionCollectionRef);

        const commonData = {
          folio,
          userId: user.uid,
          monto: amount,
          fecha: Timestamp.fromDate(new Date(data.date + "T00:00:00")),
          fuenteTipo: 'personal' as const,
          facturado: false,
          recurrente: false,
          createdAt: Timestamp.now(),
        };

        transaction.set(expenseTransactionRef, {
          ...commonData,
          id: expenseTransactionRef.id,
          tipoMovimiento: 'gasto',
          tipoOrigenDestino: 'cuenta',
          cuentaId: data.fromAccountId,
          descripcion: `Transferencia a ${toAccountData.name}`,
          emisorReceptor: 'Transferencia Interna',
          categoriaNombre: 'Transferencias',
          categoriaId: 'TRANSFER',
          saldoAnterior: fromAccountData.balance,
          saldoPosterior: newFromAccountBalance,
        });

        transaction.set(incomeTransactionRef, {
          ...commonData,
          id: incomeTransactionRef.id,
          tipoMovimiento: 'ingreso',
          tipoOrigenDestino: 'cuenta',
          cuentaId: data.toAccountId,
          descripcion: `Transferencia desde ${fromAccountData.name}`,
          emisorReceptor: 'Transferencia Interna',
          categoriaNombre: 'Transferencias',
          categoriaId: 'TRANSFER',
          saldoAnterior: toAccountData.balance,
          saldoPosterior: newToAccountBalance,
        });

        transaction.update(fromAccountRef, { balance: newFromAccountBalance });
        transaction.update(toAccountRef, { balance: newToAccountBalance });
      });

      toast({
        title: "Transferencia Exitosa",
        description: `Se transfirieron ${formatCurrency(data.amount)} de ${fromAccount.name} a ${toAccount.name}.`,
      });
      setOpen(false);
      form.reset();

    } catch (error: any) {
      console.error(error);
      toast({
        title: "Error en la Transferencia",
        description: error.message || "No se pudo registrar la transferencia.",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="h-8 gap-1">
          <ArrowRightLeft className="h-3.5 w-3.5" />
          <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
            Transferir
          </span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Realizar Transferencia</DialogTitle>
          <DialogDescription>
            Mueve fondos entre tus cuentas.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="fromAccountId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Desde</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Cuenta de origen" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {accounts.filter(a => a.type !== 'deuda' && a.id !== 'external-account-info').map((acc) => (
                          <SelectItem key={acc.id} value={acc.id}>
                            {acc.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="toAccountId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Hasta</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Cuenta de destino" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                         {accounts.filter(a => a.type !== 'deuda' && a.id !== 'external-account-info').map((acc) => (
                          <SelectItem key={acc.id} value={acc.id}>
                            {acc.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
             <div className="grid grid-cols-2 gap-4">
                <FormField
                    control={form.control}
                    name="amount"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Monto</FormLabel>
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
                        <FormItem>
                            <FormLabel>Fecha</FormLabel>
                            <FormControl>
                                <DateInput value={field.value} onChange={field.onChange} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
            </div>

            <DialogFooter>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Transferir
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
