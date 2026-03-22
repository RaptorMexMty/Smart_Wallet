'use client';

import { useState } from 'react';
import { MoreHorizontal, Edit, Trash2, HandCoins } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import type { Transaction, Account, Business } from '@/lib/types';
import { EditTransactionDialog } from '@/components/transactions/edit-transaction-dialog';
import { DeleteTransactionDialog } from '@/components/transactions/delete-transaction-dialog';
import { useToast } from '@/hooks/use-toast';

interface InstallmentPurchaseActionsProps {
  purchase: Transaction;
  accounts: Account[] | null;
  businesses: Business[] | null;
}

export function InstallmentPurchaseActions({ purchase, accounts, businesses }: InstallmentPurchaseActionsProps) {
  const [isEditDialogOpen, setEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const { toast } = useToast();

  const handlePay = () => {
    // Placeholder for future implementation
    toast({
        title: "Función en desarrollo",
        description: "Próximamente podrás registrar abonos a tus compras a meses.",
    })
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0">
                <MoreHorizontal className="h-4 w-4" />
                <span className="sr-only">Abrir menú de acciones</span>
            </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={handlePay}>
                <HandCoins className="mr-2 h-4 w-4"/>
                Abonar Pago
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setEditDialogOpen(true)}>
                <Edit className="mr-2 h-4 w-4"/>
                Editar
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setDeleteDialogOpen(true)} className="text-red-500 focus:text-red-500">
                <Trash2 className="mr-2 h-4 w-4"/>
                Eliminar
            </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <EditTransactionDialog
        transaction={purchase}
        accounts={accounts}
        businesses={businesses}
        open={isEditDialogOpen}
        onOpenChange={setEditDialogOpen}
      />
      <DeleteTransactionDialog
        transaction={purchase}
        open={isDeleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
      />
    </>
  );
}
