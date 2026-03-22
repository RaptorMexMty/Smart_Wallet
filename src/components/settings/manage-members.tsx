'use client';

import { useCollection, useUser, useFirebase } from '@/firebase';
import type { UserProfile } from '@/lib/types';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Loader2, PlusCircle } from 'lucide-react';
import { Button } from '../ui/button';
import { useState, useMemo } from 'react';
import { Avatar, AvatarImage, AvatarFallback } from '../ui/avatar';
import { AddUserDialog } from '../users/add-user-dialog';
import { UserActions } from '../users/user-actions';
import { collection, query } from 'firebase/firestore';

export function ManageMembers() {
  const { firestore } = useFirebase();
  const [isAddUserOpen, setAddUserOpen] = useState(false);

  const usersQuery = useMemo(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'users'));
  }, [firestore]);

  const { data: users, isLoading } = useCollection<UserProfile>(usersQuery);

  if (isLoading) {
    return (
      <Card>
         <CardHeader>
            <CardTitle>Gestionar Miembros</CardTitle>
            <CardDescription>
                Añade nuevos miembros a la plataforma o edita sus roles.
            </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center items-center h-48">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
            <CardTitle>Gestionar Miembros</CardTitle>
            <CardDescription>
            Añade nuevos miembros a la plataforma o edita sus roles.
            </CardDescription>
        </div>
         <AddUserDialog open={isAddUserOpen} onOpenChange={setAddUserOpen}>
            <Button size="sm" className="h-8 gap-1">
                <PlusCircle className="h-3.5 w-3.5" />
                <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                Añadir Miembro
                </span>
            </Button>
        </AddUserDialog>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Correo Electrónico</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users?.map((user) => (
              <TableRow key={user.uid}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                        <AvatarImage src={user.avatar} />
                        <AvatarFallback>{user.nombre?.charAt(0) || user.email?.charAt(0) || '?'}</AvatarFallback>
                    </Avatar>
                    <span className="font-medium">{user.nombre || user.email}</span>
                  </div>
                </TableCell>
                 <TableCell className="text-muted-foreground">{user.email}</TableCell>
                <TableCell>
                  <Badge variant={user.rol === 'administrador' ? 'default' : 'secondary'}>
                    {user.rol}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                    <UserActions key={`actions-${user.uid}`} user={user} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
