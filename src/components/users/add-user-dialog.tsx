'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { UserForm } from './user-form';
import { useToast } from '@/hooks/use-toast';
import { Button } from '../ui/button';
import { PlusCircle } from 'lucide-react';

interface AddUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children?: React.ReactNode;
}

export function AddUserDialog({
  open,
  onOpenChange,
  children
}: AddUserDialogProps) {
  const { toast } = useToast();
  
  const handleSuccess = () => {
    onOpenChange(false);
    // Toast is now handled inside the form for more specific messages
  };

  const trigger = children || (
    <Button size="sm" className="h-8 gap-1" onClick={() => onOpenChange(true)}>
        <PlusCircle className="h-3.5 w-3.5" />
        <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
          Agregar Usuario
        </span>
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
        {trigger}
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Agregar Nuevo Usuario</DialogTitle>
          <DialogDescription>
            Primero, crea el usuario en la consola de Firebase Authentication. Luego, usa el UID generado para crear su perfil aquí.
          </DialogDescription>
        </DialogHeader>
        <UserForm
          onSuccess={handleSuccess}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
