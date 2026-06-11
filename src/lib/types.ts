export type UserRole = 'superadmin' | 'capo area' | 'consulente' | 'ufficio';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  password?: string;
  role: UserRole;
  avatar?: string;
  managedConsultantIds?: string[];
  canViewSchedule?: boolean;
  emailVerified?: boolean;
}

export interface ResolutionEntry {
  id: string;
  message: string;
  files: Array<{ name: string, size: string, url: string }>;
  authorId: string;
  authorName: string;
  createdAt: string;
}

export interface IntegrationEntry {
  id: string;
  message: string;
  authorId: string;
  authorName: string;
  createdAt: string;
  attachments?: Array<{ name: string, size: string, url: string }>;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'rectification' | 'deadline' | 'status_change' | 'system' | 'suspension';
  status: 'pending' | 'completed' | 'archived';
  read: boolean;
  createdAt: string;
  metadata?: {
    contractId?: string;
    clientId?: string;
    clientName?: string;
    serviceName?: string;
    deadline?: string;
    reason?: string;
    traineeName?: string;
    authorId?: string;
    authorName?: string;
    consultantId?: string;
    reply?: {
      message: string;
      authorId: string;
      authorName: string;
      createdAt: string;
    };
  };
}

export interface OrgMember {
  id: string;
  role: string;
  name: string;
  phone?: string;
  email?: string;
  trainingDocName?: string;
  trainingDocUrl?: string;
  trainingExpiryDate?: string;
}

export interface ClientDocument {
  id: string;
  name: string;
  size: string;
  url: string;
  uploadedAt: string;
  category: string;
  subcategory?: string;
  section?: 'haccp' | 'sicurezza' | 'generale';
  expiryDate?: string;
  hasNoExpiry?: boolean;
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

export type PaymentStatus = 'saldato' | 'parziale' | 'non_saldato' | 'pagamento_rateale' | 'da_incassare' | 'insoluto';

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
  paidDate?: string;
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
  isNotRenewed?: boolean;
  nonRenewalReason?: string;
  isFree?: boolean;
}

export interface OperationalChecklistItem {
  id: string;
  label: string;
  completed: boolean;
  completedAt?: string;
  completedBy?: string;
}

export interface ChecklistTemplate {
  id: string;
  name: string;
  description?: string;
  items: string[];
}

export interface ContractLineItem {
  serviceId: string;
  name: string;
  description?: string;
  itemNotes?: string;
  qty: number;
  price: number;
  taxRate: number;
  assignedToIds?: string[];
  status?: 'pending' | 'in_progress' | 'completed' | 'suspended' | 'not_renewed';
  trainingType?: 'nuova' | 'rinnovo';
  suspensionInfo?: SuspensionInfo;
  nonRenewalReason?: string;
  trainees?: TraineeInfo[];
  completionNotes?: string;
  completionAttachments?: Array<{ name: string, size: string, url?: string }>;
  plannedDeadline?: string;
  assignmentNotes?: string;
  suggestedPoint?: string;
  operationalChecklist?: OperationalChecklistItem[];
  analysisId?: string;
  analysisName?: string;
  sourceUniqueId?: string;
}

export interface TaxDocument {
  id: string;
  name: string;
  type: 'pro-forma' | 'fattura';
  url: string;
  uploadedAt: string;
}

export interface Contract {
  id: string;
  clientId: string;
  groupId?: string;
  title: string;
  status: 'draft' | 'active' | 'expired' | 'terminated' | 'scheduled' | 'archived';
  type: string;
  startDate: string;
  firstInstallmentDate?: string;
  endDate?: string;
  technicalDeadline?: string;
  value: number;
  originalValue?: number;
  adjustmentType?: 'none' | 'discount' | 'surcharge';
  adjustmentAmount?: number;
  adjustmentPercentage?: number;
  discount?: number;
  initialPayment?: number;
  paymentProofName?: string;
  paymentProofUrl?: string;
  paymentMethod?: string;
  installmentsCount?: number;
  installments?: Installment[];
  payments?: PaymentEntry[];
  items?: ContractLineItem[];
  clauses: string[];
  paymentStatus?: PaymentStatus;
  inspectionData?: InspectionData;
  createdBy?: string;
  isUrgent?: boolean;
  signature?: {
    method: 'grafica' | 'otp' | 'email_otp';
    data?: string;
    otpDetails?: {
      code: string;
      phone?: string;
      email?: string;
      timestamp: string;
    };
  };
  invoiceInfo?: {
    number: string;
    date: string;
  };
  officeNotes?: string;
  attachments?: Array<{ name: string, size: string, url?: string }>;
  taxDocuments?: TaxDocument[];
  globalAssignedToIds?: string[];
  globalChecklist?: OperationalChecklistItem[];
  globalStatus?: 'pending' | 'in_progress' | 'completed';
  kanbanColumnId?: string;
  resolutions?: ResolutionEntry[];
  integrations?: IntegrationEntry[];
}

export interface Quote {
  id: string;
  clientName: string;
  clientId?: string;
  vatNumber?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  province?: string;
  items: ContractLineItem[];
  value: number;
  adjustmentType?: 'none' | 'discount' | 'surcharge';
  adjustmentPercentage?: number;
  status: 'pending' | 'accepted' | 'rejected' | 'expired' | 'converted';
  createdAt: string;
  expiryDate: string;
  notes?: string;
  createdBy: string;
  validityMonths?: number;
  deliveryTerms?: string;
  paymentTerms?: string;
}

export interface WorkOrder {
  id: string;
  contractId: string;
  title: string;
  status: 'pending' | 'in_progress' | 'completed';
  assignedTo: string;
  dueDate: string;
}

export interface ManualWorkPlanItem {
  id: string;
  clientName: string;
  address: string;
  city: string;
  price: number;
  notes: string;
}

export interface WorkPlan {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  createdBy: string;
  createdAt: string;
  itemIds: string[]; // uniqueIds: jobId-itemIndex OR manual item IDs
  manualItems?: ManualWorkPlanItem[];
  completedItemIds?: string[]; // IDs of items completed within this plan
  status: 'draft' | 'active' | 'completed' | 'archived';
}

export type AnalysisType = 'tampone' | 'acqua' | 'alimento';
export type ListStatus = 'aperta' | 'inviata' | 'ricezione_verbali' | 'completata' | 'archiviata';

export interface LabCheck {
  checked: boolean;
  at?: string;
  by?: string;
}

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
  stuartCheck?: LabCheck;
  refertoCheck?: LabCheck;
  uploadCheck?: LabCheck;
  invioCheck?: LabCheck;
  operationalChecklist?: OperationalChecklistItem[];
}

export interface ShipmentList {
  id: string;
  type: AnalysisType;
  date: string;
  samples: LabSample[];
  status: ListStatus;
  globalChecklist?: OperationalChecklistItem[];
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
  defaultChecklistId?: string;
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

export interface MailSettings {
  enabled: boolean;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
}

export interface CompanySettings {
  name: string;
  legalAddress: string;
  city: string;
  province: string;
  zip: string;
  vatNumber: string;
  fiscalCode: string;
  email: string;
  pec: string;
  phone: string;
  website: string;
  iban: string;
  logoUrl?: string;
  kanbanColumns?: KanbanColumn[];
}

export interface KanbanColumn {
  id: string;
  title: string;
  status: 'pending' | 'in_progress' | 'completed' | 'suspended';
  order: number;
}

export interface Category {
  id: string;
  name: string;
  subcategories: string[];
}

export interface DocumentCategory {
  id: string;
  name: string;
  subcategories: string[];
}
