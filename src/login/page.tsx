'use client';

import { useState } from 'react';
import { useFirebase } from '@/firebase';
import { useRouter } from 'next/navigation';
import { signInWithPopup, GoogleAuthProvider, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Logo } from '@/components/icons';
import { Loader2, Eye, EyeOff } from 'lucide-react';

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
    case 'weak-password':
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
  const { auth } = useFirebase();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      // The AuthGate will handle redirection upon successful authentication and profile load.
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

function RegisterForm() {
  const { auth, firestore } = useFirebase();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast({ variant: "destructive", title: "Error", description: "Las contraseñas no coinciden." });
      return;
    }
    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Create user profile with 'active' status and default permissions for a standard user
      await setDoc(doc(firestore, "users", user.uid), {
        uid: user.uid,
        displayName: name,
        email: user.email,
        rol: 'user',
        status: 'activo',
        permisos: { verPanel: true, verCuentas: true, verRegistros: true, registrarGastos: true, verGrupos: true, crearGrupos: true, verNegocios: true, configuracion: true, administrarUsuarios: false },
        createdAt: serverTimestamp(),
      });
      // The RootLayout will handle redirection
    } catch (error: any) {
      const friendlyMessage = getAuthErrorMessage(error.code);
      toast({ variant: "destructive", title: "Error de Registro", description: friendlyMessage });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleRegister}>
      <div className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="name">Nombre Completo</Label>
          <Input id="name" placeholder="John Doe" required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" placeholder="m@ejemplo.com" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="grid gap-2 relative">
            <Label htmlFor="password">Contraseña</Label>
            <Input id="password" type={showPassword ? "text" : "password"} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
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
          <div className="grid gap-2 relative">
            <Label htmlFor="confirm-password">Confirmar Contraseña</Label>
            <Input id="confirm-password" type={showConfirmPassword ? "text" : "password"} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" />
             <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-1 top-7 h-7 w-7 text-muted-foreground"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? <Loader2 className="animate-spin" /> : "Crear Cuenta"}
        </Button>
      </div>
    </form>
  );
}


export default function LoginPage() {
  const { auth, firestore } = useFirebase();
  const { toast } = useToast();
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    const provider = new GoogleAuthProvider();
    setGoogleLoading(true);
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      const userRef = doc(firestore, "users", user.uid);
      const userDoc = await getDoc(userRef);

      // If user document does not exist, create it with default user role.
      // If it exists, we respect the existing data (e.g., if they are already an admin).
      if (!userDoc.exists()) {
        await setDoc(userRef, {
            uid: user.uid,
            displayName: user.displayName,
            email: user.email,
            rol: 'user', // Default role for new sign-ups
            status: 'activo',
            permisos: { verPanel: true, verCuentas: true, verRegistros: true, registrarGastos: true, verGrupos: true, crearGrupos: true, verNegocios: true, configuracion: true, administrarUsuarios: false },
            createdAt: serverTimestamp(),
            avatar: user.photoURL
        }, { merge: true }); // Use merge to be safe
      }
      // The RootLayout will handle redirection after profile data is loaded.
    } catch (error: any) {
      if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
        // Silently handle the error as it's a user action, not a system error.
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
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Iniciar Sesión</TabsTrigger>
              <TabsTrigger value="register">Registrarse</TabsTrigger>
            </TabsList>
            <TabsContent value="login">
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
            </TabsContent>
            <TabsContent value="register">
              <Card>
                <CardHeader>
                  <CardTitle>Regístrate</CardTitle>
                  <CardDescription>
                    Crea tu cuenta para empezar a organizar tus finanzas.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <RegisterForm />
                  {googleButton}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
    </div>
  );
}
