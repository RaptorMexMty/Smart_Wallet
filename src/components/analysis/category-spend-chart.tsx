'use client';

import { useMemo } from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { type Transaction } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { usePrivacyMode } from '@/hooks/use-privacy-mode';
import { PrivacyWrapper } from '../privacy-wrapper';
import { Wallet, CircleHelp } from 'lucide-react';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#AF19FF', '#FF19A3', '#19B2FF', '#F9FF19'];

interface CategorySpendChartProps {
  transactions: Transaction[];
}

export function CategorySpendChart({ transactions }: CategorySpendChartProps) {
  const { isPrivacyMode } = usePrivacyMode();
  
  const categoryData = useMemo(() => {
    const spendingByCategory = new Map<string, number>();

    transactions
      .filter(t => t.tipoMovimiento === 'gasto')
      .forEach(t => {
        const category = t.categoriaNombre || 'Sin Categoría';
        const currentAmount = spendingByCategory.get(category) || 0;
        spendingByCategory.set(category, currentAmount + t.monto);
      });

    return Array.from(spendingByCategory.entries())
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value);

  }, [transactions]);
  
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="p-2 bg-popover text-popover-foreground border rounded-lg shadow-lg text-sm">
          <p className="font-bold">{data.name}: <PrivacyWrapper>{formatCurrency(data.value)}</PrivacyWrapper></p>
        </div>
      );
    }
    return null;
  };
  
  if (categoryData.length === 0) {
    return (
       <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
                <Wallet className="h-6 w-6" /> Gastos por Categoría
            </CardTitle>
            <CardDescription>
              Distribución de tus gastos del mes.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-48 flex flex-col items-center justify-center text-muted-foreground gap-4">
            <CircleHelp className="h-12 w-12 text-muted-foreground/50" />
            No hay gastos registrados este mes.
          </CardContent>
       </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
            <Wallet className="h-6 w-6" /> Gastos por Categoría
        </CardTitle>
        <CardDescription>
          Distribución de tus gastos del mes.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={categoryData}
              cx="50%"
              cy="50%"
              labelLine={false}
              outerRadius={110}
              fill="#8884d8"
              dataKey="value"
              nameKey="name"
            >
              {categoryData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend
              layout="vertical"
              align="right"
              verticalAlign="middle"
              iconSize={10}
              iconType="circle"
              wrapperStyle={{ fontSize: '14px', lineHeight: '24px' }}
            />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
