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
import type { Group, UserProfile } from '@/lib/types';

interface AddSharedExpenseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
  group: Group;
  userProfile: UserProfile | null;
}

export function AddSharedExpenseDialog({ open, onOpenChange, children, group, userProfile }: AddSharedExpenseDialogProps) {
  const { toast } = useToast();

  const handleSuccess = (expenseDescription: string) => {
    onOpenChange(false);
    toast({
      title: 'Gasto Agregado',
      description: `El gasto "${expenseDescription}" ha sido agregado al grupo.`,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {children}
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Añadir Gasto Compartido</DialogTitle>
          <DialogDescription>
            Registra un nuevo gasto para el grupo y cómo se dividirá entre los miembros.
          </DialogDescription>
        </DialogHeader>
        <SharedExpenseForm
          group={group}
          userProfile={userProfile}
          onSuccess={handleSuccess}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
