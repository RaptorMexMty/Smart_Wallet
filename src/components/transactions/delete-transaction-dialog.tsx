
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
import { useToast } from '@/hooks/use-toast';
import { useFirebase } from '@/firebase/provider';
import { useUser } from '@/firebase/auth/use-user';
import { doc, runTransaction } from 'firebase/firestore';
import type { Transaction, Account } from '@/lib/types';
import { Loader2 } from 'lucide-react';

interface DeleteTransactionDialogProps {
  transaction: Transaction;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteTransactionDialog({ transaction, open, onOpenChange }: DeleteTransactionDialogProps) {
  const { toast } = useToast();
  const { user } = useUser();
  const { firestore } = useFirebase();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!user) {
      toast({ variant: 'destructive', title: 'Error', description: 'Debes iniciar sesión.' });
      return;
    }
    setIsDeleting(true);

    try {
        await runTransaction(firestore, async (tx) => {
            const transactionRef = doc(firestore, 'transactions', transaction.id);
            const accountRef = doc(firestore, 'accounts', transaction.cuentaId);

            const [txDoc, accountDoc] = await Promise.all([
                tx.get(transactionRef),
                tx.get(accountRef)
            ]);

            if (!txDoc.exists()) throw new Error("La transacción que intentas eliminar ya no existe.");
            
            if (accountDoc.exists()) {
                const accountData = accountDoc.data() as Account;
                const isCredit = accountData.type === 'deuda';
                const amountToRevert = transaction.tipoMovimiento === 'gasto'
                    ? (isCredit ? transaction.monto : transaction.monto)
                    : (isCredit ? -transaction.monto : -transaction.monto);
                
                tx.update(accountRef, { balance: accountData.balance + amountToRevert });
            } else {
                console.warn(`La cuenta ${transaction.cuentaId} no fue encontrada, no se pudo revertir el saldo.`);
            }

            tx.delete(transactionRef);
        });

      toast({ title: 'Éxito', description: 'El registro ha sido eliminado y el saldo ha sido ajustado.' });
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error deleting transaction: ", error);
      toast({
        variant: 'destructive',
        title: 'Error al eliminar',
        description: error.message || 'No se pudo eliminar el registro.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Estás seguro de eliminar este registro?</AlertDialogTitle>
          <AlertDialogDescription>
            Estás a punto de eliminar el registro con folio "{transaction.folio}". Esta acción no se puede deshacer y el saldo de la cuenta asociada será ajustado.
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
            Eliminar Registro
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
