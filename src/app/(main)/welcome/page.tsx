'use client';

import { useUser } from '@/firebase/auth/use-user';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';

export default function WelcomePage() {
  const { userProfile } = useUser();


  if (!userProfile) {
    return (
      <div className="flex justify-center items-center h-full">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <>
      <PageHeader title={`¡Hola, ${userProfile?.nombre || userProfile?.email}!`} />
      <Card>
        <CardHeader>
          <CardTitle>Te damos la bienvenida a Smart Wallet (Prueba de GitHub Exitosa) 🚀</CardTitle>
          <CardDescription>
            Tu asistente financiero inteligente está listo para ayudarte.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p>
            Desde aquí puedes empezar a tomar el control de tus finanzas. Navega por los módulos del menú para registrar tus cuentas, transacciones y mucho más.
          </p>
          <p className="mt-4 text-sm text-muted-foreground">
            Actualmente has iniciado sesión como: <span className="font-semibold capitalize">{userProfile?.rol}</span>.
          </p>
        </CardContent>
      </Card>
    </>
  );
}
