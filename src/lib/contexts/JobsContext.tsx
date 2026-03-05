"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Contract } from '@/lib/types';
import { MOCK_CONTRACTS } from '@/lib/mock-data';

interface JobsContextType {
  jobs: Contract[];
  addJob: (job: Contract) => void;
}

const JobsContext = createContext<JobsContextType | undefined>(undefined);

export function JobsProvider({ children }: { children: React.ReactNode }) {
  const [jobs, setJobs] = useState<Contract[]>(MOCK_CONTRACTS);
  const [isInitialized, setIsInitialized] = useState(false);

  // Carica i dati dal localStorage al montaggio del componente
  useEffect(() => {
    const saved = localStorage.getItem('vinsystem_jobs');
    if (saved) {
      try {
        setJobs(JSON.parse(saved));
      } catch (e) {
        console.error("Errore nel caricamento delle lavorazioni dal localStorage", e);
      }
    }
    setIsInitialized(true);
  }, []);

  // Salva i dati nel localStorage ogni volta che cambiano
  useEffect(() => {
    if (isInitialized) {
      localStorage.setItem('vinsystem_jobs', JSON.stringify(jobs));
    }
  }, [jobs, isInitialized]);

  const addJob = (job: Contract) => {
    setJobs(prev => [job, ...prev]);
  };

  return (
    <JobsContext.Provider value={{ jobs, addJob }}>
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
