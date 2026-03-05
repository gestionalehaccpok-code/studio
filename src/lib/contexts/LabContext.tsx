"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { AnalysisType, ListStatus, LabSample, ShipmentList } from '@/lib/types';

interface LabContextType {
  shipmentLists: ShipmentList[];
  addShipmentList: (list: ShipmentList) => void;
  updateShipmentList: (id: string, updates: Partial<ShipmentList>) => void;
  deleteShipmentList: (id: string) => void;
  addSamplesToList: (listId: string, samples: LabSample[]) => void;
}

const LabContext = createContext<LabContextType | undefined>(undefined);

export function LabProvider({ children }: { children: React.ReactNode }) {
  const [shipmentLists, setShipmentLists] = useState<ShipmentList[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('vinsystem_lab_lists');
    if (saved) {
      try {
        setShipmentLists(JSON.parse(saved));
      } catch (e) {
        console.error("Errore caricamento liste lab", e);
      }
    }
    setIsInitialized(true);
  }, []);

  useEffect(() => {
    if (isInitialized) {
      localStorage.setItem('vinsystem_lab_lists', JSON.stringify(shipmentLists));
    }
  }, [shipmentLists, isInitialized]);

  const addShipmentList = (list: ShipmentList) => {
    setShipmentLists(prev => [list, ...prev]);
  };

  const updateShipmentList = (id: string, updates: Partial<ShipmentList>) => {
    setShipmentLists(prev => prev.map(l => l.id === id ? { ...l, ...updates } : l));
  };

  const deleteShipmentList = (id: string) => {
    setShipmentLists(prev => prev.filter(l => l.id !== id));
  };

  const addSamplesToList = (listId: string, samples: LabSample[]) => {
    setShipmentLists(prev => prev.map(l => {
      if (l.id === listId) {
        return { ...l, samples: [...l.samples, ...samples] };
      }
      return l;
    }));
  };

  return (
    <LabContext.Provider value={{ shipmentLists, addShipmentList, updateShipmentList, deleteShipmentList, addSamplesToList }}>
      {children}
    </LabContext.Provider>
  );
}

export function useLab() {
  const context = useContext(LabContext);
  if (context === undefined) {
    throw new Error('useLab deve essere utilizzato all\'interno di un LabProvider');
  }
  return context;
}
