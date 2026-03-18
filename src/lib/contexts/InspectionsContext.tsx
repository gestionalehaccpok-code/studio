"use client";

import React, { createContext, useContext } from 'react';
import { InspectionReport } from '@/lib/types';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, updateDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

interface InspectionsContextType {
  reports: InspectionReport[];
  isLoading: boolean;
  addReport: (report: InspectionReport) => void;
  updateReport: (id: string, updates: Partial<InspectionReport>) => void;
  deleteReport: (id: string) => void;
  deleteReports: (ids: string[]) => Promise<void>;
}

const InspectionsContext = createContext<InspectionsContextType | undefined>(undefined);

export function InspectionsProvider({ children }: { children: React.ReactNode }) {
  const firestore = useFirestore();
  const { user: authUser } = useUser();

  const reportsQuery = useMemoFirebase(() => {
    if (!firestore || !authUser) return null;
    return collection(firestore, 'reports');
  }, [firestore, authUser]);

  const { data: reports, isLoading } = useCollection<InspectionReport>(reportsQuery);

  const addReport = (report: InspectionReport) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'reports', report.id);
    setDoc(docRef, report).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'create',
        requestResourceData: report,
      }));
    });
  };

  const updateReport = (id: string, updates: Partial<InspectionReport>) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'reports', id);
    updateDoc(docRef, updates).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'update',
        requestResourceData: updates,
      }));
    });
  };

  const deleteReport = (id: string) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'reports', id);
    deleteDoc(docRef).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'delete',
      }));
    });
  };

  const deleteReports = async (ids: string[]) => {
    if (!firestore) return;
    const batch = writeBatch(firestore);
    ids.forEach(id => {
      const docRef = doc(firestore, 'reports', id);
      batch.delete(docRef);
    });
    batch.commit().catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: 'reports',
        operation: 'delete',
      }));
    });
  };

  return (
    <InspectionsContext.Provider value={{ 
      reports: reports || [], 
      isLoading, 
      addReport, 
      updateReport, 
      deleteReport,
      deleteReports
    }}>
      {children}
    </InspectionsContext.Provider>
  );
}

export function useInspections() {
  const context = useContext(InspectionsContext);
  if (context === undefined) {
    throw new Error('useInspections must be used within an InspectionsProvider');
  }
  return context;
}
