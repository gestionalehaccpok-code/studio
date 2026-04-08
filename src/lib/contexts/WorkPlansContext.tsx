
"use client";

import React, { createContext, useContext, useMemo } from 'react';
import { WorkPlan } from '@/lib/types';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

interface WorkPlansContextType {
  workPlans: WorkPlan[];
  isLoading: boolean;
  addWorkPlan: (plan: WorkPlan) => void;
  updateWorkPlan: (id: string, updates: Partial<WorkPlan>) => void;
  deleteWorkPlan: (id: string) => void;
}

const WorkPlansContext = createContext<WorkPlansContextType | undefined>(undefined);

export function WorkPlansProvider({ children }: { children: React.ReactNode }) {
  const firestore = useFirestore();
  const { user: authUser } = useUser();

  const plansQuery = useMemoFirebase(() => {
    if (!firestore || !authUser) return null;
    return collection(firestore, 'work_plans');
  }, [firestore, authUser]);

  const { data: plans, isLoading } = useCollection<WorkPlan>(plansQuery);

  const addWorkPlan = (plan: WorkPlan) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'work_plans', plan.id);
    const cleanData = JSON.parse(JSON.stringify(plan));
    setDoc(docRef, cleanData).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'create',
        requestResourceData: cleanData,
      }));
    });
  };

  const updateWorkPlan = (id: string, updates: Partial<WorkPlan>) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'work_plans', id);
    const cleanUpdates = JSON.parse(JSON.stringify(updates));
    updateDoc(docRef, cleanUpdates).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'update',
        requestResourceData: cleanUpdates,
      }));
    });
  };

  const deleteWorkPlan = (id: string) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'work_plans', id);
    deleteDoc(docRef).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'delete',
      }));
    });
  };

  return (
    <WorkPlansContext.Provider value={{ 
      workPlans: plans || [], 
      isLoading, 
      addWorkPlan, 
      updateWorkPlan, 
      deleteWorkPlan 
    }}>
      {children}
    </WorkPlansContext.Provider>
  );
}

export function useWorkPlans() {
  const context = useContext(WorkPlansContext);
  if (context === undefined) {
    throw new Error('useWorkPlans deve essere utilizzato all\'interno di un WorkPlansProvider');
  }
  return context;
}
