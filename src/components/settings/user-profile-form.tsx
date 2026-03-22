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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useFirebase } from '@/firebase';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import type { UserProfile } from '@/lib/types';
import { Loader2, Upload } from 'lucide-react';
import { useRef } from 'react';

const profileSchema = z.object({
  nombre: z.string().min(1, 'El nombre es obligatorio.'),
  avatar: z.string().optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

interface UserProfileFormProps {
  userProfile: UserProfile;
}

export function UserProfileForm({ userProfile }: UserProfileFormProps) {
  const { toast } = useToast();
  const { firestore } = useFirebase();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      nombre: userProfile.nombre || '',
      avatar: userProfile.avatar || '',
    },
  });

  const { isSubmitting } = form.formState;

  const onSubmit = async (data: ProfileFormValues) => {
    if (!userProfile || !firestore) return;

    try {
      const userRef = doc(firestore, 'users', userProfile.uid);
      const updateData = {
        nombre: data.nombre,
        avatar: data.avatar,
        updatedAt: serverTimestamp()
      };
      await updateDoc(userRef, updateData as any);
      toast({
        title: 'Perfil Actualizado',
        description: 'Tus cambios han sido guardados correctamente.',
      });
    } catch (error) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo actualizar tu perfil.',
      });
    }
  };
  
  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Here you would typically upload the file to Firebase Storage
      // and get the download URL. For now, we'll use a placeholder.
      const reader = new FileReader();
      reader.onloadend = () => {
        form.setValue('avatar', reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <Card>
        <CardHeader>
            <CardTitle>Perfil</CardTitle>
            <CardDescription>
                Esta información se mostrará públicamente en tu perfil.
            </CardDescription>
        </CardHeader>
        <CardContent>
            <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="flex flex-col items-center gap-4">
                    <Avatar className="h-24 w-24">
                        <AvatarImage src={form.watch('avatar')} />
                        <AvatarFallback>{userProfile.nombre?.[0] || userProfile.email?.[0] || '?'}</AvatarFallback>
                    </Avatar>
                    <Button type="button" variant="outline" onClick={handleAvatarClick}>
                        <Upload className="mr-2 h-4 w-4"/>
                        Cambiar foto
                    </Button>
                </div>
                 <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                    accept="image/*"
                />

                <FormField
                control={form.control}
                name="nombre"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Nombre</FormLabel>
                    <FormControl>
                        <Input placeholder="Tu nombre completo" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                
                <div className="grid gap-2">
                    <FormLabel>Correo Electrónico</FormLabel>
                    <Input type="email" value={userProfile.email} disabled />
                </div>

                <div className="flex justify-start">
                    <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Guardar Cambios
                    </Button>
                </div>
            </form>
            </Form>
        </CardContent>
    </Card>
  );
}
