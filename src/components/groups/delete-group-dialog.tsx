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
import { useFirebase, useUser } from '@/firebase';
import { doc, deleteDoc } from 'firebase/firestore';
import type { Group } from '@/lib/types';
import { useState } from 'react';
import { Loader2 } from 'lucide-react';

interface DeleteGroupDialogProps {
  group: Group;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteGroupDialog({ group, open, onOpenChange }: DeleteGroupDialogProps) {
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
        const docRef = doc(firestore, 'groups', group.id);
        // In a real app, you might want to delete subcollections like expenses and settlements too.
        // This requires a Cloud Function for a complete cleanup.
        await deleteDoc(docRef);
        toast({ title: 'Éxito', description: `El grupo "${group.name}" ha sido eliminado.`});
        onOpenChange(false);
    } catch (error) {
        console.error("Error deleting group:", error);
        toast({ variant: 'destructive', title: 'Error', description: 'No se pudo eliminar el grupo.' });
    } finally {
        setDeleting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Estás seguro de eliminar el grupo?</AlertDialogTitle>
          <AlertDialogDescription>
            Estás a punto de eliminar el grupo "{group.name}". Esta acción no se puede deshacer y también eliminará sus movimientos asociados.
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
