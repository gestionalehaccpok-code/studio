"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Client } from '@/lib/types';
import { MOCK_CLIENTS } from '@/lib/mock-data';

interface ClientsContextType {
  clients: Client[];
  addClient: (client: Client) => void;
  updateClient: (id: string, updates: Partial<Client>) => void;
  deleteClient: (id: string) => void;
}

const ClientsContext = createContext<ClientsContextType | undefined>(undefined);

export function ClientsProvider({ children }: { children: React.ReactNode }) {
  const [clients, setClients] = useState<Client[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('vinsystem_clients');
    if (saved) {
      try {
        setClients(JSON.parse(saved));
      } catch (e) {
        console.error("Errore caricamento clienti da localStorage", e);
        setClients(MOCK_CLIENTS);
      }
    } else {
      setClients(MOCK_CLIENTS);
    }
    setIsInitialized(true);
  }, []);

  useEffect(() => {
    if (isInitialized) {
      localStorage.setItem('vinsystem_clients', JSON.stringify(clients));
    }
  }, [clients, isInitialized]);

  const addClient = (client: Client) => {
    setClients(prev => [client, ...prev]);
  };

  const updateClient = (id: string, updates: Partial<Client>) => {
    setClients(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
  };

  const deleteClient = (id: string) => {
    setClients(prev => prev.filter(c => c.id !== id));
  };

  return (
    <ClientsContext.Provider value={{ clients, addClient, updateClient, deleteClient }}>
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
