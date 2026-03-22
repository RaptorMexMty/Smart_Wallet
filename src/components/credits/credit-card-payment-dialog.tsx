'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { CreditCardPaymentForm } from './credit-card-payment-form';
import { useToast } from '@/hooks/use-toast';
import type { Account, Transaction } from '@/lib/types';
import { Button } from '../ui/button';
import { WalletCards } from 'lucide-react';

interface CreditCardPaymentDialogProps {
  credits: Account[];
  accounts: Account[];
  transactions: Transaction[] | null;
}

export function CreditCardPaymentDialog({ credits, accounts, transactions }: CreditCardPaymentDialogProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const handleSuccess = (folio: string) => {
    setOpen(false);
    toast({
      title: "Pago Realizado",
      description: `El pago a la tarjeta ha sido registrado con el folio ${folio}.`,
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="h-8 gap-1" disabled={credits.length === 0 || accounts.length === 0}>
            <WalletCards className="h-3.5 w-3.5" />
            <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
              Pagar Tarjeta
            </span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Realizar Pago a Tarjeta</DialogTitle>
          <DialogDescription>
            Registra un pago a tu tarjeta de crédito desde una de tus cuentas.
          </DialogDescription>
        </DialogHeader>
        <CreditCardPaymentForm
          credits={credits}
          accounts={accounts}
          transactions={transactions}
          onSuccess={handleSuccess}
          onCancel={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
