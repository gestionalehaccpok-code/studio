"use client";

import React, { createContext, useContext, useMemo } from 'react';
import { UtilityFile } from '@/lib/types';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

interface UtilityContextType {
  files: UtilityFile[];
  isLoading: boolean;
  addFile: (file: UtilityFile) => void;
  deleteFile: (id: string) => void;
}

const UtilityContext = createContext<UtilityContextType | undefined>(undefined);

export function UtilityProvider({ children }: { children: React.ReactNode }) {
  const firestore = useFirestore();
  const { user: authUser } = useUser();

  const filesQuery = useMemoFirebase(() => {
    if (!firestore || !authUser) return null;
    return collection(firestore, 'utility_files');
  }, [firestore, authUser]);

  const { data: files, isLoading } = useCollection<UtilityFile>(filesQuery);

  const addFile = (file: UtilityFile) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'utility_files', file.id);
    setDoc(docRef, file).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'create',
        requestResourceData: file,
      }));
    });
  };

  const deleteFile = (id: string) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'utility_files', id);
    deleteDoc(docRef).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'delete',
      }));
    });
  };

  return (
    <UtilityContext.Provider value={{ files: files || [], isLoading, addFile, deleteFile }}>
      {children}
    </UtilityContext.Provider>
  );
}

export function useUtility() {
  const context = useContext(UtilityContext);
  if (context === undefined) {
    throw new Error('useUtility deve essere utilizzato all\'interno di un UtilityProvider');
  }
  return context;
}
