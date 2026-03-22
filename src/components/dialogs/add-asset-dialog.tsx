'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import type { Business } from '@/lib/types';
import { AssetForm } from '@/components/forms/asset-form';

interface AddAssetDialogProps {
  business: Business;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddAssetDialog({ business, open, onOpenChange }: AddAssetDialogProps) {
  const { toast } = useToast();

  const handleSuccess = (assetName: string) => {
    onOpenChange(false);
    toast({
      title: 'Activo Registrado',
      description: `El activo "${assetName}" ha sido registrado correctamente.`,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Registrar Nuevo Activo Fijo</DialogTitle>
          <DialogDescription>
            Añade un activo para el negocio "{business.name}". Esto se registrará como una inversión, no como un gasto.
          </DialogDescription>
        </DialogHeader>
        <AssetForm
          business={business}
          onSuccess={handleSuccess}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
