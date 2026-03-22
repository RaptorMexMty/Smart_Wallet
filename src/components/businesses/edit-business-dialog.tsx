
'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { BusinessForm } from './business-form';
import { useToast } from '@/hooks/use-toast';
import type { Business } from '@/lib/types';

interface EditBusinessDialogProps {
  business: Business;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditBusinessDialog({
  business,
  open,
  onOpenChange,
}: EditBusinessDialogProps) {
  const { toast } = useToast();

  const handleSuccess = (businessName: string) => {
    onOpenChange(false);
    toast({
      title: 'Negocio Actualizado',
      description: `El negocio "${businessName}" ha sido actualizado.`,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar Negocio</DialogTitle>
          <DialogDescription>
            Actualiza los detalles de tu negocio.
          </DialogDescription>
        </DialogHeader>
        <BusinessForm
          business={business}
          onSuccess={handleSuccess}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
