'use client';

import { useState } from 'react';
import { MoreHorizontal } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import type { SharedExpense, Group } from '@/lib/types';
import { useUser } from '@/firebase/auth/use-user';
import { DeleteSharedExpenseDialog } from './delete-shared-expense-dialog';
import { EditSharedExpenseDialog } from './edit-shared-expense-dialog';

interface SharedExpenseActionsProps {
  expense: SharedExpense;
  group: Group;
}

export function SharedExpenseActions({ expense, group }: SharedExpenseActionsProps) {
  const [isEditDialogOpen, setEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const { user } = useUser();
  
  const member = group.members.find(m => m.userId === user?.uid);
  const canPerformAction = member?.role === 'admin' || member?.role === 'owner';

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0" disabled={!canPerformAction}>
            <span className="sr-only">Abrir menú</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setEditDialogOpen(true)}>
            Editar
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => setDeleteDialogOpen(true)}
            className="text-red-500 focus:text-red-500"
          >
            Eliminar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <EditSharedExpenseDialog
        expense={expense}
        group={group}
        open={isEditDialogOpen}
        onOpenChange={setEditDialogOpen}
      />
      <DeleteSharedExpenseDialog
        expense={expense}
        open={isDeleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
      />
    </>
  );
}
