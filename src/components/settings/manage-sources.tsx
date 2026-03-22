'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PlusCircle, Edit, Trash2, Settings } from 'lucide-react';
import { useUser } from '@/firebase';


export function ManageSources() {
  const { isAdmin } = useUser();

  if (!isAdmin) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Fuentes (Negocios)</CardTitle>
        <CardDescription>
          Administra los negocios que pueden ser usados como fuentes.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
            <div className="flex items-center justify-between rounded-md border p-3">
                <div className="flex items-center gap-3">
                    <Settings className="h-5 w-5 text-muted-foreground" />
                    <span className="font-medium">Refacciones Venta</span>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" className="h-8 w-8" disabled>
                        <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive" disabled>
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
            </div>
        </div>
        <Button className="mt-4 w-full" variant="outline" disabled>
          <PlusCircle className="mr-2 h-4 w-4" />
          Añadir Negocio
        </Button>
      </CardContent>
    </Card>
  );
}
