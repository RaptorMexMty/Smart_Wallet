'use client';

import { useState, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useFirebase } from '@/firebase/provider';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useUser } from '@/firebase/auth/use-user';
import { doc, arrayUnion, runTransaction, query, collection } from 'firebase/firestore';
import type { Group, UserProfile, GroupMember } from '@/lib/types';
import { Loader2, Search } from 'lucide-react';
import { Avatar, AvatarImage, AvatarFallback } from '../ui/avatar';
import { ScrollArea } from '../ui/scroll-area';

interface InviteMemberDialogProps {
  group: Group;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}

export function InviteMemberDialog({ group, open, onOpenChange, children }: InviteMemberDialogProps) {
  const { toast } = useToast();
  const { firestore } = useFirebase();
  const { user } = useUser();
  
  const [isAdding, setIsAdding] = useState<string | null>(null); // Store UID of user being added
  const [searchTerm, setSearchTerm] = useState('');

  const usersQuery = useMemo(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'users'));
  }, [firestore]);

  const { data: allUsers, isLoading: isLoadingUsers } = useCollection<UserProfile>(usersQuery);

  const availableUsers = useMemo(() => {
    if (!allUsers) return [];
    const memberIds = new Set(group.members.map(m => m.userId));
    return allUsers.filter(u => 
        u.status === 'activo' &&
        !memberIds.has(u.uid) &&
        ((u.nombre || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
         (u.email || '').toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [allUsers, group.members, searchTerm]);

  const handleAddMember = async (userToAdd: UserProfile) => {
    if (!userToAdd) return;
    setIsAdding(userToAdd.uid);

    try {
        const groupRef = doc(firestore, 'groups', group.id);
        
        await runTransaction(firestore, async (transaction) => {
            const groupDoc = await transaction.get(groupRef);
            if (!groupDoc.exists()) {
                throw new Error("El grupo ya no existe.");
            }

            const currentMembers = groupDoc.data().members || [];
            if (currentMembers.some(member => member.userId === userToAdd.uid)) {
                throw new Error('Este usuario ya es miembro del grupo.');
            }

            const newMember: GroupMember = {
                userId: userToAdd.uid,
                name: userToAdd.nombre || userToAdd.email,
                avatar: userToAdd.avatar || '',
                role: 'member',
            };
            
            transaction.update(groupRef, {
                members: arrayUnion(newMember),
                memberIds: arrayUnion(userToAdd.uid),
                [`balances.${userToAdd.uid}`]: 0
            });
        });
        
        toast({ title: '¡Miembro Agregado!', description: `${userToAdd.nombre || userToAdd.email} ha sido añadido al grupo.` });

    } catch(e: any) {
        console.error("Error adding member:", e);
        toast({ variant: 'destructive', title: 'Error', description: e.message || 'No se pudo agregar al miembro.' });
    } finally {
        setIsAdding(null);
    }
  }

  const resetState = () => {
    setSearchTerm('');
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {children}
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Invitar Miembro</DialogTitle>
          <DialogDescription>
            Busca y selecciona un usuario existente para añadirlo al grupo.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nombre o correo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8"
            />
          </div>

          <ScrollArea className="h-72">
            <div className="space-y-2 pr-4">
                {isLoadingUsers ? (
                    <div className="flex justify-center items-center h-48">
                        <Loader2 className="animate-spin text-primary" />
                    </div>
                ) : availableUsers.length > 0 ? (
                    availableUsers.map(user => (
                        <div key={user.uid} className="p-2 border rounded-md flex items-center justify-between hover:bg-muted/50">
                            <div className="flex items-center gap-3">
                                <Avatar>
                                    <AvatarImage src={user.avatar} />
                                    <AvatarFallback>{user.nombre?.charAt(0) || user.email?.charAt(0) || '?'}</AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className="font-semibold">{user.nombre || 'Usuario sin nombre'}</p>
                                    <p className="text-xs text-muted-foreground">{user.email}</p>
                                </div>
                            </div>
                            <Button size="sm" onClick={() => handleAddMember(user)} disabled={isAdding === user.uid}>
                                {isAdding === user.uid ? <Loader2 className="animate-spin" /> : 'Añadir'}
                            </Button>
                        </div>
                    ))
                ) : (
                    <p className="text-sm text-muted-foreground text-center p-8">No se encontraron usuarios disponibles.
                    </p>
                )}
            </div>
          </ScrollArea>
        </div>
        <DialogFooter>
            <Button variant="ghost" onClick={resetState}>Cerrar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
