'use client';

import { useMemo, useState } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useFirebase } from '@/firebase/provider';
import { useCollection } from '@/firebase/firestore/use-collection';
import { collection, query, where, limit } from 'firebase/firestore';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { PlusCircle, Loader2 } from 'lucide-react';
import { AddGroupDialog } from '@/components/groups/add-group-dialog';
import { GroupCard } from '@/components/groups/group-card';
import type { Group } from '@/lib/types';


export default function GroupsPage() {
  const { user, userProfile } = useUser();
  const { firestore } = useFirebase();
  const [isAddGroupOpen, setAddGroupOpen] = useState(false);

  const userGroupsQuery = useMemo(() => {
    if (!user?.uid || !firestore) return null;
    return query(
      collection(firestore, 'groups'), 
      where('memberIds', 'array-contains', user.uid),
      limit(100)
    );
  }, [user?.uid, firestore]);
  
  const { data: userGroups, isLoading: isGroupsLoading } = useCollection<Group>(userGroupsQuery);

  if (isGroupsLoading) {
    return (
        <div className="flex justify-center items-center h-48">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
    );
  }

  if (!userProfile?.permisos?.verGrupos) {
    return (
        <div className="text-center">
            <h2 className="text-2xl font-semibold">Acceso Denegado</h2>
            <p className="text-muted-foreground">No tienes permiso para ver esta sección.</p>
        </div>
    )
  }


  return (
    <>
      <PageHeader title="Grupos de Gastos">
        <AddGroupDialog 
          open={isAddGroupOpen} 
          onOpenChange={setAddGroupOpen}
          userProfile={userProfile}
        >
            <Button size="sm" className="h-8 gap-1" onClick={() => setAddGroupOpen(true)} disabled={!userProfile?.permisos?.crearGrupos}>
                <PlusCircle className="h-3.5 w-3.5" />
                <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                Crear Grupo
                </span>
            </Button>
        </AddGroupDialog>
      </PageHeader>
      
      {!userGroups || userGroups.length === 0 ? (
        <div className="mt-6 border-2 border-dashed border-muted-foreground/30 rounded-lg p-12 text-center">
            <h3 className="text-lg font-semibold">Aún no tienes grupos</h3>
            <p className="text-sm text-muted-foreground mt-2">
                Crea tu primer grupo para empezar a compartir gastos con amigos o familiares.
            </p>
            <AddGroupDialog 
                open={isAddGroupOpen} 
                onOpenChange={setAddGroupOpen}
                userProfile={userProfile}
            >
                <Button className="mt-4" onClick={() => setAddGroupOpen(true)} disabled={!userProfile?.permisos?.crearGrupos}>
                    Crear Grupo
                </Button>
            </AddGroupDialog>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {userGroups.map((group) => (
                <GroupCard key={group.id} group={group} />
            ))}
        </div>
      )}
    </>
  );
}
