'use client';

import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { formatCurrency } from '@/lib/utils';
import { usePrivacyMode } from '@/hooks/use-privacy-mode';
import { PrivacyWrapper } from '../privacy-wrapper';
import { GitCompareArrows } from 'lucide-react';

interface MonthlyComparisonChartProps {
  currentMonth: { totalIncome: number; totalExpenses: number; };
  previousMonth: { totalIncome: number; totalExpenses: number; };
}

export function MonthlyComparisonChart({ currentMonth, previousMonth }: MonthlyComparisonChartProps) {
    const { isPrivacyMode } = usePrivacyMode();
    const chartData = [
        { name: 'Ingresos', 'Mes Anterior': previousMonth.totalIncome, 'Mes Actual': currentMonth.totalIncome, 'fill': 'hsl(var(--primary))' },
        { name: 'Gastos', 'Mes Anterior': previousMonth.totalExpenses, 'Mes Actual': currentMonth.totalExpenses, 'fill': 'hsl(var(--destructive))' },
    ];

    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className="p-2 bg-popover text-popover-foreground border rounded-lg shadow-lg text-sm">
                    <p className="font-bold">{label}</p>
                    <p className="text-gray-500">{`Mes Anterior: `}<PrivacyWrapper>{formatCurrency(payload[0].value)}</PrivacyWrapper></p>
                    <p style={{ color: label === 'Ingresos' ? 'hsl(var(--primary))' : 'hsl(var(--destructive))' }}>
                        {`Mes Actual: `}<PrivacyWrapper>{formatCurrency(payload[1].value)}</PrivacyWrapper>
                    </p>
                </div>
            );
        }
        return null;
    };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
            <GitCompareArrows className="h-6 w-6" /> Comparativa Mensual
        </CardTitle>
        <CardDescription>
          Rendimiento del mes actual vs. el mes anterior.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={350}>
          <BarChart data={chartData} barGap={10}>
            <CartesianGrid strokeDasharray="3 3" vertical={false}/>
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis 
                tickFormatter={(value) => isPrivacyMode ? '*****' : formatCurrency(value as number).replace('ARS', '').trim()}
                tick={{ fontSize: 12 }}
                width={80}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'hsl(var(--muted))' }} />
            <Legend wrapperStyle={{ fontSize: '14px' }} />
            <Bar dataKey="Mes Anterior" fill="hsl(var(--muted-foreground))" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Mes Actual" radius={[4, 4, 0, 0]} fill="hsl(var(--primary))">
                 {
                    chartData.map((entry, index) => (
                        <Bar key={`bar-${index}`} dataKey="Mes Actual" fill={entry.fill} />
                    ))
                }
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
