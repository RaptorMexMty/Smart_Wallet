'use client';

import { useUser } from '@/firebase/auth/use-user';
import { cn } from '@/lib/utils';
import { Shield, ShieldAlert, ShieldCheck, ShieldQuestion, Loader2 } from 'lucide-react';

export function StatusBar() {
    const { user, userProfile, isUserLoading } = useUser();

    if (isUserLoading) {
        return (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Cargando permisos...</span>
            </div>
        );
    }
    
    if (!user || !userProfile) return null;

    // Show status bar only for admins
    if (userProfile.rol !== 'administrador') {
      return null;
    }

    const permissionCount = userProfile?.permisos ? Object.values(userProfile.permisos).filter(Boolean).length : 0;
    
    let status = {
        icon: ShieldCheck,
        color: 'text-green-500',
        text: `ROL: ${userProfile.rol.toUpperCase()}`
    };

    return (
        <div className={cn("hidden md:flex items-center gap-3 text-xs font-mono p-2 rounded-md bg-muted/50 border", status.color)}>
            <status.icon className="h-4 w-4" />
            <span>{status.text}</span>
            <span className="text-muted-foreground">|</span>
            <span>UID: {user.uid.substring(0, 7)}...</span>
            <span className="text-muted-foreground">|</span>
            <span>Permisos: {permissionCount}</span>
             <span className="text-muted-foreground">|</span>
             <span>Estado: OK</span>
        </div>
    );
}
