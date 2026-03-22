'use client';

import { useEffect, useMemo, useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Form,
  FormControl,
  FormDescription,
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
  SelectGroup,
  SelectLabel,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useFirebase } from '@/firebase/provider';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { runTransaction, doc, collection, Timestamp, query, DocumentReference } from 'firebase/firestore';
import { Loader2, AlertCircle } from 'lucide-react';
import type { Group, UserProfile, SharedExpense, Split, Account, Category, Transaction } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { DateInput } from '@/components/ui/date-input';
import { format } from 'date-fns';
import { externalAccount } from '@/lib/constants';


const sharedExpenseSchema = z.object({
  description: z.string().min(1, 'La descripción es obligatoria.'),
  receptor: z.string().optional(),
  amountTotal: z.coerce.number().positive('El monto debe ser mayor a cero.'),
  payerId: z.string().min(1, 'Debes seleccionar quién pagó.'),
  cuentaId: z.string().optional(), // Cuenta de la que paga el usuario
  date: z.string().min(1, 'La fecha es obligatoria.'),
  categoriaId: z.string().min(1, 'La categoría es obligatoria.'),
  isInvoiced: z.boolean(),
  participants: z.array(z.string()).min(1, 'Debe haber al menos un participante.'),
  splitMethod: z.enum(['equal', 'exact', 'percentage']),
  splits: z.array(z.object({
    userId: z.string(),
    amount: z.coerce.number().min(0, 'El monto no puede ser negativo.'),
    percentage: z.coerce.number().optional(),
  })),
}).refine(data => {
    if (data.splitMethod === 'exact') {
        const totalSplits = data.splits.reduce((sum, split) => sum + split.amount, 0);
        return Math.abs(data.amountTotal - totalSplits) < 0.01;
    }
    return true;
}, {
    message: 'La suma de los montos exactos debe ser igual al monto total.',
    path: ['splits'],
}).refine(data => {
    if (data.splitMethod === 'percentage') {
        const totalPercentage = data.splits.reduce((sum, split) => sum + (split.percentage || 0), 0);
        return Math.abs(100 - totalPercentage) < 0.01;
    }
    return true;
}, {
    message: 'La suma de los porcentajes debe ser 100%.',
    path: ['splits'],
});

type SharedExpenseFormValues = z.infer<typeof sharedExpenseSchema>;

interface SharedExpenseFormProps {
  group: Group;
  userProfile: UserProfile | null;
  expense?: SharedExpense;
  onSuccess: (expenseDescription: string) => void;
  onCancel: () => void;
}

