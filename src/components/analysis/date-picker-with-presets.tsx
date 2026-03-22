'use client';

import * as React from 'react';
import { setMonth, setYear, format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Calendar as CalendarIcon, CalendarClock } from 'lucide-react';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface MonthYearPickerProps {
  date: Date;
  setDate: (date: Date) => void;
}

const years = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - i);
const months = Array.from({ length: 12 }, (_, i) => ({
  value: i,
  label: format(new Date(2000, i), 'MMMM', { locale: es }),
}));


export function MonthYearPicker({ date, setDate }: MonthYearPickerProps) {
  
  const handleYearChange = (yearValue: string) => {
    const newYear = parseInt(yearValue, 10);
    setDate(setYear(date, newYear));
  };

  const handleMonthChange = (monthValue: string) => {
    const newMonth = parseInt(monthValue, 10);
    setDate(setMonth(date, newMonth));
  }

  return (
    <div className="flex items-center gap-2">
      <Select value={date.getMonth().toString()} onValueChange={handleMonthChange}>
        <SelectTrigger className="w-[180px]">
          <div className="flex items-center gap-2">
            <CalendarIcon className="h-4 w-4 text-muted-foreground" />
            <SelectValue />
          </div>
        </SelectTrigger>
        <SelectContent>
          {months.map(month => (
            <SelectItem key={month.value} value={month.value.toString()}>
              <span className="capitalize">{month.label}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

       <Select value={date.getFullYear().toString()} onValueChange={handleYearChange}>
        <SelectTrigger className="w-[130px]">
           <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-muted-foreground" />
            <SelectValue />
          </div>
        </SelectTrigger>
        <SelectContent>
          {years.map(year => (
            <SelectItem key={year} value={year.toString()}>
              {year}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
