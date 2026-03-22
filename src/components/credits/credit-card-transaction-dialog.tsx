'use client';

import { useState, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { TransactionForm } from '@/components/transactions/transaction-form';
import { useToast } from '@/hooks/use-toast';
import type { Account, Business } from '@/lib/types';
import { Button } from '../ui/button';
import { ShoppingCart } from 'lucide-react';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useFirebase } from '@/firebase/provider';
import { query, collection } from 'firebase/firestore';

interface CreditCardTransactionDialogProps {
  credits: Account[];
}

export function CreditCardTransactionDialog({ credits }: CreditCardTransactionDialogProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const { firestore } = useFirebase();
  
  const accountsQuery = useMemo(() => firestore ? query(collection(firestore, 'accounts')) : null, [firestore]);
  const businessesQuery = useMemo(() => firestore ? query(collection(firestore, 'businesses')) : null, [firestore]);
  
  const { data: accounts } = useCollection<Account>(accountsQuery);
  const { data: businesses } = useCollection<Business>(businessesQuery);

  const handleSuccess = (folio: string) => {
    setOpen(false);
    toast({
      title: "Compra Registrada",
      description: `La compra ha sido registrada con el folio ${folio}.`,
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
         <Button variant="outline" size="sm" className="h-8 gap-1" disabled={credits.length === 0}>
            <ShoppingCart className="h-3.5 w-3.5" />
             <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
              Registrar Compra
            </span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Registrar Compra con Tarjeta</DialogTitle>
          <DialogDescription>
            Añade un nuevo gasto realizado con una de tus tarjetas de crédito.
          </DialogDescription>
        </DialogHeader>
        <TransactionForm
          allAccounts={accounts}
          businesses={businesses}
          onSuccess={handleSuccess}
          onCancel={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
