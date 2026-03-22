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
import type { Group } from '@/lib/types';


interface EditGroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  group: Group;
}

export function EditGroupDialog({ open, onOpenChange, group }: EditGroupDialogProps) {
  const { toast } = useToast();

  const handleSuccess = (groupName: string) => {
    onOpenChange(false);
    toast({
      title: 'Grupo Actualizado',
      description: `El grupo "${groupName}" ha sido actualizado correctamente.`,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar Grupo</DialogTitle>
          <DialogDescription>
            Actualiza los detalles de tu grupo.
          </DialogDescription>
        </DialogHeader>
        <GroupForm
          group={group}
          onSuccess={handleSuccess}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
