'use client';

import { useMemo, useState } from 'react';
import type { Group, SharedExpense, Settlement } from '@/lib/types';
import { useUser } from '@/firebase/auth/use-user';
import { Scale, TrendingUp, ArrowUpCircle, ArrowDownCircle, User, ChevronLeft, ChevronRight } from 'lucide-react';
import { SummaryCard } from '@/components/dashboard/summary-card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, subWeeks, addWeeks, subMonths, addMonths, subYears, addYears, format } from 'date-fns';
import { es } from 'date-fns/locale';

type Period = 'week' | 'month' | 'year';

export function GroupSummary({ group, expenses, settlements }: { group: Group, expenses: SharedExpense[], settlements: Settlement[] }) {
    const { user } = useUser();
    const [period, setPeriod] = useState<Period>('week');
    const [currentDate, setCurrentDate] = useState(new Date());

    const { dateRange, dateLabel } = useMemo(() => {
        let start, end;
        let label = '';
        switch (period) {
            case 'week':
                start = startOfWeek(currentDate, { weekStartsOn: 1 });
                end = endOfWeek(currentDate, { weekStartsOn: 1 });
                label = `Semana: ${format(start, 'd MMM', { locale: es })} - ${format(end, 'd MMM yyyy', { locale: es })}`;
                break;
            case 'month':
                start = startOfMonth(currentDate);
                end = endOfMonth(currentDate);
                label = `Mes: ${format(start, 'MMMM yyyy', { locale: es })}`;
                break;
            case 'year':
                start = startOfYear(currentDate);
                end = endOfYear(currentDate);
                label = `Año: ${format(start, 'yyyy')}`;
                break;
        }
        return { dateRange: { start, end }, dateLabel: label };
    }, [period, currentDate]);

    const handleDateChange = (direction: 'prev' | 'next') => {
        switch (period) {
            case 'week':
                setCurrentDate(direction === 'prev' ? subWeeks(currentDate, 1) : addWeeks(currentDate, 1));
                break;
            case 'month':
                setCurrentDate(direction === 'prev' ? subMonths(currentDate, 1) : addMonths(currentDate, 1));
                break;
            case 'year':
                setCurrentDate(direction === 'prev' ? subYears(currentDate, 1) : addYears(currentDate, 1));
                break;
        }
    };
    
    const summary = useMemo(() => {
        if (!user) return { yourBalance: 0, totalSpending: 0, youOwe: 0, youAreOwed: 0, memberSpending: [] };

        const periodExpenses = expenses.filter(e => {
            const expenseDate = e.date.toDate();
            return expenseDate >= dateRange.start && expenseDate <= dateRange.end;
        });

        const yourBalance = group.balances?.[user.uid] || 0;
        const totalSpending = periodExpenses.reduce((sum, exp) => sum + exp.amountTotal, 0);

        const youOwe = yourBalance < 0 ? Math.abs(yourBalance) : 0;
        const youAreOwed = yourBalance > 0 ? yourBalance : 0;

        const memberSpending = group.members.map(member => {
            const spending = periodExpenses
                .filter(e => e.payerId === member.userId)
                .reduce((sum, e) => sum + e.amountTotal, 0);
            return {
                ...member,
                spending
            };
        });

        return {
            yourBalance,
            totalSpending,
            youOwe,
            youAreOwed,
            memberSpending
        }
    }, [group, expenses, user, dateRange]);

    const getBalanceColor = (balance: number) => {
        if (balance > 0) return "blue";
        if (balance < 0) return "orange";
        return "gray";
    }

    return (
        <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-end items-center gap-2">
                <Select value={period} onValueChange={(p) => setPeriod(p as Period)}>
                    <SelectTrigger className="w-full sm:w-[120px]">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="week">Semana</SelectItem>
                        <SelectItem value="month">Mes</SelectItem>
                        <SelectItem value="year">Año</SelectItem>
                    </SelectContent>
                </Select>
                <div className="flex items-center justify-center gap-2 p-2 border rounded-md w-full sm:w-auto">
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleDateChange('prev')}>
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="text-sm font-medium text-center min-w-[220px]">{dateLabel}</span>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleDateChange('next')}>
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                <SummaryCard
                    title="Tu Saldo Total"
                    value={summary.yourBalance}
                    icon={Scale}
                    color={getBalanceColor(summary.yourBalance)}
                />
                <SummaryCard
                    title={`Gastos del Periodo`}
                    value={summary.totalSpending}
                    icon={TrendingUp}
                    color="gray"
                />
                <SummaryCard
                    title="Te Deben (Total)"
                    value={summary.youAreOwed}
                    icon={ArrowUpCircle}
                    color="green"
                />
                <SummaryCard
                    title="Debes (Total)"
                    value={summary.youOwe}
                    icon={ArrowDownCircle}
                    color="red"
                />
            </div>
            {summary.memberSpending.length > 0 && (
                 <div className="pt-4">
                    <h3 className="text-lg font-semibold mb-2">Gastos por Miembro en el Periodo</h3>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {summary.memberSpending.map(member => (
                            <SummaryCard
                                key={member.userId}
                                title={`Gastos de ${member.name.split(' ')[0]}`}
                                value={member.spending}
                                icon={User}
                                color="gray"
                            />
                        ))}
                    </div>
                 </div>
            )}
        </div>
    );
}
