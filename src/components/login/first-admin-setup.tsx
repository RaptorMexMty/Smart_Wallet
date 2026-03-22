'use client';

import { useState } from 'react';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import { Logo } from '../icons';
import { auth, firestore } from '@/firebase/config';
import type { UserPermissions } from '@/lib/types';

// Centralize the definition of full admin permissions
const adminPermissions: UserPermissions = {
    verBienvenida: true,
    verPanel: true,
    verCuentas: true,
    verRegistros: true,
    registrarGastos: true,
    verGrupos: true,
    crearGrupos: true,
    verNegocios: true,
    configuracion: true,
    administrarUsuarios: true,
    readAccountsForRecords: true,
    verAnalisis: true,
};

async function bootstrapAdmin(user: import('firebase/auth').User) {
    const configRef = doc(firestore, "config", "sistema");
    const configSnap = await getDoc(configRef);

    if (configSnap.exists() && configSnap.data().setupCompleto) {
        console.log("Setup already completed.");
        return;
    }

    const batch = writeBatch(firestore);
    const userRef = doc(firestore, "users", user.uid);

    batch.set(userRef, {
        uid: user.uid,
        displayName: user.displayName,
        email: user.email,
        rol: "administrador",
        esAdminPrincipal: true,
        status: "activo",
        permisos: adminPermissions, // Use the centralized permissions object
        createdAt: serverTimestamp()
    }, { merge: true });

    batch.set(configRef, {
        setupCompleto: true,
        adminPrincipalUid: user.uid,
        createdAt: serverTimestamp()
    });

    await batch.commit();
}


export function FirstAdminSetup() {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleGoogleAdminSetup = async () => {
    setIsLoading(true);
    const provider = new GoogleAuthProvider();
    
    try {
      const { user } = await signInWithPopup(auth, provider);
      
      await bootstrapAdmin(user);

      toast({
        title: '¡Administrador Configurado!',
        description: 'Has sido configurado como el administrador principal.',
      });
      
      window.location.reload();

    } catch (error: any) {
      console.error("Admin setup with Google failed:", error);
      toast({
        variant: "destructive",
        title: "Error en la configuración",
        description: error.message || "No se pudo completar el registro de administrador.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="flex justify-center mb-4">
            <Logo />
          </div>
          <CardTitle>Configuración Inicial</CardTitle>
          <CardDescription>
            Para comenzar, configura la cuenta de administrador principal. Te recomendamos usar tu cuenta de Google.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            onClick={handleGoogleAdminSetup}
            disabled={isLoading}
            className="w-full"
          >
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24" className="mr-2 h-4 w-4">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 6.5c1.61 0 3.09.59 4.23 1.57l3.15-3.15C16.92 2.55 14.53 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.41 6.16-4.41z" fill="#EA4335"/>
              </svg>
            )}
            Registrarse como Admin con Google
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
