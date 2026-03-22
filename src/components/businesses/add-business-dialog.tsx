'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { BusinessForm } from './business-form';
import { useToast } from '@/hooks/use-toast';
import { useState } from 'react';

interface AddBusinessDialogProps {
  children: React.ReactNode;
}

export function AddBusinessDialog({ children }: AddBusinessDialogProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const handleSuccess = (businessName: string) => {
    setOpen(false);
    toast({
      title: 'Negocio Agregado',
      description: `El negocio "${businessName}" ha sido agregado correctamente.`,
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Agregar Nuevo Negocio</DialogTitle>
          <DialogDescription>
            Registra un nuevo negocio para empezar a administrar sus finanzas.
          </DialogDescription>
        </DialogHeader>
        <BusinessForm
          onSuccess={handleSuccess}
          onCancel={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
