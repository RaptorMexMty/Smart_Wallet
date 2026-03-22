'use client'

import { useState, useMemo, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Loader2, TrendingUp, TrendingDown, Scale } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { useUser } from '@/firebase/auth/use-user';
import { useFirebase } from '@/firebase/provider';
import { useCollection } from '@/firebase/firestore/use-collection';
import type { Business, Transaction, DailyCut } from '@/lib/types'
import { startOfDay, endOfDay, format } from 'date-fns'
import { cn, formatCurrency } from '@/lib/utils'
import { collection, serverTimestamp, query, where, doc, updateDoc, Timestamp } from 'firebase/firestore'
import { DateInput } from '@/components/ui/date-input'
import { PrivacyWrapper } from '../privacy-wrapper'

interface DailyCutDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  businesses: Business[]
}

export function DailyCutDialog({ open, onOpenChange, businesses }: DailyCutDialogProps) {
  const { toast } = useToast()
  const { user } = useUser()
  const { firestore } = useFirebase();
  const [selectedBusinessId, setSelectedBusinessId] = useState<string>('')
  const [selectedDate, setSelectedDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'))
  const [isLoading, setIsLoading] = useState(false)

  const transactionsQuery = useMemo(() => {
    if (!user || !selectedBusinessId || !selectedDate) return null;
    
    const date = new Date(selectedDate + "T00:00:00");
    const start = startOfDay(date);
    const end = endOfDay(date);

    return query(
      collection(firestore, 'transactions'),
      where('userId', '==', user.uid),
      where('negocioId', '==', selectedBusinessId),
      where('fecha', '>=', Timestamp.fromDate(start)),
      where('fecha', '<=', Timestamp.fromDate(end))
    );
  }, [user, firestore, selectedBusinessId, selectedDate]);

  const { data: dailyTransactions, isLoading: isLoadingTransactions } = useCollection<Transaction>(transactionsQuery);

  const dailyCutsQuery = useMemo(() => {
    if (!user?.uid || !firestore || !selectedDate) return null;
    return query(
      collection(firestore, 'dailyCuts'),
      where('userId', '==', user.uid),
      where('date', '==', selectedDate)
    );
  }, [user, firestore, selectedDate]);

  const { data: dailyCuts } = useCollection<DailyCut>(dailyCutsQuery);

  const dailyCutData = useMemo(() => {
    if (!dailyTransactions) return null;
    
    const totalIncome = dailyTransactions
      .filter(t => t.tipoMovimiento === 'ingreso')
      .reduce((sum, t) => sum + t.monto, 0)
    const totalExpenses = dailyTransactions
      .filter(t => t.tipoMovimiento === 'gasto')
      .reduce((sum, t) => sum + t.monto, 0)
    const netBalance = totalIncome - totalExpenses

    return {
      totalIncome,
      totalExpenses,
      netBalance,
      transactionCount: dailyTransactions.length
    }
  }, [dailyTransactions])
  
  const selectedBusiness = useMemo(() => businesses.find(b => b.id === selectedBusinessId), [businesses, selectedBusinessId]);

  const handleSaveCut = async () => {
    if (!user || !selectedBusinessId || !selectedDate || !dailyCutData || !selectedBusiness) {
        toast({ variant: 'destructive', title: 'Error', description: 'Faltan datos para realizar el corte.' })
        return
    }

    const cutToUpdate = dailyCuts?.find(cut => cut.businessName === selectedBusiness.name);

    if (!cutToUpdate) {
        toast({ variant: 'destructive', title: 'Corte no encontrado', description: 'No se encontró un corte pendiente para este día. El estado se puede actualizar desde la lista principal.' });
        return;
    }

    setIsLoading(true)
    try {
        const cutRef = doc(firestore, 'dailyCuts', cutToUpdate.id);
        await updateDoc(cutRef, {
            status: 'completed',
            updatedAt: serverTimestamp()
        });

        toast({ title: 'Corte Manual Registrado', description: 'El estado del corte se ha guardado como completado.' })
        onOpenChange(false)
    } catch (error: any) {
        console.error("Error saving daily cut: ", error);
        toast({ variant: 'destructive', title: 'Error', description: 'No se pudo guardar el corte de caja.' })
    } finally {
        setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Hacer Corte del Día</DialogTitle>
          <DialogDescription>
            Calcula el balance del negocio para un día y marca el corte como "Completado".
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="business">Negocio</Label>
            <Select value={selectedBusinessId} onValueChange={setSelectedBusinessId}>
              <SelectTrigger id="business">
                <SelectValue placeholder="Selecciona un negocio" />
              </SelectTrigger>
              <SelectContent>
                {businesses.map(b => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Fecha del Corte</Label>
            <DateInput value={selectedDate} onChange={(date) => setSelectedDate(date || '')} />
          </div>

          {(isLoading || isLoadingTransactions) && (
              <div className="flex justify-center items-center h-24">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
          )}

          {dailyCutData && !isLoadingTransactions && (
            <div className="pt-4 border-t">
                <h3 className="text-lg font-medium mb-2">Resumen del Día</h3>
                {dailyCutData.transactionCount > 0 ? (
                    <div className="space-y-2 text-sm">
                        <div className="flex justify-between items-center p-2 rounded-md bg-green-50 dark:bg-green-900/20">
                            <span className="font-medium flex items-center gap-2"><TrendingUp className="text-green-500"/> Total Ingresos</span>
                            <span className="font-bold text-green-600"><PrivacyWrapper>{formatCurrency(dailyCutData.totalIncome)}</PrivacyWrapper></span>
                        </div>
                         <div className="flex justify-between items-center p-2 rounded-md bg-red-50 dark:bg-red-900/20">
                            <span className="font-medium flex items-center gap-2"><TrendingDown className="text-red-500"/> Total Gastos</span>
                            <span className="font-bold text-red-600"><PrivacyWrapper>{formatCurrency(dailyCutData.totalExpenses)}</PrivacyWrapper></span>
                        </div>
                         <div className="flex justify-between items-center p-2 rounded-md bg-blue-50 dark:bg-blue-900/20">
                            <span className="font-medium flex items-center gap-2"><Scale className="text-blue-500"/> Balance Neto</span>
                            <span className={cn("font-bold", dailyCutData.netBalance >= 0 ? "text-blue-600" : "text-red-600")}><PrivacyWrapper>{formatCurrency(dailyCutData.netBalance)}</PrivacyWrapper></span>
                        </div>
                         <p className="text-xs text-muted-foreground text-center pt-2">Se encontraron {dailyCutData.transactionCount} movimientos para este día.</p>
                    </div>
                ) : (
                    <p className="text-sm text-muted-foreground text-center p-4">No se encontraron movimientos para el día y negocio seleccionados.</p>
                )}
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSaveCut} disabled={isLoading || isLoadingTransactions || !dailyCutData}>
            {(isLoading || isLoadingTransactions) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Marcar como Completado
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
