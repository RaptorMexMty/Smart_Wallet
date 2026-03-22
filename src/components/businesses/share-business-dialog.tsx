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
import { doc, arrayUnion, arrayRemove, collection, query, updateDoc } from 'firebase/firestore';
import type { Business, UserProfile } from '@/lib/types';
import { Loader2, Search, X } from 'lucide-react';
import { Avatar, AvatarImage, AvatarFallback } from '../ui/avatar';
import { ScrollArea } from '../ui/scroll-area';

interface ShareBusinessDialogProps {
  business: Business;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ShareBusinessDialog({ business, open, onOpenChange }: ShareBusinessDialogProps) {
  const { toast } = useToast();
  const { firestore } = useFirebase();
  const { user } = useUser();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const usersQuery = useMemo(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'users'));
  }, [firestore]);

  const { data: allUsers, isLoading: isLoadingUsers } = useCollection<UserProfile>(usersQuery);

  const availableUsers = useMemo(() => {
    if (!allUsers) return [];
    const sharedIds = new Set(business.sharedWith || []);
    return allUsers.filter(u => 
        !sharedIds.has(u.uid) &&
        u.uid !== business.userId &&
        ((u.nombre || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
         (u.email || '').toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [allUsers, business, searchTerm]);

  const sharedUsers = useMemo(() => {
    if(!allUsers || !business.sharedWith) return [];
    return allUsers.filter(u => business.sharedWith?.includes(u.uid));
  }, [allUsers, business.sharedWith]);

  const handleUpdateSharing = async (userToUpdate: UserProfile, action: 'add' | 'remove') => {
    setIsUpdating(true);
    if (!firestore) return;
    const businessRef = doc(firestore, 'businesses', business.id);
    const updateData = {
        sharedWith: action === 'add' ? arrayUnion(userToUpdate.uid) : arrayRemove(userToUpdate.uid)
    };

    try {
        await updateDoc(businessRef, updateData);
        toast({
            title: `Acceso ${action === 'add' ? 'Concedido' : 'Revocado'}`,
            description: `${userToUpdate.nombre || userToUpdate.email} ${action === 'add' ? 'ahora puede' : 'ya no puede'} ver este negocio.`
        });
    } catch(e: any) {
        toast({ variant: 'destructive', title: 'Error', description: 'No se pudo actualizar el acceso.' });
    } finally {
        setIsUpdating(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Compartir Negocio: {business.name}</DialogTitle>
          <DialogDescription>
            Concede acceso a otros usuarios para ver y registrar transacciones en este negocio.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
            <h3 className="text-sm font-medium">Usuarios con Acceso</h3>
            <div className="space-y-2">
                {sharedUsers.map(user => (
                    <div key={user.uid} className="flex items-center justify-between p-2 border rounded-md">
                        <div className="flex items-center gap-3">
                           <Avatar><AvatarImage src={user.avatar} /><AvatarFallback>{user.nombre?.charAt(0) || '?'}</AvatarFallback></Avatar>
                           <div>
                            <p className="font-semibold">{user.nombre || user.email}</p>
                            <p className="text-xs text-muted-foreground">{user.email}</p>
                           </div>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleUpdateSharing(user, 'remove')} disabled={isUpdating}>
                            <X className="w-4 h-4 text-red-500" />
                        </Button>
                    </div>
                ))}
                {sharedUsers.length === 0 && <p className="text-xs text-muted-foreground text-center py-2">Este negocio es privado.</p>}
            </div>
        </div>

        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nombre o correo para añadir..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8"
            />
          </div>

          <ScrollArea className="h-60">
            <div className="space-y-2 pr-4">
                {isLoadingUsers ? (
                    <div className="flex justify-center items-center h-48"><Loader2 className="animate-spin text-primary" /></div>
                ) : availableUsers.length > 0 ? (
                    availableUsers.map(user => (
                        <div key={user.uid} className="p-2 border rounded-md flex items-center justify-between hover:bg-muted/50">
                            <div className="flex items-center gap-3">
                                <Avatar><AvatarImage src={user.avatar} /><AvatarFallback>{user.nombre?.charAt(0) || '?'}</AvatarFallback></Avatar>
                                <div>
                                    <p className="font-semibold">{user.nombre || 'Usuario sin nombre'}</p>
                                    <p className="text-xs text-muted-foreground">{user.email}</p>
                                </div>
                            </div>
                            <Button size="sm" onClick={() => handleUpdateSharing(user, 'add')} disabled={isUpdating}>
                                {isUpdating ? <Loader2 className="animate-spin" /> : 'Añadir'}
                            </Button>
                        </div>
                    ))
                ) : (
                    <p className="text-sm text-muted-foreground text-center p-8">No se encontraron usuarios disponibles o todos ya tienen acceso.</p>
                )}
            </div>
          </ScrollArea>
        </div>
        <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cerrar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
