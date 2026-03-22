'use client';

import { useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardDescription,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import type { UserProfile } from '@/lib/types';
import { Loader2 } from 'lucide-react';
import { useFirebase } from '@/firebase';
import { doc, updateDoc } from 'firebase/firestore';


interface DangerZoneProps {
  userProfile: UserProfile | null;
}

export function DangerZone({ userProfile }: DangerZoneProps) {
  const { toast } = useToast();
  const { firestore } = useFirebase();
  const [isDialogOpen, setDialogOpen] = useState(false);
  const [isLoading, setLoading] = useState(false);

  const handleSoftDelete = async () => {
    if (!userProfile || !firestore) return;
    setLoading(true);

    try {
        const userRef = doc(firestore, 'users', userProfile.uid);
        await updateDoc(userRef, { status: 'inactive' });
        // In a real app, you might want to sign the user out here
        // await signOut(auth);
        
        toast({
            title: 'Cuenta Desactivada',
            description: 'Tu cuenta ha sido marcada como inactiva. Serás desconectado.',
        });
        setDialogOpen(false);
    } catch (error) {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'No se pudo desactivar tu cuenta.',
        });
    } finally {
        setLoading(false);
    }

  };

  return (
    <>
      <Card className="border-destructive">
        <CardHeader>
          <CardTitle className="text-destructive">Zona de Peligro</CardTitle>
          <CardDescription>
            Acciones permanentes e irreversibles.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" onClick={() => setDialogOpen(true)}>
            Desactivar Cuenta
          </Button>
           <p className="text-sm text-muted-foreground mt-2">
            Tu cuenta se marcará como inactiva y no podrás iniciar sesión.
          </p>
        </CardContent>
      </Card>

      <AlertDialog open={isDialogOpen} onOpenChange={setDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás absolutamente seguro?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción marcará tu cuenta como inactiva. No podrás iniciar sesión hasta que un administrador la reactive.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleSoftDelete}
              disabled={isLoading}
              className="bg-destructive hover:bg-destructive/90"
            >
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Sí, desactivar mi cuenta
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
