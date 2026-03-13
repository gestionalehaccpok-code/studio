
export type UserRole = 'superadmin' | 'capo area' | 'consulente' | 'ufficio';

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string; // Aggiunto per gestione credenziali
  role: UserRole;
  avatar?: string;
  managedConsultantIds?: string[]; // Per i Capi Area: lista dei consulenti associati
  canViewSchedule?: boolean; // Permesso specifico per visualizzare lo scadenzario
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'deadline' | 'status_change' | 'system' | 'suspension';
  read: boolean;
  createdAt: string;
  link?: string;
}

export interface OrgMember {
  id: string;
  role: string;
  name: string;
  phone?: string;
  email?: string;
  trainingDocName?: string; // Nome del file PDF caricato
  trainingDocUrl?: string;  // Eventuale URL/Base64 del documento
}

export interface ClientDocument {
  id: string;
  name: string;
  size: string;
  url: string;
  uploadedAt: string;
}

export interface UtilityFile {
  id: string;
  name: string;
  size: string;
  url: string;
  uploadedAt: string;
  uploadedBy: string;
}

export interface Client {
  id: string;
  name: string;
  legalRepresentative: string;
  osaResponsible?: string; // Responsabile OSA (HACCP)
  vatNumber: string;
  address: string;
  city: string;
  province: string;
  groupName?: string; // Gruppo aziendale o Holding
  isLegalSameAsOperating: boolean;
  legalAddress?: string;
  legalCity?: string;
  legalProvince?: string;
  pec: string;
  sdi: string;
  email: string;
  phone: string;
  contractIds: string[];
  assignedUserIds?: string[]; // Referenti assegnati
  createdAt?: string; // Data di creazione per statistiche
  orgChart?: OrgMember[]; // Organigramma aziendale
  documents?: ClientDocument[]; // Allegati liberi del cliente
  isArchived?: boolean; // Stato di archiviazione dell'anagrafica
}

export type PaymentStatus = 'saldato' | 'parziale' | 'non_saldato' | 'pagamento_rateale';

export interface ChecklistItem {
  label: string;
  status: 'conforme' | 'non_conforme' | 'na';
  notes?: string;
}

export interface InspectionData {
  tamponi: Array<{ id: string; analysisId: string; analysisName: string; time: string; description: string; pointDescription: string }>;
  prelieviAcqua: Array<{ id: string; analysisId: string; analysisName: string; time: string; temperature: string; description: string; pointDescription: string }>;
  prelieviAlimenti: Array<{ id: string; analysisId: string; analysisName: string; time: string; description: string; pointDescription: string }>;
  checklist: ChecklistItem[];
}

export interface Installment {
  date: string;
  amount: number;
  paid?: boolean; // Flag per indicare se la rata è stata incassata
}

export interface PaymentEntry {
  id: string;
  date: string;
  amount: number;
  method: string;
  note?: string;
}

export interface SuspensionInfo {
  reason: string;
  date: string;
  authorId: string;
}

export interface TraineeInfo {
  id?: string;
  name: string;
  jobRole?: string;
  trainingType?: 'nuova' | 'rinnovo';
  birthPlace?: string;
  birthDate?: string;
  hireDate?: string;
  email?: string;
  phone?: string;
}

export interface OperationalChecklistItem {
  id: string;
  label: string;
  completed: boolean;
  completedAt?: string;
  completedBy?: string;
}

export interface ContractLineItem {
  serviceId: string;
  name: string;
  description?: string; // Descrizione estesa del servizio
  qty: number;
  price: number;
  taxRate: number;
  assignedToIds?: string[]; // IDs degli utenti assegnati (multiplo)
  status?: 'pending' | 'in_progress' | 'completed' | 'suspended' | 'not_renewed'; // Stato della lavorazione
  suspensionInfo?: SuspensionInfo;
  nonRenewalReason?: string; // Motivazione del non rinnovo
  trainees?: TraineeInfo[]; // Lista corsisti associati
  completionNotes?: string; // Note inserite alla chiusura
  completionAttachments?: Array<{ name: string, size: string, url?: string }>; // Documenti prodotti
  plannedDeadline?: string; // Data di scadenza pianificata per la lavorazione
  assignmentNotes?: string; // Note/Istruzioni per l'incaricato
  operationalChecklist?: OperationalChecklistItem[]; // Checklist di lavorazione
}

