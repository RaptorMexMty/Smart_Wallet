
import type { Account } from "@/lib/types";
import { formatCurrency, isColorDark } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import * as Icons from "lucide-react";


type AccountCardProps = {
  account: Account;
};

export function AccountCard({ account }: AccountCardProps) {
  const isDark = isColorDark(account.color);
  const Icon = Icons[account.icon]
  
  return (
    <Card
      className="h-full flex flex-col"
      style={{
        background: account.color,
        color: isDark ? "white" : "inherit",
      }}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle
          className={cn(
            "text-sm font-medium",
            isDark && "text-gray-300"
          )}
        >
          {account.name}
        </CardTitle>
        <Icon
          className={cn(
            "h-4 w-4 text-muted-foreground",
            isDark ? "text-gray-400" : "text-muted-foreground"
          )}
        />
      </CardHeader>
      <CardContent className="flex-grow flex items-end">
        <div className="text-3xl font-bold">{formatCurrency(account.balance)}</div>
      </CardContent>
    </Card>
  );
}
