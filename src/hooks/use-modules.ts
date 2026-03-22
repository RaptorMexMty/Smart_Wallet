'use client';

import { useFirebase } from "@/firebase";
import type { Modulo } from "@/lib/types";
import { useMemo, useState, useEffect } from "react";

const defaultModules: Modulo[] = [
    { id: 'dashboard', nombre: 'Panel', ruta: '/dashboard', icono: 'LayoutDashboard', orden: 1, activo: true, visibleEnMenu: true, soloAdmin: false, descripcion: 'Vista general' },
    { id: 'accounts', nombre: 'Cuentas', ruta: '/accounts', icono: 'Wallet', orden: 2, activo: true, visibleEnMenu: true, soloAdmin: false, descripcion: 'Administración de cuentas' },
    { id: 'registros', nombre: 'Registros', ruta: '/registros', icono: 'List', orden: 3, activo: true, visibleEnMenu: true, soloAdmin: false, descripcion: 'Historial de transacciones' },
    { id: 'analysis', nombre: 'Análisis Personal', ruta: '/analysis', icono: 'PieChart', orden: 4, activo: true, visibleEnMenu: true, soloAdmin: false, descripcion: 'Análisis Financiero Personal' },
    { id: 'business-analysis', nombre: 'Análisis de Negocios', ruta: '/analysis/businesses', icono: 'BarChart3', orden: 5, activo: true, visibleEnMenu: true, soloAdmin: false, descripcion: 'Análisis de rendimiento de negocios' },
    { id: 'groups', nombre: 'Grupos', ruta: '/groups', icono: 'Users', orden: 6, activo: true, visibleEnMenu: true, soloAdmin: false, descripcion: 'Grupos de gastos' },
    { id: 'businesses', nombre: 'Negocios', ruta: '/businesses', icono: 'Briefcase', orden: 7, activo: true, visibleEnMenu: true, soloAdmin: false, descripcion: 'Administración de negocios' },
    { id: 'invoicing', nombre: 'Facturación', ruta: '/invoicing', icono: 'FileText', orden: 8, activo: true, visibleEnMenu: true, soloAdmin: false, descripcion: 'Gestión de facturas' },
    { id: 'settings', nombre: 'Configuración', ruta: '/settings', icono: 'Settings', orden: 99, activo: true, visibleEnMenu: true, soloAdmin: false, descripcion: 'Ajustes de la aplicación' },
];

export function useModules() {
    const { isUserLoading } = useFirebase();
    const [modules, setModules] = useState(defaultModules);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        // Simulate loading for consistency with hooks that do fetch
        if (!isUserLoading) {
            setModules(defaultModules.sort((a,b) => a.orden - b.orden));
            setIsLoading(false);
        }
    }, [isUserLoading]);

    return { modules, isLoading: isLoading, error: null };
}
