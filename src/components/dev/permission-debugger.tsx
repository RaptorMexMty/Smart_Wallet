'use client';

import { useUser } from '@/firebase/auth/use-user';
import { cn } from '@/lib/utils';
import { ShieldCheck, ShieldX } from 'lucide-react';

export function PermissionDebugger() {
  const { user, userProfile, isUserLoading } = useUser();

  if (process.env.NODE_ENV === 'production' || isUserLoading) {
    return null;
  }

  if (!user || !userProfile) {
    return (
      <div className="fixed bottom-4 right-4 bg-destructive text-destructive-foreground p-3 rounded-lg shadow-lg z-50 text-xs w-80">
        <h4 className="font-bold border-b mb-2 pb-1">Permission Debugger</h4>
        <p>No user authenticated or profile not found.</p>
      </div>
    );
  }

  const { permisos, rol, uid } = userProfile;

  return (
    <div className="fixed bottom-4 right-4 bg-card border text-card-foreground p-3 rounded-lg shadow-lg z-50 text-xs w-80 font-mono">
      <h4 className="font-bold border-b mb-2 pb-1 text-sm">Permission Debugger</h4>
      <p className="truncate"><strong>UID:</strong> {uid}</p>
      <p><strong>Rol:</strong> <span className="font-bold uppercase">{rol}</span></p>
      <div className="mt-2 pt-2 border-t">
        <p className="font-bold mb-1">Permisos Activos:</p>
        <ul className="space-y-1 max-h-48 overflow-y-auto">
          {permisos ? (
            Object.entries(permisos).map(([key, value]) => (
              <li key={key} className="flex items-center gap-2">
                {value ? (
                  <ShieldCheck className="h-4 w-4 text-green-500" />
                ) : (
                  <ShieldX className="h-4 w-4 text-red-500" />
                )}
                <span className={cn(!value && 'line-through text-muted-foreground')}>
                  {key}
                </span>
              </li>
            ))
          ) : (
            <p>No hay objeto de permisos.</p>
          )}
        </ul>
      </div>
    </div>
  );
}
