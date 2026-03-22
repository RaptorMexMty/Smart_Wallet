'use client';

import { useMemo } from 'react';
import { useFirestore, useUser } from '@/firebase';
import { collection, query, where, orderBy, Timestamp } from 'firebase/firestore';
import { startOfMonth, endOfMonth } from 'date-fns';
import type { UserProfile, Transaction } from '@/lib/types';
import { useCollection } from '@/firebase';


/**
 * Fetches transactions specifically for a given user ID, ordered by date.
 * @param userId The UID of the user.
 * @returns The result from useCollection for the user's transactions.
 */
function useUserTransactions(userId: string | null) {
  const firestore = useFirestore();
  const transactionsQuery = useMemo(() => {
    if (!userId) return null;
    return query(
      collection(firestore, "transactions"),
      where("userId", "==", userId),
      orderBy('fecha', 'desc')
    );
  }, [userId, firestore]);
  return useCollection<Transaction>(transactionsQuery);
}

/**
 * Fetches all transactions, ordered by date. Intended for admin use only.
 * @returns The result from useCollection for all transactions.
 */
function useAdminTransactions() {
  const firestore = useFirestore();
  const transactionsQuery = useMemo(() => {
    return query(
      collection(firestore, "transactions"),
      orderBy('fecha', 'desc')
    );
  }, [firestore]);
  return useCollection<Transaction>(transactionsQuery);
}
