
'use client';

import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import type { Business, Transaction } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { usePrivacyMode } from '@/hooks/use-privacy-mode';
import { PrivacyWrapper } from '../privacy-wrapper';

interface BusinessSummaryChartProps {
  businesses: Business[];
  transactions: Transaction[];
}

export function BusinessSummaryChart({ businesses, transactions }: BusinessSummaryChartProps) {
  const { isPrivacyMode } = usePrivacyMode();

  const chartData = useMemo(() => {
    return businesses.map(business => {
      const businessTransactions = transactions.filter(t => t.negocioId === business.id);
      const totalIncome = businessTransactions
        .filter(t => t.tipoMovimiento === 'ingreso')
        .reduce((sum, t) => sum + t.monto, 0);
      const totalExpenses = businessTransactions
        .filter(t => t.tipoMovimiento === 'gasto')
        .reduce((sum, t) => sum + t.monto, 0);
      
      return {
        name: business.name,
        ingresos: totalIncome,
        gastos: totalExpenses,
      };
    });
  }, [businesses, transactions]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="p-2 bg-popover text-popover-foreground border rounded-lg shadow-lg text-sm">
          <p className="font-bold">{label}</p>
          <p className="text-green-600">{`Ingresos: `}<PrivacyWrapper>{formatCurrency(payload[0].value)}</PrivacyWrapper></p>
          <p className="text-red-600">{`Gastos: `}<PrivacyWrapper>{formatCurrency(payload[1].value)}</PrivacyWrapper></p>
        </div>
      );
    }
    return null;
  };
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Rendimiento General de Negocios</CardTitle>
        <CardDescription>Comparativa de ingresos y gastos totales por negocio.</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis tickFormatter={(value) => isPrivacyMode ? '*****' : formatCurrency(value as number)} />
            <Tooltip
              content={<CustomTooltip />}
              cursor={{ fill: 'hsl(var(--muted))' }}
            />
            <Legend />
            <Bar dataKey="ingresos" fill="#16a34a" name="Ingresos" />
            <Bar dataKey="gastos" fill="#dc2626" name="Gastos" />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
