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
  SelectGroup,
  SelectLabel,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useFirebase, useUser, useCollection } from '@/firebase';
import { collection, runTransaction, doc, Timestamp, query } from 'firebase/firestore';
import { Loader2, PlusCircle } from 'lucide-react';
import type { Account, Transaction, Business, Category } from '@/lib/types';
import { useEffect, useState, useMemo } from 'react';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { Switch } from '../ui/switch';
import { DateInput } from '@/components/ui/date-input';
import { format } from 'date-fns';
import { AddCategoryDialog } from '../settings/add-category-dialog';
import { FileUpload } from '../ui/file-upload';


const transactionSchema = z.object({
  tipoMovimiento: z.enum(['ingreso', 'gasto'], { required_error: 'Debes seleccionar un tipo de movimiento.' }),
  fuenteTipo: z.enum(['personal', 'negocio'], { required_error: 'Debes seleccionar una fuente.' }),
  negocioId: z.string().optional(),
  cuentaId: z.string({ required_error: "Debes seleccionar una cuenta o tarjeta."}).min(1, "Debes seleccionar una cuenta o tarjeta."),
  monto: z.coerce.number().positive('El monto debe ser mayor a cero.'),
  fecha: z.string().min(1, 'La fecha es obligatoria.'),
  descripcion: z.string().min(1, 'La descripción es obligatoria.'),
  emisorReceptor: z.string().optional(),
  categoriaId: z.string().min(1, 'La categoría es obligatoria.'),
  facturado: z.boolean(),
  invoiceNumber: z.string().optional(),
  invoiceUrl: z.string().optional(),
  paymentMethod: z.enum(['contado', 'meses']).optional(),
  installments: z.coerce.number().optional(),
}).refine(data => {
    if (data.fuenteTipo === 'negocio') return !!data.negocioId && data.negocioId.length > 0;
    return true;
}, {
    message: "Debes seleccionar un negocio.",
    path: ['negocioId'],
});


type TransactionFormValues = z.infer<typeof transactionSchema>;

interface TransactionFormProps {
  transaction?: Transaction;
  allAccounts: Account[] | null;
  businesses: Business[] | null;
  onSuccess: (folio: string) => void;
  onCancel: () => void;
  preselectedFuente?: 'personal' | 'negocio';
}

