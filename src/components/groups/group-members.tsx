'use client';

import type { Group } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ShieldCheck, User } from 'lucide-react';

interface GroupMembersProps {
  group: Group;
}

export function GroupMembers({ group }: GroupMembersProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Miembros del Grupo</CardTitle>
        <CardDescription>
          Las personas que forman parte de este grupo.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {group?.members && group.members.map((member) => (
            <div key={member.userId} className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Avatar>
                  <AvatarImage src={member.avatar} />
                  <AvatarFallback>{member.name?.charAt(0) || '?'}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold">{member.name}</p>
                  <p className="text-sm text-muted-foreground capitalize">{member.role}</p>
                </div>
              </div>
              {member.role === 'owner' && (
                 <Badge variant="secondary" className="gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Propietario
                 </Badge>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
