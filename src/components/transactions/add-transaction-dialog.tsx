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
import { Button } from '../ui/button';
import { PlusCircle } from 'lucide-react';
import type { Account, Business } from '@/lib/types';


interface AddTransactionDialogProps {
    accounts: Account[] | null;
    businesses: Business[] | null;
    preselectedFuente?: 'personal' | 'negocio';
}

export function AddTransactionDialog({ accounts, businesses, preselectedFuente }: AddTransactionDialogProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  
  const handleSuccess = (folio: string) => {
    setOpen(false);
    toast({
      title: "Registro Agregado",
      description: `El movimiento con folio "${folio}" ha sido agregado correctamente.`,
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
        <Button size="sm" className="h-8 gap-1" onClick={() => setOpen(true)}>
            <PlusCircle className="h-3.5 w-3.5" />
            <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
              Agregar Registro
            </span>
        </Button>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Agregar Nuevo Registro</DialogTitle>
          <DialogDescription>
            Registra un nuevo movimiento financiero siguiendo los pasos.
          </DialogDescription>
        </DialogHeader>
        <TransactionForm
          allAccounts={accounts}
          businesses={businesses}
          onSuccess={handleSuccess}
          onCancel={() => setOpen(false)}
          preselectedFuente={preselectedFuente}
        />
      </DialogContent>
    </Dialog>
  );
}