export function TransactionForm({ transaction, allAccounts, businesses, onSuccess, onCancel, preselectedFuente }: TransactionFormProps) {
  const { toast } = useToast();
  const { user } = useUser();
  const { firestore } = useFirebase();
  const isEditMode = !!transaction;
  
  const categoriesQuery = useMemo(() => firestore ? query(collection(firestore, 'categories')) : null, [firestore]);
  const { data: categories, isLoading: loadingCategories } = useCollection<Category>(categoriesQuery);

  const [isAddCategoryOpen, setAddCategoryOpen] = useState(false);
  
  const accounts = useMemo(() => allAccounts?.filter(acc => acc.type !== 'deuda') || [], [allAccounts]);
  const credits = useMemo(() => allAccounts?.filter(acc => acc.type === 'deuda') || [], [allAccounts]);


  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: isEditMode ? {
      ...transaction,
      fecha: format(transaction.fecha.toDate(), 'yyyy-MM-dd'),
      cuentaId: transaction.cuentaId || '',
      negocioId: transaction.negocioId || '',
      emisorReceptor: transaction.emisorReceptor || '',
      paymentMethod: transaction.paymentMethod || 'contado',
      installments: transaction.installments || 0,
      categoriaId: transaction.categoriaId || '',
      invoiceNumber: transaction.invoiceNumber || '',
      invoiceUrl: transaction.invoiceUrl || '',
    } : {
      tipoMovimiento: 'gasto',
      fuenteTipo: preselectedFuente || 'personal',
      monto: 0,
      fecha: format(new Date(), 'yyyy-MM-dd'),
      descripcion: '',
      emisorReceptor: '',
      categoriaId: '',
      facturado: false,
      negocioId: '',
      cuentaId: '',
      invoiceNumber: '',
      invoiceUrl: '',
      paymentMethod: 'contado',
      installments: 0,
    },
  });
  
  useEffect(() => {
    if (isEditMode && transaction) {
        form.reset({
          ...transaction,
          fecha: format(transaction.fecha.toDate(), 'yyyy-MM-dd'),
          cuentaId: transaction.cuentaId || '',
          negocioId: transaction.negocioId || '',
          emisorReceptor: transaction.emisorReceptor || '',
          paymentMethod: transaction.paymentMethod || 'contado',
          installments: transaction.installments || 0,
          categoriaId: transaction.categoriaId || '',
          invoiceNumber: transaction.invoiceNumber || '',
          invoiceUrl: transaction.invoiceUrl || '',
        });
    }
  }, [transaction, isEditMode, form]);


  const { isSubmitting } = form.formState;
  const fuenteTipo = form.watch('fuenteTipo');
  const tipoMovimiento = form.watch('tipoMovimiento');
  const facturado = form.watch('facturado');
  const cuentaId = form.watch('cuentaId');
  const selectedAccount = useMemo(() => allAccounts?.find(a => a.id === cuentaId), [allAccounts, cuentaId]);
  const isCreditCardSelected = selectedAccount?.type === 'deuda';


  const onSubmit = async (data: TransactionFormValues) => {
    if (!user || !selectedAccount) {
        toast({ variant: 'destructive', title: 'Error', description: 'Faltan datos de usuario o cuenta.' });
        return;
    }
    
    const selectedCategory = categories?.find(c => c.id === data.categoriaId);
    if (!selectedCategory) {
       toast({ variant: 'destructive', title: 'Error', description: 'Por favor selecciona una categoría válida.' });
       return;
    }

    const folio = isEditMode && transaction ? transaction.folio : `TRN-${new Date().toISOString().slice(0,10).replace(/-/g,'')}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    
    try {
        await runTransaction(firestore, async (tx) => {
            let oldAccountBalance = 0;
            const oldTransaction = isEditMode && transaction ? (await tx.get(doc(firestore, 'transactions', transaction.id))).data() as Transaction : null;

            if (isEditMode && transaction && oldTransaction) {
                const oldAccountRef = doc(firestore, 'accounts', oldTransaction.cuentaId);
                const oldAccountDoc = await tx.get(oldAccountRef);

                if (oldAccountDoc.exists()) {
                    const oldAccountData = oldAccountDoc.data() as Account;
                    oldAccountBalance = oldAccountData.balance;
                    const oldIsCredit = oldAccountData.type === 'deuda';
                    const oldAmount = oldTransaction.monto;
                    
                    let amountToRevert = 0;
                    if (oldTransaction.tipoMovimiento === 'gasto') {
                        amountToRevert = oldIsCredit ? oldAmount : oldAmount; // Gasto en TC aumenta deuda (se hace más negativo), así que revertir es sumar. Gasto en cuenta normal disminuye saldo, revertir es sumar.
                    } else { // ingreso
                        amountToRevert = oldIsCredit ? -oldAmount : -oldAmount; // Ingreso en TC (pago) disminuye deuda (se hace menos negativo), revertir es restar. Ingreso en cuenta normal aumenta saldo, revertir es restar.
                    }
                    
                    if (oldTransaction.cuentaId !== data.cuentaId) {
                        tx.update(oldAccountRef, { balance: oldAccountBalance + amountToRevert });
                    } else {
                        oldAccountBalance += amountToRevert;
                    }
                }
            }

            const newAccountRef = doc(firestore, 'accounts', data.cuentaId);
            const newAccountDoc = await tx.get(newAccountRef);
            if (!newAccountDoc.exists()) throw new Error('La cuenta/tarjeta seleccionada no existe.');

            const newAccountData = newAccountDoc.data() as Account;
            const currentBalance = (isEditMode && transaction && transaction.cuentaId === data.cuentaId) ? oldAccountBalance : newAccountData.balance;
            const isCredit = newAccountData.type === 'deuda';

            let amountToApply = 0;
            if (data.tipoMovimiento === 'gasto') {
                amountToApply = -data.monto;
            } else {
                amountToApply = data.monto;
            }
            
            const newBalance = currentBalance + amountToApply;
            tx.update(newAccountRef, { balance: newBalance });

            const transactionRef = isEditMode && transaction ? doc(firestore, 'transactions', transaction.id) : doc(collection(firestore, 'transactions'));
            
            const transactionData = {
                folio,
                userId: user.uid,
                tipoMovimiento: data.tipoMovimiento,
                fuenteTipo: data.fuenteTipo,
                negocioId: data.fuenteTipo === 'negocio' ? data.negocioId : '',
                negocioNombre: data.fuenteTipo === 'negocio' ? businesses?.find(b => b.id === data.negocioId)?.name || 'N/A' : '',
                cuentaId: data.cuentaId,
                monto: data.monto,
                fecha: Timestamp.fromDate(new Date(data.fecha + "T00:00:00")),
                descripcion: data.descripcion,
                emisorReceptor: data.emisorReceptor || '',
                categoriaId: data.categoriaId,
                categoriaNombre: selectedCategory.name,
                facturado: data.facturado,
                invoiceNumber: data.facturado ? data.invoiceNumber : '',
                invoiceUrl: data.facturado ? data.invoiceUrl : '',
                paymentMethod: isCreditCardSelected ? data.paymentMethod : 'contado',
                installments: isCreditCardSelected && data.paymentMethod === 'meses' ? data.installments : 0,
                recurrente: false,
                saldoAnterior: currentBalance,
                saldoPosterior: newBalance,
                sharedWith: newAccountData.sharedWith || null,
                updatedAt: Timestamp.now(),
            };
            
            if (isEditMode) {
                tx.update(transactionRef, transactionData);
            } else {
                tx.set(transactionRef, { ...transactionData, id: transactionRef.id, createdAt: Timestamp.now() });
            }
        });

        onSuccess(folio);
    } catch (error: any) {
        console.error("Transaction failed: ", error);
        toast({
            variant: "destructive",
            title: "Error en la transacción",
            description: error.message || "No se pudo completar el registro del movimiento.",
        });
    }
  };


  const isLoading = isSubmitting || loadingCategories;

  return (
    <>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto p-1 pr-4">
          <FormField
            control={form.control}
            name="tipoMovimiento"
            render={({ field }) => (
              <FormItem className="space-y-3">
                <FormLabel>Paso 1: ¿Qué tipo de movimiento es?</FormLabel>
                <FormControl>
                  <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex space-x-4">
                    <FormItem className="flex items-center space-x-2">
                      <FormControl><RadioGroupItem value="gasto" /></FormControl>
                      <FormLabel className="font-normal">Gasto</FormLabel>
                    </FormItem>
                    <FormItem className="flex items-center space-x-2">
                      <FormControl><RadioGroupItem value="ingreso" /></FormControl>
                      <FormLabel className="font-normal">Ingreso</FormLabel>
                    </FormItem>
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {!preselectedFuente && (
            <FormField
                control={form.control}
                name="fuenteTipo"
                render={({ field }) => (
                    <FormItem className="space-y-3">
                    <FormLabel>Paso 2: ¿Cuál es la fuente del movimiento?</FormLabel>
                    <FormControl>
                        <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex space-x-4">
                        <FormItem className="flex items-center space-x-2">
                            <FormControl><RadioGroupItem value="personal" /></FormControl>
                            <FormLabel className="font-normal">Personal</FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-2">
                            <FormControl><RadioGroupItem value="negocio" /></FormControl>
                            <FormLabel className="font-normal">Negocio</FormLabel>
                        </FormItem>
                        </RadioGroup>
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
            />
          )}

          {fuenteTipo === 'negocio' && (
              <FormField
                  control={form.control}
                  name="negocioId"
                  render={({ field }) => (
                      <FormItem>
                      <FormLabel>Selecciona el Negocio</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Selecciona..." /></SelectTrigger></FormControl>
                          <SelectContent>{businesses?.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
                      </Select>
                      <FormMessage />
                      </FormItem>
                  )}
              />
          )}
          
          <FormField
              control={form.control}
              name="cuentaId"
              render={({ field }) => (
                  <FormItem>
                      <FormLabel>
                          Paso 3: ¿En qué cuenta/tarjeta se refleja el movimiento?
                      </FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Selecciona..." /></SelectTrigger></FormControl>
                          <SelectContent>
                              {accounts && accounts.length > 0 && (
                                <SelectGroup>
                                  <SelectLabel>Cuentas</SelectLabel>
                                  {accounts.map(acc => <SelectItem key={acc.id} value={acc.id}>{acc.name}</SelectItem>)}
                                </SelectGroup>
                              )}
                              {credits && credits.length > 0 && (
                                <SelectGroup>
                                  <SelectLabel>Tarjetas de Crédito</SelectLabel>
                                  {credits.map(cred => <SelectItem key={cred.id} value={cred.id}>{cred.name}</SelectItem>)}
                                </SelectGroup>
                              )}
                          </SelectContent>
                      </Select>
                      <FormMessage />
                  </FormItem>
              )}
          />
          
          {isCreditCardSelected && tipoMovimiento === 'gasto' && (
              <FormField
                  control={form.control}
                  name="paymentMethod"
                  render={({ field }) => (
                      <FormItem className="space-y-3">
                          <FormLabel>Método de Pago</FormLabel>
                          <FormControl>
                              <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex space-x-4">
                                  <FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="contado" /></FormControl><FormLabel className="font-normal">De Contado</FormLabel></FormItem>
                                  <FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="meses" /></FormControl><FormLabel className="font-normal">A Meses</FormLabel></FormItem>
                              </RadioGroup>
                          </FormControl>
                          <FormMessage />
                      </FormItem>
                  )}
              />
          )}

          {isCreditCardSelected && tipoMovimiento === 'gasto' && form.watch('paymentMethod') === 'meses' && (
              <FormField
                  control={form.control}
                  name="installments"
                  render={({ field }) => (
                      <FormItem>
                          <FormLabel>Número de Meses</FormLabel>
                          <FormControl><Input type="number" placeholder="Ej. 3, 6, 12" {...field} value={field.value || ''} /></FormControl>
                          <FormMessage />
                      </FormItem>
                  )}
              />
          )}


          <div className="grid grid-cols-2 gap-4 pt-4">
            <FormField
              control={form.control}
              name="monto"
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
              name="fecha"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Fecha del Movimiento</FormLabel>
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
            name="descripcion"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Descripción</FormLabel>
                <FormControl>
                  <Input placeholder="Ej. Café en Starbucks, Pago de nómina" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-2 gap-4">
              <FormField
              control={form.control}
              name="emisorReceptor"
              render={({ field }) => (
                  <FormItem>
                  <FormLabel>Emisor / Receptor</FormLabel>
                  <FormControl>
                      <Input placeholder="Ej. Starbucks, Cliente S.A." {...field} value={field.value || ''} />
                  </FormControl>
                  <FormMessage />
                  </FormItem>
              )}
              />
              <div className="space-y-2">
                  <FormLabel>Categoría</FormLabel>
                  <div className="flex gap-2">
                    <FormField
                        control={form.control}
                        name="categoriaId"
                        render={({ field }) => (
                            <FormItem className="flex-1">
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder={loadingCategories ? "Cargando..." : "Selecciona..."} />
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
                    <Button type="button" variant="outline" size="icon" onClick={() => setAddCategoryOpen(true)}><PlusCircle className="h-4 w-4" /></Button>
                  </div>
              </div>
          </div>

          <FormField
              control={form.control}
              name="facturado"
              render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                  <div className="space-y-0.5">
                      <FormLabel>¿Movimiento Facturado?</FormLabel>
                  </div>
                  <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                  </FormItem>
              )}
          />
          
          {facturado && (
            <div className="space-y-4 rounded-md border p-4">
                <FormField
                control={form.control}
                name="invoiceNumber"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Número de Factura</FormLabel>
                    <FormControl>
                        <Input placeholder="Ej. F-12345" {...field} value={field.value || ''} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                 <FormField
                    control={form.control}
                    name="invoiceUrl"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Adjuntar Factura</FormLabel>
                        <FormControl>
                            <FileUpload
                            endpoint="invoices"
                            value={field.value}
                            onChange={field.onChange}
                            />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
            </div>
          )}


          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="ghost" onClick={onCancel} disabled={isLoading}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEditMode ? 'Guardar Cambios' : 'Agregar Registro'}
            </Button>
          </div>
        </form>
      </Form>
      <AddCategoryDialog open={isAddCategoryOpen} onOpenChange={setAddCategoryOpen} />
    </>
  );
}
