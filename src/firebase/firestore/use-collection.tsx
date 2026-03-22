'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  query,
  onSnapshot,
  collection,
  QueryConstraint,
  QuerySnapshot,
  DocumentData,
  FirestoreError,
  where,
  orderBy,
  Query,
} from 'firebase/firestore';
import { useFirebase } from '@/firebase';
import { FirestorePermissionError } from '../errors';
import { errorEmitter } from '../error-emitter';

type WithId<T> = T & { id: string };

export interface UseCollectionResult<T> {
  data: WithId<T>[] | null;
  isLoading: boolean;
  error: FirestoreError | null;
}

export function useCollection<T = any>(
  q: Query | null
): UseCollectionResult<T> {
  const [data, setData] = useState<WithId<T>[] | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<FirestoreError | null>(null);

  useEffect(() => {
    // When we get a valid query, start loading. If not, set to false.
    setIsLoading(!!q);

    if (!q) {
      setData(null);
      setError(null);
      setIsLoading(false); // Explicitly set loading to false
      return;
    }

    let isMounted = true;

    const unsubscribe = onSnapshot(
      q,
      (snapshot: QuerySnapshot<DocumentData>) => {
        if (!isMounted) return;

        const result: WithId<T>[] = [];
        snapshot.forEach((doc) => {
          result.push({ ...(doc.data() as T), id: doc.id });
        });

        setData(result);
        setError(null);
        setIsLoading(false);
      },
      (err: FirestoreError) => {
        if (!isMounted) return;
        
        try {
          // Safely attempt to get the path from internal properties for debugging
          const path = (q as any)?._query?.path?.segments?.join('/');
          if (path) {
            const permissionError = new FirestorePermissionError({
              path: path,
              operation: 'list',
            });
            errorEmitter.emit('permission-error', permissionError);
          }
        } catch (e) {
          // Fallback if internal properties are not available or cause an error
          console.error("Could not construct FirestorePermissionError. This might be due to a change in the Firebase SDK's internal structure.", e);
        }
        
        setError(err); 
        setData([]); // Clear data on error, ensuring it's an array to prevent .map errors
        setIsLoading(false);
      }
    );

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [q]); // Effect now only depends on the memoized query object

  return { data, isLoading, error };
}
