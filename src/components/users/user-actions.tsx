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
import type { UserProfile } from '@/lib/types';
import { EditUserDialog } from './edit-user-dialog';
import { DeleteUserDialog } from './delete-user-dialog';
import { useUser } from '@/firebase/auth/use-user';

function UserActions({ user: targetUser }: { user: UserProfile }) {
  const [isEditDialogOpen, setEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const { user } = useUser();
  
  const isSelf = user?.uid === targetUser.uid;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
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
            disabled={isSelf}
          >
            Eliminar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      
      <EditUserDialog
        key={`edit-${targetUser.uid}`}
        user={targetUser}
        open={isEditDialogOpen}
        onOpenChange={setEditDialogOpen}
      />
      <DeleteUserDialog
        key={`delete-${targetUser.uid}`}
        user={targetUser}
        open={isDeleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
      />
    </>
  );
}

export { UserActions };
