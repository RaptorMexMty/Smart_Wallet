'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { TransactionForm } from './transaction-form';
import { useToast } from '@/hooks/use-toast';
import type { Transaction, Account, Business } from '@/lib/types';

interface EditTransactionDialogProps {
  transaction: Transaction;
  accounts: Account[] | null;
  businesses: Business[] | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditTransactionDialog({ transaction, accounts, businesses, open, onOpenChange }: EditTransactionDialogProps) {
  const { toast } = useToast();

  const handleSuccess = (folio: string) => {
    onOpenChange(false);
    toast({
      title: "Registro Actualizado",
      description: `El movimiento con folio "${folio}" ha sido actualizado.`,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Editar Registro</DialogTitle>
          <DialogDescription>
            Modifica los detalles de la transacción. El saldo de la cuenta se ajustará automáticamente.
          </DialogDescription>
        </DialogHeader>
        <TransactionForm
          transaction={transaction}
          allAccounts={accounts}
          businesses={businesses}
          onSuccess={handleSuccess}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
