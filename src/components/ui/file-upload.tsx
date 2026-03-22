'use client';

import { useState } from 'react';
import { auth, storage } from '@/firebase/config'; // Import directly
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { X, Upload, File as FileIcon } from 'lucide-react';
import imageCompression from 'browser-image-compression';

interface FileUploadProps {
  endpoint: string;
  value?: string;
  onChange: (url?: string) => void;
}

export function FileUpload({ endpoint, value, onChange }: FileUploadProps) {
  const { toast } = useToast();

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    
    // CRITICAL FIX: Ensure auth and storage are ready before proceeding.
    if (!auth?.currentUser || !storage) {
       toast({
        variant: 'destructive',
        title: 'Error de Inicialización',
        description: 'El servicio de autenticación o almacenamiento no está listo. Por favor, espera un momento y vuelve a intentarlo.',
      });
      return;
    }

    setUploading(true);
    setProgress(0);

    try {
      let fileToUpload = file;
      const isImage = file.type.startsWith('image/');
      
      if (isImage) {
        const options = {
          maxSizeMB: 1,
          maxWidthOrHeight: 1920,
          useWebWorker: true,
        };
        try {
          fileToUpload = await imageCompression(file, options);
          toast({
            title: 'Imagen comprimida',
            description: 'La imagen ha sido optimizada para la subida.',
          });
        } catch (compressionError) {
          console.error('Image compression failed:', compressionError);
          // Non-blocking: we'll just upload the original if compression fails.
          toast({
            variant: 'destructive',
            title: 'Error de Compresión',
            description: 'No se pudo comprimir la imagen, se subirá el original.',
          });
        }
      }

      const filePath = `${endpoint}/${auth.currentUser.uid}/${Date.now()}-${fileToUpload.name}`;
      const storageRef = ref(storage, filePath);
      const uploadTask = uploadBytesResumable(storageRef, fileToUpload);

      uploadTask.on(
        'state_changed',
        (snapshot) => {
          const currentProgress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setProgress(currentProgress);
        },
        (error) => {
          console.error('Upload error:', error);
          toast({
            variant: 'destructive',
            title: 'Error al Subir',
            description: `No se pudo subir el archivo: ${error.message}`,
          });
          setUploading(false);
        },
        () => {
          getDownloadURL(uploadTask.snapshot.ref).then((downloadURL) => {
            onChange(downloadURL);
            setUploading(false);
            toast({
              title: '¡Éxito!',
              description: 'El archivo se ha subido correctamente.',
            });
          });
        }
      );
    } catch (error) {
      console.error('File processing error:', error);
      toast({
        variant: 'destructive',
        title: 'Error de Procesamiento',
        description: 'No se pudo procesar el archivo para la subida.',
      });
      setUploading(false);
    }
  };

  if (value) {
    return (
      <div className="relative flex items-center justify-between rounded-md border p-3">
        <div className="flex items-center gap-3">
            <FileIcon className="h-6 w-6 text-primary" />
            <a href={value} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary hover:underline truncate max-w-xs">
                Ver Factura Cargada
            </a>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-red-500 hover:text-red-700"
          onClick={() => onChange('')}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    );
  }
  
  if (uploading) {
     return (
        <div className="w-full">
            <Progress value={progress} className="h-2 w-full" />
            <p className="text-xs text-center mt-1 text-muted-foreground">{Math.round(progress)}%</p>
        </div>
     )
  }

  return (
    <div>
      <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border-2 border-dashed border-muted-foreground/50 p-6 text-center text-muted-foreground transition-colors hover:border-primary hover:bg-primary/5 hover:text-primary">
        <Upload className="h-5 w-5" />
        <span>Haz clic para subir un archivo</span>
        <input
          type="file"
          className="hidden"
          onChange={handleFileChange}
          accept="image/jpeg,image/png,application/pdf"
        />
      </label>
    </div>
  );
}
