'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { GroupForm } from './group-form';
import { useToast } from '@/hooks/use-toast';
import type { UserProfile } from '@/lib/types';


interface AddGroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
  userProfile: UserProfile | null;
}

export function AddGroupDialog({ open, onOpenChange, children, userProfile }: AddGroupDialogProps) {
  const { toast } = useToast();

  const handleSuccess = (groupName: string) => {
    onOpenChange(false);
    toast({
      title: 'Grupo Creado',
      description: `El grupo "${groupName}" ha sido creado correctamente.`,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {children}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Crear Nuevo Grupo</DialogTitle>
          <DialogDescription>
            Crea un grupo para compartir y dividir gastos. Podrás invitar a más miembros después.
          </DialogDescription>
        </DialogHeader>
        <GroupForm
          onSuccess={handleSuccess}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
