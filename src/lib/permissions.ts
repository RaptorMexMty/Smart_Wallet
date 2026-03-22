import type { UserPermissions } from './types';

export const permissionMap: { [key: string]: keyof UserPermissions } = {
    '/welcome': 'verBienvenida',
    '/dashboard': 'verPanel',
    '/accounts': 'verCuentas',
    '/businesses': 'verNegocios',
    '/groups': 'verGrupos',
    '/registros': 'verRegistros',
    '/upload': 'configuracion',
    '/settings': 'configuracion',
    '/users': 'administrarUsuarios',
    '/analysis': 'verAnalisis',
    '/analysis/businesses': 'verAnalisis',
};
