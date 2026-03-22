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
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import type { UserProfile } from '@/lib/types';
import { Loader2 } from 'lucide-react';
import { Switch } from '../ui/switch';
import { Label } from '../ui/label';


const permissionsSchema = z.object({
  verBienvenida: z.boolean().default(true),
  verPanel: z.boolean().default(true),
  verCuentas: z.boolean().default(true),
  verNegocios: z.boolean().default(false),
  verGrupos: z.boolean().default(true),
  registrarGastos: z.boolean().default(true),
  verRegistros: z.boolean().default(true),
  administrarUsuarios: z.boolean().default(false),
  configuracion: z.boolean().default(true),
  crearGrupos: z.boolean().default(true),
  readAccountsForRecords: z.boolean().default(true),
  verAnalisis: z.boolean().default(true),
});

const userProfileSchema = z.object({
  nombre: z.string().min(1, 'El nombre es obligatorio.').optional(),
  email: z.string().email('Email no válido.'),
  rol: z.enum(['administrador', 'colaborador', 'user']),
  status: z.enum(['activo', 'inactivo', 'eliminado']),
  permisos: permissionsSchema,
});

const createUserSchema = userProfileSchema.extend({
    uid: z.string().min(10, 'El UID de Firebase es requerido y debe ser válido.'),
});


type UserFormValues = z.infer<typeof createUserSchema>;

interface UserFormProps {
  user?: UserProfile;
  onSuccess: () => void;
  onCancel: () => void;
}

const permissionLabels: { [key in keyof z.infer<typeof permissionsSchema>]: string } = {
  verBienvenida: "Ver Bienvenida",
  verPanel: "Ver Panel",
  verCuentas: "Ver Cuentas",
  verNegocios: "Ver Negocios",
  verGrupos: "Ver Grupos",
  registrarGastos: "Registrar Gastos",
  verRegistros: "Ver Registros",
  administrarUsuarios: "Administrar Usuarios",
  configuracion: "Ver Configuración",
  crearGrupos: "Crear Grupos",
  readAccountsForRecords: "Leer Cuentas para Registros",
  verAnalisis: "Ver Análisis Financiero",
};


export function UserForm({ user, onSuccess, onCancel }: UserFormProps) {
  const { toast } = useToast();
  const { firestore } = useFirebase();
  const { user: adminUser } = useUser(); // Using 'user' alias from useUser hook
  const isEditMode = !!user;

  const form = useForm<UserFormValues>({
    resolver: zodResolver(isEditMode ? userProfileSchema : createUserSchema),
    defaultValues: isEditMode
      ? {
          nombre: user.nombre,
          email: user.email,
          rol: user.rol,
          status: user.status,
          permisos: { ...permissionsSchema.parse({}), ...user.permisos },
        }
      : {
          uid: '',
          nombre: '',
          email: '',
          rol: 'user',
          status: 'activo',
          permisos: permissionsSchema.parse({}),
        },
  });

  const { formState: { isSubmitting } } = form;

  const onSubmit = async (data: UserFormValues) => {
    if (!adminUser) {
      toast({ variant: "destructive", title: "Error", description: "Acción no autorizada. Debes ser un administrador." });
      return;
    }

    try {
      if (isEditMode && user) {
        // --- EDIT MODE ---
        const userRef = doc(firestore, 'users', user.uid);
        await setDoc(userRef, {
            ...data,
            updatedAt: serverTimestamp()
        }, { merge: true });
        toast({ title: 'Éxito', description: 'Usuario actualizado correctamente.' });

      } else {
        // --- CREATE MODE ---
        if (!data.uid) {
            toast({ variant: 'destructive', title: 'Error', description: 'El UID del usuario es requerido.' });
            return;
        }

        const newUserRef = doc(firestore, 'users', data.uid);
        
        await setDoc(newUserRef, {
          ...data,
          createdBy: adminUser.uid, // This was the missing field
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
         toast({ title: 'Usuario Creado', description: 'El perfil de usuario ha sido creado correctamente.' });
      }
      onSuccess();
    } catch (error: any) {
      console.error("User management error", error);
      toast({ variant: 'destructive', title: 'Error', description: error.message || 'No se pudo completar la operación.' });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto p-1 pr-4">
        
        {!isEditMode && (
            <FormField
            control={form.control}
            name="uid"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Firebase Auth UID</FormLabel>
                <FormControl>
                    <Input placeholder="UID del usuario de Firebase Auth" {...field} />
                </FormControl>
                <p className="text-sm text-muted-foreground">Crea el usuario en la consola de Firebase Authentication y pega el UID aquí.</p>
                <FormMessage />
                </FormItem>
            )}
            />
        )}
        
        <FormField
          control={form.control}
          name="nombre"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre Completo</FormLabel>
              <FormControl>
                <Input placeholder="John Doe" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input type="email" placeholder="usuario@ejemplo.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="grid grid-cols-2 gap-4">
            <FormField
            control={form.control}
            name="rol"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Rol</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                    <SelectTrigger>
                        <SelectValue placeholder="Selecciona un rol" />
                    </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="administrador">Administrador</SelectItem>
                      <SelectItem value="user">Usuario</SelectItem>
                      <SelectItem value="colaborador">Colaborador</SelectItem>
                    </SelectContent>
                </Select>
                <FormMessage />
                </FormItem>
            )}
            />
            <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Estado</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                    <SelectTrigger>
                        <SelectValue placeholder="Selecciona un estado" />
                    </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                    <SelectItem value="activo">Activo</SelectItem>
                    <SelectItem value="inactivo">Inactivo</SelectItem>
                     <SelectItem value="eliminado">Eliminado</SelectItem>
                    </SelectContent>
                </Select>
                <FormMessage />
                </FormItem>
            )}
            />
        </div>

        <div>
            <Label>Permisos Específicos</Label>
            <div className="space-y-3 rounded-md border p-4 mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                {(Object.keys(permissionLabels) as Array<keyof typeof permissionLabels>).map((permisoKey) => (
                    <FormField 
                        key={permisoKey} 
                        control={form.control} 
                        name={`permisos.${permisoKey}`} 
                        render={({ field }) => (
                            <FormItem className="flex items-center justify-between">
                                <FormLabel>{permissionLabels[permisoKey]}</FormLabel>
                                <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                            </FormItem>
                        )}
                    />
                ))}
            </div>
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="ghost" onClick={onCancel} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEditMode ? 'Guardar Cambios' : 'Crear Usuario'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
