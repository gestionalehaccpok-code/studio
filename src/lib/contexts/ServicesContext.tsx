"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Service, Category, InspectionSettings } from '@/lib/types';
import { MOCK_SERVICES, MOCK_INSPECTION_SETTINGS } from '@/lib/mock-data';

const INITIAL_CATEGORIES: Category[] = [
  { id: "cat-1", name: "Sicurezza sul Lavoro", subcategories: ["Audit", "DVR", "Ponteggi"] },
  { id: "cat-2", name: "Igiene Alimentare (HACCP)", subcategories: ["Manuale", "Analisi", "Ispezione"] },
  { id: "cat-3", name: "Privacy & GDPR", subcategories: ["Consulenza", "Nomine"] },
  { id: "cat-4", name: "Ambiente & Rifiuti", subcategories: ["MUD", "Sistri"] },
  { id: "cat-5", name: "Medicina del Lavoro", subcategories: ["Nomina Medico", "Visite"] },
  { id: "cat-6", name: "Formazione Specialistica", subcategories: ["Antincendio", "Primo Soccorso"] },
  { id: "cat-7", name: "Consulenza Gestionale", subcategories: ["ISO 9001"] }
];

interface ServicesContextType {
  services: Service[];
  categories: Category[];
  inspectionSettings: InspectionSettings;
  addService: (service: Service) => void;
  updateService: (id: string, service: Service) => void;
  deleteService: (id: string) => void;
  setCategories: (categories: Category[]) => void;
  setInspectionSettings: (settings: InspectionSettings) => void;
}

const ServicesContext = createContext<ServicesContextType | undefined>(undefined);

export function ServicesProvider({ children }: { children: React.ReactNode }) {
  const [services, setServices] = useState<Service[]>([]);
  const [categories, setCategoriesState] = useState<Category[]>([]);
  const [inspectionSettings, setInspectionSettingsState] = useState<InspectionSettings>(MOCK_INSPECTION_SETTINGS);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const savedServices = localStorage.getItem('vinsystem_services');
    const savedCategories = localStorage.getItem('vinsystem_categories');
    const savedInspection = localStorage.getItem('vinsystem_inspection_settings');

    if (savedServices) {
      try {
        setServices(JSON.parse(savedServices));
      } catch (e) {
        setServices(MOCK_SERVICES);
      }
    } else {
      setServices(MOCK_SERVICES);
    }

    if (savedCategories) {
      try {
        setCategoriesState(JSON.parse(savedCategories));
      } catch (e) {
        setCategoriesState(INITIAL_CATEGORIES);
      }
    } else {
      setCategoriesState(INITIAL_CATEGORIES);
    }

    if (savedInspection) {
      try {
        setInspectionSettingsState(JSON.parse(savedInspection));
      } catch (e) {
        setInspectionSettingsState(MOCK_INSPECTION_SETTINGS);
      }
    } else {
      setInspectionSettingsState(MOCK_INSPECTION_SETTINGS);
    }

    setIsInitialized(true);
  }, []);

  useEffect(() => {
    if (isInitialized) {
      localStorage.setItem('vinsystem_services', JSON.stringify(services));
      localStorage.setItem('vinsystem_categories', JSON.stringify(categories));
      localStorage.setItem('vinsystem_inspection_settings', JSON.stringify(inspectionSettings));
    }
  }, [services, categories, inspectionSettings, isInitialized]);

  const addService = (service: Service) => {
    setServices(prev => [...prev, service]);
  };

  const updateService = (id: string, updatedService: Service) => {
    setServices(prev => prev.map(s => s.id === id ? updatedService : s));
  };

  const deleteService = (id: string) => {
    setServices(prev => prev.filter(s => s.id !== id));
  };

  const setCategories = (cats: Category[]) => {
    setCategoriesState(cats);
  };

  const setInspectionSettings = (settings: InspectionSettings) => {
    setInspectionSettingsState(settings);
  };

  return (
    <ServicesContext.Provider value={{ 
      services, 
      categories, 
      inspectionSettings, 
      addService, 
      updateService, 
      deleteService,
      setCategories,
      setInspectionSettings
    }}>
      {children}
    </ServicesContext.Provider>
  );
}

export function useServices() {
  const context = useContext(ServicesContext);
  if (context === undefined) {
    throw new Error('useServices deve essere utilizzato all\'interno di un ServicesProvider');
  }
  return context;
}
