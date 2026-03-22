
"use client"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { PlusCircle } from "lucide-react"
import { useState } from "react"
import { AccountForm } from "./account-form"
import { useToast } from "@/hooks/use-toast"
import type { AccountType } from "@/lib/types"

interface AddAccountDialogProps {
  preselectedType?: AccountType;
}

export function AddAccountDialog({ preselectedType }: AddAccountDialogProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const handleSuccess = (accountName: string) => {
    setOpen(false);
    toast({
        title: "Cuenta Agregada",
        description: `La cuenta "${accountName}" ha sido agregada correctamente.`,
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="h-8 gap-1">
          <PlusCircle className="h-3.5 w-3.5" />
          <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
            Agregar Cuenta
          </span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Agregar Nueva Cuenta</DialogTitle>
          <DialogDescription>
            Añade una nueva cuenta para registrar tus ingresos y gastos, y personalízala con un icono y color.
          </DialogDescription>
        </DialogHeader>
        <AccountForm 
          preselectedType={preselectedType}
          onSuccess={handleSuccess} 
          onCancel={() => setOpen(false)} 
        />
      </DialogContent>
    </Dialog>
  )
}
