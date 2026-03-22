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
import { useFirebase } from '@/firebase';
import { doc, runTransaction } from 'firebase/firestore';
import type { SharedExpense, Group, Transaction } from '@/lib/types';
import { Loader2 } from 'lucide-react';

interface DeleteSharedExpenseDialogProps {
  expense: SharedExpense;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteSharedExpenseDialog({ expense, open, onOpenChange }: DeleteSharedExpenseDialogProps) {
  const { toast } = useToast();
  const { firestore } = useFirebase();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    setIsDeleting(true);

    try {
      await runTransaction(firestore, async (transaction) => {
        const groupRef = doc(firestore, 'groups', expense.groupId);
        const expenseRef = doc(firestore, `groups/${expense.groupId}/expenses`, expense.id);

        const groupDoc = await transaction.get(groupRef);
        if (!groupDoc.exists()) {
          throw new Error('El grupo asociado a este gasto no existe.');
        }

        const currentGroupData = groupDoc.data() as Group;
        const newBalances = { ...currentGroupData.balances };
        
        // Revert balance changes:
        newBalances[expense.payerId] = (newBalances[expense.payerId] || 0) - expense.amountTotal;
        expense.splits.forEach(split => {
          if (expense.participants.some(p => p.userId === split.userId)) {
             newBalances[split.userId] = (newBalances[split.userId] || 0) + split.amount;
          }
        });

        transaction.update(groupRef, { balances: newBalances });
        
        // Revert personal account transaction if it exists
        if (expense.linkedTransactionId) {
            const linkedTxRef = doc(firestore, 'transactions', expense.linkedTransactionId);
            const linkedTxDoc = await transaction.get(linkedTxRef);
            if (linkedTxDoc.exists()) {
                const txData = linkedTxDoc.data() as Transaction;
                const accountRef = doc(firestore, 'accounts', txData.cuentaId);
                const accountDoc = await transaction.get(accountRef);
                if(accountDoc.exists()){
                    // It was a gasto, so add the amount back to the balance
                    transaction.update(accountRef, { balance: accountDoc.data().balance + txData.monto });
                }
                transaction.delete(linkedTxRef);
            }
        }


        // Delete the expense document
        transaction.delete(expenseRef);
      });

      toast({ title: 'Éxito', description: 'El gasto ha sido eliminado y los saldos han sido ajustados.' });
      onOpenChange(false);

    } catch (error: any) {
      console.error("Error deleting shared expense: ", error);
      toast({
        variant: 'destructive',
        title: 'Error al eliminar',
        description: error.message || 'No se pudo eliminar el gasto compartido.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Estás seguro de eliminar este gasto?</AlertDialogTitle>
          <AlertDialogDescription>
            Estás a punto de eliminar el gasto "{expense.description}". Esta acción no se puede deshacer y los saldos del grupo serán recalculados.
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
            Eliminar Gasto
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
