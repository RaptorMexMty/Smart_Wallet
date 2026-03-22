"use client"

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { 
    Landmark, PiggyBank, DollarSign, Wallet, CreditCard, Bitcoin, Briefcase,
    CircleDollarSign, Store, Factory, Truck, Wrench, UtensilsCrossed, Laptop,
    HeartPulse, Building, Fuel, HelpCircle, type LucideIcon
} from "lucide-react";
import type { Account, AccountType } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useFirebase } from "@/firebase/provider";
import { useUser } from "@/firebase/auth/use-user";
import { collection, doc, serverTimestamp, addDoc, updateDoc } from "firebase/firestore";
import { Loader2 } from "lucide-react";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { iconList, colorPalette } from "@/lib/options";


const accountSchema = z.object({
  name: z.string().min(1, "El nombre de la cuenta es obligatorio."),
  balance: z.coerce.number(),
  type: z.string().min(1, "Debes seleccionar un tipo de cuenta."),
  showInDashboard: z.boolean(),
  icon: z.string().min(1, "Debes seleccionar un ícono."),
  color: z.string().min(1, "Debes seleccionar un color."),
  // Optional fields for credit cards
  bank: z.string().optional(),
  lastFourDigits: z.string().optional(),
  expiration: z.string().optional(),
  limit: z.coerce.number().optional(),
  cutDay: z.coerce.number().optional(),
  paymentDay: z.coerce.number().optional(),
  colorGradient: z.string().optional(),
});

type AccountFormValues = z.infer<typeof accountSchema>;

type AccountFormProps = {
    account?: Account;
    preselectedType?: AccountType;
    onSuccess: (accountName: string) => void;
    onCancel: () => void;
}

const iconMap: Record<string, LucideIcon> = {
    Landmark, PiggyBank, DollarSign, Wallet, CreditCard, Bitcoin, Briefcase,
    CircleDollarSign, Store, Factory, Truck, Wrench, UtensilsCrossed, Laptop,
    HeartPulse, Building, Fuel, HelpCircle
};

export function AccountForm({ account, preselectedType, onSuccess, onCancel }: AccountFormProps) {
  const { toast } = useToast();
  const { firestore } = useFirebase();
  const { user } = useUser();
  const isEditMode = !!account;

  const form = useForm<AccountFormValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: account ? {
      ...account,
      showInDashboard: account.showInDashboard ?? true,
      type: account.type as string,
    } : {
      name: "",
      balance: 0,
      type: preselectedType || "bancaria",
      showInDashboard: true,
      icon: "Landmark",
      color: "#66BB6A",
      bank: "",
      lastFourDigits: "",
      expiration: "",
      limit: 10000,
      cutDay: 15,
      paymentDay: 1,
      colorGradient: "linear-gradient(to right, #66BB6A, #43A047)"
    },
  });
  
  const accountType = form.watch("type");
  const { isSubmitting } = form.formState;

  const onSubmit = async (data: AccountFormValues) => {
    if (!user || !firestore) {
      toast({ variant: 'destructive', title: 'Error', description: 'Debes iniciar sesión para realizar esta acción.' });
      return;
    }
    
    try {
      if (isEditMode && account?.id) {
        const docRef = doc(firestore, 'accounts', account.id);
        await updateDoc(docRef, data as any);
      } else {
        const collectionRef = collection(firestore, 'accounts');
        const accountData = {
          ...data,
          status: 'active' as const,
          createdBy: user.uid,
          createdAt: serverTimestamp()
        };
        await addDoc(collectionRef, accountData);
      }
      onSuccess(data.name);
    } catch (error) {
       console.error("Error saving account: ", error);
       toast({ variant: "destructive", title: "Error al guardar", description: "No se pudo guardar la cuenta." });
    }
  };

  return (
    <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-h-[70vh] overflow-y-auto p-1 pr-4">
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre de la Cuenta</FormLabel>
                    <FormControl>
                      <Input placeholder="ej. BBVA, Efectivo, RappiCard" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                    control={form.control}
                    name="balance"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>{isEditMode ? (accountType === 'deuda' ? 'Deuda Actual' : 'Saldo Actual') : 'Saldo Inicial'}</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" {...field} />
                        </FormControl>
                         <FormDescription className="text-xs">Usa un valor negativo para deudas.</FormDescription>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tipo de Cuenta</FormLabel>
                       <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona un tipo" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="bancaria">Bancaria</SelectItem>
                          <SelectItem value="efectivo">Efectivo</SelectItem>
                          <SelectItem value="cartera">Cartera</SelectItem>
                          <SelectItem value="deuda">Tarjeta de Crédito</SelectItem>
                          <SelectItem value="inversion">Inversión</SelectItem>
                          <SelectItem value="ahorro">Ahorro</SelectItem>
                          <SelectItem value="otro">Otro Crédito</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

            {accountType === 'deuda' && (
                <div className="p-4 border rounded-lg space-y-4">
                    <h3 className="text-sm font-medium text-muted-foreground">Detalles de Tarjeta de Crédito</h3>
                     <div className="grid grid-cols-2 gap-4">
                        <FormField control={form.control} name="bank" render={({ field }) => (
                            <FormItem><FormLabel>Banco</FormLabel><FormControl><Input placeholder="Ej. BBVA, Amex" {...field} /></FormControl><FormMessage /></FormItem>
                        )}/>
                         <FormField control={form.control} name="lastFourDigits" render={({ field }) => (
                            <FormItem><FormLabel>Últimos 4 Dígitos</FormLabel><FormControl><Input placeholder="1234" maxLength={4} {...field} /></FormControl><FormMessage /></FormItem>
                        )}/>
                    </div>
                     <div className="grid grid-cols-2 gap-4">
                        <FormField control={form.control} name="limit" render={({ field }) => (
                            <FormItem><FormLabel>Límite de Crédito</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                        )}/>
                         <FormField control={form.control} name="expiration" render={({ field }) => (
                            <FormItem><FormLabel>Expiración (MM/AA)</FormLabel><FormControl><Input placeholder="12/28" {...field} /></FormControl><FormMessage /></FormItem>
                        )}/>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <FormField control={form.control} name="cutDay" render={({ field }) => (
                            <FormItem><FormLabel>Día de Corte</FormLabel><FormControl><Input type="number" min="1" max="31" {...field} /></FormControl><FormMessage /></FormItem>
                        )}/>
                        <FormField control={form.control} name="paymentDay" render={({ field }) => (
                            <FormItem><FormLabel>Día Límite de Pago</FormLabel><FormControl><Input type="number" min="1" max="31" {...field} /></FormControl><FormMessage /></FormItem>
                        )}/>
                    </div>
                </div>
            )}


              <FormField
                control={form.control}
                name="showInDashboard"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                      <FormLabel>Mostrar en Panel</FormLabel>
                      <FormDescription>
                        Indica si esta cuenta aparecerá en el Panel.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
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
                    name={accountType === 'deuda' ? "colorGradient" : "color"}
                    control={form.control}
                    render={({ field }) => (
                        <div className="grid grid-cols-9 gap-2">
                            {colorPalette.map((color) => (
                                <button
                                    type="button"
                                    key={color}
                                    onClick={() => field.onChange(color)}
                                    className="h-8 w-8 rounded-full border-2 transition-transform active:scale-95"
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
        </div>

        <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="ghost" onClick={onCancel} disabled={isSubmitting}>Cancelar</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEditMode ? 'Guardar Cambios' : 'Agregar Cuenta'}
            </Button>
        </div>
      </form>
    </Form>
  );
}
