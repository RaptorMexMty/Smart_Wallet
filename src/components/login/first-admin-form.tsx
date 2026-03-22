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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useFirebase } from '@/firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { setDoc, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { Loader2, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

const adminSchema = z.object({
  displayName: z.string().min(1, 'El nombre es obligatorio.'),
  email: z.string().email('Email no válido.'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres.'),
});

type AdminFormValues = z.infer<typeof adminSchema>;

export function FirstAdminForm() {
  const { toast } = useToast();
  const { auth, firestore } = useFirebase();
  const [showPassword, setShowPassword] = useState(false);


  const form = useForm<AdminFormValues>({
    resolver: zodResolver(adminSchema),
    defaultValues: {
      displayName: '',
      email: '',
      password: '',
    },
  });

  const { isSubmitting } = form.formState;

  const onSubmit = async (data: AdminFormValues) => {
    try {
      // This function attempts to sign in first, if it fails because the user
      // doesn't exist, it creates the user. If it succeeds, it promotes the
      // existing user to admin. This handles the 'auth/email-already-in-use' case.
      try {
        await signInWithEmailAndPassword(auth, data.email, data.password);
      } catch (error: any) {
        if (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') {
            await createUserWithEmailAndPassword(auth, data.email, data.password);
        } else {
            throw error; // Re-throw other sign-in errors
        }
      }
      
      const user = auth.currentUser;
      if (!user) throw new Error("Could not get signed in user.");
      
      const batch = writeBatch(firestore);
      const userRef = doc(firestore, "users", user.uid);
      const configRef = doc(firestore, "config", "sistema");
      
      // Ensure the admin user is created with 'active' status and full permissions
      batch.set(userRef, {
        uid: user.uid,
        displayName: data.displayName,
        email: data.email,
        role: 'admin' as const,
        status: 'active' as const, // Explicitly set status to active
        permissions: { verCuentas: true, registrarMovimientos: true, verRegistros: true, verGrupos: true, administrarGrupos: true, verNegocios: true, verConfiguracion: true, administrarUsuarios: true },
        createdAt: serverTimestamp(),
      }, { merge: true });

      batch.set(configRef, { adminInicialConfigurado: true });

      await batch.commit();

      toast({ title: '¡Administrador Configurado!', description: 'Se ha creado o actualizado tu rol de administrador.' });
      // The root layout's auth listener will handle the redirect upon successful state change.

    } catch (error: any) {
        console.error("Admin Setup Error:", error);
        const errorMessage = error.code === 'auth/email-already-in-use' 
            ? 'Este correo ya está en uso por un usuario normal. Inicia sesión con otro correo para ser el administrador.'
            : error.message;
        toast({ variant: 'destructive', title: 'Error Inesperado', description: errorMessage });
    }
  };

  return (
    <div className="flex items-center justify-center h-full">
        <Card className="w-full max-w-lg">
        <CardHeader>
            <CardTitle>Configuración Inicial: Crear Administrador</CardTitle>
            <CardDescription>
            Parece que es la primera vez que se configura la aplicación. Crea la cuenta de administrador principal para empezar a gestionar los usuarios.
            </CardDescription>
        </CardHeader>
        <CardContent>
            <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                control={form.control}
                name="displayName"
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
                        <Input type="email" placeholder="admin@ejemplo.com" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contraseña</FormLabel>
                      <div className="relative">
                        <FormControl>
                          <Input type={showPassword ? 'text' : 'password'} {...field} />
                        </FormControl>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 text-muted-foreground"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />


                <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Crear Administrador
                </Button>
            </form>
            </Form>
        </CardContent>
        </Card>
    </div>
  );
}
