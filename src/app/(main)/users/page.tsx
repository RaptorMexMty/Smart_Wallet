'use client';

import { useState, useMemo } from 'react';
import { useCollection, useFirebase } from '@/firebase';
import { collection, query, limit } from 'firebase/firestore';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { PlusCircle, Loader2 } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { AddUserDialog } from '@/components/users/add-user-dialog';
import type { UserProfile } from '@/lib/types';
import { UserActions } from '@/components/users/user-actions';

export default function UsersPage() {
  const [isAddUserOpen, setAddUserOpen] = useState(false);
  const { firestore } = useFirebase();

  const usersQuery = useMemo(() => firestore ? query(collection(firestore, 'users'), limit(100)) : null, [firestore]);
  const { data: users, isLoading: isUsersLoading } = useCollection<UserProfile>(usersQuery);

  
  if (isUsersLoading) {
    return (
        <div className="flex justify-center items-center h-48">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
    );
  }

  return (
    <>
      <PageHeader title="Gestión de Usuarios">
        <AddUserDialog open={isAddUserOpen} onOpenChange={setAddUserOpen}>
            <Button size="sm" className="h-8 gap-1">
                <PlusCircle className="h-3.5 w-3.5" />
                <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                Agregar Usuario
                </span>
            </Button>
        </AddUserDialog>
      </PageHeader>
      
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Fecha de Creación</TableHead>
              <TableHead>
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users && users.map((user) => (
              <TableRow key={user.uid}>
                <TableCell className="font-medium">{user.nombre || user.email}</TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>
                  <Badge variant={user.rol === 'administrador' ? 'default' : 'secondary'}>
                    {user.rol}
                  </Badge>
                </TableCell>
                <TableCell>
                  {user.createdAt
                    ? user.createdAt.toDate().toLocaleDateString()
                    : 'N/A'}
                </TableCell>
                <TableCell>
                  <UserActions user={user} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
