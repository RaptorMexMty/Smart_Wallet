'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-background text-foreground">
      <div className="text-center">
        <h1 className="text-9xl font-black text-primary">404</h1>
        <p className="mt-4 text-2xl font-semibold tracking-tight">
          Página no encontrada
        </p>
        <p className="mt-2 text-muted-foreground">
          Lo sentimos, no pudimos encontrar la página que estás buscando.
        </p>
        <Button asChild className="mt-6">
          <Link href="/welcome">Volver a la Bienvenida</Link>
        </Button>
      </div>
    </div>
  )
}
