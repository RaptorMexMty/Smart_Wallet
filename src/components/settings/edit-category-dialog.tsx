
'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { CategoryForm } from './category-form';
import { useToast } from '@/hooks/use-toast';
import type { Category } from '@/lib/types';

interface EditCategoryDialogProps {
  category: Category;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditCategoryDialog({
  category,
  open,
  onOpenChange,
}: EditCategoryDialogProps) {
  const { toast } = useToast();

  const handleSuccess = (categoryName: string) => {
    onOpenChange(false);
    toast({
      title: 'Categoría Actualizada',
      description: `La categoría "${categoryName}" ha sido actualizada.`,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar Categoría</DialogTitle>
          <DialogDescription>
            Actualiza los detalles de la categoría.
          </DialogDescription>
        </DialogHeader>
        <CategoryForm
          category={category}
          onSuccess={handleSuccess}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
