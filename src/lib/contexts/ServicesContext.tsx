
"use client";

import React, { createContext, useContext, useMemo } from 'react';
import { Service, Category, InspectionSettings, PaymentSettings } from '@/lib/types';
import { useFirestore, useCollection, useUser, useMemoFirebase, useDoc } from '@/firebase';
import { collection, doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

interface ServicesContextType {
  services: Service[];
  categories: Category[];
  inspectionSettings: InspectionSettings;
  paymentSettings: PaymentSettings;
  isLoading: boolean;
  addService: (service: Service) => void;
  updateService: (id: string, service: Service) => void;
  deleteService: (id: string) => void;
  addCategory: (category: Category) => void;
  updateCategory: (id: string, category: Category) => void;
  deleteCategory: (id: string) => void;
  setInspectionSettings: (settings: InspectionSettings) => void;
  setPaymentSettings: (settings: PaymentSettings) => void;
}

const ServicesContext = createContext<ServicesContextType | undefined>(undefined);

const DEFAULT_INSPECTION_SETTINGS: InspectionSettings = {
  tamponi: [],
  acqua: [],
  alimenti: []
};

const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  stripe: {
    enabled: false,
    publicKey: "",
    secretKey: "",
    webhookSecret: "",
    mode: 'test'
  }
};

export function ServicesProvider({ children }: { children: React.ReactNode }) {
  const firestore = useFirestore();
  const { user: authUser } = useUser();

  const servicesQuery = useMemoFirebase(() => (!firestore || !authUser) ? null : collection(firestore, 'services'), [firestore, authUser]);
  const categoriesQuery = useMemoFirebase(() => (!firestore || !authUser) ? null : collection(firestore, 'categories'), [firestore, authUser]);
  const settingsRef = useMemoFirebase(() => (!firestore || !authUser) ? null : doc(firestore, 'system', 'inspection_settings'), [firestore, authUser]);
  const paymentRef = useMemoFirebase(() => (!firestore || !authUser) ? null : doc(firestore, 'system', 'payment_settings'), [firestore, authUser]);

  const { data: services, isLoading: isLoadingServices } = useCollection<Service>(servicesQuery);
  const { data: categories, isLoading: isLoadingCategories } = useCollection<Category>(categoriesQuery);
  const { data: inspectionSettingsData, isLoading: isLoadingSettings } = useDoc<InspectionSettings>(settingsRef);
  const { data: paymentSettingsData, isLoading: isLoadingPayment } = useDoc<PaymentSettings>(paymentRef);

  const inspectionSettings = inspectionSettingsData || DEFAULT_INSPECTION_SETTINGS;
  const paymentSettings = paymentSettingsData || DEFAULT_PAYMENT_SETTINGS;

  const addService = (service: Service) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'services', service.id);
    const cleanData = JSON.parse(JSON.stringify(service));
    setDoc(docRef, cleanData).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'create',
        requestResourceData: cleanData,
      }));
    });
  };

  const updateService = (id: string, updatedService: Service) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'services', id);
    const cleanUpdates = JSON.parse(JSON.stringify(updatedService));
    setDoc(docRef, cleanUpdates).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'update',
        requestResourceData: cleanUpdates,
      }));
    });
  };

  const deleteService = (id: string) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'services', id);
    deleteDoc(docRef).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'delete',
      }));
    });
  };

  const addCategory = (category: Category) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'categories', category.id);
    const cleanData = JSON.parse(JSON.stringify(category));
    setDoc(docRef, cleanData).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'create',
        requestResourceData: cleanData,
      }));
    });
  };

  const updateCategory = (id: string, category: Category) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'categories', id);
    const cleanUpdates = JSON.parse(JSON.stringify(category));
    setDoc(docRef, cleanUpdates).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'update',
        requestResourceData: cleanUpdates,
      }));
    });
  };

  const deleteCategory = (id: string) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'categories', id);
    deleteDoc(docRef).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'delete',
      }));
    });
  };

  const setInspectionSettings = (settings: InspectionSettings) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'system', 'inspection_settings');
    const cleanData = JSON.parse(JSON.stringify(settings));
    setDoc(docRef, cleanData).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'update',
        requestResourceData: cleanData,
      }));
    });
  };

  const setPaymentSettings = (settings: PaymentSettings) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'system', 'payment_settings');
    const cleanData = JSON.parse(JSON.stringify(settings));
    setDoc(docRef, cleanData).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'update',
        requestResourceData: cleanData,
      }));
    });
  };

  const isLoading = isLoadingServices || isLoadingCategories || isLoadingSettings || isLoadingPayment;

  return (
    <ServicesContext.Provider value={{ 
      services: services || [], 
      categories: categories || [], 
      inspectionSettings, 
      paymentSettings,
      isLoading,
      addService, 
      updateService, 
      deleteService,
      addCategory,
      updateCategory,
      deleteCategory,
      setInspectionSettings,
      setPaymentSettings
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
