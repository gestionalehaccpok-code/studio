"use client";

import React, { createContext, useContext, useMemo } from 'react';
import { User } from '@/lib/types';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

interface UsersContextType {
  users: User[];
  isLoading: boolean;
  addUser: (user: User) => void;
  updateUser: (id: string, updates: Partial<User>) => void;
  deleteUser: (id: string) => void;
}

const UsersContext = createContext<UsersContextType | undefined>(undefined);

export function UsersProvider({ children }: { children: React.ReactNode }) {
  const firestore = useFirestore();
  const { user: authUser } = useUser();

  const usersQuery = useMemoFirebase(() => {
    if (!firestore || !authUser) return null;
    return collection(firestore, 'users');
  }, [firestore, authUser]);

  const { data: users, isLoading } = useCollection<User>(usersQuery);

  const addUser = (user: User) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'users', user.id);
    setDoc(docRef, user).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'create',
        requestResourceData: user,
      }));
    });
  };

  const updateUser = (id: string, updates: Partial<User>) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'users', id);
    updateDoc(docRef, updates).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'update',
        requestResourceData: updates,
      }));
    });
  };

  const deleteUser = (id: string) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'users', id);
    deleteDoc(docRef).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'delete',
      }));
    });
  };

  return (
    <UsersContext.Provider value={{ users: users || [], isLoading, addUser, updateUser, deleteUser }}>
      {children}
    </UsersContext.Provider>
  );
}

export function useUsers() {
  const context = useContext(UsersContext);
  if (context === undefined) {
    throw new Error('useUsers deve essere utilizzato all\'interno di un UsersProvider');
  }
  return context;
}
