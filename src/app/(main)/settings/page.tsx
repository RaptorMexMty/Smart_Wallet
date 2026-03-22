'use client';

import { PageHeader } from '@/components/page-header';
import { useUser } from '@/firebase/auth/use-user';
import { UserProfileForm } from '@/components/settings/user-profile-form';
import { DangerZone } from '@/components/settings/danger-zone';
import { ManageMembers } from '@/components/settings/manage-members';
import { ManageCategories } from '@/components/settings/manage-categories';
import { ManageSources } from '@/components/settings/manage-sources';
import { Loader2 } from 'lucide-react';

export default function SettingsPage() {
  const { userProfile } = useUser();

  if (!userProfile) {
    return (
       <div className="flex justify-center items-center h-full">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <>
      <PageHeader title="Configuración" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Columna Izquierda */}
        <div className="lg:col-span-1 flex flex-col gap-8">
          <UserProfileForm userProfile={userProfile} />
          <DangerZone userProfile={userProfile} />
        </div>

        {/* Columna Derecha */}
        <div className="lg:col-span-2 flex flex-col gap-8">
           <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <ManageCategories />
                <ManageSources />
           </div>
          {userProfile?.permisos?.administrarUsuarios && <ManageMembers />}
        </div>
      </div>
    </>
  );
}
