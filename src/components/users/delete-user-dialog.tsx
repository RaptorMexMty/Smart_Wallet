'use client';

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
import { useToast } from '@/hooks/use-toast';
import { useFirebase } from '@/firebase/provider';
import { useUser } from '@/firebase/auth/use-user';
import { doc, deleteDoc } from 'firebase/firestore';
import type { UserProfile } from '@/lib/types';
import { useState } from 'react';
import { Loader2 } from 'lucide-react';

interface DeleteUserDialogProps {
  user: UserProfile;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteUserDialog({ user: targetUser, open, onOpenChange }: DeleteUserDialogProps) {
  const { toast } = useToast();
  const { user } = useUser();
  const { firestore } = useFirebase();
  const [isDeleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!user || !firestore) {
      toast({ variant: 'destructive', title: 'Error', description: 'Debes iniciar sesión.' });
      return;
    }
     if (user.uid === targetUser.uid) {
      toast({ variant: 'destructive', title: 'Error', description: 'No puedes eliminarte a ti mismo.' });
      return;
    }
    setDeleting(true);
    try {
        const docRef = doc(firestore, `users`, targetUser.uid);
        // Note: This only deletes the Firestore document, not the Firebase Auth user.
        // A cloud function would be needed to delete the auth user.
        await deleteDoc(docRef);
        toast({ title: 'Éxito', description: `Usuario ${targetUser.nombre} eliminado.`});
        onOpenChange(false);
    } catch (error) {
        console.error("Error deleting user:", error);
        toast({ variant: 'destructive', title: 'Error', description: 'No se pudo eliminar el usuario.' });
    } finally {
        setDeleting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Estás seguro de eliminar este usuario?</AlertDialogTitle>
          <AlertDialogDescription>
            Estás a punto de eliminar a '{targetUser.nombre}'. Esta acción no se puede deshacer y eliminará sus datos de la base de datos.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            disabled={isDeleting}
          >
            {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Eliminar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
