import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import type { Account } from "@/lib/types";
import { MoreHorizontal } from "lucide-react";
import { Button } from "../ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../ui/dropdown-menu";
import { cn } from "@/lib/utils";
import * as Icons from "lucide-react";

export function AccountListItem({ account }: { account: Account }) {
  const isDarkBg = account.color === '#212121';
  const Icon = Icons[account.icon]

  return (
    <Card>
      <CardContent className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div
            className="p-3 rounded-md"
            style={{ backgroundColor: account.color }}
          >
            <Icon className={cn("size-6", isDarkBg ? "text-white" : "text-primary-foreground")} />
          </div>
          <div>
            <p className="font-semibold">{account.name}</p>
            <p className="text-sm text-muted-foreground">{account.type}</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
            <p className="font-semibold text-lg">{formatCurrency(account.balance)}</p>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                        <MoreHorizontal className="size-4" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                    <DropdownMenuItem>Editar</DropdownMenuItem>
                    <DropdownMenuItem className="text-red-500">Eliminar</DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  );
}
