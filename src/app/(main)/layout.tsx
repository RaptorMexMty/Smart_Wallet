'use client';

import { useUser } from '@/firebase/auth/use-user';
import { signOut } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import {
  Menu,
  CircleUser,
  ServerCrash,
  Loader2,
  Eye,
  EyeOff,
  LayoutDashboard,
  Wallet,
  List,
  PieChart,
  Users,
  Briefcase,
  FileText,
  Settings,
  HelpCircle,
  BarChart3,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Logo } from '@/components/icons';
import { cn } from '@/lib/utils';
import { auth } from '@/firebase/config';
import { useRouter, usePathname } from 'next/navigation';
import { StatusBar } from '@/components/status-bar';
import { useState, useMemo, type ReactNode } from 'react';
import { usePrivacyMode } from '@/hooks/use-privacy-mode';
import { AppGate } from './app-gate';
import { useModules } from '@/hooks/use-modules';
import { permissionMap } from '@/lib/permissions';

const iconMap: Record<string, LucideIcon> = {
  LayoutDashboard,
  Wallet,
  List,
  PieChart,
  Users,
  Briefcase,
  FileText,
  Settings,
  HelpCircle,
  BarChart3,
};


function PrivacyToggleButton() {
  const { isPrivacyMode, togglePrivacyMode } = usePrivacyMode();
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={togglePrivacyMode}
      aria-label={isPrivacyMode ? 'Mostrar montos' : 'Ocultar montos'}
    >
      {isPrivacyMode ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
    </Button>
  );
}

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const { user, userProfile, isUserLoading } = useUser();
  const [isSheetOpen, setSheetOpen] = useState(false);
  const { modules, isLoading: isLoadingModules } = useModules();

  const filteredModules = useMemo(() => {
    if (isUserLoading || !userProfile) {
        return [];
    }

    return modules.filter(module => {
        if (!module.activo || !module.visibleEnMenu) {
            return false;
        }

        if (!userProfile.permisos) {
            return false;
        }

        const requiredPermission = permissionMap[module.ruta as keyof typeof permissionMap];
        // If a route doesn't have a defined permission, it's public within the main layout
        if (requiredPermission === undefined) {
            return true; 
        }

        return userProfile.permisos[requiredPermission] === true;
    });
  }, [modules, userProfile, isUserLoading]);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      // The RootLayout's AuthGate will handle the redirection to /login
    } catch (error) {
      console.error("Error signing out: ", error);
      toast({ variant: "destructive", title: "Error", description: "No se pudo cerrar la sesión." });
    }
  };
  
  if (isUserLoading || isLoadingModules) {
    return (
        <div className="flex min-h-screen items-center justify-center">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </div>
    );
  }

  if (user && !userProfile) {
    return (
        <div className="flex flex-col min-h-screen items-center justify-center p-4 text-center">
            <ServerCrash className="w-16 h-16 text-destructive mb-4"/>
            <h1 className="text-2xl font-bold">Perfil no Encontrado</h1>
            <p className="text-muted-foreground max-w-md mt-2">
                Tu usuario está autenticado, pero no tiene un perfil de permisos asignado.
                Por favor, contacta a un administrador para que configure tu cuenta.
            </p>
            <Button onClick={handleSignOut} className="mt-6">Cerrar Sesión</Button>
        </div>
    );
  }


  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      <div className="hidden border-r bg-card md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
            <Link href="/" className="flex items-center gap-2 font-semibold text-card-foreground">
              <Logo />
              <span className="">Billetera Sabia</span>
            </Link>
          </div>
          <div className="flex-1">
            <nav className="grid items-start px-2 text-sm font-medium lg:px-4">
              {filteredModules.map((item) => {
                const Icon = iconMap[item.icono] || HelpCircle;
                return (
                  <Link
                    key={item.id}
                    href={item.ruta}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-card-foreground font-medium",
                      (pathname.startsWith(item.ruta)) && "bg-muted text-card-foreground font-semibold"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.nombre}
                  </Link>
                )
              })}
            </nav>
          </div>
        </div>
      </div>
      <div className="flex flex-col">
        <header className="flex h-14 items-center gap-4 border-b bg-card px-4 lg:h-[60px] lg:px-6">
          <Sheet open={isSheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="shrink-0 md:hidden"
              >
                <Menu className="h-5 w-5" />
                <span className="sr-only">Alternar menú de navegación</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col bg-card text-card-foreground">
              <SheetHeader>
                <SheetTitle className="sr-only">Navegación Principal</SheetTitle>
              </SheetHeader>
              <nav className="grid gap-2 text-lg font-medium">
                <Link
                  href="#"
                  className="flex items-center gap-2 text-lg font-semibold mb-4"
                  onClick={() => setSheetOpen(false)}
                >
                  <Logo />
                  <span className="sr-only">Billetera Sabia</span>
                </Link>
                 {filteredModules.map((item) => {
                    const Icon = iconMap[item.icono] || HelpCircle;
                    return (
                      <Link
                        key={item.id}
                        href={item.ruta}
                        className={cn(
                          "mx-[-0.65rem] flex items-center gap-4 rounded-xl px-3 py-2 text-muted-foreground hover:text-card-foreground font-medium",
                          (pathname.startsWith(item.ruta)) && "bg-muted text-card-foreground font-semibold"
                        )}
                        onClick={() => setSheetOpen(false)}
                      >
                        <Icon className="h-5 w-5" />
                        {item.nombre}
                      </Link>
                    )
                 })}
              </nav>
            </SheetContent>
          </Sheet>
          <div className="w-full flex-1">
             <StatusBar />
          </div>
           <div className="flex items-center gap-2">
            <PrivacyToggleButton />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" size="icon" className="rounded-full">
                  <CircleUser className="h-5 w-5" />
                  <span className="sr-only">Alternar menú de usuario</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{userProfile?.nombre || user?.email}</p>
                    {userProfile?.rol && <p className="text-xs leading-none text-muted-foreground capitalize">{userProfile.rol}</p>}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => router.push('/settings')}>Configuración</DropdownMenuItem>
                <DropdownMenuItem disabled>Soporte</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={handleSignOut}>Cerrar Sesión</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 bg-background">
          <AppGate>
            {children}
          </AppGate>
        </main>
      </div>
    </div>
  );
}
