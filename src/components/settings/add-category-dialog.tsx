
'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { CategoryForm } from './category-form';
import { useToast } from '@/hooks/use-toast';
import { Button } from '../ui/button';
import { PlusCircle } from 'lucide-react';

interface AddCategoryDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function AddCategoryDialog({ open, onOpenChange }: AddCategoryDialogProps) {
  const { toast } = useToast();

  const handleSuccess = (categoryName: string) => {
    onOpenChange(false);
    toast({
      title: 'Categoría Agregada',
      description: `La categoría "${categoryName}" ha sido creada correctamente.`,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Agregar Nueva Categoría</DialogTitle>
          <DialogDescription>
            Crea una nueva categoría para organizar tus transacciones.
          </DialogDescription>
        </DialogHeader>
        <CategoryForm
          onSuccess={handleSuccess}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
