import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { formatCurrency, cn } from "@/lib/utils"
import type { Transaction } from "@/lib/types"
import { PrivacyWrapper } from "../privacy-wrapper"

type MappedTransaction = {
    id: string;
    description: string;
    date: string;
    accountName: string;
    accountColor: string;
    type: 'ingreso' | 'gasto';
    amount: number;
}

export function RecentTransactions({ transactions }: { transactions: MappedTransaction[] }) {
  
  if (transactions.length === 0) {
    return (
       <Card>
         <CardHeader>
            <CardTitle>Movimientos del Mes</CardTitle>
            <CardDescription>
            Tus movimientos financieros del mes actual aparecerán aquí.
            </CardDescription>
        </CardHeader>
        <CardContent>
            <div className="h-48 flex items-center justify-center text-muted-foreground">
                <p>No hay transacciones este mes.</p>
            </div>
        </CardContent>
       </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Movimientos del Mes</CardTitle>
        <CardDescription>
          Todos tus movimientos financieros registrados en el mes actual.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-auto max-h-[400px]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Descripción</TableHead>
                <TableHead>Cuenta</TableHead>
                <TableHead className="text-right">Monto</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((transaction) => (
                <TableRow key={transaction.id}>
                  <TableCell>
                    <div className="font-medium">{transaction.description}</div>
                    <div className="text-sm text-muted-foreground">
                      {new Date(transaction.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="default"
                      className="font-bold"
                      style={{
                        backgroundColor: transaction.accountColor,
                        color: 'white',
                        borderColor: transaction.accountColor,
                      }}
                    >
                      {transaction.accountName}
                    </Badge>
                  </TableCell>
                  <TableCell className={cn(`text-right font-medium`, transaction.type === 'ingreso' ? 'text-green-600' : 'text-red-600')}>
                    <PrivacyWrapper>
                      {transaction.type === 'ingreso' ? '+' : '-'}
                      {formatCurrency(transaction.amount)}
                    </PrivacyWrapper>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
