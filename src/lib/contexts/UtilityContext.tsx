"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { UtilityFile } from '@/lib/types';

interface UtilityContextType {
  files: UtilityFile[];
  addFile: (file: UtilityFile) => void;
  deleteFile: (id: string) => void;
}

const UtilityContext = createContext<UtilityContextType | undefined>(undefined);

export function UtilityProvider({ children }: { children: React.ReactNode }) {
  const [files, setFiles] = useState<UtilityFile[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('vinsystem_utility_files');
    if (saved) {
      try {
        setFiles(JSON.parse(saved));
      } catch (e) {
        console.error("Errore caricamento utility files", e);
      }
    }
    setIsInitialized(true);
  }, []);

  useEffect(() => {
    if (isInitialized) {
      localStorage.setItem('vinsystem_utility_files', JSON.stringify(files));
    }
  }, [files, isInitialized]);

  const addFile = (file: UtilityFile) => {
    setFiles(prev => [file, ...prev]);
  };

  const deleteFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  return (
    <UtilityContext.Provider value={{ files, addFile, deleteFile }}>
      {children}
    </UtilityContext.Provider>
  );
}

export function useUtility() {
  const context = useContext(UtilityContext);
  if (context === undefined) {
    throw new Error('useUtility deve essere utilizzato all\'interno di un UtilityProvider');
  }
  return context;
}
