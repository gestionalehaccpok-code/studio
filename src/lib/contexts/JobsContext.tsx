
"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Contract } from '@/lib/types';
import { MOCK_CONTRACTS } from '@/lib/mock-data';

interface JobsContextType {
  jobs: Contract[];
  addJob: (job: Contract) => void;
  updateJob: (id: string, updates: Partial<Contract>) => void;
  deleteJob: (id: string) => void;
  deleteJobs: (ids: string[]) => void;
}

const JobsContext = createContext<JobsContextType | undefined>(undefined);

export function JobsProvider({ children }: { children: React.ReactNode }) {
  const [jobs, setJobs] = useState<Contract[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('vinsystem_jobs');
    if (saved) {
      try {
        setJobs(JSON.parse(saved));
      } catch (e) {
        console.error("Errore nel caricamento delle lavorazioni dal localStorage", e);
        setJobs(MOCK_CONTRACTS);
      }
    } else {
      setJobs(MOCK_CONTRACTS);
    }
    setIsInitialized(true);
  }, []);

  useEffect(() => {
    if (isInitialized) {
      localStorage.setItem('vinsystem_jobs', JSON.stringify(jobs));
    }
  }, [jobs, isInitialized]);

  const addJob = (job: Contract) => {
    setJobs(prev => [job, ...prev]);
  };

  const updateJob = (id: string, updates: Partial<Contract>) => {
    setJobs(prev => prev.map(j => j.id === id ? { ...j, ...updates } : j));
  };

  const deleteJob = (id: string) => {
    setJobs(prev => prev.filter(j => j.id !== id));
  };

  const deleteJobs = (ids: string[]) => {
    setJobs(prev => prev.filter(j => !ids.includes(j.id)));
  };

  return (
    <JobsContext.Provider value={{ jobs, addJob, updateJob, deleteJob, deleteJobs }}>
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
