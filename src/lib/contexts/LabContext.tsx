
"use client";

import React, { createContext, useContext, useMemo } from 'react';
import { ShipmentList, LabSample } from '@/lib/types';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, updateDoc, deleteDoc, arrayUnion } from 'firebase/firestore';

interface LabContextType {
  shipmentLists: ShipmentList[];
  isLoading: boolean;
  addShipmentList: (list: ShipmentList) => void;
  updateShipmentList: (id: string, updates: Partial<ShipmentList>) => void;
  deleteShipmentList: (id: string) => void;
  addSamplesToList: (listId: string, samples: LabSample[]) => void;
}

const LabContext = createContext<LabContextType | undefined>(undefined);

export function LabProvider({ children }: { children: React.ReactNode }) {
  const firestore = useFirestore();
  const { user: authUser } = useUser();

  const listsQuery = useMemoFirebase(() => {
    if (!firestore || !authUser) return null;
    return collection(firestore, 'shipment_lists');
  }, [firestore, authUser]);

  const { data: lists, isLoading } = useCollection<ShipmentList>(listsQuery);

  const addShipmentList = (list: ShipmentList) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'shipment_lists', list.id);
    setDoc(docRef, list);
  };

  const updateShipmentList = (id: string, updates: Partial<ShipmentList>) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'shipment_lists', id);
    updateDoc(docRef, updates);
  };

  const deleteShipmentList = (id: string) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'shipment_lists', id);
    deleteDoc(docRef);
  };

  const addSamplesToList = (listId: string, samples: LabSample[]) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'shipment_lists', listId);
    updateDoc(docRef, {
      samples: arrayUnion(...samples)
    });
  };

  return (
    <LabContext.Provider value={{ shipmentLists: lists || [], isLoading, addShipmentList, updateShipmentList, deleteShipmentList, addSamplesToList }}>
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
