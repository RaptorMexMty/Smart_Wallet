'use client';

import { useMemo } from 'react';
import type { UserProfile, Account, Business } from '@/lib/types';
import { useUserContext, useFirebase } from '@/firebase/provider';
import { useCollection } from '@/firebase/firestore/use-collection';
import { collection, query, where, orderBy } from 'firebase/firestore';

export interface UserHookResult {
  user: import('firebase/auth').User | null;
  userProfile: UserProfile | null;
  accounts: Account[] | null;
  businesses: Business[] | null;
  isUserLoading: boolean;
  isAdmin: boolean;
  canAdministerUsers: boolean;
}

/**
 * A comprehensive React hook that provides user, profile, and accessible data.
 * It's the single source of truth for user-related information and their accessible
 * accounts and businesses based on ownership and sharing rules.
 *
 * @returns {UserHookResult} An object containing the combined user state.
 */
export const useUser = (): UserHookResult => {
  const { user, profile, loading: authLoading } = useUserContext();
  const { firestore } = useFirebase();

  // Memoized queries that depend on the user's UID.
  const sharedAccountsQuery = useMemo(() => {
    if (!user?.uid || !firestore) return null;
    return query(
      collection(firestore, 'accounts'),
      where('sharedWith', 'array-contains', user.uid)
    );
  }, [user?.uid, firestore]);
  
  const ownedAccountsQuery = useMemo(() => {
      if (!user?.uid || !firestore) return null;
      return query(
          collection(firestore, 'accounts'),
          where('createdBy', '==', user.uid)
      );
  }, [user?.uid, firestore]);

  const sharedBusinessesQuery = useMemo(() => {
    if (!user?.uid || !firestore) return null;
    return query(
      collection(firestore, 'businesses'),
      where('sharedWith', 'array-contains', user.uid),
    );
  }, [user?.uid, firestore]);

  const ownedBusinessesQuery = useMemo(() => {
      if (!user?.uid || !firestore) return null;
      return query(
          collection(firestore, 'businesses'),
          where('userId', '==', user.uid)
      );
  }, [user?.uid, firestore]);

  // Fetch collections based on the queries.
  const { data: sharedAccounts, isLoading: loadingSharedAccounts } = useCollection<Account>(sharedAccountsQuery);
  const { data: ownedAccounts, isLoading: loadingOwnedAccounts } = useCollection<Account>(ownedAccountsQuery);
  const { data: sharedBusinesses, isLoading: loadingSharedBusinesses } = useCollection<Business>(sharedBusinessesQuery);
  const { data: ownedBusinesses, isLoading: loadingOwnedBusinesses } = useCollection<Business>(ownedBusinessesQuery);

  // Combine and deduplicate owned and shared data.
  const allAccounts = useMemo(() => {
    const combined = [...(ownedAccounts || []), ...(sharedAccounts || [])];
    const uniqueIds = new Set<string>();
    return combined.filter(account => {
      if (!account || uniqueIds.has(account.id)) {
        return false;
      }
      uniqueIds.add(account.id);
      return true;
    });
  }, [ownedAccounts, sharedAccounts]);

  const allBusinesses = useMemo(() => {
    const combined = [...(ownedBusinesses || []), ...(sharedBusinesses || [])];
    const uniqueIds = new Set<string>();
    return combined.filter(business => {
        if (!business || uniqueIds.has(business.id)) {
            return false;
        }
        uniqueIds.add(business.id);
        return true;
    });
  }, [ownedBusinesses, sharedBusinesses]);

  const isUserLoading = authLoading || loadingSharedAccounts || loadingOwnedAccounts || loadingSharedBusinesses || loadingOwnedBusinesses;

  const isAdmin = useMemo(() => !!profile && profile.role === 'ADMIN', [profile]);
  
  const canAdministerUsers = useMemo(() => isAdmin && (profile?.permisos?.administrarUsuarios === true), [isAdmin, profile]);

  return {
    user,
    isUserLoading,
    userProfile: profile,
    accounts: allAccounts,
    businesses: allBusinesses,
    isAdmin,
    canAdministerUsers,
  };
};
