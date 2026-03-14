
export type UserRole = 'superadmin' | 'capo area' | 'consulente' | 'ufficio';

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: UserRole;
  avatar?: string;
  managedConsultantIds?: string[];
  canViewSchedule?: boolean;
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
  trainingDocName?: string;
  trainingDocUrl?: string;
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
  osaResponsible?: string;
  vatNumber: string;
  address: string;
  city: string;
  province: string;
  groupName?: string;
  isLegalSameAsOperating: boolean;
  legalAddress?: string;
  legalCity?: string;
  legalProvince?: string;
  pec: string;
  sdi: string;
  email: string;
  phone: string;
  contractIds: string[];
  assignedUserIds?: string[];
  createdAt?: string;
  orgChart?: OrgMember[];
  documents?: ClientDocument[];
  isArchived?: boolean;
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
  paid?: boolean;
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
  description?: string;
  qty: number;
  price: number;
  taxRate: number;
  assignedToIds?: string[];
  status?: 'pending' | 'in_progress' | 'completed' | 'suspended' | 'not_renewed';
  suspensionInfo?: SuspensionInfo;
  nonRenewalReason?: string;
  trainees?: TraineeInfo[];
  completionNotes?: string;
  completionAttachments?: Array<{ name: string, size: string, url?: string }>;
  plannedDeadline?: string;
  assignmentNotes?: string;
  operationalChecklist?: OperationalChecklistItem[];
}

export interface Contract {
  id: string;
  clientId: string;
  groupId?: string;
  title: string;
  status: 'draft' | 'active' | 'expired' | 'terminated' | 'scheduled';
  type: string;
  startDate: string;
  endDate: string;
  value: number;
  originalValue?: number;
  adjustmentType?: 'discount' | 'surcharge';
  adjustmentAmount?: number;
  discount?: number;
  initialPayment?: number;
  paymentProofName?: string;
  paymentMethod?: string;
  installments?: Installment[];
  payments?: PaymentEntry[];
  items?: ContractLineItem[];
  clauses: string[];
  paymentStatus?: PaymentStatus;
  inspectionData?: InspectionData;
  createdBy?: string;
  signature?: {
    method: 'grafica' | 'otp';
    data?: string;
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
  globalAssignedToIds?: string[];
  globalChecklist?: OperationalChecklistItem[];
  globalStatus?: 'pending' | 'in_progress' | 'completed';
}

export interface WorkPlanVisit {
  clientId: string;
  clientName: string;
  reason: string;
  status: 'in_attesa' | 'completato' | 'non_completato';
}

export interface WorkPlan {
  id: string;
  dates: string[];
  createdBy: string;
  createdAt: string;
  visits: WorkPlanVisit[];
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
