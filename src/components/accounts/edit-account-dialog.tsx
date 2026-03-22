
"use client"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"
import type { Account } from "@/lib/types"
import { AccountForm } from "./account-form"

type EditAccountDialogProps = {
    account: Account;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function EditAccountDialog({ account, open, onOpenChange }: EditAccountDialogProps) {
  const { toast } = useToast();

  const handleSuccess = (accountName: string) => {
    onOpenChange(false);
    toast({
        title: "Cambios Guardados",
        description: `La cuenta "${accountName}" ha sido actualizada correctamente.`,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Editar Cuenta</DialogTitle>
          <DialogDescription>
            Actualiza los detalles de tu cuenta. Haz clic en guardar cuando termines.
          </DialogDescription>
        </DialogHeader>
        <AccountForm 
          account={account}
          onSuccess={handleSuccess}
          onCancel={() => onOpenChange(false)} 
        />
      </DialogContent>
    </Dialog>
  )
}
