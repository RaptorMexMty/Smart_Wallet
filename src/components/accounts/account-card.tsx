'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, isColorDark } from "@/lib/utils";
import type { Account } from "@/lib/types";
import { 
    MoreVertical, 
    Share2,
    HelpCircle,
    Landmark,
    PiggyBank,
    DollarSign,
    Wallet,
    CreditCard,
    Bitcoin,
    Briefcase,
    CircleDollarSign,
    Store,
    Factory,
    Truck,
    Wrench,
    UtensilsCrossed,
    Laptop,
    HeartPulse,
    Building,
    Fuel,
    type LucideIcon
} from "lucide-react";
import { Button } from "../ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "../ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { EditAccountDialog } from "./edit-account-dialog";
import { DeleteAccountDialog } from "./delete-account-dialog";
import { useState } from "react";
import { PrivacyWrapper } from "../privacy-wrapper";
import { useUser } from "@/firebase/auth/use-user";
import { ShareAccountDialog } from "./share-account-dialog";
import Link from "next/link";

const iconMap: Record<string, LucideIcon> = {
    Landmark, PiggyBank, DollarSign, Wallet, CreditCard, Bitcoin, Briefcase,
    CircleDollarSign, Store, Factory, Truck, Wrench, UtensilsCrossed, Laptop,
    HeartPulse, Building, Fuel, HelpCircle
};

export function AccountCard({ account }: { account: Account }) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const { user, isAdmin } = useUser();

  const isOwner = user?.uid === account.createdBy;
  const canManage = isOwner || isAdmin;
  
  const Icon = iconMap[account.icon as keyof typeof iconMap] || HelpCircle;
  const isDark = isColorDark(account.color);

  const cardStyle = {
      background: account.color,
      color: isDark ? 'white' : 'hsl(var(--card-foreground))',
  };
  
  if (account.id === 'external-account-info') {
    return (
       <Card 
        className="flex flex-col hover:shadow-lg transition-shadow duration-200"
        style={cardStyle}
      >
         <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
            <div 
                className="p-3 rounded-md bg-white/20"
            >
                <Icon className={cn("size-6", isDark ? "text-white" : "text-primary-foreground")} />
            </div>
        </CardHeader>
        <CardContent className="flex-grow flex flex-col justify-end">
          <p className={cn("text-sm font-medium", isDark ? 'text-gray-200' : 'text-muted-foreground')}>{account.name}</p>
          <p className="text-2xl font-bold">
            N/A
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Card 
        className="flex flex-col hover:shadow-lg transition-shadow duration-200 h-full"
        style={cardStyle}
      >
        <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
            <div 
                className="p-3 rounded-md bg-white/20"
            >
                <Icon className={cn("size-6", isDark ? "text-white" : "text-primary-foreground")} />
            </div>
            {canManage && (
              <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className={cn("size-8", isDark ? "text-white hover:bg-white/20" : "text-muted-foreground")}>
                          <MoreVertical className="size-4" />
                      </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                      <DropdownMenuItem onSelect={() => setEditOpen(true)}>Editar</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setShareOpen(true)}>
                        <Share2 className="mr-2 h-4 w-4" />
                        Compartir
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onSelect={() => setDeleteOpen(true)} className="text-red-500">Eliminar</DropdownMenuItem>
                  </DropdownMenuContent>
              </DropdownMenu>
            )}
        </CardHeader>
        <Link href={`/registros?accountId=${account.id}`} className="flex-grow flex flex-col justify-end" style={{ textDecoration: 'none', color: 'inherit' }}>
            <CardContent>
                <p className={cn("text-sm font-medium", isDark ? 'text-gray-200' : 'text-muted-foreground')}>{account.name}</p>
                <p className="text-2xl font-bold">
                <PrivacyWrapper>
                    {formatCurrency(account.balance)}
                </PrivacyWrapper>
                </p>
            </CardContent>
        </Link>
      </Card>
      {canManage && (
        <>
          <EditAccountDialog account={account} open={editOpen} onOpenChange={setEditOpen} />
          <DeleteAccountDialog account={account} open={deleteOpen} onOpenChange={setDeleteOpen} />
          <ShareAccountDialog account={account} open={shareOpen} onOpenChange={setShareOpen} />
        </>
      )}
    </>
  );
}
