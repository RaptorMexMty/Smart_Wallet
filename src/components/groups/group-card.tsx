'use client';

import type { Group } from '@/lib/types';
import { useUser } from '@/firebase/auth/use-user';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight, MoreVertical } from 'lucide-react';
import Link from 'next/link';
import { Skeleton } from '../ui/skeleton';
import { useMemo, useState } from 'react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu';
import { EditGroupDialog } from './edit-group-dialog';
import { DeleteGroupDialog } from './delete-group-dialog';

interface GroupCardProps {
    group: Group;
}

export function GroupCard({ group }: GroupCardProps) {
    const { user } = useUser();
    const [isEditOpen, setEditOpen] = useState(false);
    const [isDeleteOpen, setDeleteOpen] = useState(false);
    
    const userRole = useMemo(() => {
        const member = group?.members.find(m => m.userId === user?.uid);
        return member?.role || 'member';
    }, [group, user]);

    const isOwner = userRole === 'owner';

    if (!group) {
        return <Skeleton className="h-[220px] w-full" />;
    }

    return (
        <>
            <Card className="flex flex-col">
                <CardHeader className="pb-4">
                    <div className="flex items-start justify-between">
                        <CardTitle className="text-lg font-bold line-clamp-1">{group.name}</CardTitle>
                        {isOwner && (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 -mt-2 -mr-2">
                                        <MoreVertical className="h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem onSelect={() => setEditOpen(true)}>
                                        Editar
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onSelect={() => setDeleteOpen(true)} className="text-red-500 focus:text-red-500">
                                        Eliminar
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}
                    </div>
                    <CardDescription className="line-clamp-2 text-xs h-8">
                        {group.description || 'Sin descripción'}
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex-grow">
                    <div className="space-y-1 text-sm">
                        {/* Balance info can be added here if available in the index */}
                        <div className="flex justify-between">
                            <span>Tu Rol:</span>
                            <span className="font-bold capitalize">{userRole}</span>
                        </div>
                        <div className="flex justify-between text-muted-foreground">
                            <span>Miembros:</span>
                            <span className="font-medium">
                                {group.members?.length || 0}
                            </span>
                        </div>
                    </div>
                </CardContent>
                <CardFooter>
                    <Button asChild className="w-full">
                        <Link href={`/groups/${group.id}`}>
                            Ver Grupo <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                    </Button>
                </CardFooter>
            </Card>

            <EditGroupDialog 
                group={group}
                open={isEditOpen}
                onOpenChange={setEditOpen}
            />
            <DeleteGroupDialog
                group={group}
                open={isDeleteOpen}
                onOpenChange={setDeleteOpen}
            />
        </>
    );
}