export interface Contract {
  id: string;
  clientId: string;
  groupId?: string; // ID per raggruppare scadenze generate in serie
  title: string;
  status: 'draft' | 'active' | 'expired' | 'terminated' | 'scheduled';
  type: string;
  startDate: string;
  endDate: string;
  value: number; // Valore finale dopo sconto
  originalValue?: number; // Valore prima dello sconto
  adjustmentType?: 'discount' | 'surcharge';
  adjustmentAmount?: number;
  discount?: number;
  initialPayment?: number; // Somma versata alla stipula
  paymentProofName?: string; // Nome file giustificativo
  paymentMethod?: string;
  installments?: Installment[];
  payments?: PaymentEntry[]; // Storico incassi registrati
  items?: ContractLineItem[]; // Dettaglio servizi inclusi
  clauses: string[];
  paymentStatus?: PaymentStatus;
  inspectionData?: InspectionData;
  createdBy?: string; // ID dell'utente che ha creato il contratto
  signature?: {
    method: 'grafica' | 'otp';
    data?: string; // Base64 per firma grafica
    otpDetails?: {
      code: string;
      phone: string;
      timestamp: string;
    };
  };
  invoiceInfo?: {
    number: string;
    date: string;
  };
  internalMessages?: Array<{
    id: string;
    text: string;
    date: string;
    authorId: string;
  }>;
  officeNotes?: string;
  attachments?: Array<{ name: string, size: string, url?: string }>;
}

export interface WorkOrder {
  id: string;
  contractId: string;
  title: string;
  status: 'pending' | 'in_progress' | 'completed';
  assignedTo: string;
  dueDate: string;
}

export interface InspectionReport {
  id: string;
  clientId: string;
  contractId: string;
  workOrderId?: string;
  date: string;
  inspectorId: string;
  content: string;
  status: 'draft' | 'finalized';
  inspectionData?: InspectionData;
  signature?: {
    method: 'grafica' | 'otp';
    data?: string;
    otpDetails?: {
      code: string;
      phone: string;
      timestamp: string;
    };
  };
}

export type AnalysisType = 'tampone' | 'acqua' | 'alimento';
export type ListStatus = 'aperta' | 'inviata' | 'ricezione_verbali' | 'completata' | 'archiviata';

export interface LabSample {
  id: string;
  contractId: string;
  clientName: string;
  clientAddress: string;
  date: string;
  time: string;
  type: AnalysisType;
  analysis: string;
  point: string;
  temp?: string;
  inspectorId: string;
  stuart?: boolean;
  referto?: boolean;
  haccpok?: boolean;
  invio?: boolean;
}

export interface ShipmentList {
  id: string;
  type: AnalysisType;
  date: string;
  samples: LabSample[];
  status: ListStatus;
}

export type ServiceType = 'visita ispettiva' | 'formazione' | 'servizio standard';

export interface Service {
  id: string;
  name: string;
  price: number;
  taxRate: number;
  type: ServiceType;
  duration?: string;
  category?: string;
  subcategory?: string;
  description?: string;
}

export interface PredefinedAnalysis {
  id: string;
  name: string;
}

export interface InspectionSettings {
  tamponi: PredefinedAnalysis[];
  acqua: PredefinedAnalysis[];
  alimenti: PredefinedAnalysis[];
}

export interface PaymentSettings {
  stripe: {
    enabled: boolean;
    publicKey: string;
    secretKey: string;
    webhookSecret: string;
    mode: 'test' | 'live';
  };
}

export interface Category {
  id: string;
  name: string;
  subcategories: string[];
}
