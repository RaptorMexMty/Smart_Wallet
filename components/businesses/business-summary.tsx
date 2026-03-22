'use client';

import type { Business, Transaction } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

interface BusinessSummaryProps {
    business: Business;
    transactions: Transaction[];
}

export function BusinessSummary({ business, transactions }: BusinessSummaryProps) {
    
    // This is a placeholder for a more detailed summary view.
    // For now, it just shows the description and number of transactions.

    return (
        <Card>
            <CardHeader>
                <CardTitle>Resumen del Negocio</CardTitle>
                <CardDescription>
                    {business.description || "No hay una descripción para este negocio."}
                </CardDescription>
            </CardHeader>
            <CardContent>
                <p>
                    Se han registrado <span className="font-bold">{transactions.length}</span> transacciones para este negocio.
                </p>
            </CardContent>
        </Card>
    )
}

    