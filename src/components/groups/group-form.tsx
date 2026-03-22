'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useFirebase } from '@/firebase/provider';
import { useUser } from '@/firebase/auth/use-user';
import { collection, serverTimestamp, writeBatch, doc, updateDoc } from 'firebase/firestore';
import { Loader2 } from 'lucide-react';
import type { Group, GroupMember } from '@/lib/types';
import { useRouter } from 'next/navigation';

const groupSchema = z.object({
  name: z.string().min(1, 'El nombre del grupo es obligatorio.'),
  description: z.string().optional(),
});

type GroupFormValues = z.infer<typeof groupSchema>;

interface GroupFormProps {
  group?: Group;
  onSuccess: (groupName: string) => void;
  onCancel: () => void;
}

export function GroupForm({ group, onSuccess, onCancel }: GroupFormProps) {
  const { toast } = useToast();
  const { user, userProfile } = useUser();
  const { firestore } = useFirebase();
  const router = useRouter();
  const isEditMode = !!group;

  const form = useForm<GroupFormValues>({
    resolver: zodResolver(groupSchema),
    defaultValues: isEditMode
      ? { name: group.name, description: group.description || '' }
      : { name: '', description: '' },
  });

  const { isSubmitting } = form.formState;

  const onSubmit = async (data: GroupFormValues) => {
    if (!user || !userProfile || !firestore) {
      toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron cargar tus datos de usuario.' });
      return;
    }

    try {
      if (isEditMode && group.id) {
        const groupRef = doc(firestore, 'groups', group.id);
        await updateDoc(groupRef, {
            name: data.name,
            description: data.description || '',
        });
        onSuccess(data.name);
      } else {
        const batch = writeBatch(firestore);
        const newGroupRef = doc(collection(firestore, 'groups'));
        
        const initialMember: GroupMember = {
          userId: user.uid,
          name: userProfile.nombre || userProfile.email,
          avatar: userProfile.avatar || '',
          role: 'owner',
        };
        
        const groupData: Omit<Group, 'id'> = {
          name: data.name,
          description: data.description || '',
          createdBy: user.uid,
          status: 'active',
          members: [initialMember],
          memberIds: [user.uid],
          balances: { [user.uid]: 0 },
          createdAt: serverTimestamp() as any, // Placeholder for server-side timestamp
        };

        batch.set(newGroupRef, groupData);
        
        await batch.commit();
        
        onSuccess(data.name);
        router.push(`/groups/${newGroupRef.id}`);
      }
    } catch (error: any) {
      console.error("Error saving group: ", error);
      toast({
        variant: "destructive",
        title: "Error al guardar el grupo",
        description: error.message || "No se pudo guardar el grupo.",
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre del Grupo</FormLabel>
              <FormControl>
                <Input placeholder="Ej. Viaje a la playa" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Descripción (Opcional)</FormLabel>
              <FormControl>
                <Textarea placeholder="Describe el propósito del grupo." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="ghost" onClick={onCancel} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEditMode ? 'Guardar Cambios' : 'Crear Grupo'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
