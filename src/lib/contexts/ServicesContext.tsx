"use client";

import React, { createContext, useContext, useMemo } from 'react';
import { Service, Category, DocumentCategory, InspectionSettings, PaymentSettings, MailSettings, ChecklistTemplate, CompanySettings, KanbanColumn } from '@/lib/types';
import { useFirestore, useCollection, useUser, useMemoFirebase, useDoc } from '@/firebase';
import { collection, doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

interface ServicesContextType {
  services: Service[];
  categories: Category[];
  documentCategories: DocumentCategory[];
  inspectionSettings: InspectionSettings;
  checklistTemplates: ChecklistTemplate[];
  paymentSettings: PaymentSettings;
  mailSettings: MailSettings;
  companySettings: CompanySettings;
  isLoading: boolean;
  addService: (service: Service) => void;
  updateService: (id: string, service: Service) => void;
  deleteService: (id: string) => void;
  addCategory: (category: Category) => void;
  updateCategory: (id: string, category: Category) => void;
  deleteCategory: (id: string) => void;
  addDocumentCategory: (category: DocumentCategory) => void;
  updateDocumentCategory: (id: string, category: DocumentCategory) => void;
  deleteDocumentCategory: (id: string) => void;
  addChecklistTemplate: (template: ChecklistTemplate) => void;
  updateChecklistTemplate: (id: string, template: ChecklistTemplate) => void;
  deleteChecklistTemplate: (id: string) => void;
  setInspectionSettings: (settings: InspectionSettings) => void;
  setPaymentSettings: (settings: PaymentSettings) => void;
  setMailSettings: (settings: MailSettings) => void;
  setCompanySettings: (settings: CompanySettings) => void;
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

const DEFAULT_MAIL_SETTINGS: MailSettings = {
  enabled: false,
  host: "smtps.aruba.it",
  port: 465,
  secure: true,
  user: "vinsystem@chemichal.net",
  pass: ""
};

const DEFAULT_KANBAN_COLUMNS: KanbanColumn[] = [
  { id: 'col-1', title: 'In Attesa', status: 'pending', order: 0 },
  { id: 'col-2', title: 'In Lavorazione', status: 'in_progress', order: 1 },
  { id: 'col-3', title: 'Completate', status: 'completed', order: 2 },
  { id: 'col-4', title: 'Sospensioni', status: 'suspended', order: 3 },
];

const DEFAULT_COMPANY_SETTINGS: CompanySettings = {
  name: "Chemichal S.p.A.",
  legalAddress: "Vico III° Santa Sofia, snc",
  city: "Teana",
  province: "PZ",
  zip: "85032",
  vatNumber: "01787260767",
  fiscalCode: "01787260767",
  email: "info@chemichal.net",
  pec: "chemical@pec.it",
  phone: "800980404",
  website: "www.chemichal.net",
  iban: "IT26T0542441990000000155732",
  kanbanColumns: DEFAULT_KANBAN_COLUMNS
};

export function ServicesProvider({ children }: { children: React.ReactNode }) {
  const firestore = useFirestore();
  const { user: authUser } = useUser();

  const servicesQuery = useMemoFirebase(() => (!firestore || !authUser) ? null : collection(firestore, 'services'), [firestore, authUser]);
  const categoriesQuery = useMemoFirebase(() => (!firestore || !authUser) ? null : collection(firestore, 'categories'), [firestore, authUser]);
  const docCategoriesQuery = useMemoFirebase(() => (!firestore || !authUser) ? null : collection(firestore, 'document_categories'), [firestore, authUser]);
  const templatesQuery = useMemoFirebase(() => (!firestore || !authUser) ? null : collection(firestore, 'checklist_templates'), [firestore, authUser]);
  const settingsRef = useMemoFirebase(() => (!firestore || !authUser) ? null : doc(firestore, 'system', 'inspection_settings'), [firestore, authUser]);
  const paymentRef = useMemoFirebase(() => (!firestore || !authUser) ? null : doc(firestore, 'system', 'payment_settings'), [firestore, authUser]);
  const mailRef = useMemoFirebase(() => (!firestore || !authUser) ? null : doc(firestore, 'system', 'mail_settings'), [firestore, authUser]);
  const companyRef = useMemoFirebase(() => (!firestore || !authUser) ? null : doc(firestore, 'system', 'company_settings'), [firestore, authUser]);

  const { data: services, isLoading: isLoadingServices } = useCollection<Service>(servicesQuery);
  const { data: categories, isLoading: isLoadingCategories } = useCollection<Category>(categoriesQuery);
  const { data: documentCategories, isLoading: isLoadingDocCategories } = useCollection<DocumentCategory>(docCategoriesQuery);
  const { data: checklistTemplates, isLoading: isLoadingTemplates } = useCollection<ChecklistTemplate>(templatesQuery);
  const { data: inspectionSettingsData, isLoading: isLoadingSettings } = useDoc<InspectionSettings>(settingsRef);
  const { data: paymentSettingsData, isLoading: isLoadingPayment } = useDoc<PaymentSettings>(paymentRef);
  const { data: mailSettingsData, isLoading: isLoadingMail } = useDoc<MailSettings>(mailRef);
  const { data: companySettingsData, isLoading: isLoadingCompany } = useDoc<CompanySettings>(companyRef);

  const inspectionSettings = inspectionSettingsData || DEFAULT_INSPECTION_SETTINGS;
  const paymentSettings = paymentSettingsData || DEFAULT_PAYMENT_SETTINGS;
  const mailSettings = mailSettingsData || DEFAULT_MAIL_SETTINGS;
  const companySettings = companySettingsData || DEFAULT_COMPANY_SETTINGS;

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
    updateDoc(docRef, cleanUpdates).catch(async () => {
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

  const addDocumentCategory = (category: DocumentCategory) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'document_categories', category.id);
    const cleanData = JSON.parse(JSON.stringify(category));
    setDoc(docRef, cleanData).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'create',
        requestResourceData: cleanData,
      }));
    });
  };

  const updateDocumentCategory = (id: string, category: DocumentCategory) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'document_categories', id);
    const cleanUpdates = JSON.parse(JSON.stringify(category));
    updateDoc(docRef, cleanUpdates).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'update',
        requestResourceData: cleanUpdates,
      }));
    });
  };

  const deleteDocumentCategory = (id: string) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'document_categories', id);
    deleteDoc(docRef).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'delete',
      }));
    });
  };

  const addChecklistTemplate = (template: ChecklistTemplate) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'checklist_templates', template.id);
    const cleanData = JSON.parse(JSON.stringify(template));
    setDoc(docRef, cleanData).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'create',
        requestResourceData: cleanData,
      }));
    });
  };

  const updateChecklistTemplate = (id: string, template: ChecklistTemplate) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'checklist_templates', id);
    const cleanUpdates = JSON.parse(JSON.stringify(template));
    updateDoc(docRef, cleanUpdates).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'update',
        requestResourceData: cleanUpdates,
      }));
    });
  };

  const deleteChecklistTemplate = (id: string) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'checklist_templates', id);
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

  const setMailSettings = (settings: MailSettings) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'system', 'mail_settings');
    const cleanData = JSON.parse(JSON.stringify(settings));
    setDoc(docRef, cleanData).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'update',
        requestResourceData: cleanData,
      }));
    });
  };

  const setCompanySettings = (settings: CompanySettings) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'system', 'company_settings');
    const cleanData = JSON.parse(JSON.stringify(settings));
    setDoc(docRef, cleanData).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'update',
        requestResourceData: cleanData,
      }));
    });
  };

  const isLoading = isLoadingServices || isLoadingCategories || isLoadingDocCategories || isLoadingSettings || isLoadingPayment || isLoadingMail || isLoadingTemplates || isLoadingCompany;

  return (
    <ServicesContext.Provider value={{ 
      services: services || [], 
      categories: categories || [], 
      documentCategories: documentCategories || [],
      inspectionSettings, 
      checklistTemplates: checklistTemplates || [],
      paymentSettings,
      mailSettings,
      companySettings,
      isLoading,
      addService, 
      updateService, 
      deleteService,
      addCategory, 
      updateCategory, 
      deleteCategory,
      addDocumentCategory,
      updateDocumentCategory,
      deleteDocumentCategory,
      addChecklistTemplate,
      updateChecklistTemplate,
      deleteChecklistTemplate,
      setInspectionSettings,
      setPaymentSettings,
      setMailSettings,
      setCompanySettings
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
