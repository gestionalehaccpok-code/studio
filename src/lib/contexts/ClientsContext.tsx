
"use client";

import React, { createContext, useContext } from 'react';
import { Client } from '@/lib/types';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

interface ClientsContextType {
  clients: Client[];
  isLoading: boolean;
  addClient: (client: Client) => void;
  updateClient: (id: string, updates: Partial<Client>) => void;
  deleteClient: (id: string) => void;
}

const ClientsContext = createContext<ClientsContextType | undefined>(undefined);

export function ClientsProvider({ children }: { children: React.ReactNode }) {
  const firestore = useFirestore();
  const { user: authUser } = useUser();

  const clientsQuery = useMemoFirebase(() => {
    if (!firestore || !authUser) return null;
    return collection(firestore, 'clients');
  }, [firestore, authUser]);

  const { data: clients, isLoading } = useCollection<Client>(clientsQuery);

  const addClient = (client: Client) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'clients', client.id);
    const cleanData = JSON.parse(JSON.stringify(client));
    setDoc(docRef, cleanData).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'create',
        requestResourceData: cleanData,
      }));
    });
  };

  const updateClient = (id: string, updates: Partial<Client>) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'clients', id);
    const cleanUpdates = JSON.parse(JSON.stringify(updates));
    updateDoc(docRef, cleanUpdates).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'update',
        requestResourceData: cleanUpdates,
      }));
    });
  };

  const deleteClient = (id: string) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'clients', id);
    deleteDoc(docRef).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'delete',
      }));
    });
  };

  return (
    <ClientsContext.Provider value={{ clients: clients || [], isLoading, addClient, updateClient, deleteClient }}>
      {children}
    </ClientsContext.Provider>
  );
}

export function useClients() {
  const context = useContext(ClientsContext);
  if (context === undefined) {
    throw new Error('useClients deve essere utilizzato all\'interno di un ClientsProvider');
  }
  return context;
}
