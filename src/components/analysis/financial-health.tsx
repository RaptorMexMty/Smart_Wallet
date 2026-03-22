'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Gauge, Zap, Smile, Meh, Frown } from 'lucide-react';
import { useMemo } from 'react';
import { formatCurrency } from '@/lib/utils';

interface FinancialHealthProps {
  netFlow: number;
}

export function FinancialHealth({ netFlow }: FinancialHealthProps) {
  const healthStatus = useMemo(() => {
    if (netFlow > 10000) {
      return {
        level: 'Excelente',
        message: '¡Vas por un camino financiero sólido! Tus ingresos superan bien tus gastos.',
        Icon: Smile,
        color: 'text-green-500',
        gaugeRotation: 'rotate-[135deg]', // Approx 75%
      };
    }
    if (netFlow > 0) {
      return {
        level: 'Saludable',
        message: 'Estás en positivo. ¡Sigue así! Intenta aumentar un poco más el margen.',
        Icon: Meh,
        color: 'text-yellow-500',
        gaugeRotation: 'rotate-0', // Approx 50%
      };
    }
    return {
      level: 'Necesita Atención',
      message: 'Tus gastos superan tus ingresos. Es momento de revisar tu presupuesto.',
      Icon: Frown,
      color: 'text-red-500',
      gaugeRotation: 'rotate-[-135deg]', // Approx 25%
    };
  }, [netFlow]);

  return (
    <Card>
      <CardContent className="p-4 flex flex-col md:flex-row items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="relative h-24 w-24">
            <Gauge className="w-full h-full text-muted-foreground/20" strokeWidth={1.5}/>
            <Zap
              className={`absolute top-1/2 left-1/2 h-8 w-8 -translate-x-1/2 -translate-y-full transition-transform duration-500 ${healthStatus.gaugeRotation} ${healthStatus.color}`}
            />
          </div>
          <div>
            <h3 className="text-lg font-bold flex items-center gap-2">
              <healthStatus.Icon className={`h-6 w-6 ${healthStatus.color}`} />
              Diagnóstico Financiero: <span className={healthStatus.color}>{healthStatus.level}</span>
            </h3>
            <p className="text-sm text-muted-foreground">{healthStatus.message}</p>
          </div>
        </div>
        <div className="md:ml-auto text-center md:text-right">
            <p className="text-sm font-medium text-muted-foreground">Flujo Neto del Mes</p>
            <p className={`text-3xl font-bold ${netFlow > 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(netFlow)}
            </p>
        </div>
      </CardContent>
    </Card>
  );
}
