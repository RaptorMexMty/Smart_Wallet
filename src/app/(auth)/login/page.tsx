'use client';

import { useState } from 'react';
import { auth, firestore } from '@/firebase/config';
import { useRouter } from 'next/navigation';
import { signInWithPopup, GoogleAuthProvider, createUserWithEmailAndPassword, signInWithEmailAndPassword, User } from 'firebase/auth';
import { doc, setDoc, serverTimestamp, getDoc, writeBatch } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Logo } from '@/components/icons';
import { Loader2, Eye, EyeOff } from 'lucide-react';
import type { UserProfile } from '@/lib/types';


const getAuthErrorMessage = (errorCode: string) => {
  switch (errorCode) {
    case 'auth/invalid-email':
      return 'El formato del correo electrónico no es válido.';
    case 'auth/user-disabled':
      return 'Este usuario ha sido deshabilitado.';
    case 'auth/user-not-found':
      return 'No se encontró ningún usuario con este correo electrónico.';
    case 'auth/wrong-password':
      return 'La contraseña es incorrecta.';
    case 'auth/invalid-credential':
        return 'Las credenciales proporcionadas son incorrectas. Verifica tu correo y contraseña.';
    case 'auth/email-already-in-use':
      return 'Este correo electrónico ya está en uso por otra cuenta.';
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.';
    case 'auth/operation-not-allowed':
        return 'El inicio de sesión con este método no está habilitado o el dominio no está autorizado.';
    case 'auth/network-request-failed':
        return 'Error de red. Por favor, comprueba tu conexión a internet.';
    case 'auth/popup-closed-by-user':
        return 'El proceso de inicio de sesión fue cancelado.';
    case 'auth/cancelled-popup-request':
        return 'Se canceló el proceso de inicio de sesión. Por favor, inténtalo de nuevo.';
    default:
      return 'Ocurrió un error inesperado. Por favor, inténtalo de nuevo.';
  }
};

function LoginForm() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      // Profile is ensured by the onAuthStateChanged listener in the provider.
    } catch (error: any) {
      const friendlyMessage = getAuthErrorMessage(error.code);
      toast({ variant: "destructive", title: "Error al iniciar sesión", description: friendlyMessage });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleLogin}>
      <div className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" placeholder="m@ejemplo.com" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </div>
        <div className="grid gap-2 relative">
          <Label htmlFor="password">Contraseña</Label>
          <Input id="password" type={showPassword ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
           <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute right-1 top-7 h-7 w-7 text-muted-foreground"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? <Loader2 className="animate-spin" /> : "Iniciar Sesión"}
        </Button>
      </div>
    </form>
  );
}


export default function LoginPage() {
  const { toast } = useToast();
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    const provider = new GoogleAuthProvider();
    setGoogleLoading(true);
    try {
      const result = await signInWithPopup(auth, provider);
      // The onAuthStateChanged listener in the provider will handle profile creation/update.
    } catch (error: any) {
      if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
        console.log("Google Sign-In popup closed by user.");
      } else {
        const friendlyMessage = getAuthErrorMessage(error.code);
        toast({ variant: "destructive", title: "Error con Google", description: friendlyMessage });
      }
    } finally {
        setGoogleLoading(false);
    }
  };
  
  const googleButton = (
    <Button variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={googleLoading}>
       {googleLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24" className="mr-2 h-4 w-4">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
        <path d="M12 6.5c1.61 0 3.09.59 4.23 1.57l3.15-3.15C16.92 2.55 14.53 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.41 6.16-4.41z" fill="#EA4335"/>
      </svg>}
      Continuar con Google
    </Button>
  );

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="w-full max-w-md">
          <div className="grid gap-2 text-center mb-6">
            <Logo className="h-12 w-12 mx-auto" />
            <h1 className="text-3xl font-bold">Billetera Sabia</h1>
            <p className="text-balance text-muted-foreground">
              Toma el control de tus finanzas
            </p>
          </div>
          <Card>
            <CardHeader>
              <CardTitle>Inicia Sesión</CardTitle>
              <CardDescription>
                Ingresa tus datos para acceder a tu panel.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <LoginForm />
               {googleButton}
            </CardContent>
          </Card>
        </div>
    </div>
  );
}
