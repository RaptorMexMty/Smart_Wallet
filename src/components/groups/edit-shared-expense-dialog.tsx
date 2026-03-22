'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { SharedExpenseForm } from './shared-expense-form';
import { useToast } from '@/hooks/use-toast';
import type { Group, SharedExpense, UserProfile } from '@/lib/types';
import { useUser } from '@/firebase';

interface EditSharedExpenseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expense: SharedExpense;
  group: Group;
}

export function EditSharedExpenseDialog({ open, onOpenChange, expense, group }: EditSharedExpenseDialogProps) {
  const { toast } = useToast();
  const { userProfile } = useUser();

  const handleSuccess = (expenseDescription: string) => {
    onOpenChange(false);
    toast({
      title: 'Gasto Actualizado',
      description: `El gasto "${expenseDescription}" ha sido actualizado.`,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Editar Gasto Compartido</DialogTitle>
          <DialogDescription>
            Modifica los detalles del gasto. Los saldos se recalcularán automáticamente.
          </DialogDescription>
        </DialogHeader>
        <SharedExpenseForm
          group={group}
          userProfile={userProfile}
          expense={expense}
          onSuccess={handleSuccess}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
