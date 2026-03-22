
'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import type { Transaction, Account, Business } from '@/lib/types';
import { formatCurrency, isColorDark, cn } from '@/lib/utils';
import { PrivacyWrapper } from '../privacy-wrapper';
import { CalendarClock } from 'lucide-react';
import { InstallmentPurchaseActions } from './installment-purchase-actions';


interface InstallmentPurchaseCardProps {
  purchase: Transaction;
  accounts: Account[] | null;
}

export function InstallmentPurchaseCard({ purchase, accounts }: InstallmentPurchaseCardProps) {
  const {
    descripcion,
    emisorReceptor,
    monto,
    installments = 1,
    paidInstallments = 0,
    fecha,
    cuentaId,
  } = purchase;
  

  const creditCard = useMemo(() => {
    return accounts?.find(acc => acc.id === cuentaId);
  }, [accounts, cuentaId]);
  
  const monthlyPayment = monto / installments;
  const remainingBalance = (installments - paidInstallments) * monthlyPayment;
  const progressPercentage = (paidInstallments / installments) * 100;

  const isDark = creditCard ? isColorDark(creditCard.colorGradient || creditCard.color) : false;

  const cardStyle = {
    background: creditCard ? creditCard.colorGradient || creditCard.color : 'hsl(var(--card))',
    color: isDark ? 'white' : 'hsl(var(--card-foreground))',
  };
  
  const progressIndicatorColor = isDark ? 'bg-white' : 'bg-primary';

  return (
    <Card style={cardStyle} className="flex flex-col justify-between shadow-lg hover:shadow-xl transition-shadow duration-200">
      <CardHeader className="flex-row items-start justify-between pb-2">
        <div>
          <CardTitle className="text-lg font-bold leading-tight">{creditCard?.bank || 'Compra'}</CardTitle>
           <CardDescription className={cn("text-xs opacity-80", isDark && "text-gray-300")}>
              {emisorReceptor}
          </CardDescription>
        </div>
        <InstallmentPurchaseActions purchase={purchase} accounts={accounts} businesses={null} />
      </CardHeader>
      <CardContent className="space-y-4">
        
         <div className="min-h-[40px]">
          <p className="font-semibold text-base line-clamp-2">{descripcion}</p>
        </div>

        <div>
            <div className="flex justify-between items-baseline mb-1 text-xs">
                <span className={cn("font-medium", isDark ? 'text-gray-200' : 'text-muted-foreground')}>Progreso</span>
                <span className="font-bold">{paidInstallments} / {installments}</span>
            </div>
            <Progress value={progressPercentage} className="h-2 bg-white/30" indicatorClassName={progressIndicatorColor} />
        </div>
        
        <div className="grid grid-cols-2 gap-4 text-center border-t pt-4" style={{ borderColor: 'rgba(255, 255, 255, 0.2)' }}>
            <div>
                <p className={cn("text-xs opacity-80", isDark && "text-gray-300")}>Pago Mensual</p>
                <p className={cn("font-bold text-lg", !isDark && "text-primary")}><PrivacyWrapper>{formatCurrency(monthlyPayment)}</PrivacyWrapper></p>
            </div>
             <div>
                <p className={cn("text-xs opacity-80", isDark && "text-gray-300")}>Saldo Pendiente</p>
                <p className="font-bold text-lg"><PrivacyWrapper>{formatCurrency(remainingBalance)}</PrivacyWrapper></p>
            </div>
        </div>
      </CardContent>
       <CardFooter className={cn("p-3 flex justify-between text-xs", isDark ? 'bg-black/20' : 'bg-muted/50')}>
            <p className={cn("opacity-80 flex items-center gap-1.5", isDark && "text-gray-300")}> <CalendarClock className="h-3 w-3"/>{` ${fecha.toDate().toLocaleDateString()}`}</p>
            <p className="font-semibold"><PrivacyWrapper>Total: {formatCurrency(monto)}</PrivacyWrapper></p>
       </CardFooter>
    </Card>
  );
}
