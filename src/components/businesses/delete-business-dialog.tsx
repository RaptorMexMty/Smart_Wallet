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
import type { Business } from '@/lib/types';
import { useState } from 'react';
import { Loader2 } from 'lucide-react';

interface DeleteBusinessDialogProps {
  business: Business;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteBusinessDialog({ business, open, onOpenChange }: DeleteBusinessDialogProps) {
  const { toast } = useToast();
  const { user } = useUser();
  const { firestore } = useFirebase();
  const [isDeleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!user || !firestore) {
      toast({ variant: 'destructive', title: 'Error', description: 'Debes iniciar sesión.' });
      return;
    }
    setDeleting(true);
    try {
        const docRef = doc(firestore, `businesses`, business.id);
        await deleteDoc(docRef);
        toast({ title: 'Éxito', description: `El negocio "${business.name}" ha sido eliminado.`});
        onOpenChange(false);
    } catch (error) {
        console.error("Error deleting business:", error);
        toast({ variant: 'destructive', title: 'Error', description: 'No se pudo eliminar el negocio.' });
    } finally {
        setDeleting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Estás seguro de eliminar el negocio?</AlertDialogTitle>
          <AlertDialogDescription>
            Estás a punto de eliminar el negocio "{business.name}". Esta acción no se puede deshacer y también eliminará sus movimientos asociados.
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
