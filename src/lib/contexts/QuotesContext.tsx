
"use client";

import React, { createContext, useContext } from 'react';
import { Quote } from '@/lib/types';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

interface QuotesContextType {
  quotes: Quote[];
  isLoading: boolean;
  addQuote: (quote: Quote) => void;
  updateQuote: (id: string, updates: Partial<Quote>) => void;
  deleteQuote: (id: string) => void;
}

const QuotesContext = createContext<QuotesContextType | undefined>(undefined);

export function QuotesProvider({ children }: { children: React.ReactNode }) {
  const firestore = useFirestore();
  const { user: authUser } = useUser();

  const quotesQuery = useMemoFirebase(() => {
    if (!firestore || !authUser) return null;
    return collection(firestore, 'quotes');
  }, [firestore, authUser]);

  const { data: quotes, isLoading } = useCollection<Quote>(quotesQuery);

  const addQuote = (quote: Quote) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'quotes', quote.id);
    const cleanData = JSON.parse(JSON.stringify(quote));
    setDoc(docRef, cleanData).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'create',
        requestResourceData: cleanData,
      }));
    });
  };

  const updateQuote = (id: string, updates: Partial<Quote>) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'quotes', id);
    const cleanUpdates = JSON.parse(JSON.stringify(updates));
    updateDoc(docRef, cleanUpdates).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'update',
        requestResourceData: cleanUpdates,
      }));
    });
  };

  const deleteQuote = (id: string) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'quotes', id);
    deleteDoc(docRef).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'delete',
      }));
    });
  };

  return (
    <QuotesContext.Provider value={{ quotes: quotes || [], isLoading, addQuote, updateQuote, deleteQuote }}>
      {children}
    </QuotesContext.Provider>
  );
}

export function useQuotes() {
  const context = useContext(QuotesContext);
  if (context === undefined) {
    throw new Error('useQuotes must be used within a QuotesProvider');
  }
  return context;
}
