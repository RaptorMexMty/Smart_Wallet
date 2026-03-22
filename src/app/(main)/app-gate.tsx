'use client';

import { useUser } from '@/firebase/auth/use-user';
import { useFirebase } from '@/firebase/provider';
import { type ReactNode, useMemo } from 'react';
import { Loader2 } from 'lucide-react';
import { FirstAdminSetup } from '@/components/login/first-admin-setup';
import { usePathname } from 'next/navigation';
import { permissionMap } from '@/lib/permissions';
import { useModules } from '@/hooks/use-modules';
import { useDoc } from '@/firebase/firestore/use-doc';
import { doc } from 'firebase/firestore';
import type { SystemConfig } from '@/lib/types';


export function AppGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { userProfile, isUserLoading, isAdmin } = useUser();
  const { modules, isLoading: isLoadingModules } = useModules();
  const { firestore } = useFirebase();

  const systemConfigRef = useMemo(() => {
    if (isUserLoading || !isAdmin || !firestore) return null;
    return doc(firestore, 'config', 'sistema');
  }, [isUserLoading, isAdmin, firestore]);
  
  const { data: systemConfig, isLoading: isConfigLoading } = useDoc<SystemConfig>(systemConfigRef);

  const isLoading = isUserLoading || (isAdmin && isConfigLoading) || isLoadingModules;
  
  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background">
          <Loader2 className="w-12 h-12 animate-spin text-primary" />
        </div>
      );
    }
    
    if (isAdmin && systemConfig && !systemConfig.setupCompleto) {
        return <FirstAdminSetup />;
    }

    const currentModule = modules.find(m => pathname.startsWith(m.ruta));
    const requiredPermission = currentModule ? permissionMap[currentModule.ruta as keyof typeof permissionMap] : undefined;
    
    if (requiredPermission === undefined) {
      return <>{children}</>;
    }
    
    const hasPermission = userProfile?.permisos?.[requiredPermission] === true;

    if (!hasPermission) {
         return (
            <div className="flex flex-col items-center justify-center h-full text-center">
                <h1 className="text-2xl font-bold">Acceso Denegado</h1>
                <p className="text-muted-foreground">No tienes permiso para ver esta página.</p>
            </div>
         )
    }

    return <>{children}</>;
  }

  return renderContent();
}
