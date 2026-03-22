"use client"

import * as React from "react"
import { TrendingUp } from "lucide-react"
import { Pie, PieChart, Cell } from "recharts"
import type { Account } from "@/lib/types"

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import { formatCurrency } from "@/lib/utils"
import { usePrivacyMode } from "@/hooks/use-privacy-mode"
import { PrivacyWrapper } from "../privacy-wrapper"

export function BalanceChart({ accounts }: { accounts: Account[] }) {
    const { isPrivacyMode } = usePrivacyMode();
    const chartData = accounts.filter(acc => acc.balance > 0).map(acc => ({
        name: acc.name,
        balance: acc.balance,
        fill: acc.color,
    }));
    
    const chartConfig = {}
    chartData.forEach(item => {
        chartConfig[item.name] = {
            label: item.name,
            color: item.fill,
        }
    })

    const totalBalance = React.useMemo(() => {
        return chartData.reduce((acc, curr) => acc + curr.balance, 0)
    }, [chartData])

  return (
    <Card className="flex flex-col h-full">
      <CardHeader className="items-center pb-0">
        <CardTitle>Estructura de Activos</CardTitle>
        <CardDescription>Distribución de tu patrimonio</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 pb-0">
        <ChartContainer
          config={chartConfig}
          className="mx-auto aspect-square max-h-[300px]"
        >
          <PieChart>
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  hideLabel
                  nameKey="name"
                  formatter={(value) => isPrivacyMode ? '*****' : formatCurrency(value as number)}
                />
              }
            />
            <Pie
              data={chartData}
              dataKey="balance"
              nameKey="name"
              innerRadius={60}
              strokeWidth={5}
            >
                {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
            </Pie>
          </PieChart>
        </ChartContainer>
      </CardContent>
      <CardFooter className="flex-col gap-2 text-sm">
        <div className="flex items-center gap-2 font-medium leading-none">
          Total en activos positivos: <PrivacyWrapper>{formatCurrency(totalBalance)}</PrivacyWrapper>
          <TrendingUp className="h-4 w-4" />
        </div>
        <div className="leading-none text-muted-foreground">
          Mostrando la distribución de cuentas con saldo positivo.
        </div>
      </CardFooter>
    </Card>
  )
}
