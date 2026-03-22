'use client';

import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { format, getDaysInMonth } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Transaction } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { usePrivacyMode } from '@/hooks/use-privacy-mode';
import { PrivacyWrapper } from '../privacy-wrapper';
import { BarChart3 } from 'lucide-react';

interface CashFlowChartProps {
  transactions: Transaction[];
  date: Date;
}

export function CashFlowChart({ transactions, date }: CashFlowChartProps) {
  const { isPrivacyMode } = usePrivacyMode();
  
  const chartData = useMemo(() => {
    const daysInMonth = getDaysInMonth(date);
    const dailyData = Array.from({ length: daysInMonth }, (_, i) => ({
      day: i + 1,
      ingresos: 0,
      gastos: 0,
    }));

    transactions.forEach(t => {
      const dayOfMonth = (t.fecha instanceof Date ? t.fecha : t.fecha.toDate()).getDate() - 1;
      if (t.tipoMovimiento === 'ingreso') {
        dailyData[dayOfMonth].ingresos += t.monto;
      } else {
        dailyData[dayOfMonth].gastos += t.monto;
      }
    });

    return dailyData;
  }, [transactions, date]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="p-2 bg-popover text-popover-foreground border rounded-lg shadow-lg text-sm">
          <p className="font-bold">{`Día ${label}`}</p>
          <p className="text-green-500">{`Ingresos: `}<PrivacyWrapper>{formatCurrency(payload[0].value)}</PrivacyWrapper></p>
          <p className="text-red-500">{`Gastos: `}<PrivacyWrapper>{formatCurrency(payload[1].value)}</PrivacyWrapper></p>
        </div>
      );
    }
    return null;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-6 w-6" /> Flujo de Efectivo del Mes
        </CardTitle>
        <CardDescription>
          Ingresos y gastos diarios para {format(date, 'MMMM yyyy', { locale: es })}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={350}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="day" tick={{ fontSize: 12 }} />
            <YAxis
              tickFormatter={(value) => isPrivacyMode ? '*****' : formatCurrency(value as number).replace('ARS', '').trim()}
              tick={{ fontSize: 12 }}
              width={80}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'hsl(var(--muted))' }} />
            <Legend wrapperStyle={{ fontSize: '14px' }} />
            <Bar dataKey="ingresos" fill="hsl(var(--primary))" name="Ingresos" radius={[4, 4, 0, 0]} />
            <Bar dataKey="gastos" fill="hsl(var(--destructive))" name="Gastos" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
