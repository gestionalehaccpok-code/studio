
"use client";

import React, { createContext, useContext, useMemo } from 'react';
import { Client } from '@/lib/types';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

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
    setDoc(docRef, client);
  };

  const updateClient = (id: string, updates: Partial<Client>) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'clients', id);
    updateDoc(docRef, updates);
  };

  const deleteClient = (id: string) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'clients', id);
    deleteDoc(docRef);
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
