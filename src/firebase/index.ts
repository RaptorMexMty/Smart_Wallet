'use client';

export * from './provider';
export * from './config';
// NOTE: Hooks like useCollection, useDoc, and useUser are no longer exported
// from this barrel file. Import them directly from their source file to
// prevent circular dependency issues.
// Example: import { useCollection } from '@/firebase/firestore/use-collection';
