'use client';

import { useMemo, useState } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useFirebase } from '@/firebase/provider';
import { useDoc } from '@/firebase/firestore/use-doc';
import { useCollection } from '@/firebase/firestore/use-collection';
import { doc, collection, query, limit } from 'firebase/firestore';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { PlusCircle, Loader2, ArrowLeft, Users, FileText, Scale, UserPlus } from 'lucide-react';
import type { Group, SharedExpense, Settlement } from '@/lib/types';
import Link from 'next/link';
import { GroupSummary } from '@/components/groups/group-summary';
import { GroupBalances } from '@/components/groups/group-balances';
import { GroupExpenses } from '@/components/groups/group-expenses';
import { AddSharedExpenseDialog } from '@/components/groups/add-shared-expense-dialog';
import { InviteMemberDialog } from '@/components/groups/invite-member-dialog';
import { useParams } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { GroupMembers } from '@/components/groups/group-members';


export default function GroupDetailPage() {
  const params = useParams();
  const groupId = params.groupId as string;
  const { user, userProfile } = useUser();
  const { firestore } = useFirebase();
  const [isAddExpenseOpen, setAddExpenseOpen] = useState(false);
  const [isInviteMemberOpen, setInviteMemberOpen] = useState(false);
  
  const groupRef = useMemo(() => {
    if (!firestore || !groupId) return null;
    return doc(firestore, 'groups', groupId);
  }, [firestore, groupId]);

  const { data: group, isLoading: isGroupLoading } = useDoc<Group>(groupRef);

  const expensesQuery = useMemo(() => {
    if (!firestore || !groupId) return null;
    return query(collection(firestore, `groups/${groupId}/expenses`), limit(100));
  }, [firestore, groupId]);

  const settlementsQuery = useMemo(() => {
    if (!firestore || !groupId) return null;
    return query(collection(firestore, `groups/${groupId}/settlements`), limit(100));
  }, [firestore, groupId]);

  const { data: expenses, isLoading: areExpensesLoading } = useCollection<SharedExpense>(expensesQuery);
  const { data: settlements, isLoading: areSettlementsLoading } = useCollection<Settlement>(settlementsQuery);
  
  const isLoading = isGroupLoading || areExpensesLoading || areSettlementsLoading;
  
  if (isLoading) {
    return (
        <div className="flex justify-center items-center h-full">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
    );
  }

  const isOwner = group?.createdBy === user?.uid;
  const canAddExpense = !!groupId && !!group && !isLoading;

  if (!group) {
    return (
        <div className="text-center">
            <h2 className="text-2xl font-semibold">Grupo no encontrado</h2>
            <p className="mt-2 text-muted-foreground">El grupo que buscas no existe o no tienes permiso para verlo.</p>
            <Button asChild className="mt-4">
                <Link href="/groups">
                    <ArrowLeft className="mr-2 h-4 w-4"/>
                    Volver a Grupos
                </Link>
            </Button>
        </div>
    )
  }

  return (
    <>
      <PageHeader title={group.name}>
         <div className="flex items-center gap-2">
            {isOwner && (
                <InviteMemberDialog 
                    group={group} 
                    open={isInviteMemberOpen} 
                    onOpenChange={setInviteMemberOpen}
                >
                    <Button variant="outline" size="sm" className="h-8 gap-1" onClick={() => setInviteMemberOpen(true)}>
                        <UserPlus className="h-3.5 w-3.5" />
                        <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                            Invitar Miembro
                        </span>
                    </Button>
                </InviteMemberDialog>
            )}
            <AddSharedExpenseDialog
                group={group}
                userProfile={userProfile}
                open={isAddExpenseOpen}
                onOpenChange={setAddExpenseOpen}
            >
                <Button size="sm" className="h-8 gap-1" disabled={!canAddExpense} onClick={() => setAddExpenseOpen(true)}>
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                    Añadir Gasto
                    </span>
                </Button>
            </AddSharedExpenseDialog>
         </div>
      </PageHeader>
      
      <GroupSummary group={group} expenses={expenses || []} settlements={settlements || []} />
      
      <div className="mt-8 grid gap-8 md:grid-cols-3">
        <div className="md:col-span-2">
           <Tabs defaultValue="expenses">
                <TabsList>
                    <TabsTrigger value="expenses"><FileText className="mr-2 h-4 w-4" /> Historial de Gastos</TabsTrigger>
                    <TabsTrigger value="members"><Users className="mr-2 h-4 w-4" /> Miembros ({group.members?.length || 0})</TabsTrigger>
                </TabsList>
                <TabsContent value="expenses" className="mt-4">
                   <GroupExpenses expenses={expenses || []} group={group} />
                </TabsContent>
                <TabsContent value="members" className="mt-4">
                    <GroupMembers group={group} />
                </TabsContent>
            </Tabs>
        </div>
        <div className="md:col-span-1">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2"><Scale /> Balances y Deudas</h2>
             <GroupBalances group={group} />
        </div>
      </div>
    </>
  );
}
