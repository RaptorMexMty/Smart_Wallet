'use client';
import type { LucideIcon } from "lucide-react";
import { Timestamp } from "firebase/firestore";

export type AccountType = "bancaria" | "efectivo" | "cartera" | "deuda" | "inversion" | "ahorro" | "otro" | "externa";

export type Account = {
  id: string; 
  name: string;
  balance: number;
  type: AccountType;
  color: string;
  icon: keyof typeof import("lucide-react");
  status: 'active' | 'inactive';
  showInDashboard?: boolean;
  createdBy: string;
  createdAt?: Timestamp;
  sharedWith?: string[]; // Array of UIDs that have access
  // Optional fields for credit card type accounts
  bank?: string;
  lastFourDigits?: string;
  expiration?: string;
  limit?: number;
  cutDay?: number;
  paymentDay?: number;
  colorGradient?: string;
  lastPaymentDate?: Timestamp; // New field to track the last full payment
};

export type TransactionType = "ingreso" | "gasto";
export type TransactionSourceType = "personal" | "negocio";

export type Transaction = {
  id: string;
  folio: string; 
  userId: string;
  
  tipoMovimiento: TransactionType;
  
  fuenteTipo: TransactionSourceType;
  negocioId?: string;
  negocioNombre?: string;

  cuentaId: string; // This now holds the ID for both regular accounts and credit cards.
  
  descripcion: string;
  emisorReceptor: string;

  categoriaId: string;
  categoriaNombre: string;

  monto: number;
  fecha: Timestamp;
  
  facturado: boolean;
  invoiceNumber?: string;
  invoiceUrl?: string; // URL to the uploaded invoice file
  recurrente: boolean;

  saldoAnterior: number;
  saldoPosterior: number;

  paymentMethod?: 'contado' | 'meses';
  installments?: number;
  paidInstallments?: number;
  
  sharedWith?: string[]; // Inherited from the account
  createdAt: Timestamp;
  updatedAt?: Timestamp;
};

export type SummaryMetrics = {
  netWorth: number;
  bankAccounts: number;
  cash: number;
  creditsAndDebt: number;
};

export type UserRole = 'administrador' | 'user' | 'colaborador';
export type UserStatus = 'activo' | 'inactivo' | 'eliminado';

export type UserPermissions = {
    verBienvenida: boolean;
    verPanel: boolean;
    verCuentas: boolean;
    readAccountsForRecords: boolean;
    verRegistros: boolean;
    registrarGastos: boolean;
    verGrupos: boolean;
    crearGrupos: boolean;
    verNegocios: boolean;
    configuracion: boolean;
    administrarUsuarios: boolean;
    verAnalisis: boolean;
};

export type UserProfile = {
  uid: string;
  email: string;
  nombre?: string;
  rol: UserRole;
  role?: string;
  status: UserStatus;
  permisos: UserPermissions;
  avatar?: string;
  esAdminPrincipal?: boolean;
  createdBy?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
};

export interface SystemConfig {
    setupCompleto: boolean;
    adminPrincipalUid: string;
    createdAt: Timestamp;
}

export type Modulo = {
    id: string;
    nombre: string;
    ruta: string;
    icono: keyof typeof import("lucide-react");
    orden: number;
    activo: boolean;
    visibleEnMenu: boolean;
    soloAdmin: boolean;
    descripcion: string;
    creadoEn?: Timestamp;
}

export type Business = {
    id: string;
    userId: string;
    name: string;
    type: string;
    description?: string;
    icon: keyof typeof import("lucide-react");
    color: string;
    createdAt: Timestamp;
    status: 'active' | 'inactive';
    sharedWith?: string[];
}

export interface DailyCut {
  id: string;
  userId: string;
  businessName: string;
  date: string; // YYYY-MM-DD
  status: "pending" | "completed" | "verified";
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type FixedAsset = {
  id: string;
  businessId: string;
  businessName: string;
  name: string;
  category: "vehiculo" | "maquinaria" | "herramienta" | "mobiliario" | "equipo" | "otro";
  acquisitionDate: Timestamp;
  acquisitionCost: number;
  status: "activo" | "vendido";
  saleDate?: Timestamp;
  saleAmount?: number;
  createdBy: string;
  createdAt: Timestamp;
};


// --- Shared Expenses Module Types ---

export interface GroupMember {
  userId: string;
  name: string;
  avatar?: string;
  role: 'owner' | 'admin' | 'member';
}

export interface Group {
  id: string;
  name: string;
  description?: string;
  members: GroupMember[];
  memberIds: string[];
  createdBy: string;
  createdAt: Timestamp;
  status: 'active' | 'archived';
  balances: { [userId: string]: number }; 
}

// This type is no longer used for querying, but might be useful elsewhere.
export interface UserGroup {
  groupId: string;
  name: string;
  description: string;
  role: 'owner' | 'admin' | 'member';
  joinedAt: Timestamp;
}


export type SplitMethod = "equal" | "exact" | "percentage";

export interface Split {
  userId: string;
  amount: number;
  percentage?: number;
}

export interface SharedExpense {
  id: string;
  groupId: string;
  description: string;
  receptor: string; // "Walmart", "CFE", etc.
  amountTotal: number;
  date: Timestamp;
  payerId: string;
  payerName: string;
  participants: { userId: string; name: string }[];
  splitMethod: SplitMethod;
  splits: Split[];
  accountSource: "personal" | "business";
  cuentaId?: string;
  businessId?: string | null;
  businessName?: string | "N/A";
  category: string;
  receiptImageUrl?: string | null;
  linkedTransactionId?: string | null; // ID of the associated transaction in the root 'transactions' collection
  isInvoiced: boolean;
  status: "active" | "settled";
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Settlement {
  id: string;
  groupId: string;
  fromUserId: string;
  fromUserName: string;
  toUserId: string;
  toUserName: string;
  amount: number;
  date: Timestamp;
  createdAt: Timestamp;
}

export interface Category {
    id: string;
    name: string;
    icon: keyof typeof import("lucide-react");
    createdBy: string;
    createdAt: Timestamp;
}

export interface UserBusinessPreferences {
  userId: string;
  visibleDailyCutBusinesses: string[];
  updatedAt: Timestamp;
}
