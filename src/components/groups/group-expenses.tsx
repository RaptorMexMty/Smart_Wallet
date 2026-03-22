'use client';

import { useState, useMemo } from 'react';
import type { SharedExpense, Group } from '@/lib/types';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { formatCurrency } from '@/lib/utils';
import { Button } from '../ui/button';
import { SharedExpenseActions } from './shared-expense-actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, subWeeks, addWeeks, subMonths, addMonths, subYears, addYears, format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PrivacyWrapper } from '../privacy-wrapper';

type Period = 'week' | 'month' | 'year';

interface GroupExpensesProps {
  expenses: SharedExpense[];
  group: Group;
}

export function GroupExpenses({ expenses, group }: GroupExpensesProps) {
  const [period, setPeriod] = useState<Period>('week');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedPayerId, setSelectedPayerId] = useState<'all' | string>('all');

  const { dateRange, dateLabel } = useMemo(() => {
    let start, end;
    let label = '';
    switch (period) {
        case 'week':
            start = startOfWeek(currentDate, { weekStartsOn: 1 });
            end = endOfWeek(currentDate, { weekStartsOn: 1 });
            label = `${format(start, 'd MMM', { locale: es })} - ${format(end, 'd MMM', { locale: es })}`;
            break;
        case 'month':
            start = startOfMonth(currentDate);
            end = endOfMonth(currentDate);
            label = `${format(start, 'MMMM yyyy', { locale: es })}`;
            break;
        case 'year':
            start = startOfYear(currentDate);
            end = endOfYear(currentDate);
            label = `${format(start, 'yyyy')}`;
            break;
    }
    return { dateRange: { start, end }, dateLabel: label };
  }, [period, currentDate]);

  const handleDateChange = (direction: 'prev' | 'next') => {
      switch (period) {
          case 'week': setCurrentDate(direction === 'prev' ? subWeeks(currentDate, 1) : addWeeks(currentDate, 1)); break;
          case 'month': setCurrentDate(direction === 'prev' ? subMonths(currentDate, 1) : addMonths(currentDate, 1)); break;
          case 'year': setCurrentDate(direction === 'prev' ? subYears(currentDate, 1) : addYears(currentDate, 1)); break;
      }
  };

  const filteredExpenses = useMemo(() => {
    return expenses.filter(e => {
        const expenseDate = e.date.toDate();
        const isDateInRange = expenseDate >= dateRange.start && expenseDate <= dateRange.end;
        const isPayerMatch = selectedPayerId === 'all' || e.payerId === selectedPayerId;
        return isDateInRange && isPayerMatch;
    }).sort((a, b) => b.date.toMillis() - a.date.toMillis());
  }, [expenses, dateRange, selectedPayerId]);
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Historial de Gastos</CardTitle>
        <CardDescription>Filtra y revisa todos los gastos registrados en el grupo.</CardDescription>
        <div className="flex flex-col sm:flex-row justify-between items-center gap-2 pt-4">
            <div className="flex items-center gap-2 w-full sm:w-auto">
                <Select value={period} onValueChange={(p) => setPeriod(p as Period)}>
                    <SelectTrigger className="w-full sm:w-[120px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="week">Semana</SelectItem>
                        <SelectItem value="month">Mes</SelectItem>
                        <SelectItem value="year">Año</SelectItem>
                    </SelectContent>
                </Select>
                 <div className="flex items-center justify-center gap-1 p-1 border rounded-md w-full sm:w-auto">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDateChange('prev')}><ChevronLeft className="h-4 w-4" /></Button>
                    <span className="text-sm font-medium text-center min-w-[150px]">{dateLabel}</span>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDateChange('next')}><ChevronRight className="h-4 w-4" /></Button>
                </div>
            </div>
            <Select value={selectedPayerId} onValueChange={setSelectedPayerId}>
                <SelectTrigger className="w-full sm:w-[200px]">
                    <SelectValue placeholder="Pagado por..." />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">Todos los miembros</SelectItem>
                    {group.members.map(member => (
                        <SelectItem key={member.userId} value={member.userId}>{member.name}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
      </CardHeader>
      <CardContent>
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Descripción</TableHead>
                <TableHead>Monto</TableHead>
                <TableHead>Pagado por</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead>
                    <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredExpenses.length > 0 ? (
                filteredExpenses.map((expense) => {
                    const payer = group.members.find(m => m.userId === expense.payerId);
                    return (
                        <TableRow key={expense.id}>
                            <TableCell className="font-medium">
                                <div>{expense.description}</div>
                                <div className="text-xs text-muted-foreground">{expense.category}</div>
                            </TableCell>
                            <TableCell className="font-bold"><PrivacyWrapper>{formatCurrency(expense.amountTotal)}</PrivacyWrapper></TableCell>
                            <TableCell>
                                <div className="flex items-center gap-2">
                                <Avatar className="h-6 w-6">
                                    <AvatarImage src={payer?.avatar} />
                                    <AvatarFallback>{payer?.name?.charAt(0) || '?'}</AvatarFallback>
                                </Avatar>
                                <span>{payer?.name}</span>
                                </div>
                            </TableCell>
                            <TableCell>
                                <div className="font-medium capitalize">{expense.date.toDate().toLocaleDateString('es-ES', { weekday: 'long' })}</div>
                                <div className="text-xs text-muted-foreground">{expense.date.toDate().toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: '2-digit' })}</div>
                            </TableCell>
                            <TableCell>
                                <SharedExpenseActions expense={expense} group={group} />
                            </TableCell>
                        </TableRow>
                    )
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    No hay gastos para los filtros seleccionados.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
