'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { PrivacyWrapper } from "../privacy-wrapper";
import { Button } from "../ui/button";
import { ArrowRight } from "lucide-react";
import { memo } from "react";

type SummaryCardProps = {
  title: string;
  value: number;
  icon: LucideIcon;
  color?: "blue" | "green" | "red" | "orange" | "gray";
  onClick?: () => void;
};

const SummaryCardComponent = ({ title, value, icon: Icon, color = 'gray', onClick }: SummaryCardProps) => {
  
  const colorVariants = {
      blue: "border-l-blue-500",
      green: "border-l-green-500",
      red: "border-l-red-500",
      orange: "border-l-orange-500",
      gray: "border-l-gray-500",
  }

  const valueColorVariants = {
      blue: "text-blue-600",
      green: "text-green-600",
      red: "text-red-600",
      orange: "text-orange-600",
      gray: "text-gray-600"
  }
  
  return (
    <Card 
      className={cn(
        "border-l-4", 
        colorVariants[color]
      )}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {onClick ? (
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={onClick}>
                <span className="sr-only">Ver registros de {title}</span>
                <ArrowRight className="h-4 w-4" />
            </Button>
        ) : (
             <Icon className="h-4 w-4 text-muted-foreground" />
        )}
      </CardHeader>
      <CardContent>
        <div 
          className={cn(
            "text-2xl font-bold",
            valueColorVariants[color],
            value < 0 && 'text-red-600'
          )}
        >
          <PrivacyWrapper>
            {formatCurrency(value)}
          </PrivacyWrapper>
        </div>
      </CardContent>
    </Card>
  );
}

export const SummaryCard = memo(SummaryCardComponent);
