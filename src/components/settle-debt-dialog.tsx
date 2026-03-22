'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useFirebase } from '@/firebase/provider';
import { useUser } from '@/firebase/auth/use-user';
import { runTransaction, doc, collection, serverTimestamp } from 'firebase/firestore';
import type { Group, UserProfile } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

interface SettleDebtDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  group: Group;
  fromUser: { userId: string; name: string };
  toUser: { userId: string; name: string };
  amount: number;
}

export function SettleDebtDialog({ open, onOpenChange, group, fromUser, toUser, amount }: SettleDebtDialogProps) {
  const { toast } = useToast();
  const { firestore } = useFirebase();
  const { userProfile } = useUser();
  const [isLoading, setIsLoading] = useState(false);

  const handleSettle = async () => {
    if(!userProfile) return;
    setIsLoading(true);
    try {
      await runTransaction(firestore, async (transaction) => {
        const groupRef = doc(firestore, 'groups', group.id);
        const groupDoc = await transaction.get(groupRef);
        if (!groupDoc.exists()) {
          throw new Error('El grupo no existe.');
        }
        const currentGroupData = groupDoc.data() as Group;

        // 1. Create Settlement Record
        const settlementRef = doc(collection(firestore, `groups/${group.id}/settlements`));
        const settlementData = {
          id: settlementRef.id,
          groupId: group.id,
          fromUserId: fromUser.userId,
          fromUserName: fromUser.name,
          toUserId: toUser.userId,
          toUserName: toUser.name,
          amount,
          date: serverTimestamp(),
          createdAt: serverTimestamp(),
        };
        transaction.set(settlementRef, settlementData);
        
        // 2. Adjust Balances
        const newBalances = { ...currentGroupData.balances };
        newBalances[fromUser.userId] = (newBalances[fromUser.userId] || 0) + amount;
        newBalances[toUser.userId] = (newBalances[toUser.userId] || 0) - amount;
        
        transaction.update(groupRef, { balances: newBalances });
      });

      toast({
        title: 'Deuda Saldada',
        description: `Has registrado un pago de ${formatCurrency(amount)} a ${toUser.name}.`,
      });
      onOpenChange(false);

    } catch (error: any) {
      console.error('Error settling debt:', error);
      toast({
        variant: 'destructive',
        title: 'Error al saldar',
        description: error.message || 'No se pudo registrar la liquidación.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Saldar Deuda</DialogTitle>
          <DialogDescription>
            Confirma que has pagado <span className="font-bold">{formatCurrency(amount)}</span> a <span className="font-bold">{toUser.name}</span>. Esto ajustará los balances del grupo.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isLoading}>Cancelar</Button>
          <Button onClick={handleSettle} disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Confirmar Pago
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
