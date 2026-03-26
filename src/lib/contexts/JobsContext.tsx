
"use client";

import React, { createContext, useContext, useMemo } from 'react';
import { Contract } from '@/lib/types';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, updateDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

interface JobsContextType {
  jobs: Contract[];
  isLoading: boolean;
  addJob: (job: Contract) => void;
  updateJob: (id: string, updates: Partial<Contract>) => void;
  deleteJob: (id: string) => void;
  deleteJobs: (ids: string[]) => void;
}

const JobsContext = createContext<JobsContextType | undefined>(undefined);

function sanitizeData(data: any): any {
  if (data === undefined) return null;
  if (data === null) return null;
  if (Array.isArray(data)) return data.map(sanitizeData);
  if (typeof data === 'object') {
    const sanitized: any = {};
    for (const key in data) {
      sanitized[key] = sanitizeData(data[key]);
    }
    return sanitized;
  }
  return data;
}

export function JobsProvider({ children }: { children: React.ReactNode }) {
  const firestore = useFirestore();
  const { user: authUser } = useUser();

  const jobsQuery = useMemoFirebase(() => {
    if (!firestore || !authUser) return null;
    return collection(firestore, 'contracts');
  }, [firestore, authUser]);

  const { data: jobs, isLoading } = useCollection<Contract>(jobsQuery);

  const addJob = (job: Contract) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'contracts', job.id);
    const cleanData = sanitizeData(job);
    setDoc(docRef, cleanData).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'create',
        requestResourceData: cleanData,
      }));
    });
  };

  const updateJob = (id: string, updates: Partial<Contract>) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'contracts', id);
    const cleanUpdates = sanitizeData(updates);
    updateDoc(docRef, cleanUpdates).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'update',
        requestResourceData: cleanUpdates,
      }));
    });
  };

  const deleteJob = (id: string) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'contracts', id);
    deleteDoc(docRef).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'delete',
      }));
    });
  };

  const deleteJobs = async (ids: string[]) => {
    if (!firestore) return;
    const batch = writeBatch(firestore);
    ids.forEach(id => {
      const docRef = doc(firestore, 'contracts', id);
      batch.delete(docRef);
    });
    batch.commit().catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: 'contracts',
        operation: 'delete',
      }));
    });
  };

  return (
    <JobsContext.Provider value={{ jobs: jobs || [], isLoading, addJob, updateJob, deleteJob, deleteJobs }}>
      {children}
    </JobsContext.Provider>
  );
}

export function useJobs() {
  const context = useContext(JobsContext);
  if (context === undefined) {
    throw new Error('useJobs deve essere utilizzato all\'interno di un JobsProvider');
  }
  return context;
}
