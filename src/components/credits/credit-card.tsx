'use client';

import { useState } from 'react';
import { MoreVertical, ShieldAlert, ShieldCheck, CheckCircle2 } from 'lucide-react';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { formatCurrency, cn } from '@/lib/utils';
import type { Account } from '@/lib/types';
import { PrivacyWrapper } from '../privacy-wrapper';
import { EditAccountDialog } from '../accounts/edit-account-dialog';
import { DeleteAccountDialog } from '../accounts/delete-account-dialog';
import Link from 'next/link';


interface CreditCardProps {
  credit: Account;
}

export function CreditCard({ credit }: CreditCardProps) {
  const [isEditModalOpen, setEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setDeleteModalOpen] = useState(false);

  const usagePercentage = credit.limit ? (Math.abs(credit.balance) / credit.limit) * 100 : 0;
  const today = new Date();
  const currentDay = today.getDate();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();
  
  const cutDay = credit.cutDay || 1;
  const paymentDay = credit.paymentDay || 1;

  const cutDate = new Date(currentYear, currentMonth, cutDay);
  let paymentDate = new Date(currentYear, currentMonth, paymentDay);
  
  if (paymentDay < cutDay) {
      if (currentDay > cutDay) {
          paymentDate = new Date(currentYear, currentMonth + 1, paymentDay);
      }
  } else if (currentDay > paymentDay) {
     paymentDate = new Date(currentYear, currentMonth + 1, paymentDay);
  }

  const daysUntilPayment = Math.ceil((paymentDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  
  const lastPaymentDate = credit.lastPaymentDate?.toDate();
  let isPaidThisCycle = false;
  if (lastPaymentDate) {
      const lastPaymentMonth = lastPaymentDate.getMonth();
      const lastPaymentYear = lastPaymentDate.getFullYear();
      
      let cycleStartMonth = currentMonth;
      let cycleStartYear = currentYear;

      if (today.getDate() <= cutDay) {
          cycleStartMonth = currentMonth - 1;
          if (cycleStartMonth < 0) {
              cycleStartMonth = 11;
              cycleStartYear -= 1;
          }
      }
      
      const cycleStartDate = new Date(cycleStartYear, cycleStartMonth, cutDay + 1);

      if(lastPaymentDate >= cycleStartDate) {
        isPaidThisCycle = true;
      }
  }


  let paymentAlert: { message: string, variant: 'default' | 'destructive' | 'secondary', icon: React.ElementType };

  if (isPaidThisCycle) {
    paymentAlert = {
      message: 'Pagado',
      variant: 'default',
      icon: CheckCircle2
    }
  } else if (daysUntilPayment < 0) {
     paymentAlert = {
        message: 'Pago Atrasado',
        variant: 'destructive',
        icon: ShieldAlert
    };
  } else if (daysUntilPayment <= 7) {
     paymentAlert = {
        message: `Vence en ${daysUntilPayment} día${daysUntilPayment !== 1 ? 's' : ''}`,
        variant: 'destructive',
        icon: ShieldAlert
    };
  } else {
    paymentAlert = {
        message: `Límite: ${paymentDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}`,
        variant: 'secondary',
        icon: ShieldCheck
    };
  }
  
  let recommendation = {
    text: "No recomendable",
    variant: "destructive" as "destructive" | "default",
    icon: ShieldAlert
  };

  if (currentDay > cutDay && currentDay < paymentDay) {
     recommendation = { text: "Recomendable usar", variant: "default", icon: ShieldCheck };
  } else if (cutDay > paymentDay) { 
     if (currentDay > cutDay || currentDay < paymentDay) {
        recommendation = { text: "Recomendable usar", variant: "default", icon: ShieldCheck };
     }
  }


  return (
    <>
      <Card style={{ background: credit.colorGradient || credit.color }} className="text-white flex flex-col justify-between shadow-lg h-full">
        <CardHeader className='pb-2'>
          <div className="flex justify-between items-start">
            <p className="text-lg font-bold tracking-wider">{credit.bank}</p>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="text-white hover:bg-white/20 focus-visible:ring-white/50 h-8 w-8" onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}>
                  <MoreVertical className="w-5 h-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onSelect={(e) => { e.preventDefault(); e.stopPropagation(); setEditModalOpen(true);}}>Editar</DropdownMenuItem>
                <DropdownMenuItem onSelect={(e) => { e.preventDefault(); e.stopPropagation(); setDeleteModalOpen(true);}} className="text-red-500">Eliminar</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>
        <Link href={`/registros?accountId=${credit.id}`} className="flex-grow flex flex-col justify-center" style={{ textDecoration: 'none', color: 'inherit' }}>
            <CardContent className="flex-grow flex flex-col justify-center">
                <p className="text-lg font-mono tracking-widest opacity-90 text-center mb-4">**** **** **** {credit.lastFourDigits}</p>
                <div className="text-center">
                <p className="text-xs opacity-80">Deuda Actual</p>
                <p className="text-3xl font-bold tracking-wider">
                    <PrivacyWrapper>{formatCurrency(credit.balance)}</PrivacyWrapper>
                    </p>
                </div>
            </CardContent>
            <CardFooter className="flex flex-col items-start gap-4 text-sm pt-4">
                <div className='w-full flex justify-between items-center'>
                <Badge variant={recommendation.variant} className="gap-1.5">
                    <recommendation.icon className="w-3.5 h-3.5"/> {recommendation.text}
                </Badge>
                {paymentAlert && (
                <Badge variant={paymentAlert.variant as any} className={cn("gap-1", paymentAlert.variant === 'default' && 'bg-green-600 text-white')}>
                    <paymentAlert.icon className="w-3.5 h-3.5"/> {paymentAlert.message}
                </Badge>
                )}
                </div>
                
                <div className='w-full'>
                <div className="flex justify-between text-xs">
                    <span>Límite: <PrivacyWrapper>{formatCurrency(credit.limit || 0)}</PrivacyWrapper></span>
                    <span className="font-semibold">{usagePercentage.toFixed(2)}%</span>
                </div>
                <Progress value={usagePercentage} className="h-2 bg-white/30" indicatorClassName="bg-white" />
                </div>
            </CardFooter>
        </Link>
      </Card>
      <EditAccountDialog
        account={credit}
        open={isEditModalOpen}
        onOpenChange={setEditModalOpen}
      />
      <DeleteAccountDialog
        account={credit}
        open={isDeleteModalOpen}
        onOpenChange={setDeleteModalOpen}
      />
    </>
  );
}