export function SharedExpenseForm({ group, userProfile, expense, onSuccess, onCancel }: SharedExpenseFormProps) {
  const { toast } = useToast();
  const { user } = useUser();
  const { firestore } = useFirebase();
  const isEditMode = !!expense;
  
  const accountsQuery = useMemo(() => firestore ? query(collection(firestore, 'accounts')) : null, [firestore]);
  const { data: allAccounts } = useCollection<Account>(accountsQuery);

  const categoriesQuery = useMemo(() => firestore ? query(collection(firestore, 'categories')) : null, [firestore]);
  const { data: categories, isLoading: loadingCategories } = useCollection<Category>(categoriesQuery);

  
  const accounts = useMemo(() => allAccounts?.filter(acc => acc.type !== 'deuda') || [], [allAccounts]);
  const credits = useMemo(() => allAccounts?.filter(acc => acc.type === 'deuda') || [], [allAccounts]);


  const form = useForm<SharedExpenseFormValues>({
    resolver: zodResolver(sharedExpenseSchema),
    defaultValues: isEditMode ? {
        ...expense,
        date: format(expense.date.toDate(), 'yyyy-MM-dd'),
        receptor: expense.receptor || '',
        participants: expense.participants.map(p => p.userId),
        categoriaId: expense.category,
    } : {
      description: '',
      receptor: '',
      amountTotal: 0,
      payerId: user?.uid || '',
      cuentaId: '',
      date: format(new Date(), 'yyyy-MM-dd'),
      categoriaId: '',
      isInvoiced: false,
      participants: [],
      splitMethod: 'equal',
      splits: [],
    },
  });

  const { fields, replace } = useFieldArray({
    control: form.control,
    name: "splits",
  });

  const amountTotal = form.watch('amountTotal');
  const splitMethod = form.watch('splitMethod');
  const participants = form.watch('participants');
  const payerId = form.watch('payerId');
  const isCurrentUserPayer = user?.uid === payerId;

  useEffect(() => {
    if (isEditMode && expense) return; // Don't reset if we are editing

    if (group?.members && group.members.length > 0) {
      form.reset({
        ...form.getValues(),
        participants: group.members.map(m => m.userId),
        splits: group.members.map(m => ({ userId: m.userId, amount: 0, percentage: 0 })),
        payerId: user?.uid || group.members[0].userId
      });
    }
  }, [group?.members, user?.uid, isEditMode]);


  useEffect(() => {
    if (!group?.members) return;
    
    const activeParticipants = group.members.filter(m => participants.includes(m.userId));
    const numParticipants = activeParticipants.length;

    if (numParticipants === 0) {
      replace([]);
      return;
    }

    let newSplits: any[] = [];
    if (splitMethod === 'equal') {
        const singleShare = amountTotal / numParticipants;
        newSplits = activeParticipants.map((p, index) => {
            const share = (index === 0) ? amountTotal - (singleShare * (numParticipants -1)) : singleShare;
            return { userId: p.userId, amount: parseFloat(share.toFixed(2)) }
        });
    } else {
        newSplits = activeParticipants.map(p => ({ 
            userId: p.userId, 
            amount: form.getValues('splits').find(s => s.userId === p.userId)?.amount || 0, 
            percentage: form.getValues('splits').find(s => s.userId === p.userId)?.percentage || 0
        }));
    }
    replace(newSplits);

  }, [amountTotal, splitMethod, participants, group?.members, replace]);

  const onSubmit = async (data: SharedExpenseFormValues) => {
    if (!user) {
        toast({ variant: 'destructive', title: 'Error', description: 'Debes iniciar sesión.' });
        return;
    }
    if (!group?.members) {
        toast({ variant: 'destructive', title: 'Error', description: 'No se han cargado los miembros del grupo.' });
        return;
    }
    if (isCurrentUserPayer && !data.cuentaId) {
        toast({ variant: 'destructive', title: 'Cuenta Requerida', description: 'Debes seleccionar una cuenta de origen para el pago.' });
        return;
    }

    const selectedCategory = categories?.find(c => c.id === data.categoriaId);
    if (!selectedCategory) {
        toast({ variant: 'destructive', title: 'Error', description: 'Por favor selecciona una categoría válida.' });
        return;
    }

    try {
       await runTransaction(firestore, async (transaction) => {
        // --- PREPARE REFS ---
        const groupRef = doc(firestore, 'groups', group.id);
        const expenseRef = isEditMode && expense ? doc(firestore, `groups/${group.id}/expenses`, expense.id) : doc(collection(firestore, `groups/${group.id}/expenses`));

        // --- STEP 1: ALL READS ---
        const groupDoc = await transaction.get(groupRef);
        if (!groupDoc.exists()) throw new Error('El grupo no existe.');

        let oldExpenseData: SharedExpense | null = null;
        let oldTxData: Transaction | null = null;
        let oldAccountData: Account | null = null;
        let oldAccountRef: DocumentReference | null = null;
        
        if (isEditMode && expense) {
          const oldExpenseDoc = await transaction.get(expenseRef);
          if (oldExpenseDoc.exists()) {
            oldExpenseData = oldExpenseDoc.data() as SharedExpense;
            if (oldExpenseData.linkedTransactionId) {
              const oldTxRef = doc(firestore, 'transactions', oldExpenseData.linkedTransactionId);
              const oldTxDoc = await transaction.get(oldTxRef);
              if (oldTxDoc.exists()) {
                oldTxData = oldTxDoc.data() as Transaction;
                oldAccountRef = doc(firestore, 'accounts', oldTxData.cuentaId);
                const oldAccountDoc = await transaction.get(oldAccountRef);
                if (oldAccountDoc.exists()) {
                  oldAccountData = oldAccountDoc.data() as Account;
                }
              }
            }
          }
        }
        
        let newAccountData: Account | null = null;
        let newAccountRef: DocumentReference | null = null;
        if (isCurrentUserPayer && data.cuentaId && data.cuentaId !== 'external-account-info') {
            newAccountRef = doc(firestore, 'accounts', data.cuentaId);
            const newAccountDoc = await transaction.get(newAccountRef);
            if (!newAccountDoc.exists()) throw new Error("La cuenta de pago seleccionada no existe.");
            newAccountData = newAccountDoc.data() as Account;
        }

        // --- STEP 2: ALL WRITES ---
        const balances = { ...groupDoc.data().balances };

        // Revert old state if in edit mode
        if (isEditMode && oldExpenseData) {
          balances[oldExpenseData.payerId] -= oldExpenseData.amountTotal;
          oldExpenseData.splits.forEach(split => {
            if (oldExpenseData.participants.some(p => p.userId === split.userId)) {
              balances[split.userId] += split.amount;
            }
          });

          if (oldTxData && oldAccountData && oldAccountRef) {
            transaction.update(oldAccountRef, { balance: oldAccountData.balance + oldTxData.monto });
            transaction.delete(doc(firestore, 'transactions', oldExpenseData.linkedTransactionId!));
          }
        }
        
        // Apply new state
        balances[data.payerId] = (balances[data.payerId] || 0) + data.amountTotal;
        data.splits.forEach(split => {
          if (data.participants.includes(split.userId)) {
            balances[split.userId] = (balances[split.userId] || 0) - split.amount;
          }
        });
        transaction.update(groupRef, { balances });
        
        // Create new personal transaction if needed
        let newLinkedTransactionId: string | null = null;
        if (isCurrentUserPayer && newAccountData && newAccountRef) {
          const newBalance = newAccountData.balance - data.amountTotal;
          transaction.update(newAccountRef, { balance: newBalance });

          const newTxRef = doc(collection(firestore, 'transactions'));
          newLinkedTransactionId = newTxRef.id;
          const folio = `TRN-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

          transaction.set(newTxRef, {
            id: newTxRef.id,
            folio,
            userId: user.uid,
            tipoMovimiento: 'gasto',
            fuenteTipo: 'personal',
            tipoOrigenDestino: 'cuenta',
            cuentaId: data.cuentaId,
            descripcion: `Gasto de grupo: ${data.description}`,
            emisorReceptor: data.receptor || `Grupo ${group.name}`,
            categoriaId: data.categoriaId,
            categoriaNombre: selectedCategory.name,
            monto: data.amountTotal,
            fecha: Timestamp.fromDate(new Date(data.date + 'T00:00:00')),
            facturado: data.isInvoiced,
            recurrente: false,
            saldoAnterior: newAccountData.balance,
            saldoPosterior: newBalance,
            createdAt: Timestamp.now(),
          });
        }
        
        const expenseData = {
          groupId: group.id,
          description: data.description,
          receptor: data.receptor || 'N/A',
          amountTotal: data.amountTotal,
          date: Timestamp.fromDate(new Date(data.date + "T00:00:00")),
          payerId: data.payerId,
          payerName: group.members.find(m => m.userId === data.payerId)?.name || 'N/A',
          participants: data.participants
            .map(pId => group.members.find(m => m.userId === pId))
            .filter((m): m is { userId: string; name: string; avatar?: string, role: 'owner' | 'admin' | 'member'} => !!m)
            .map(m => ({ userId: m.userId, name: m.name })),
          splitMethod: data.splitMethod,
          splits: data.splits,
          accountSource: 'personal' as const,
          cuentaId: isCurrentUserPayer ? data.cuentaId : null,
          businessId: null,
          businessName: "N/A",
          category: selectedCategory.name,
          isInvoiced: data.isInvoiced,
          status: 'active' as const,
          linkedTransactionId: newLinkedTransactionId,
          updatedAt: Timestamp.now(),
        };

        if (isEditMode) {
          transaction.update(expenseRef, expenseData);
        } else {
          transaction.set(expenseRef, { ...expenseData, id: expenseRef.id, createdAt: Timestamp.now() });
        }
      });
      onSuccess(data.description);
    } catch (error: any) {
      console.error("Error creating/editing shared expense:", error);
      toast({ variant: 'destructive', title: 'Error al Guardar', description: error.message });
    }
  };

  const remainingAmount = useMemo(() => {
    if (splitMethod !== 'exact') return 0;
    const totalSplits = form.getValues('splits').reduce((sum, s) => sum + s.amount, 0);
    return amountTotal - totalSplits;
  }, [amountTotal, splitMethod, form.watch('splits')]);


  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto p-1 pr-4">
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Descripción</FormLabel>
              <FormControl>
                <Input placeholder="Ej. Comida para la semana" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="receptor"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Receptor (Opcional)</FormLabel>
              <FormControl>
                <Input placeholder="Ej. Supermercado, Restaurante" {...field} value={field.value ?? ''} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-2 gap-4">
            <FormField
            control={form.control}
            name="amountTotal"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Monto Total</FormLabel>
                <FormControl>
                    <Input type="number" step="0.01" {...field} />
                </FormControl>
                <FormMessage />
                </FormItem>
            )}
            />
            <FormField
            control={form.control}
            name="payerId"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Pagado por</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Selecciona..." /></SelectTrigger></FormControl>
                    <SelectContent>
                        {group?.members?.map(m => <SelectItem key={m.userId} value={m.userId}>{m.name}</SelectItem>)}
                    </SelectContent>
                </Select>
                <FormMessage />
                </FormItem>
            )}
            />
        </div>

        {isCurrentUserPayer && (
             <FormField
                control={form.control}
                name="cuentaId"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Pagar desde mi cuenta</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Selecciona una cuenta de origen..." /></SelectTrigger></FormControl>
                        <SelectContent>
                             <SelectItem value={externalAccount.id}>{externalAccount.name} (Info)</SelectItem>
                             {accounts && accounts.length > 0 && (
                                <SelectGroup>
                                    <SelectLabel>Cuentas</SelectLabel>
                                    {accounts.map(acc => <SelectItem key={acc.id} value={acc.id}>{acc.name} ({formatCurrency(acc.balance)})</SelectItem>)}
                                </SelectGroup>
                            )}
                            {credits && credits.length > 0 && (
                                <SelectGroup>
                                    <SelectLabel>Tarjetas de Crédito</SelectLabel>
                                    {credits.map(cred => <SelectItem key={cred.id} value={cred.id}>{cred.name} ({formatCurrency(cred.balance)})</SelectItem>)}
                                </SelectGroup>
                            )}
                        </SelectContent>
                    </Select>
                    <FormMessage />
                    </FormItem>
                )}
            />
        )}

        <div className="grid grid-cols-2 gap-4">
           <FormField
                control={form.control}
                name="categoriaId"
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>Categoría</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder={loadingCategories ? "Cargando..." : "Selecciona una categoría"} />
                                </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                {categories?.map(cat => (
                                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                )}
            />
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Fecha del Gasto</FormLabel>
                   <FormControl>
                      <DateInput value={field.value} onChange={field.onChange} />
                   </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
        </div>
        
        <div>
            <FormLabel>Dividir entre</FormLabel>
            <div className="p-3 border rounded-md mt-2 space-y-2">
                {group?.members?.map(member => (
                    <FormField
                        key={member.userId}
                        control={form.control}
                        name="participants"
                        render={({ field }) => {
                            return (
                                <FormItem key={member.userId} className="flex flex-row items-start space-x-3 space-y-0">
                                    <FormControl>
                                        <Checkbox
                                            checked={field.value?.includes(member.userId)}
                                            onCheckedChange={(checked) => {
                                                return checked
                                                ? field.onChange([...(field.value || []), member.userId])
                                                : field.onChange(field.value?.filter((value) => value !== member.userId))
                                            }}
                                        />
                                    </FormControl>
                                    <FormLabel className="font-normal flex items-center gap-2">
                                        <Avatar className="h-6 w-6"><AvatarImage src={member.avatar} /><AvatarFallback>{member.name?.charAt(0) || '?'}</AvatarFallback></Avatar>
                                        {member.name}
                                    </FormLabel>
                                </FormItem>
                            )
                        }}
                    />
                ))}
            </div>
            <FormMessage />
        </div>

        <FormField
            control={form.control}
            name="splitMethod"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Método de División</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                    <SelectContent>
                        <SelectItem value="equal">Equitativo</SelectItem>
                        <SelectItem value="exact">Monto exacto</SelectItem>
                        <SelectItem value="percentage">Porcentaje</SelectItem>
                    </SelectContent>
                </Select>
                </FormItem>
            )}
        />
        
        <div className="space-y-2">
            {fields.map((item, index) => {
                const member = group.members.find(m => m.userId === item.userId);
                return (
                    <div key={item.id} className="flex items-center gap-2">
                        <span className="flex-1 text-sm">{member?.name}</span>
                        {splitMethod === 'equal' && (
                             <Input readOnly value={formatCurrency(form.getValues(`splits.${index}.amount`))} className="w-32 bg-card text-card-foreground font-bold text-right"/>
                        )}
                        {splitMethod === 'exact' && (
                            <FormField
                                control={form.control}
                                name={`splits.${index}.amount`}
                                render={({ field }) => <Input type="number" {...field} className="w-32 bg-card text-card-foreground font-bold text-right" />}
                            />
                        )}
                        {splitMethod === 'percentage' && (
                             <div className="flex items-center gap-1">
                                <FormField
                                    control={form.control}
                                    name={`splits.${index}.percentage`}
                                    render={({ field }) => <Input type="number" {...field} className="w-20 bg-card text-card-foreground font-bold text-right" />}
                                />
                                <span>%</span>
                            </div>
                        )}
                    </div>
                )
            })}
             {splitMethod === 'exact' && Math.abs(remainingAmount) > 0.01 && (
                <Alert variant="destructive" className="mt-2">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Los montos no coinciden</AlertTitle>
                    <AlertDescription>
                        Faltan {formatCurrency(remainingAmount)} por asignar.
                    </AlertDescription>
                </Alert>
            )}
        </div>


        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="ghost" onClick={onCancel} disabled={form.formState.isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEditMode ? 'Guardar Cambios' : 'Añadir Gasto'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
