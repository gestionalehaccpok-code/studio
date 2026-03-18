
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Plus, Search, Check, Trash2, Euro, PenTool, Wallet, Eye, Upload, 
  PlusCircle, FileCheck, MessageSquare, Send, Building2, History, 
  Briefcase, Filter, X, Archive, Loader2, FileDown, FileText, 
  Info, Paperclip, Calendar, Scan, AlertTriangle, Layers, 
  Smartphone, CheckCircle2, UserPlus, ShieldCheck, ListTodo, 
  Banknote, Calculator, ChevronRight, Sparkles, CreditCard, 
  RefreshCw, Edit2, Copy, GraduationCap, UserCog,
  ClipboardList, Link2, ChevronLeft, ChevronDown, ChevronUp,
  Users, AlertCircle, Clock, TrendingDown, TrendingUp, Mail, MapPin, Phone,
  Coins, LayoutGrid, LayoutList, Trophy, ArchiveRestore
} from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, 
  DialogTrigger, DialogFooter, DialogDescription 
} from "@/components/ui/dialog";
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { 
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, 
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger 
} from "@/components/ui/alert-dialog";
import { 
  Collapsible, 
  CollapsibleContent, 
  CollapsibleTrigger 
} from "@/components/ui/collapsible";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { addMonths, format, parseISO } from "date-fns";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Contract, PaymentStatus, Installment, ContractLineItem, 
  TraineeInfo, Client, OperationalChecklistItem, Category, PaymentEntry
} from "@/lib/types";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser } from "@/firebase";
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { downloadPdf } from "@/lib/pdf-export";
import { cn } from "@/lib/utils";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import ClientForm from "@/components/clients/ClientForm";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface ServiceConfig {
  qty: number;
  price: number;
  taxRate: number;
  trainees: TraineeInfo[];
}

export default function ContrattiPage() {
  const { jobs: allJobs, addJob, updateJob, deleteJob } = useJobs();
  const { clients: allClients, addClient } = useClients();
  const { services: catalogServices, categories: catalogCategories } = useServices();
  const { users } = useUsers();
  const { user: authUser } = useUser();

  // Filters state
  const [protocolFilter, setProtocolFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [workFilter, setWorkFilter] = useState<string>("all");
  const [createdByFilter, setCreatedByFilter] = useState<string>("all");

  // Wizard States
  const [isNewJobOpen, setIsNewJobOpen] = useState(false);
  const [editingContractId, setEditingContractId] = useState<string | null>(null);
  const [step, setStep] = useState(1);
  const [clientSearch, setClientSearch] = useState("");
  const [searchService, setSearchService] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  
  // Client Modal State
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [modalClientData, setModalClientData] = useState<Partial<Client>>({
    name: "", legalRepresentative: "", osaResponsible: "", vatNumber: "", address: "", city: "", province: "",
    groupName: "", isLegalSameAsOperating: true, pec: "", sdi: "", email: "", phone: "", assignedUserIds: []
  });

  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [serviceConfigs, setServiceConfigs] = useState<Record<string, ServiceConfig>>({});
  const [officeNotes, setOfficeNotes] = useState("");
  const [attachments, setAttachments] = useState<Array<{ name: string, size: string, url?: string }>>([]);
  const wizardFileInputRef = useRef<HTMLInputElement>(null);
  
  // Step 2 Catalog Filtering
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [activeSubcategory, setActiveSubcategory] = useState<string>("all");

  // Trainee Management States
  const [isAddTraineeOpen, setIsAddTraineeOpen] = useState(false);
  const [isEditTraineeOpen, setIsEditTraineeOpen] = useState(false);
  const [isImportTraineeOpen, setIsImportTraineeOpen] = useState(false);
  const [activeServiceForTrainee, setActiveServiceForTrainee] = useState<string | null>(null);
  const [newTrainee, setNewTrainee] = useState<TraineeInfo>({
    name: "", birthPlace: "", birthDate: "", jobRole: "", phone: "", email: ""
  });
  const [editingTrainee, setEditingTrainee] = useState<TraineeInfo | null>(null);
  const [isExtractingTrainees, setIsExtractingTrainees] = useState(false);
  const traineeFileInputRef = useRef<HTMLInputElement>(null);

  // Pool for trainees in session
  const [traineePool, setTraineePool] = useState<TraineeInfo[]>([]);
  const [selectedImportIds, setSelectedImportIds] = useState<string[]>([]);

  // Economic States
  const [adjustmentType, setAdjustmentType] = useState<'discount' | 'surcharge'>('discount');
  const [adjustmentAmount, setAdjustmentAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("bonifico");
  const [initialPayment, setInitialPayment] = useState(0);
  const [paymentProofNote, setPaymentProofNote] = useState("");
  const [paymentProofFile, setPaymentProofFile] = useState<{ name: string, url: string } | null>(null);
  const paymentProofInputRef = useRef<HTMLInputElement>(null);
  const [isInstallmentPlan, setIsInstallmentPlan] = useState(false);
  const [numInstallments, setNumInstallments] = useState(1);
  const [installments, setInstallments] = useState<Installment[]>([]);

  // Signature States
  const [signatureMethod, setSignatureMethod] = useState("grafica");
  const [hasSignature, setHasSignature] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  
  // OTP States (WhatsApp)
  const [randomOtpCode, setRandomOtpCode] = useState("");
  const [enteredOtpCode, setEnteredOtpCode] = useState("");
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [otpTimestamp, setOtpTimestamp] = useState<string | null>(null);

  // OTP States (Email)
  const [randomEmailOtpCode, setRandomEmailOtpCode] = useState("");
  const [enteredEmailOtpCode, setEnteredEmailOtpCode] = useState("");
  const [isEmailOtpSent, setIsEmailOtpSent] = useState(false);

  // Viewing state
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingTrainees, setIsExportingTrainees] = useState(false);
  const [chatMessage, setChatMessage] = useState("");

  const [assignmentTargetIdx, setAssignmentTargetIdx] = useState<number | null>(null);
  const [assignDeadline, setAssignDeadline] = useState("");
  const [assignNotes, setAssignNotes] = useState("");
  const [assignUsers, setAssignUsers] = useState<string[]>([]);
  const [assignChecklist, setAssignChecklist] = useState<OperationalChecklistItem[]>([]);
  const [newChecklistItemLabel, setNewChecklistItemLabel] = useState("");
  const [isAssignmentModalOpen, setIsAssignmentModalOpen] = useState(false);
  const [isGlobalPlanningOpen, setIsGlobalPlanningOpen] = useState(false);
  const [isStrategicSectionOpen, setIsStrategicSectionOpen] = useState(true);
  const [editedOfficeNotes, setEditedOfficeNotes] = useState("");

  // Payment Management States
  const [isAddPaymentOpen, setIsAddPaymentOpen] = useState(false);
  const [isCreateInstallmentsOpen, setIsCreateInstallmentsOpen] = useState(false);
  const [newPaymentData, setNewPaymentData] = useState<Partial<PaymentEntry>>({
    amount: 0, method: "bonifico", date: format(new Date(), 'yyyy-MM-dd'), note: ""
  });
  const [postInstallmentPlan, setPostInstallmentPlan] = useState({
    count: 3, startDate: format(addMonths(new Date(), 1), 'yyyy-MM-dd')
  });

  // Invoice States
  const [isInvoiceConfirmOpen, setIsInvoiceConfirmOpen] = useState(false);
  const [isInvoiceInfoModalOpen, setIsInvoiceInfoModalOpen] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState({
    number: "",
    date: format(new Date(), 'yyyy-MM-dd')
  });

  const { toast } = useToast();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isSuperadmin = useMemo(() => currentUserProfile?.role === 'superadmin', [currentUserProfile]);

  const isAdmin = useMemo(() => {
    return currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio' || currentUserProfile?.role === 'capo area';
  }, [currentUserProfile]);

  const isAdminOrOffice = useMemo(() => {
    return currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio';
  }, [currentUserProfile]);

  const canEditContract = useMemo(() => {
    return currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio';
  }, [currentUserProfile]);

  const assignableUsers = useMemo(() => 
    users.filter(u => u.role === 'superadmin' || u.role === 'ufficio'), 
  [users]);

  const selectableClients = useMemo(() => {
    if (!currentUserProfile) return [];
    const { role, id: myId, managedConsultantIds = [] } = currentUserProfile;
    if (role === 'superadmin' || role === 'ufficio') return allClients;
    
    const myTeamIds = [myId, ...managedConsultantIds];
    return allClients.filter(c => 
      (c.assignedUserIds || []).some(uid => myTeamIds.includes(uid))
    );
  }, [allClients, currentUserProfile]);

  const filteredSelectableClients = useMemo(() => {
    return selectableClients.filter(c => 
      c.name.toLowerCase().includes(clientSearch.toLowerCase()) || 
      c.vatNumber.includes(clientSearch)
    );
  }, [selectableClients, clientSearch]);

  const wizardFinancials = useMemo(() => {
    const rawSubtotal = selectedServiceIds.reduce((acc, id) => {
      const config = serviceConfigs[id];
      if (!config) return acc;
      return acc + (config.price * config.qty);
    }, 0);
    
    const percentage = (adjustmentAmount || 0) / 100;
    const adjustmentValue = rawSubtotal * percentage;
    const adjustment = adjustmentType === 'discount' ? -adjustmentValue : adjustmentValue;
    const subtotal = Math.max(0, rawSubtotal + adjustment);
    
    const rawTax = selectedServiceIds.reduce((acc, id) => {
      const config = serviceConfigs[id];
      if (!config) return acc;
      return acc + ((config.price * config.qty) * (config.taxRate / 100));
    }, 0);
    const avgTaxRate = rawSubtotal > 0 ? rawTax / rawSubtotal : 0.22;
    const tax = subtotal * avgTaxRate;
    
    const total = subtotal + tax;
    return { subtotal, tax, total, adjustmentValue };
  }, [selectedServiceIds, serviceConfigs, adjustmentType, adjustmentAmount]);

  useEffect(() => {
    if (isInstallmentPlan) {
      const { total } = wizardFinancials;
      const residuo = Math.max(0, total - initialPayment);
      const amountPerInstallment = residuo / (numInstallments || 1);
      const newInst: Installment[] = [];
      const baseDate = new Date();
      for (let i = 0; i < numInstallments; i++) {
        newInst.push({
          date: format(addMonths(baseDate, i + 1), 'yyyy-MM-dd'),
          amount: parseFloat(amountPerInstallment.toFixed(2)),
          paid: false
        });
      }
      setInstallments(newInst);
    }
  }, [isInstallmentPlan, numInstallments, wizardFinancials, initialPayment]);

  const calculateJobProgress = (items?: ContractLineItem[]) => {
    if (!items || items.length === 0) return 0;
    const points = items.reduce((acc, item) => {
      if (item.status === 'completed') return acc + 1;
      if (item.status === 'in_progress') return acc + 0.5;
      return acc;
    }, 0);
    return Math.round((points / items.length) * 100);
  };

  const filteredAcquisitiJobs = useMemo(() => {
    if (!currentUserProfile) return [];
    return allJobs.filter(job => {
      if (job.id.startsWith('SCD-')) return false;
      if (job.status !== 'active' && job.status !== 'scheduled') return false;
      
      const role = currentUserProfile.role;
      const myId = currentUserProfile.id;
      const myTeamIds = [myId, ...(currentUserProfile.managedConsultantIds || [])];

      if (role === 'consulente' && job.createdBy !== myId) return false;
      if (role === 'capo area' && !myTeamIds.includes(job.createdBy || "")) return false;

      const client = allClients.find(c => c.id === job.clientId);
      const matchesProtocol = job.id.toLowerCase().includes(protocolFilter.toLowerCase());
      const matchesClient = client?.name.toLowerCase().includes(clientFilter.toLowerCase());
      const matchesPayment = paymentFilter === "all" || job.paymentStatus === paymentFilter;
      const matchesCreatedBy = createdByFilter === "all" || job.createdBy === createdByFilter;
      const progress = calculateJobProgress(job.items);
      let matchesWork = true;
      if (workFilter === "completed") matchesWork = progress === 100;
      else if (workFilter === "in_progress") matchesWork = progress > 0 && progress < 100;
      else if (workFilter === "pending") matchesWork = progress === 0;
      return matchesProtocol && matchesClient && matchesPayment && matchesWork && matchesCreatedBy;
    });
  }, [allJobs, currentUserProfile, allClients, protocolFilter, clientFilter, paymentFilter, workFilter, createdByFilter]);

  const filteredArchivedJobs = useMemo(() => {
    if (!currentUserProfile) return [];
    return allJobs.filter(job => {
      if (job.id.startsWith('SCD-')) return false;
      if (job.status !== 'terminated' && job.status !== 'expired') return false;
      
      const role = currentUserProfile.role;
      const myId = currentUserProfile.id;
      const myTeamIds = [myId, ...(currentUserProfile.managedConsultantIds || [])];

      if (role === 'consulente' && job.createdBy !== myId) return false;
      if (role === 'capo area' && !myTeamIds.includes(job.createdBy || "")) return false;

      const client = allClients.find(c => c.id === job.clientId);
      const matchesProtocol = job.id.toLowerCase().includes(protocolFilter.toLowerCase());
      const matchesClient = client?.name.toLowerCase().includes(clientFilter.toLowerCase());
      return matchesProtocol && matchesClient;
    });
  }, [allJobs, currentUserProfile, allClients, protocolFilter, clientFilter]);

  const handleSendOtpViaWhatsApp = () => {
    const client = allClients.find(c => c.id === selectedClientId);
    const phone = client?.phone || "";

    if (!phone) {
      toast({ 
        title: "Attenzione", 
        description: "Il cliente non ha un numero di cellulare registrato per l'invio dell'OTP.", 
        variant: "destructive" 
      });
      return;
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setRandomOtpCode(code);
    setIsOtpSent(true);
    setOtpTimestamp(new Date().toISOString());
    
    const message = `Gentile cliente, il tuo codice di validazione per il contratto Chemichal S.p.A. è: ${code}. Inseriscilo nel portale per completare la firma digitale.`;
    const url = `https://wa.me/${phone.replace(/\s+/g, '')}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
    toast({ title: "Codice Inviato", description: `Inviato al numero ${phone}` });
  };

  const handleSendOtpViaEmail = () => {
    const client = allClients.find(c => c.id === selectedClientId);
    const email = client?.email || "";

    if (!email) {
      toast({ 
        title: "Attenzione", 
        description: "Il cliente non ha un indirizzo email registrato in anagrafica.", 
        variant: "destructive" 
      });
      return;
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setRandomEmailOtpCode(code);
    setIsEmailOtpSent(true);
    setOtpTimestamp(new Date().toISOString());
    
    const subject = "Codice di Validazione Firma Contratto - Chemichal S.p.A.";
    const body = `Gentile cliente,\n\nil tuo codice di validazione per la firma digitale del contratto è: ${code}.\n\nInserisci questo codice nel portale per completare la procedura.\n\nCordiali saluti,\nChemichal S.p.A.`;
    
    const mailtoUrl = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoUrl;
    
    toast({ title: "Email Generata", description: "L'app mail è stata aperta per l'invio del codice." });
  };

  const handleSaveModalClient = () => {
    if (!modalClientData.name || !modalClientData.vatNumber || !modalClientData.email) {
      toast({
        title: "Attenzione",
        description: "Compila i campi obbligatori (Ragione Sociale, P.IVA, Email).",
        variant: "destructive"
      });
      return;
    }

    const newId = `CLI-WIZ-${Date.now()}`;
    const clientData: Client = {
      id: newId,
      name: modalClientData.name!,
      legalRepresentative: modalClientData.legalRepresentative || "",
      osaResponsible: modalClientData.osaResponsible || "",
      vatNumber: modalClientData.vatNumber!,
      address: modalClientData.address || "",
      city: modalClientData.city || "",
      province: (modalClientData.province || "").toUpperCase().substring(0, 2),
      groupName: modalClientData.groupName || "",
      isLegalSameAsOperating: modalClientData.isLegalSameAsOperating || false,
      legalAddress: modalClientData.isLegalSameAsOperating ? modalClientData.address : modalClientData.legalAddress,
      legalCity: modalClientData.isLegalSameAsOperating ? modalClientData.city : modalClientData.legalCity,
      legalProvince: modalClientData.isLegalSameAsOperating ? modalClientData.province : modalClientData.legalProvince,
      pec: modalClientData.pec || "",
      sdi: modalClientData.sdi || "",
      email: modalClientData.email!,
      phone: modalClientData.phone || "",
      contractIds: [],
      assignedUserIds: currentUserProfile ? [currentUserProfile.id] : [],
      createdAt: format(new Date(), 'yyyy-MM-dd'),
      orgChart: [],
      documents: [],
      isArchived: false
    };

    addClient(clientData);
    setSelectedClientId(newId);
    setClientSearch(clientData.name);
    setIsClientModalOpen(false);
    
    toast({ 
      title: "Cliente Creato", 
      description: `${clientData.name} è stato registrato e selezionato.` 
    });
  };

  const handleCreateJob = () => {
    if (!currentUserProfile || !selectedClientId) return;
    
    const client = allClients.find(c => c.id === selectedClientId);
    const clientName = client?.name || "Cliente";

    const items: ContractLineItem[] = selectedServiceIds.map(id => {
      const s = catalogServices.find(x => x.id === id);
      const c = serviceConfigs[id];
      return {
        serviceId: id, name: s?.name || "Servizio", description: s?.description || "",
        qty: c.qty, price: c.price, taxRate: c.taxRate, status: 'pending', trainees: c.trainees,
        assignedToIds: [], operationalChecklist: []
      };
    });

    const { total, subtotal, adjustmentValue } = wizardFinancials;
    const pStatus: PaymentStatus = isInstallmentPlan ? 'pagamento_rateale' : (initialPayment === 0 ? 'non_saldato' : (initialPayment < total ? 'parziale' : 'saldato'));

    if (editingContractId) {
      const updatedJob: Partial<Contract> = {
        clientId: selectedClientId,
        title: `Contratto per ${clientName}`,
        value: total,
        originalValue: subtotal,
        adjustmentType: adjustmentType,
        adjustmentAmount: adjustmentAmount,
        discount: adjustmentType === 'discount' ? adjustmentValue : 0,
        initialPayment: initialPayment,
        paymentMethod: paymentMethod,
        installments: isInstallmentPlan ? installments : [],
        items: items,
        paymentStatus: pStatus,
        officeNotes: officeNotes,
        attachments: attachments,
        ...(paymentProofFile?.name ? { paymentProofName: paymentProofFile.name } : {}),
      };
      updateJob(editingContractId, updatedJob);
      toast({ title: "Contratto Aggiornato", description: `Protocollo ${editingContractId} modificato correttamente.` });
    } else {
      let finalSignature: any = undefined;
      if (signatureMethod === 'grafica') {
        finalSignature = hasSignature ? { method: 'grafica', data: canvasRef.current?.toDataURL() } : undefined;
      } else if (signatureMethod === 'otp') {
        finalSignature = { 
          method: 'otp', 
          otpDetails: { 
            code: randomOtpCode, 
            phone: client?.phone || "", 
            timestamp: otpTimestamp || new Date().toISOString() 
          } 
        };
      } else if (signatureMethod === 'email_otp') {
        finalSignature = { 
          method: 'email_otp', 
          otpDetails: { 
            code: randomEmailOtpCode, 
            email: client?.email || "", 
            timestamp: otpTimestamp || new Date().toISOString() 
          } 
        };
      }

      const newJob: Contract = {
        id: `PRT-${format(new Date(), 'yyyy')}-${(allJobs.length + 1).toString().padStart(3, '0')}`,
        clientId: selectedClientId,
        title: `Contratto per ${clientName}`,
        status: 'active',
        type: 'Contratto',
        startDate: format(new Date(), 'yyyy-MM-dd'),
        endDate: format(addMonths(new Date(), 12), 'yyyy-MM-dd'),
        value: total,
        originalValue: subtotal,
        adjustmentType: adjustmentType,
        adjustmentAmount: adjustmentAmount,
        discount: adjustmentType === 'discount' ? adjustmentValue : 0,
        initialPayment: initialPayment,
        paymentMethod: paymentMethod,
        installments: isInstallmentPlan ? installments : [],
        payments: initialPayment > 0 ? [{ id: 'P-INITIAL', date: format(new Date(), 'yyyy-MM-dd'), amount: initialPayment, method: paymentMethod, note: paymentProofNote || 'Acconto alla firma' }] : [],
        items: items,
        clauses: [],
        paymentStatus: pStatus,
        createdBy: currentUserProfile.id,
        officeNotes: officeNotes,
        attachments: attachments,
        ...(paymentProofFile?.name ? { paymentProofName: paymentProofFile.name } : {}),
        signature: finalSignature
      };
      addJob(newJob);
      toast({ title: "Contratto Inviato", description: `Protocollo ${newJob.id} attivato.` });
    }

    setIsNewJobOpen(false);
    resetWizard();
  };

  const handleOpenEditWizard = (contract: Contract) => {
    resetWizard();
    setEditingContractId(contract.id);
    setSelectedClientId(contract.clientId);
    setClientSearch(allClients.find(c => c.id === contract.clientId)?.name || "");
    
    const ids: string[] = [];
    const configs: Record<string, ServiceConfig> = {};
    
    contract.items?.forEach(item => {
      ids.push(item.serviceId);
      configs[item.serviceId] = {
        qty: item.qty,
        price: item.price,
        taxRate: item.taxRate,
        trainees: item.trainees || []
      };
    });

    setSelectedServiceIds(ids);
    setServiceConfigs(configs);
    setAdjustmentType(contract.adjustmentType || 'discount');
    setAdjustmentAmount(contract.adjustmentAmount || 0);
    setPaymentMethod(contract.paymentMethod || "bonifico");
    setInitialPayment(contract.initialPayment || 0);
    setIsInstallmentPlan((contract.installments?.length || 0) > 0);
    setNumInstallments(contract.installments?.length || 1);
    setInstallments(contract.installments || []);
    setOfficeNotes(contract.officeNotes || "");
    setAttachments(contract.attachments || []);
    
    setIsNewJobOpen(true);
    setViewingContractId(null);
  };

  const handleArchiveContract = (id: string) => {
    updateJob(id, { status: 'terminated' });
    toast({ title: "Contratto Archiviato", description: "La pratica è stata spostata nell'archivio storico." });
  };

  const handleRestoreContract = (id: string) => {
    updateJob(id, { status: 'active' });
    toast({ title: "Contratto Ripristinato", description: "La pratica è stata riportata nelle lavorazioni attive." });
  };

  const resetWizard = () => {
    setEditingContractId(null);
    setStep(1); setClientSearch(""); setSearchService(""); setSelectedClientId(null);
    setSelectedServiceIds([]); setServiceConfigs({});
    setAdjustmentType('discount'); setAdjustmentAmount(0); setInitialPayment(0); setIsInstallmentPlan(false); setInstallments([]);
    setNumInstallments(1); setOfficeNotes(""); setAttachments([]); setHasSignature(false); setIsDrawing(false);
    setRandomOtpCode(""); setEnteredOtpCode(""); setIsOtpSent(false); setTraineePool([]);
    setPaymentProofNote(""); setPaymentProofFile(null);
    setActiveCategory("all"); setActiveSubcategory("all");
    setRandomEmailOtpCode(""); setEnteredEmailOtpCode(""); setIsEmailOtpSent(false);
  };

  const toggleService = (id: string) => {
    if (selectedServiceIds.includes(id)) {
      setSelectedServiceIds(prev => prev.filter(sId => sId !== id));
      const newConfigs = { ...serviceConfigs };
      delete newConfigs[id];
      setServiceConfigs(newConfigs);
    } else {
      const s = catalogServices.find(x => x.id === id);
      setSelectedServiceIds(prev => [...prev, id]);
      setServiceConfigs(prev => ({ 
        ...prev, 
        [id]: { qty: 1, price: s?.price || 0, taxRate: s?.taxRate || 22, trainees: [] } 
      }));
    }
  };

  const handleAddTrainee = () => {
    if (!activeServiceForTrainee || !newTrainee.name) return;
    const currentConfig = serviceConfigs[activeServiceForTrainee];
    const traineeWithId = { ...newTrainee, id: `TRN-${Date.now()}` };
    const updatedTrainees = [...(currentConfig?.trainees || []), traineeWithId];
    
    setServiceConfigs(prev => ({ 
      ...prev, 
      [activeServiceForTrainee]: { ...currentConfig, trainees: updatedTrainees, qty: updatedTrainees.length } 
    }));

    if (!traineePool.some(t => t.name.toLowerCase() === newTrainee.name.toLowerCase())) {
      setTraineePool(prev => [...prev, traineeWithId]);
    }

    setNewTrainee({ name: "", birthPlace: "", birthDate: "", jobRole: "", phone: "", email: "" });
    setIsAddTraineeOpen(false);
  };

  const handleSaveEditTrainee = () => {
    if (!editingTrainee || !editingTrainee.id) return;
    setTraineePool(prev => prev.map(t => t.id === editingTrainee.id ? editingTrainee : t));
    setServiceConfigs(prev => {
      const newState = { ...prev };
      for (const serviceId in newState) {
        if (newState[serviceId].trainees) {
          newState[serviceId] = {
            ...newState[serviceId],
            trainees: newState[serviceId].trainees.map(t => 
              t.id === editingTrainee.id ? editingTrainee : t
            )
          };
        }
      }
      return newState;
    });
    setIsEditTraineeOpen(false);
    setEditingTrainee(null);
    toast({ title: "Anagrafica Aggiornata" });
  };

  const handleImportFromPool = () => {
    if (!activeServiceForTrainee || selectedImportIds.length === 0) return;
    const currentConfig = serviceConfigs[activeServiceForTrainee];
    const existingTraineeIds = new Set(currentConfig.trainees.map(t => t.id));
    const traineesToImport = traineePool.filter(t => selectedImportIds.includes(t.id!) && !existingTraineeIds.has(t.id));
    const updatedTrainees = [...currentConfig.trainees, ...traineesToImport];
    setServiceConfigs(prev => ({
      ...prev,
      [activeServiceForTrainee]: { ...currentConfig, trainees: updatedTrainees, qty: updatedTrainees.length }
    }));
    setIsImportTraineeOpen(false);
    setSelectedImportIds([]);
    toast({ title: "Corsisti Importati" });
  };

  const handleExtractTrainees = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeServiceForTrainee) return;
    setIsExtractingTrainees(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      try {
        const { trainees } = await extractTraineeData({ imageDataUri: base64 });
        const currentConfig = serviceConfigs[activeServiceForTrainee];
        const newTrainees = trainees.map(t => ({ ...t, id: `TRN-AI-${Math.random().toString(36).substr(2, 9)}`, jobRole: "" }));
        setServiceConfigs(prev => ({ 
          ...prev, 
          [activeServiceForTrainee]: { ...currentConfig, trainees: [...(currentConfig?.trainees || []), ...newTrainees], qty: (currentConfig?.trainees.length || 0) + newTrainees.length } 
        }));
        setTraineePool(prev => {
          const next = [...prev];
          newTrainees.forEach(nt => {
            if (!next.some(t => t.name.toLowerCase() === nt.name.toLowerCase())) next.push(nt);
          });
          return next;
        });
        toast({ title: "AI Scan Completato" });
      } catch (err) {
        toast({ title: "Errore Estrazione", variant: "destructive" });
      } finally { setIsExtractingTrainees(false); }
    };
    reader.readAsDataURL(file);
  };

  const handleWizardFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).map(file => ({
        name: file.name,
        size: (file.size / 1024).toFixed(1) + " KB",
        url: URL.createObjectURL(file)
      }));
      setAttachments(prev => [...prev, ...newFiles]);
    }
  };

  const handleProofFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPaymentProofFile({
        name: file.name,
        url: URL.createObjectURL(file)
      });
      toast({ title: "Giustificativo Caricato" });
    }
  };

  const removeWizardFile = (idx: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== idx));
  };

  const startDrawing = (e: any) => { setIsDrawing(true); draw(e); };
  const draw = (e: any) => {
    if (!isDrawing || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
    const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = '#000';
    ctx.lineTo(x, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y);
    setHasSignature(true);
  };

  const clearSignature = () => {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    setHasSignature(false);
  };

  const handleDownloadPdf = async () => {
    if (!viewingContractId) return;
    const viewingContract = allJobs.find(j => j.id === viewingContractId);
    if (!viewingContract) return;
    setIsExporting(true);
    await downloadPdf('export-contract-container', `Contratto_${viewingContract.id}.pdf`);
    setIsExporting(false);
  };

  const handleDownloadTraineesPdf = async () => {
    if (!viewingContractId) return;
    const viewingContract = allJobs.find(j => j.id === viewingContractId);
    if (!viewingContract) return;
    setIsExportingTrainees(true);
    await downloadPdf('export-trainees-container', `Partecipanti_${viewingContract.id}.pdf`);
    setIsExportingTrainees(false);
  };

  const openAssignmentModal = (idx: number) => {
    const viewingContract = allJobs.find(j => j.id === viewingContractId);
    const item = viewingContract?.items?.[idx];
    if (!item) return;
    setAssignmentTargetIdx(idx);
    setAssignDeadline(item.plannedDeadline || viewingContract?.endDate || "");
    setAssignNotes(item.assignmentNotes || "");
    setAssignUsers(item.assignedToIds || []);
    setAssignChecklist(item.operationalChecklist || []);
    setNewChecklistItemLabel("");
    setIsAssignmentModalOpen(true);
  };

  const handleAddChecklistItem = () => {
    if (!newChecklistItemLabel.trim()) return;
    const newItem: OperationalChecklistItem = {
      id: `CHK-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      label: newChecklistItemLabel.trim(),
      completed: false
    };
    setAssignChecklist(prev => [...prev, newItem]);
    setNewChecklistItemLabel("");
  };

  const handleSaveAssignment = () => {
    if (!viewingContractId || assignmentTargetIdx === null) return;
    const contract = allJobs.find(j => j.id === viewingContractId);
    if (!contract || !contract.items) return;
    const newItems = [...contract.items];
    newItems[assignmentTargetIdx] = {
      ...newItems[assignmentTargetIdx],
      assignedToIds: assignUsers,
      plannedDeadline: assignDeadline,
      assignmentNotes: assignNotes,
      operationalChecklist: assignChecklist
    };
    updateJob(viewingContractId, { items: newItems });
    setIsAssignmentModalOpen(false);
    setAssignmentTargetIdx(null);
    toast({ title: "Pianificazione Salvata" });
  };

  const handleSendMessage = () => {
    if (!viewingContractId || !chatMessage.trim() || !currentUserProfile) return;
    const contract = allJobs.find(j => j.id === viewingContractId);
    if (!contract) return;
    const messages = [...(contract.internalMessages || []), { id: Date.now().toString(), text: chatMessage, date: format(new Date(), 'dd/MM HH:mm'), authorId: currentUserProfile.id }];
    updateJob(viewingContractId, { internalMessages: messages });
    setChatMessage("");
  };

  const handleUpdateDetailNotes = () => {
    if (!viewingContractId) return;
    updateJob(viewingContractId, { officeNotes: editedOfficeNotes });
    toast({ title: "Note Aggiornate" });
  };

  // Payment Logic Functions
  const handleRegisterPayment = () => {
    if (!viewingContractId || !newPaymentData.amount) return;
    const contract = allJobs.find(j => j.id === viewingContractId);
    if (!contract) return;

    const payment: PaymentEntry = {
      id: `PAY-${Date.now()}`,
      date: newPaymentData.date || format(new Date(), 'yyyy-MM-dd'),
      amount: newPaymentData.amount,
      method: newPaymentData.method || "bonifico",
      note: newPaymentData.note
    };

    const updatedPayments = [...(contract.payments || []), payment];
    const totalPaid = updatedPayments.reduce((acc, p) => acc + p.amount, 0) + 
                      (contract.installments?.reduce((acc, i) => i.paid ? acc + i.amount : acc, 0) || 0);
    
    let newStatus: PaymentStatus = 'parziale';
    if (totalPaid >= contract.value) newStatus = 'saldato';
    else if (totalPaid === 0) newStatus = 'non_saldato';

    updateJob(viewingContractId, { 
      payments: updatedPayments,
      paymentStatus: contract.installments?.length ? 'pagamento_rateale' : newStatus
    });

    setIsAddPaymentOpen(false);
    setNewPaymentData({ amount: 0, method: "bonifico", date: format(new Date(), 'yyyy-MM-dd'), note: "" });
    toast({ title: "Incasso Registrato", description: `Importo di €${payment.amount.toLocaleString('it-IT')} salvato correttamente.` });

    // Check if contract is fully paid to trigger invoice dialog
    if (totalPaid >= contract.value && !contract.invoiceInfo) {
      setTimeout(() => setIsInvoiceConfirmOpen(true), 1000);
    }
  };

  const handleToggleInstallmentPaid = (idx: number) => {
    if (!viewingContractId) return;
    const contract = allJobs.find(j => j.id === viewingContractId);
    if (!contract || !contract.installments) return;

    const newInst = [...contract.installments];
    newInst[idx] = { ...newInst[idx], paid: !newInst[idx].paid };

    const totalPaid = (contract.payments?.reduce((acc, p) => acc + p.amount, 0) || 0) + 
                      newInst.reduce((acc, i) => i.paid ? acc + i.amount : acc, 0);
    
    let newStatus: PaymentStatus = 'pagamento_rateale';
    if (totalPaid >= contract.value) newStatus = 'saldato';

    updateJob(viewingContractId, { 
      installments: newInst,
      paymentStatus: newStatus
    });
    
    toast({ title: newInst[idx].paid ? "Rata Pagata" : "Rata Ripristinata" });

    // Check if contract is fully paid to trigger invoice dialog
    if (newInst[idx].paid && totalPaid >= contract.value && !contract.invoiceInfo) {
      setTimeout(() => setIsInvoiceConfirmOpen(true), 1000);
    }
  };

  const handleSaveInvoiceInfo = () => {
    if (!viewingContractId || !invoiceForm.number) return;
    updateJob(viewingContractId, {
      invoiceInfo: {
        number: invoiceForm.number,
        date: invoiceForm.date
      }
    });
    setIsInvoiceInfoModalOpen(false);
    setInvoiceForm({ number: "", date: format(new Date(), 'yyyy-MM-dd') });
    toast({ title: "Fattura Registrata", description: "I dati fiscali sono stati associati al contratto." });
  };

  const handleGeneratePostInstallments = () => {
    if (!viewingContractId) return;
    const contract = allJobs.find(j => j.id === viewingContractId);
    if (!contract) return;

    const alreadyPaid = (contract.payments?.reduce((acc, p) => acc + p.amount, 0) || 0);
    const residuo = Math.max(0, contract.value - alreadyPaid);
    
    if (residuo <= 0) {
      toast({ title: "Saldo Zero", description: "Il contratto è già interamente saldato.", variant: "destructive" });
      return;
    }

    const amountPerInstallment = residuo / postInstallmentPlan.count;
    const newInst: Installment[] = [];
    const baseDate = parseISO(postInstallmentPlan.startDate);

    for (let i = 0; i < postInstallmentPlan.count; i++) {
      newInst.push({
        date: format(addMonths(baseDate, i), 'yyyy-MM-dd'),
        amount: parseFloat(amountPerInstallment.toFixed(2)),
        paid: false
      });
    }

    updateJob(viewingContractId, { 
      installments: newInst,
      paymentStatus: 'pagamento_rateale'
    });

    setIsCreateInstallmentsOpen(false);
    toast({ title: "Piano Rateale Generato", description: `Create ${newInst.length} scadenze per un totale di €${residuo.toLocaleString('it-IT')}.` });
  };

  const handleSaveGlobalPlanning = () => {
    if(!viewingContractId || !viewingContract) return;
    
    // Explicitly update all items with the global deadline entered in the modal
    const newItems = (viewingContract.items || []).map(item => ({
      ...item,
      plannedDeadline: assignDeadline
    }));

    updateJob(viewingContractId, { 
      globalAssignedToIds: assignUsers, 
      globalChecklist: assignChecklist,
      items: newItems
    });
    
    setIsGlobalPlanningOpen(false);
    toast({ 
      title: "Pianificazione Globale Salvata", 
      description: "Le modifiche e la data di scadenza sono state applicate a tutti i servizi." 
    });
  };

  const formatDateSafe = (dateStr?: string) => {
    if (!dateStr || dateStr.trim() === '') return '—';
    try { return format(parseISO(dateStr), 'dd/MM/yyyy'); } catch (e) { return '—'; }
  };

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  const viewingContract = useMemo(() => 
    allJobs.find(j => j.id === viewingContractId) || null, 
    [allJobs, viewingContractId]
  );

  const contractFinancials = useMemo(() => {
    if (!viewingContract) return { subtotal: 0, tax: 0, total: 0, paid: 0, remaining: 0 };
    const subtotal = viewingContract.items?.reduce((acc, item) => acc + (item.price * item.qty), 0) || 0;
    const tax = viewingContract.items?.reduce((acc, item) => acc + ((item.price * item.qty) * (item.taxRate / 100)), 0) || 0;
    const total = subtotal + tax - (viewingContract.discount || 0);
    const manualPayments = viewingContract.payments?.reduce((acc, p) => acc + p.amount, 0) || 0;
    const paidInstallments = viewingContract.installments?.reduce((acc, i) => i.paid ? acc + i.amount : acc, 0) || 0;
    const totalPaid = manualPayments + paidInstallments;
    return { subtotal, tax, total, paid: totalPaid, remaining: Math.max(0, total - totalPaid) };
  }, [viewingContract]);

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Contratti Acquisiti</h1>
            <p className="text-muted-foreground font-medium">Gestione delle commesse e dei flussi di lavoro.</p>
          </div>
          <Button className="gap-2 rounded-xl shadow-lg" onClick={() => { resetWizard(); setIsNewJobOpen(true); }}>
            <Plus className="h-4 w-4" /> Nuovo
          </Button>
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
            <div className="space-y-1.5"><Label className="text-[10px] font-black text-muted-foreground uppercase">Protocollo</Label><Input placeholder="es. PRT..." value={protocolFilter} onChange={e => setProtocolFilter(e.target.value)} className="h-9 text-xs" /></div>
            <div className="space-y-1.5"><Label className="text-[10px] font-black text-muted-foreground uppercase">Cliente</Label><Input placeholder="Nome azienda..." value={clientFilter} onChange={e => setClientFilter(e.target.value)} className="h-9 text-xs" /></div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black text-muted-foreground uppercase">Pagamento</Label>
              <Select value={paymentFilter} onValueChange={setPaymentFilter}>
                <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutti</SelectItem>
                  <SelectItem value="saldato">Saldato</SelectItem>
                  <SelectItem value="parziale">Parziale</SelectItem>
                  <SelectItem value="non_saldato">In attesa</SelectItem>
                  <SelectItem value="pagamento_rateale">Rateale</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black text-muted-foreground uppercase">Avanzamento</Label>
              <Select value={workFilter} onValueChange={setWorkFilter}>
                <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="all">Tutto</SelectItem><SelectItem value="pending">Da iniziare</SelectItem><SelectItem value="in_progress">In corso</SelectItem><SelectItem value="completed">Completati</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black text-muted-foreground uppercase">Referente</Label>
              <Select value={createdByFilter} onValueChange={setCreatedByFilter}>
                <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutti</SelectItem>
                  {users.filter(u => u.role !== 'ufficio').map(u => (
                    <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>

        <Tabs defaultValue="active" className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Briefcase className="h-4 w-4" /> Lavorazioni Attive ({filteredAcquisitiJobs.length})
            </TabsTrigger>
            <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Archive className="h-4 w-4" /> Archivio Storico ({filteredArchivedJobs.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="space-y-6">
            <Card className="shadow-sm border-none bg-white overflow-hidden">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/50">
                      <TableHead className="font-bold">Protocollo</TableHead>
                      <TableHead className="font-bold">Cliente</TableHead>
                      <TableHead className="font-bold">Referente</TableHead>
                      <TableHead className="font-bold">Stato Pagamento</TableHead>
                      <TableHead className="font-bold">Avanzamento</TableHead>
                      <TableHead className="text-right font-bold">Importo</TableHead>
                      <TableHead className="text-right font-bold">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAcquisitiJobs.map((contract) => {
                      const client = allClients.find(c => c.id === contract.clientId);
                      const creator = users.find(u => u.id === contract.createdBy);
                      const progress = calculateJobProgress(contract.items);
                      const isFullyCompleted = progress === 100;

                      return (
                        <TableRow key={contract.id} className="hover:bg-slate-50/50 transition-colors group">
                          <TableCell className="font-mono text-xs font-black text-primary uppercase">{contract.id}</TableCell>
                          <TableCell className="font-bold text-sm text-slate-700">{client?.name || 'N/D'}</TableCell>
                          <TableCell className="text-xs font-medium text-slate-500">{creator?.name}</TableCell>
                          <TableCell>
                            <Badge variant={contract.paymentStatus === 'saldato' ? 'default' : 'outline'} className="uppercase text-[9px] font-black">
                              {contract.paymentStatus?.replace('_', ' ')}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Progress value={progress} className="h-1.5 w-24" />
                              <span className="text-[10px] font-bold text-muted-foreground">{progress}%</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-black text-primary">€{contract.value.toLocaleString('it-IT')}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(contract.id)}>
                                <Eye className="h-4 w-4" />
                              </Button>
                              {isSuperadmin && isFullyCompleted && (
                                <Button 
                                  variant="ghost" 
                                  size="icon" 
                                  className="h-8 w-8 text-orange-600 hover:bg-orange-50" 
                                  title="Archivia Contratto"
                                  onClick={() => handleArchiveContract(contract.id)}
                                >
                                  <Archive className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {filteredAcquisitiJobs.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={7} className="h-32 text-center text-muted-foreground italic">Nessuna lavorazione attiva trovata.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="archived" className="space-y-6">
            <Card className="shadow-sm border-none bg-white overflow-hidden">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/50">
                      <TableHead className="font-bold">Protocollo</TableHead>
                      <TableHead className="font-bold">Cliente</TableHead>
                      <TableHead className="font-bold">Stato</TableHead>
                      <TableHead className="font-bold">Data Fine</TableHead>
                      <TableHead className="text-right font-bold">Importo Totale</TableHead>
                      <TableHead className="text-right font-bold">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredArchivedJobs.map((contract) => {
                      const client = allClients.find(c => c.id === contract.clientId);
                      return (
                        <TableRow key={contract.id} className="hover:bg-slate-50/50 transition-colors opacity-80 grayscale-[0.3]">
                          <TableCell className="font-mono text-xs font-black text-slate-500 uppercase">{contract.id}</TableCell>
                          <TableCell className="font-bold text-sm text-slate-700">{client?.name || 'N/D'}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="uppercase text-[9px] font-black">
                              {contract.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs font-medium text-slate-500">{contract.endDate}</TableCell>
                          <TableCell className="text-right font-black text-slate-700">€{contract.value.toLocaleString('it-IT')}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(contract.id)}>
                                <Eye className="h-4 w-4" />
                              </Button>
                              {isSuperadmin && (
                                <>
                                  <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-8 w-8 text-green-600 hover:bg-green-50" 
                                    title="Ripristina Contratto"
                                    onClick={() => handleRestoreContract(contract.id)}
                                  >
                                    <ArchiveRestore className="h-4 w-4" />
                                  </Button>
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-red-50">
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent className="rounded-2xl">
                                      <AlertDialogHeader>
                                        <AlertDialogTitle className="text-2xl font-black">Eliminazione Definitiva</AlertDialogTitle>
                                        <AlertDialogDescription>
                                          Sei sicuro di voler eliminare permanentemente il protocollo <strong>{contract.id}</strong>? Tutti i dati e i verbali collegati andranno persi.
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel className="font-bold rounded-xl">Annulla</AlertDialogCancel>
                                        <AlertDialogAction 
                                          className="bg-red-600 hover:bg-red-700 text-white font-black rounded-xl"
                                          onClick={() => deleteJob(contract.id)}
                                        >
                                          Elimina Ora
                                        </AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {filteredArchivedJobs.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="h-32 text-center text-muted-foreground italic">L'archivio storico è vuoto.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Wizard Dialog */}
        <Dialog open={isNewJobOpen} onOpenChange={setIsNewJobOpen}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 relative">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-4 bg-primary text-white rounded-2xl shadow-lg shadow-primary/20">
                    {editingContractId ? <Edit2 className="h-8 w-8" /> : <PlusCircle className="h-8 w-8" />}
                  </div>
                  <div>
                    <DialogTitle className="text-3xl font-black tracking-tighter">
                      {editingContractId ? `Modifica Contratto ${editingContractId}` : "Nuova Acquisizione Contratto"}
                    </DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">Step {step} di 6 • Configurazione pratica digitale</DialogDescription>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  {[1,2,3,4,5,6].map(s => (<div key={s} className={cn("h-2 w-10 rounded-full transition-all duration-500", s <= step ? "bg-primary shadow-sm" : "bg-slate-200")} />))}
                </div>
              </div>
            </DialogHeader>

            <div className={cn("flex-1 p-10 bg-slate-50/30 min-h-0", step === 2 ? "overflow-hidden flex flex-col" : "overflow-y-auto")}>
              {step === 1 && (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-black tracking-tight text-slate-800">Seleziona Committente</h3>
                      <p className="text-xs text-muted-foreground font-medium">Cerca tra i tuoi clienti o registrane uno nuovo per iniziare.</p>
                    </div>
                    {!editingContractId && (
                      <Button variant="outline" className="rounded-xl font-bold gap-2" onClick={() => setIsClientModalOpen(true)}>
                        <UserPlus className="h-4 w-4" /> Nuovo Cliente
                      </Button>
                    )}
                  </div>

                  <div className="space-y-6">
                    <div className="relative">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                      <Input 
                        placeholder="Cerca per Ragione Sociale..." 
                        className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold"
                        value={clientSearch}
                        onChange={e => setClientSearch(e.target.value)}
                        disabled={!!editingContractId}
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {filteredSelectableClients.map(c => (
                        <div 
                          key={c.id} 
                          className={cn(
                            "p-6 rounded-3xl border-2 transition-all flex items-center justify-between bg-white group hover:ring-4 ring-primary/5",
                            selectedClientId === c.id ? "border-primary shadow-xl scale-[1.02]" : "border-transparent shadow-sm",
                            editingContractId ? "cursor-default" : "cursor-pointer"
                          )}
                          onClick={() => !editingContractId && setSelectedClientId(c.id)}
                        >
                          <div className="flex items-center gap-4">
                            <div className={cn(
                              "p-3 rounded-2xl shadow-sm transition-colors",
                              selectedClientId === c.id ? "bg-primary text-white" : "bg-slate-50 text-slate-400 group-hover:bg-slate-100"
                            )}>
                              <Building2 className="h-6 w-6" />
                            </div>
                            <div className="space-y-0.5">
                              <p className="font-black text-slate-800 leading-tight">{c.name}</p>
                              <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">{c.city} • {c.address}</p>
                            </div>
                          </div>
                          {selectedClientId === c.id && (
                            <div className="bg-primary text-white p-1 rounded-full"><Check className="h-4 w-4" /></div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="h-full flex flex-col animate-in fade-in duration-500 overflow-hidden">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 shrink-0">
                    <div><h3 className="text-xl font-black tracking-tight text-slate-800">Selezione Servizi dal Catalogo</h3><p className="text-xs text-muted-foreground font-medium">Seleziona le prestazioni da includere nel preventivo tecnico.</p></div>
                    <div className="relative w-full md:w-80">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input 
                        placeholder="Cerca prestazione per nome..." 
                        className="h-12 pl-10 rounded-2xl border-none bg-white shadow-xl font-bold text-sm"
                        value={searchService}
                        onChange={e => setSearchService(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="flex-1 flex gap-8 min-h-0 overflow-hidden">
                    <aside className="w-64 shrink-0 flex flex-col bg-white rounded-[2.5rem] shadow-xl border border-slate-50 overflow-hidden">
                      <div className="p-6 bg-slate-50/50 border-b">
                        <h4 className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2">
                          <Layers className="h-3.5 w-3.5" /> Categorie
                        </h4>
                      </div>
                      <ScrollArea className="flex-1">
                        <div className="p-3 space-y-1">
                          <div 
                            className={cn(
                              "p-3 rounded-xl cursor-pointer font-bold text-xs transition-all flex items-center justify-between group",
                              activeCategory === 'all' ? "bg-primary text-white shadow-lg" : "hover:bg-slate-50 text-slate-600"
                            )}
                            onClick={() => { setActiveCategory('all'); setActiveSubcategory('all'); }}
                          >
                            <span>Tutte le categorie</span>
                            {activeCategory === 'all' && <Check className="h-3.5 w-3.5" />}
                          </div>
                          {catalogCategories.map(c => (
                            <div 
                              key={c.id} 
                              className={cn(
                                "p-3 rounded-xl cursor-pointer font-bold text-xs transition-all flex flex-col gap-2 group",
                                activeCategory === c.name ? "bg-primary text-white shadow-lg" : "hover:bg-slate-50 text-slate-600"
                              )}
                              onClick={() => { setActiveCategory(c.name); setActiveSubcategory('all'); }}
                            >
                              <div className="flex items-center justify-between w-full">
                                <span>{c.name}</span>
                                {activeCategory === c.name && <Check className="h-3.5 w-3.5" />}
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </aside>

                    <div className="flex-1 flex flex-col min-w-0">
                      {activeCategory !== 'all' && (
                        <div className="mb-6 flex flex-wrap gap-2 p-1 bg-white/50 rounded-2xl animate-in slide-in-from-top-2 duration-300 shrink-0">
                          <Button 
                            variant={activeSubcategory === 'all' ? 'default' : 'outline'} 
                            size="sm" 
                            onClick={() => setActiveSubcategory('all')}
                            className="rounded-full text-[10px] font-black uppercase h-8 px-4"
                          >
                            Tutte le sottocategorie
                          </Button>
                          {catalogCategories.find(c => c.name === activeCategory)?.subcategories.map((sub, idx) => (
                            <Button 
                              key={idx} 
                              variant={activeSubcategory === sub ? 'default' : 'outline'} 
                              size="sm" 
                              onClick={() => setActiveSubcategory(sub)}
                              className="rounded-full text-[10px] font-black uppercase h-8 px-4"
                            >
                              {sub}
                            </Button>
                          ))}
                        </div>
                      )}

                      <ScrollArea className="flex-1 -mx-2 px-2">
                        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 pb-4">
                          {catalogServices.filter(s => {
                            const matchesCat = activeCategory === 'all' || s.category === activeCategory;
                            const matchesSub = activeSubcategory === 'all' || s.subcategory === activeSubcategory;
                            const matchesSearch = s.name.toLowerCase().includes(searchService.toLowerCase());
                            return matchesCat && matchesSub && matchesSearch;
                          }).map(s => (
                            <div 
                              key={s.id} 
                              className={cn(
                                "p-5 rounded-[2rem] border-2 cursor-pointer transition-all flex flex-col justify-between group",
                                selectedServiceIds.includes(s.id) ? "border-primary bg-primary/5 shadow-xl scale-[1.02]" : "bg-white border-transparent shadow-sm hover:border-slate-200"
                              )}
                              onClick={() => toggleService(s.id)}
                            >
                              <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                  <Badge variant="outline" className="text-[8px] uppercase font-black tracking-widest">{s.type}</Badge>
                                  {selectedServiceIds.includes(s.id) && <div className="bg-primary text-white p-1 rounded-full"><Check className="h-3.5 w-3.5" /></div>}
                                </div>
                                <p className="font-black text-sm text-slate-800 leading-tight min-h-[40px]">{s.name}</p>
                                <div className="flex flex-wrap gap-1">
                                  {s.subcategory && <Badge variant="outline" className="text-[7px] h-3.5 px-1.5 border-slate-200 text-slate-400 font-black uppercase">{s.subcategory}</Badge>}
                                </div>
                              </div>
                              <div className="mt-4 flex items-center justify-between pt-4 border-t border-slate-100">
                                <span className="text-[10px] font-black uppercase text-slate-400">Prezzo Listino</span>
                                <span className="font-black text-primary text-lg">€{s.price.toLocaleString('it-IT')}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-8 animate-in fade-in duration-500">
                  <div className="flex items-center justify-between border-b pb-4">
                    <div><h3 className="text-xl font-black tracking-tight text-slate-800">Dettaglio Servizi e Corsisti</h3><p className="text-xs text-muted-foreground font-medium">Configura ogni prestazione e inserisci i nominativi per la formazione.</p></div>
                    <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-4 h-8 rounded-full font-bold">CONFIGURAZIONE ATTIVA</Badge>
                  </div>
                  <div className="grid gap-6">
                    {selectedServiceIds.map((id) => {
                      const service = catalogServices.find(s => s.id === id);
                      const config = serviceConfigs[id];
                      const isTraining = service?.type === 'formazione';
                      return (
                        <Card key={id} className="overflow-hidden border-none shadow-lg bg-white rounded-3xl">
                          <CardHeader className="bg-slate-50/50 pb-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div className="p-3 bg-white rounded-2xl shadow-sm text-primary">{isTraining ? <GraduationCap className="h-6 w-6" /> : <ShieldCheck className="h-6 w-6" />}</div>
                                <div>
                                  <CardTitle className="text-lg font-black text-slate-800">{service?.name}</CardTitle>
                                  <div className="flex gap-2 mt-0.5">
                                    <span className="text-[9px] font-bold uppercase tracking-widest text-primary">{service?.category}</span>
                                    {service?.subcategory && <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">• {service.subcategory}</span>}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-6">
                                <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Prezzo Un. (€)</Label><Input type="number" className="h-9 w-24 rounded-xl text-xs font-bold" value={config?.price || 0} onChange={e => setServiceConfigs({...serviceConfigs, [id]: {...config, price: parseFloat(e.target.value)}})} /></div>
                                <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Qtà</Label><Input type="number" className="h-9 w-16 rounded-xl text-xs font-bold" value={config?.qty || 1} onChange={e => setServiceConfigs({...serviceConfigs, [id]: {...config, qty: parseInt(e.target.value)}})} disabled={isTraining} /></div>
                              </div>
                            </div>
                          </CardHeader>
                          {isTraining && config && (
                            <CardContent className="p-8 border-t border-slate-100 bg-primary/[0.01]">
                              <div className="flex items-center justify-between mb-6">
                                <Label className="text-sm font-black uppercase text-primary flex items-center gap-2 tracking-tighter"><Users className="h-4 w-4" /> Gestione Corsisti ({config.trainees.length})</Label>
                                <div className="flex gap-2">
                                  <Button variant="outline" size="sm" className="h-9 rounded-xl font-bold gap-2 text-[10px] uppercase border-primary/20 text-primary" onClick={() => { setActiveServiceForTrainee(id); traineeFileInputRef.current?.click(); }}><Scan className="h-3.5 w-3.5" /> AI Scan</Button>
                                  <Button variant="outline" size="sm" className="h-9 rounded-xl font-bold gap-2 text-[10px] uppercase border-primary/20 text-primary" onClick={() => { setActiveServiceForTrainee(id); setIsImportTraineeOpen(true); }}><Copy className="h-3.5 w-3.5" /> Importa</Button>
                                  <Button size="sm" className="h-9 rounded-xl font-bold gap-2 text-[10px] uppercase" onClick={() => { setActiveServiceForTrainee(id); setIsAddTraineeOpen(true); }}><Plus className="h-3.5 w-3.5" /> Aggiungi</Button>
                                </div>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {config.trainees.map((t, idx) => (
                                  <div key={idx} className="group relative p-4 bg-white border border-slate-100 rounded-2xl shadow-sm hover:ring-2 ring-primary/10 transition-all">
                                    <div className="flex items-center justify-between mb-2">
                                      <p className="font-black text-sm text-slate-800">{t.name}</p>
                                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <Button variant="ghost" size="icon" className="h-7 w-7 text-primary" onClick={() => { setEditingTrainee(t); setIsEditTraineeOpen(true); }}><Edit2 className="h-3.5 w-3.5" /></Button>
                                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => { const next = config.trainees.filter((_, i) => i !== idx); setServiceConfigs({...serviceConfigs, [id]: {...config, trainees: next, qty: next.length}}); }}><Trash2 className="h-3.5 w-3.5" /></Button>
                                      </div>
                                    </div>
                                    <div className="space-y-1 text-[10px] text-muted-foreground font-medium">
                                      <p className="flex items-center gap-1.5"><Calendar className="h-2.5 w-2.5" /> {formatDateSafe(t.birthDate)} - {t.birthPlace}</p>
                                      {t.email && <p className="flex items-center gap-1.5"><Mail className="h-2.5 w-2.5" /> {t.email}</p>}
                                      {t.phone && <p className="flex items-center gap-1.5"><Phone className="h-2.5 w-2.5" /> {t.phone}</p>}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </CardContent>
                          )}
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-10 animate-in fade-in duration-500">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="space-y-6">
                      <h3 className="text-xl font-black tracking-tight text-slate-800">Adeguamento Commerciale</h3>
                      <div className="bg-white p-8 rounded-[2.5rem] shadow-xl space-y-8">
                        <RadioGroup value={adjustmentType} onValueChange={(v:any)=>setAdjustmentType(v)} className="flex gap-4">
                          <div className={cn("flex-1 p-4 rounded-2xl border-2 flex items-center justify-center gap-2 cursor-pointer", adjustmentType === 'discount' ? "border-primary bg-primary/5 text-primary" : "border-slate-100")} onClick={()=>setAdjustmentType('discount')}><TrendingDown className="h-4 w-4" /> Sconto</div>
                          <div className={cn("flex-1 p-4 rounded-2xl border-2 flex items-center justify-center gap-2 cursor-pointer", adjustmentType === 'surcharge' ? "border-primary bg-primary/5 text-primary" : "border-slate-100")} onClick={()=>setAdjustmentType('surcharge')}><TrendingUp className="h-4 w-4" /> Maggiorazione</div>
                        </RadioGroup>
                        <div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400">Percentuale Adeguamento (%)</Label><Input type="number" className="h-14 rounded-2xl text-2xl font-black text-center" value={adjustmentAmount} onChange={e=>setAdjustmentAmount(parseFloat(e.target.value))} /></div>
                      </div>
                    </div>
                    <div className="space-y-6">
                      <h3 className="text-xl font-black tracking-tight text-slate-800">Revisione ed Allegati</h3>
                      <div className="bg-white p-8 rounded-[2.5rem] shadow-xl space-y-6">
                        <div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400">Note Interne per l'Ufficio</Label><Textarea value={officeNotes} onChange={e=>setOfficeNotes(e.target.value)} placeholder="Indica qui eventuali istruzioni specifiche per la gestione della pratica..." className="min-h-[120px] rounded-2xl" /></div>
                        <div className="space-y-4">
                          <Label className="text-[10px] font-black uppercase text-slate-400">Documenti Correlati</Label>
                          <div className="border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center gap-2 bg-slate-50 cursor-pointer hover:bg-slate-100 transition-colors" onClick={()=>wizardFileInputRef.current?.click()}>
                            <Upload className="h-6 w-6 text-slate-300" /><p className="text-[10px] font-black uppercase text-slate-400">Carica PDF o Immagini</p>
                            <input type="file" multiple className="hidden" ref={wizardFileInputRef} onChange={handleWizardFileChange} />
                          </div>
                          <div className="grid gap-2">
                            {attachments.map((f, i) => (
                              <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border group"><div className="flex items-center gap-2"><FileText className="h-4 w-4 text-primary" /><span className="text-xs font-bold truncate max-w-[150px]">{f.name}</span></div><Button variant="ghost" size="icon" className="h-7 w-7 text-destructive opacity-0 group-hover:opacity-100" onClick={()=>removeWizardFile(i)}><X className="h-4 w-4" /></Button></div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-10 animate-in fade-in duration-500">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="space-y-8">
                      <h3 className="text-xl font-black tracking-tight text-slate-800">Modalità di Pagamento</h3>
                      <div className="grid gap-4">
                        <div className={cn("p-6 rounded-3xl border-2 cursor-pointer transition-all bg-white", paymentMethod === 'contanti' ? "border-primary bg-primary/5" : "border-transparent shadow-sm")} onClick={()=>setPaymentMethod('contanti')}>
                          <div className="flex items-center gap-4"><div className={cn("p-3 rounded-2xl shadow-sm", paymentMethod === 'contanti' ? "bg-primary text-white" : "bg-slate-50 text-slate-400")}><Wallet className="h-6 w-6" /></div><div><p className="font-black text-slate-800">Contanti</p><p className="text-xs text-muted-foreground font-medium">Pagamento in contanti alla stipula</p></div></div>
                        </div>
                        <div className={cn("p-6 rounded-3xl border-2 cursor-pointer transition-all bg-white", paymentMethod === 'assegno' ? "border-primary bg-primary/5" : "border-transparent shadow-sm")} onClick={()=>setPaymentMethod('assegno')}>
                          <div className="flex items-center gap-4"><div className={cn("p-3 rounded-2xl shadow-sm", paymentMethod === 'assegno' ? "bg-primary text-white" : "bg-slate-50 text-slate-400")}><Coins className="h-6 w-6" /></div><div><p className="font-black text-slate-800">Assegno</p><p className="text-xs text-muted-foreground font-medium">Assegno bancario o circolare</p></div></div>
                        </div>
                        <div className={cn("p-6 rounded-3xl border-2 cursor-pointer transition-all bg-white", paymentMethod === 'bonifico' ? "border-primary bg-primary/5" : "border-transparent shadow-sm")} onClick={()=>setPaymentMethod('bonifico')}>
                          <div className="flex items-center gap-4"><div className={cn("p-3 rounded-2xl shadow-sm", paymentMethod === 'bonifico' ? "bg-primary text-white" : "bg-slate-50 text-slate-400")}><Banknote className="h-6 w-6" /></div><div><p className="font-black text-slate-800">Bonifico Bancario</p><p className="text-xs text-muted-foreground font-medium">Saldo tramite coordinate aziendali</p></div></div>
                        </div>
                        <div className={cn("p-6 rounded-3xl border-2 cursor-pointer transition-all bg-white", paymentMethod === 'digital' ? "border-primary bg-primary/5" : "border-transparent shadow-sm")} onClick={()=>setPaymentMethod('digital')}>
                          <div className="flex items-center gap-4"><div className={cn("p-3 rounded-2xl shadow-sm", paymentMethod === 'digital' ? "bg-primary text-white" : "bg-slate-50 text-slate-400")}><CreditCard className="h-6 w-6" /></div><div><p className="font-black text-slate-800">Pagamento Digitale (Stripe)</p><p className="text-xs text-muted-foreground font-medium">Link di pagamento via mail/SMS</p></div></div>
                        </div>
                      </div>
                      
                      <div className="bg-white p-8 rounded-[2.5rem] shadow-xl space-y-6">
                        <div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400">Acconto Versato alla Firma (€)</Label><Input type="number" className="h-12 rounded-xl text-xl font-black" value={initialPayment} onChange={e=>setInitialPayment(parseFloat(e.target.value))} /></div>
                        
                        {paymentMethod === 'bonifico' && (
                          <div className="p-4 bg-blue-50 border border-blue-100 rounded-2xl animate-in fade-in">
                            <p className="text-[10px] font-black uppercase text-blue-600 mb-1 flex items-center gap-2">
                              <Info className="h-3 w-3" /> Coordinate Bancarie Chemichal S.p.A.
                            </p>
                            <p className="text-xs font-bold text-slate-700">IBAN: <span className="font-mono text-primary font-black">IT26T0542441990000000155732</span></p>
                          </div>
                        )}

                        {initialPayment > 0 && (
                          <div className="space-y-4 pt-4 border-t animate-in fade-in">
                            <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Giustificativo di Pagamento</Label><Input placeholder="es. Numero assegno, CRO bonifico..." className="h-10 text-sm" value={paymentProofNote} onChange={e=>setPaymentProofNote(e.target.value)} /></div>
                            <div className="border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center gap-2 bg-slate-50 cursor-pointer" onClick={()=>paymentProofInputRef.current?.click()}>
                              {paymentProofFile ? <div className="flex items-center gap-2 text-green-600 font-bold text-xs"><CheckCircle2 className="h-4 w-4" /> {paymentProofFile.name}</div> : <><Upload className="h-5 w-5 text-slate-300" /><p className="text-[10px] font-black uppercase text-slate-400">Allega Prova Pagamento</p></>}
                              <input type="file" className="hidden" ref={paymentProofInputRef} onChange={handleProofFileChange} />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-8">
                      <h3 className="text-xl font-black tracking-tight text-slate-800">Riepilogo Saldo</h3>
                      <Card className="border-none shadow-2xl bg-primary text-white rounded-[2.5rem] overflow-hidden">
                        <CardHeader className="bg-white/10 pb-4"><CardTitle className="text-xs font-black uppercase tracking-widest opacity-80">Piano di Rientro</CardTitle></CardHeader>
                        <CardContent className="pt-8 space-y-6">
                          <div className="flex justify-between items-center"><span className="text-xs font-bold uppercase opacity-70">Totale Contratto</span><span className="text-xl font-black">€{wizardFinancials.total.toLocaleString('it-IT')}</span></div>
                          <div className="flex justify-between items-center"><span className="text-xs font-bold uppercase opacity-70">Acconto Inserito</span><span className="text-xl font-black">- €{initialPayment.toLocaleString('it-IT')}</span></div>
                          <Separator className="my-4 bg-white/20" />
                          <div className="flex justify-between items-end"><span className="text-sm font-black uppercase tracking-tighter">Totale da Saldare</span><span className="text-4xl font-black">€{(wizardFinancials.total - initialPayment).toLocaleString('it-IT')}</span></div>
                        </CardContent>
                      </Card>

                      <div className="flex items-center space-x-3 p-6 bg-white rounded-3xl shadow-sm">
                        <Checkbox id="installment" checked={isInstallmentPlan} onCheckedChange={(v:any)=>setIsInstallmentPlan(v)} /><Label htmlFor="installment" className="text-sm font-black uppercase text-slate-700 cursor-pointer">Attiva Piano Rateale per il residuo</Label>
                      </div>
                      
                      {isInstallmentPlan && (
                        <div className="bg-white p-8 rounded-[2.5rem] shadow-xl animate-in zoom-in-95 duration-300 space-y-6">
                          <div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400">Numero di Rate</Label><Input type="number" className="h-12 rounded-xl text-xl font-black" value={numInstallments} onChange={e=>setNumInstallments(parseInt(e.target.value))} min={1} max={12} /></div>
                          <div className="space-y-3">
                            <Label className="text-[10px] font-black uppercase text-slate-400">Prospetto Rate</Label>
                            <div className="space-y-2">
                              {installments.map((inst, i) => (
                                <div key={i} className="flex justify-between p-3 bg-slate-50 rounded-xl border text-xs font-bold"><span>Rata #{i+1} - {formatDateSafe(inst.date)}</span><span className="text-primary">€{inst.amount.toLocaleString('it-IT')}</span></div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {step === 6 && (
                <div className="space-y-8 animate-in fade-in duration-500">
                  <div className="max-w-2xl mx-auto text-center space-y-4">
                    <div className="inline-flex p-4 bg-green-100 text-green-600 rounded-3xl mb-4"><FileCheck className="h-12 w-12" /></div>
                    <h3 className="text-3xl font-black tracking-tighter text-slate-800">
                      {editingContractId ? "Modifica Pronta" : "Pronto per l'invio"}
                    </h3>
                    <p className="text-slate-500 font-medium leading-relaxed">
                      {editingContractId 
                        ? "Le modifiche verranno salvate e il protocollo esistente verrà aggiornato. Non è necessaria una nuova firma digitale se non richiesto."
                        : "Cliccando sul tasto sottostante il contratto verrà protocollato e le lavorazioni inserite nel piano operativo aziendale. Procedi con la firma digitale per confermare."}
                    </p>
                  </div>

                  {!editingContractId && (
                    <div className="max-w-xl mx-auto bg-white p-10 rounded-[3rem] shadow-2xl space-y-10 border-none">
                      <div className="flex items-center justify-between">
                        <Label className="text-lg font-black tracking-tight flex items-center gap-3"><PenTool className="h-6 w-6 text-primary" /> Firma del Committente</Label>
                        <Tabs value={signatureMethod} onValueChange={setSignatureMethod} className="w-auto">
                          <TabsList className="bg-slate-100 p-1 rounded-xl h-10">
                            <TabsTrigger value="grafica" className="text-[10px] font-black uppercase tracking-widest px-4 rounded-lg">Grafica</TabsTrigger>
                            <TabsTrigger value="otp" className="text-[10px] font-black uppercase tracking-widest px-4 rounded-lg">WhatsApp</TabsTrigger>
                            <TabsTrigger value="email_otp" className="text-[10px] font-black uppercase tracking-widest px-4 rounded-lg">Email</TabsTrigger>
                          </TabsList>
                        </Tabs>
                      </div>

                      {signatureMethod === 'grafica' && (
                        <div className="space-y-6 flex flex-col items-center">
                          <div className="relative bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem] shadow-inner w-full overflow-hidden">
                            <canvas ref={canvasRef} width={500} height={250} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={()=>setIsDrawing(false)} onMouseLeave={()=>setIsDrawing(false)} onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={()=>setIsDrawing(false)} className="w-full cursor-crosshair touch-none" />
                            {!hasSignature && <div className="absolute inset-0 flex flex-col items-center justify-center opacity-20 pointer-events-none gap-2"><PenTool className="h-12 w-12" /><p className="text-xs font-black uppercase tracking-widest">Firma qui</p></div>}
                          </div>
                          <button onClick={clearSignature} className="text-destructive font-black uppercase text-[10px] flex items-center gap-2"><Trash2 className="h-3 w-3" /> Cancella Firma</button>
                        </div>
                      )}

                      {signatureMethod === 'otp' && (
                        <div className="space-y-8 animate-in fade-in">
                          <div className="p-6 bg-blue-50 border border-blue-100 rounded-3xl text-center space-y-4">
                            <div className="bg-white p-3 rounded-2xl shadow-sm w-fit mx-auto text-blue-600"><Smartphone className="h-8 w-8" /></div>
                            <p className="text-xs font-bold text-slate-600 leading-relaxed">Verrà inviato un codice OTP a 6 cifre sul numero WhatsApp del cliente registrato in anagrafica.</p>
                          </div>
                          {!isOtpSent ? (
                            <Button className="w-full h-14 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-2xl shadow-lg shadow-blue-100 text-lg" onClick={handleSendOtpViaWhatsApp}><Send className="h-5 w-5 mr-3" /> Invia Codice WhatsApp</Button>
                          ) : (
                            <div className="space-y-4 animate-in zoom-in-95 duration-300">
                              <div className="space-y-2 text-center"><Label className="text-[10px] uppercase font-black text-muted-foreground">Codice ricevuto dal Cliente</Label><Input placeholder="123456" className="h-16 text-center text-3xl font-black tracking-[0.5em] border-none bg-slate-50 shadow-inner rounded-2xl" value={enteredOtpCode} onChange={e=>setEnteredOtpCode(e.target.value)} maxLength={6} /></div>
                              {enteredOtpCode === randomOtpCode ? <div className="flex items-center justify-center gap-2 text-green-600 font-bold animate-in fade-in"><CheckCircle2 className="h-5 w-5" /> Codice Validato</div> : enteredOtpCode.length === 6 && <div className="text-center text-destructive text-[10px] font-black uppercase tracking-widest">Codice non corretto</div>}
                            </div>
                          )}
                        </div>
                      )}

                      {signatureMethod === 'email_otp' && (
                        <div className="space-y-8 animate-in fade-in">
                          <div className="p-6 bg-slate-50 border border-slate-200 rounded-3xl text-center space-y-4">
                            <div className="bg-white p-3 rounded-2xl shadow-sm w-fit mx-auto text-primary"><Mail className="h-8 w-8" /></div>
                            <p className="text-xs font-bold text-slate-600 leading-relaxed">Il sistema genererà un codice e aprirà la tua app mail per inviarlo all'indirizzo del cliente.</p>
                          </div>
                          {!isEmailOtpSent ? (
                            <Button className="w-full h-14 bg-primary hover:bg-primary/90 text-white font-black rounded-2xl shadow-lg text-lg" onClick={handleSendOtpViaEmail}><Send className="h-5 w-5 mr-3" /> Genera e Invia via Email</Button>
                          ) : (
                            <div className="space-y-4 animate-in zoom-in-95 duration-300">
                              <div className="space-y-2 text-center"><Label className="text-[10px] uppercase font-black text-muted-foreground">Codice ricevuto via Email</Label><Input placeholder="123456" className="h-16 text-center text-3xl font-black tracking-[0.5em] border-none bg-slate-50 shadow-inner rounded-2xl" value={enteredEmailOtpCode} onChange={e=>setEnteredEmailOtpCode(e.target.value)} maxLength={6} /></div>
                              {enteredEmailOtpCode === randomEmailOtpCode ? <div className="flex items-center justify-center gap-2 text-green-600 font-bold animate-in fade-in"><CheckCircle2 className="h-5 w-5" /> Codice Validato</div> : enteredEmailOtpCode.length === 6 && <div className="text-center text-destructive text-[10px] font-black uppercase tracking-widest">Codice non corretto</div>}
                            </div>
                          )}
                        </div>
                      )}

                      <Alert className="bg-slate-50 border-none rounded-2xl"><AlertCircle className="h-4 w-4 text-slate-400" /><AlertDescription className="text-[10px] font-bold text-slate-500 leading-relaxed">Con la firma del presente documento, il cliente accetta le condizioni generali di fornitura dei servizi Chemichal S.p.A. e autorizza il trattamento dei dati personali ai sensi del GDPR 2016/679.</AlertDescription></Alert>
                    </div>
                  )}
                </div>
              )}
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => step > 1 ? setStep(step - 1) : setIsNewJobOpen(false)}>Annulla</Button>
              <div className="flex gap-3">
                {step < 6 ? (
                  <Button className="font-black px-10 rounded-2xl h-12 shadow-lg shadow-primary/20 gap-2" onClick={() => { if(step === 1 && !selectedClientId) return; setStep(step + 1); }}>Prosegui <ChevronRight className="h-4 w-4" /></Button>
                ) : (
                  <Button onClick={handleCreateJob} disabled={!editingContractId && ((signatureMethod === 'grafica' && !hasSignature) || (signatureMethod === 'otp' && enteredOtpCode !== randomOtpCode) || (signatureMethod === 'email_otp' && enteredEmailOtpCode !== randomEmailOtpCode))} className="bg-primary hover:bg-primary/90 text-white font-black px-12 rounded-2xl shadow-xl shadow-primary/20 h-14 text-lg">
                    {editingContractId ? "Salva Modifiche" : "Invia Contratto"} <Send className="h-5 w-5 ml-2" />
                  </Button>
                )}
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Nuova Anagrafica Cliente (Richiamata dal Wizard) */}
        <Dialog open={isClientModalOpen} onOpenChange={setIsClientModalOpen}>
          <DialogContent className="sm:max-w-[800px] max-h-[90vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b">
              <DialogTitle className="flex items-center gap-2 text-2xl">
                <Building2 className="h-6 w-6 text-primary" /> Nuova Anagrafica Cliente
              </DialogTitle>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-6">
              <ClientForm formData={modalClientData} setFormData={setModalClientData} />
            </div>
            <DialogFooter className="p-6 border-t bg-muted/20">
              <Button variant="ghost" onClick={() => setIsClientModalOpen(false)}>Annulla</Button>
              <Button className="px-8 font-bold" onClick={handleSaveModalClient}>Salva e Seleziona</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Trainee Modals (Add, Edit, Import) */}
        <Dialog open={isAddTraineeOpen} onOpenChange={setIsAddTraineeOpen}>
          <DialogContent className="sm:max-w-[550px] rounded-3xl">
            <DialogHeader><DialogTitle className="flex items-center gap-3 text-2xl font-black"><UserPlus className="h-7 w-7 text-primary" /> Anagrafica Corsista</DialogTitle></DialogHeader>
            <div className="grid gap-6 py-6">
              <div className="space-y-2"><Label className="text-[10px] uppercase font-black ml-1">Nominativo Completo</Label><Input value={newTrainee.name} onChange={e => setNewTrainee({...newTrainee, name: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label className="text-[10px] uppercase font-black ml-1">Luogo Nascita</Label><Input value={newTrainee.birthPlace} onChange={e => setNewTrainee({...newTrainee, birthPlace: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                <div className="space-y-2"><Label className="text-[10px] uppercase font-black ml-1">Data Nascita</Label><Input type="date" value={newTrainee.birthDate} onChange={e => setNewTrainee({...newTrainee, birthDate: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
              </div>
              <div className="space-y-2"><Label className="text-[10px] uppercase font-black ml-1">Mansione Aziendale</Label><Input value={newTrainee.jobRole} onChange={e => setNewTrainee({...newTrainee, jobRole: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label className="text-[10px] uppercase font-black ml-1">Email</Label><Input type="email" value={newTrainee.email} onChange={e => setNewTrainee({...newTrainee, email: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                <div className="space-y-2"><Label className="text-[10px] uppercase font-black ml-1">Cellulare</Label><Input value={newTrainee.phone} onChange={e => setNewTrainee({...newTrainee, phone: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
              </div>
            </div>
            <DialogFooter><Button onClick={handleAddTrainee} className="font-black px-10 rounded-xl h-12">Salva Corsista</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Modifica Corsista */}
        <Dialog open={isEditTraineeOpen} onOpenChange={setIsEditTraineeOpen}>
          <DialogContent className="sm:max-w-[550px] rounded-3xl">
            <DialogHeader><DialogTitle className="flex items-center gap-3 text-2xl font-black"><Edit2 className="h-7 w-7 text-primary" /> Modifica Anagrafica</DialogTitle></DialogHeader>
            {editingTrainee && (
              <div className="grid gap-6 py-6">
                <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Nominativo</Label><Input value={editingTrainee.name} onChange={e => setEditingTrainee({...editingTrainee, name: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Luogo Nascita</Label><Input value={editingTrainee.birthPlace} onChange={e => setEditingTrainee({...editingTrainee, birthPlace: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                  <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Data Nascita</Label><Input type="date" value={editingTrainee.birthDate} onChange={e => setEditingTrainee({...editingTrainee, birthDate: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                </div>
                <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Mansione Aziendale</Label><Input value={editingTrainee.jobRole} onChange={e => setEditingTrainee({...editingTrainee, jobRole: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Email</Label><Input type="email" value={editingTrainee.email || ""} onChange={e => setEditingTrainee({...editingTrainee, email: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                  <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Cellulare</Label><Input type="email" value={editingTrainee.phone || ""} onChange={e => setEditingTrainee({...editingTrainee, phone: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                </div>
              </div>
            )}
            <DialogFooter><Button onClick={handleSaveEditTrainee} className="font-black px-10 rounded-xl h-12">Salva Modifiche</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Importa Corsisti */}
        <Dialog open={isImportTraineeOpen} onOpenChange={setIsImportTraineeOpen}>
          <DialogContent className="sm:max-w-[600px] rounded-3xl">
            <DialogHeader><DialogTitle className="text-2xl font-black">Importa dai già inseriti</DialogTitle></DialogHeader>
            <ScrollArea className="h-[300px] p-4 border rounded-2xl bg-slate-50">
              <div className="grid gap-3">
                {traineePool.map(t => (
                  <div key={t.id} className={cn("p-4 border-2 rounded-2xl cursor-pointer transition-all flex items-center justify-between", selectedImportIds.includes(t.id!) ? "bg-primary/5 border-primary" : "bg-white border-slate-100")} onClick={() => setSelectedImportIds(prev => prev.includes(t.id!) ? prev.filter(id => id !== t.id) : [...prev, t.id!])}>
                    <div><p className="font-black text-slate-800">{t.name}</p><p className="text-[10px] text-muted-foreground uppercase font-bold">{t.birthPlace} • {formatDateSafe(t.birthDate)}</p></div>
                    {selectedImportIds.includes(t.id!) && <CheckCircle2 className="h-5 w-5 text-primary" />}
                  </div>
                ))}
              </div>
            </ScrollArea>
            <DialogFooter><Button onClick={handleImportFromPool} className="font-black px-10 h-12 rounded-xl" disabled={selectedImportIds.length === 0}>Importa Selezionati</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*" onChange={handleExtractTrainees} />

        {/* Modal Dettaglio Contratto Unificato */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div>
                  <div>
                    <div className="flex items-center gap-3">
                      <DialogTitle className="text-2xl font-black tracking-tight">Protocollo {viewingContract?.id}</DialogTitle>
                      {canEditContract && viewingContract && (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-8 rounded-lg font-black text-[9px] uppercase border-primary/20 text-primary hover:bg-primary/5 gap-1.5 px-3"
                          onClick={() => handleOpenEditWizard(viewingContract)}
                        >
                          <Edit2 className="h-3 w-3" /> Modifica Contratto
                        </Button>
                      )}
                    </div>
                    <DialogDescription className="font-bold text-xs uppercase text-sidebar-foreground tracking-wide flex items-center gap-1.5 mt-1">
                      <Building2 className="h-3 w-3" />
                      {allClients.find(c => c.id === viewingContract?.clientId)?.name}
                    </DialogDescription>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Button variant="outline" size="sm" className="gap-2 font-black text-[10px] uppercase rounded-xl h-10 px-5 shadow-sm bg-white" onClick={handleDownloadPdf} disabled={isExporting}>
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Scarica PDF
                  </Button>
                </div>
              </div>
            </DialogHeader>
            {viewingContract && (
              <Tabs defaultValue="anteprima" className="flex-1 flex flex-col overflow-hidden">
                <div className="px-8 bg-white border-b shadow-sm relative z-10">
                  <TabsList className="bg-transparent h-14 p-0 gap-8">
                    <TabsTrigger value="anteprima" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><Eye className="h-4 w-4" /> Documento</TabsTrigger>
                    
                    {viewingContract.items?.some(item => (item.trainees?.length || 0) > 0) && (
                      <TabsTrigger value="formazione" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2">
                        <GraduationCap className="h-4 w-4" /> Corsisti
                      </TabsTrigger>
                    )}

                    <TabsTrigger value="lavorazioni" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><ClipboardList className="h-4 w-4" /> Pianificazione</TabsTrigger>
                    <TabsTrigger value="pagamenti" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><Wallet className="h-4 w-4" /> Pagamenti</TabsTrigger>
                    <TabsTrigger value="allegati" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><Paperclip className="h-4 w-4" /> Note & Allegati</TabsTrigger>
                    <TabsTrigger value="chat" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><MessageSquare className="h-4 w-4" /> Chat</TabsTrigger>
                  </TabsList>
                </div>
                <div className="flex-1 overflow-hidden bg-slate-100/50">
                  <TabsContent value="anteprima" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-4xl mx-auto py-10">
                      <div className="bg-white shadow-xl mx-auto p-16 min-h-[1100px] border border-slate-200 max-w-[800px] text-slate-800 flex flex-col relative rounded-lg">
                        <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
                        <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
                          <div className="space-y-2">{logo && <img src={logo.imageUrl} alt="Logo" width="140" className="mb-4 object-contain" />}<h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2><p className="text-[10px] leading-relaxed text-slate-500 font-bold max-w-[250px]">Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />P.IVA 01787260767 - Numero Verde 800980404</p></div>
                          <div className="text-right space-y-1"><h1 className="text-4xl font-black tracking-tighter uppercase text-slate-900">Contratto</h1><p className="text-sm font-black text-primary">RIF: {viewingContract?.id}</p><p className="text-[10px] font-bold text-slate-400">Emesso il {viewingContract?.startDate}</p></div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-12 mb-12">
                          <div className="space-y-3">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Committente</h3>
                            <div className="space-y-0.5">
                              <p className="text-lg font-black text-slate-800">{allClients.find(c => c.id === viewingContract?.clientId)?.name}</p>
                              <p className="text-xs text-slate-500 font-medium">{allClients.find(c => c.id === viewingContract?.clientId)?.address}, {allClients.find(c => c.id === viewingContract?.clientId)?.city}</p>
                              <p className="text-[10px] font-mono text-muted-foreground uppercase">P.IVA: {allClients.find(c => c.id === viewingContract?.clientId)?.vatNumber}</p>
                            </div>
                          </div>
                          <div className="space-y-3 text-right">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Referente Chemichal</h3>
                            <p className="text-sm font-black text-slate-800">{users.find(u => u.id === viewingContract?.createdBy)?.name}</p>
                          </div>
                        </div>

                        <div className="border rounded-xl overflow-hidden mb-8">
                          <Table>
                            <TableHeader className="bg-slate-50">
                              <TableRow>
                                <TableHead className="text-[10px] font-black uppercase py-4 pl-6">Servizio</TableHead>
                                <TableHead className="text-[10px] font-black text-right uppercase">Prezzo Unit.</TableHead>
                                <TableHead className="text-[10px] font-black text-center uppercase">Qtà</TableHead>
                                <TableHead className="text-[10px] font-black text-right uppercase pr-6">Totale</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {viewingContract?.items?.map((item, idx) => {
                                const sDetail = catalogServices.find(s => s.id === item.serviceId);
                                return (
                                  <TableRow key={idx} className="border-b border-slate-100 last:border-0">
                                    <TableCell className="text-xs font-black py-5 pl-6">
                                      {item.name}
                                      <div className="flex gap-1 mt-1">
                                        {sDetail?.category && <Badge variant="outline" className="text-[7px] h-3 px-1.5 border-primary/20 text-primary font-black uppercase bg-primary/5">{sDetail.category}</Badge>}
                                        {sDetail?.subcategory && <Badge variant="outline" className="text-[7px] h-3 px-1.5 border-slate-200 text-slate-400 font-black uppercase">{sDetail.subcategory}</Badge>}
                                      </div>
                                      {item.description && <p className="text-[10px] font-medium text-slate-400 mt-1.5">{item.description}</p>}
                                    </TableCell>
                                    <TableCell className="text-xs text-right font-medium text-slate-600">€{item.price.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>
                                    <TableCell className="text-xs text-center font-bold">{item.qty}</TableCell>
                                    <TableCell className="text-xs text-right font-black pr-6">€{(item.price * item.qty).toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        </div>

                        {viewingContract?.paymentMethod === 'bonifico' && (
                          <div className="mb-12 p-6 bg-blue-50/50 border-2 border-dashed border-blue-100 rounded-2xl">
                            <p className="text-[10px] font-black uppercase text-blue-600 mb-2 flex items-center gap-2">
                              <Banknote className="h-3 w-3" /> Coordinate per il pagamento (Bonifico Bancario)
                            </p>
                            <p className="text-xs font-bold text-slate-700">Intestatario: <span className="font-black">Chemichal S.p.A.</span></p>
                            <p className="text-sm font-mono font-black text-primary mt-1">IBAN: IT26T0542441990000000155732</p>
                          </div>
                        )}

                        <div className="mt-auto space-y-3 bg-slate-50 p-8 rounded-2xl border-2 border-dashed">
                          <div className="flex justify-between items-center text-xs font-bold text-slate-500"><span className="uppercase tracking-widest">Subtotale Imponibile</span><span>€{contractFinancials.subtotal.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>
                          <div className="flex justify-between items-center text-xs font-bold text-slate-500"><span className="uppercase tracking-widest">IVA 22%</span><span>€{contractFinancials.tax.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>
                          {viewingContract?.discount > 0 && <div className="flex justify-between items-center text-xs font-black text-red-600"><span className="uppercase tracking-widest">Sconto Commerciale</span><span>- €{viewingContract.discount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>}
                          <Separator className="my-4 bg-slate-200" />
                          <div className="flex justify-between items-center"><span className="text-lg font-black uppercase tracking-tighter text-slate-900">Importo Totale</span><span className="text-3xl font-black text-primary tracking-tighter">€{contractFinancials.total.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>
                        </div>

                        <div className="mt-16 pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200">
                          <div className="flex-1">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12">Firma del Committente</p>
                            {viewingContract?.signature?.data && <img src={viewingContract.signature.data} alt="Firma" className="h-16 object-contain" />}
                            {viewingContract?.signature?.method === 'otp' && viewingContract.signature.otpDetails && (
                              <div className="text-[10px] font-black text-green-600 italic p-4 bg-green-50 rounded-2xl border border-green-100 space-y-1">
                                <p className="flex items-center gap-2"><Smartphone className="h-4 w-4" /> Validato tramite OTP WhatsApp</p>
                                <p className="text-slate-500 font-bold opacity-70">Transazione: {format(parseISO(viewingContract.signature.otpDetails.timestamp), 'dd/MM/yyyy HH:mm')}</p>
                              </div>
                            )}
                            {viewingContract?.signature?.method === 'email_otp' && viewingContract.signature.otpDetails && (
                              <div className="text-[10px] font-black text-blue-600 italic p-4 bg-blue-50 rounded-2xl border border-blue-100 space-y-1">
                                <p className="flex items-center gap-2"><Mail className="h-4 w-4" /> Validato tramite OTP Email</p>
                                <p className="text-slate-500 font-bold opacity-70">Transazione: {format(parseISO(viewingContract.signature.otpDetails.timestamp), 'dd/MM/yyyy HH:mm')}</p>
                              </div>
                            )}
                          </div>
                          <div className="flex-1 text-right">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12">L'Incaricato Chemichal S.p.A.</p>
                            <p className="text-sm font-black text-slate-800">{users.find(u => u.id === viewingContract?.createdBy)?.name}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="formazione" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-5xl mx-auto space-y-8">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-3 bg-primary text-white rounded-2xl shadow-lg">
                            <GraduationCap className="h-8 w-8" />
                          </div>
                          <div>
                            <h3 className="text-2xl font-black tracking-tight text-slate-800">Anagrafiche Partecipanti</h3>
                            <p className="text-sm text-muted-foreground font-medium">Dettaglio dei corsisti registrati per i servizi di formazione.</p>
                          </div>
                        </div>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="gap-2 font-black text-[10px] uppercase rounded-xl h-10 px-5 shadow-sm bg-white" 
                          onClick={handleDownloadTraineesPdf} 
                          disabled={isExportingTrainees}
                        >
                          {isExportingTrainees ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Scarica Elenco
                        </Button>
                      </div>

                      <div className="grid gap-8">
                        {viewingContract.items?.filter(item => (item.trainees?.length || 0) > 0).map((item, sIdx) => {
                          const sDetail = catalogServices.find(s => s.id === item.serviceId);
                          return (
                            <div key={sIdx} className="space-y-4">
                              <div className="flex items-center justify-between border-b pb-2">
                                <div className="flex flex-col">
                                  <h4 className="font-black text-primary uppercase tracking-widest text-sm flex items-center gap-2">
                                    <ShieldCheck className="h-4 w-4" /> {item.name}
                                  </h4>
                                  <div className="flex gap-2 mt-1">
                                    {sDetail?.category && <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Area: {sDetail.category}</span>}
                                    {sDetail?.subcategory && <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">• {sDetail.subcategory}</span>}
                                  </div>
                                </div>
                                <Badge variant="outline" className="font-bold">{item.trainees?.length} Iscritti</Badge>
                              </div>
                              
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {item.trainees?.map((t, tIdx) => (
                                  <Card key={tIdx} className="border-none shadow-sm hover:ring-2 ring-primary/10 transition-all bg-white overflow-hidden">
                                    <CardHeader className="bg-slate-50/50 border-b pb-3 pt-4 px-4">
                                      <div className="flex items-center justify-between">
                                        <div className="flex flex-col min-w-0">
                                          <CardTitle className="text-sm font-black text-slate-800 uppercase truncate pr-2">{t.name}</CardTitle>
                                          {t.jobRole && <span className="text-[10px] font-bold text-primary uppercase mt-0.5">{t.jobRole}</span>}
                                        </div>
                                        <Users className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                      </div>
                                    </CardHeader>
                                    <CardContent className="p-4 space-y-3">
                                      <div className="space-y-1.5">
                                        <p className="text-[10px] font-black text-muted-foreground uppercase flex items-center gap-1.5">
                                          <Calendar className="h-3 w-3" /> Nascita
                                        </p>
                                        <p className="text-xs font-bold text-slate-700">
                                          {formatDateSafe(t.birthDate)} a {t.birthPlace || 'N/D'}
                                        </p>
                                      </div>
                                      <Separator className="bg-slate-100" />
                                      <div className="grid grid-cols-1 gap-2">
                                        {t.email ? (
                                          <div className="flex items-center gap-2 text-[10px] font-medium text-slate-600 truncate">
                                            <Mail className="h-3 w-3 text-primary shrink-0" /> {t.email}
                                          </div>
                                        ) : (
                                          <div className="flex items-center gap-2 text-[10px] font-medium text-muted-foreground italic">
                                            <Mail className="h-3 w-3 opacity-30 shrink-0" /> Email non presente
                                          </div>
                                        )}
                                        {t.phone ? (
                                          <div className="flex items-center gap-2 text-[10px] font-medium text-slate-600">
                                            <Phone className="h-3 w-3 text-primary shrink-0" /> {t.phone}
                                          </div>
                                        ) : (
                                          <div className="flex items-center gap-2 text-[10px] font-medium text-muted-foreground italic">
                                            <Phone className="h-3 w-3 opacity-30 shrink-0" /> Telefono non presente
                                          </div>
                                        )}
                                      </div>
                                    </CardContent>
                                  </Card>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="lavorazioni" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-5xl mx-auto space-y-8">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-xl font-black tracking-tight text-slate-800 uppercase tracking-widest">Pianificazione Operativa</h3>
                          <p className="text-xs text-muted-foreground font-medium">Assegna i servizi inclusi nel contratto al personale dell'ufficio.</p>
                        </div>
                        <div className="flex gap-2">
                          {isAdminOrOffice && (
                            <Button 
                              variant="outline" 
                              className="bg-primary/5 text-primary border-primary/20 px-4 h-10 rounded-xl font-bold gap-2"
                              onClick={() => {
                                setAssignDeadline(viewingContract.endDate);
                                setAssignNotes("");
                                setAssignUsers(viewingContract.globalAssignedToIds || []);
                                setAssignChecklist(viewingContract.globalChecklist || []);
                                setIsGlobalPlanningOpen(true);
                              }}
                            >
                              <LayoutGrid className="h-4 w-4" /> Pianificazione Globale
                            </Button>
                          )}
                          <Badge variant="secondary">{allJobs.filter(j => j.clientId === selectedClientId).length} Record</Badge>
                        </div>
                      </div>

                      <div className="grid gap-4">
                        {viewingContract.items?.map((item, idx) => {
                          const isAssigned = (item.assignedToIds || []).length > 0;
                          const hasTrainees = (item.trainees?.length || 0) > 0;
                          return (
                            <Card key={idx} className="overflow-hidden border-none shadow-sm hover:ring-2 ring-primary/10 transition-all">
                              <CardContent className="p-0">
                                <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                                  <div className="flex items-center gap-4">
                                    <div className={cn(
                                      "p-3 rounded-2xl shadow-sm",
                                      item.status === 'completed' ? "bg-green-100 text-green-600" : "bg-slate-100 text-slate-500"
                                    )}>
                                      {hasTrainees ? <GraduationCap className="h-6 w-6" /> : <ClipboardList className="h-6 w-6" />}
                                    </div>
                                    <div className="space-y-1">
                                      <p className="font-black text-slate-800 leading-tight">{item.name}</p>
                                      <div className="flex items-center gap-3">
                                        <Badge variant="outline" className="text-[9px] font-black uppercase bg-slate-50 text-slate-400 border-slate-200">QTÀ {item.qty}</Badge>
                                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground uppercase">
                                          <Clock className="h-3 w-3" /> Scadenza: {formatDateSafe(item.plannedDeadline || viewingContract.endDate)}
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
                                    <div className="flex -space-x-2">
                                      {isAssigned ? item.assignedToIds?.map(uid => {
                                        const user = users.find(u => u.id === uid);
                                        return (
                                          <div key={uid} className="h-8 w-8 rounded-full border-2 border-white bg-primary text-white text-[10px] font-black flex items-center justify-center shadow-sm" title={user?.name}>
                                            {user?.name?.[0].toUpperCase()}
                                          </div>
                                        );
                                      }) : (
                                        <div className="h-8 w-8 rounded-full border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400 text-[10px] font-black flex items-center justify-center shadow-sm">
                                          ?
                                        </div>
                                      )}
                                    </div>
                                    <div className="flex flex-col gap-1 min-w-[120px]">
                                      <Badge className={cn(
                                        "w-full justify-center uppercase text-[9px] font-black",
                                        item.status === 'completed' ? "bg-green-600" : 
                                        item.status === 'in_progress' ? "bg-blue-600" : 
                                        item.status === 'suspended' ? "bg-red-600" : "bg-slate-400"
                                      )}>
                                        {item.status || 'pending'}
                                      </Badge>
                                    </div>
                                    {isAdminOrOffice && (
                                      <Button 
                                        variant="outline" 
                                        size="sm" 
                                        className="font-black text-[10px] uppercase rounded-xl h-9 px-4 border-primary/20 text-primary"
                                        onClick={() => openAssignmentModal(idx)}
                                      >
                                        <UserCog className="h-3.5 w-3.5 mr-1.5" /> 
                                        {isAssigned ? "Modifica" : "Assegna"}
                                      </Button>
                                    )}
                                  </div>
                                </div>

                                {hasTrainees && (
                                  <div className="px-6 pb-6 pt-2 border-t border-slate-100 bg-slate-50/30">
                                    <div className="flex items-center gap-2 mb-3">
                                      <Users className="h-3 w-3 text-primary" />
                                      <span className="text-[10px] font-black uppercase text-primary tracking-widest">Partecipanti Registrati ({item.trainees?.length})</span>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                      {item.trainees?.map((t, tIdx) => (
                                        <div key={tIdx} className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm space-y-1">
                                          <p className="text-xs font-bold text-slate-700 uppercase truncate">{t.name}</p>
                                          <div className="flex flex-col gap-0.5 text-[9px] text-muted-foreground font-medium">
                                            <span className="flex items-center gap-1.5"><Calendar className="h-2.5 w-2.5" /> {formatDateSafe(t.birthDate)} - {t.birthPlace || 'N/D'}</span>
                                            {t.email && <span className="flex items-center gap-1.5 truncate"><Mail className="h-2.5 w-2.5" /> {t.email}</span>}
                                            {t.phone && <span className="flex items-center gap-1.5 truncate"><Phone className="h-2.5 w-2.5" /> {t.phone}</span>}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </CardContent>
                            </Card>
                          );
                        })}
                      </div>
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="pagamenti" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-5xl mx-auto space-y-10">
                      {/* Riepilogo Saldo */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <Card className="border-none shadow-sm bg-white overflow-hidden">
                          <CardHeader className="bg-slate-50/50 pb-2"><CardTitle className="text-[10px] font-black uppercase text-slate-500 tracking-widest flex items-center gap-2"><Euro className="h-3 w-3" /> Valore Contratto</CardTitle></CardHeader>
                          <CardContent className="pt-4">
                            <p className="text-3xl font-black text-slate-800 tracking-tighter">€{contractFinancials.total.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</p>
                            <div className="flex items-center gap-2 mt-2">
                              <Badge className="bg-blue-50 text-blue-700 font-black text-[8px] uppercase">{viewingContract.paymentStatus?.replace('_', ' ')}</Badge>
                              {viewingContract.invoiceInfo && (
                                <Badge variant="outline" className="border-primary/30 text-primary font-black text-[8px] uppercase bg-primary/5">
                                  FATTURATO: {viewingContract.invoiceInfo.number} del {formatDateSafe(viewingContract.invoiceInfo.date)}
                                </Badge>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                        <Card className="border-none shadow-sm bg-white overflow-hidden">
                          <CardHeader className="bg-green-50/50 pb-2"><CardTitle className="text-[10px] font-black uppercase text-green-600 tracking-widest flex items-center gap-2"><CheckCircle2 className="h-3 w-3" /> Somma Incassata</CardTitle></CardHeader>
                          <CardContent className="pt-4"><p className="text-3xl font-black text-green-600 tracking-tighter">€{contractFinancials.paid.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</p></CardContent>
                        </Card>
                        <Card className="border-none shadow-sm bg-white overflow-hidden">
                          <CardHeader className="bg-red-50/50 pb-2"><CardTitle className="text-[10px] font-black uppercase text-red-600 tracking-widest flex items-center gap-2"><Wallet className="h-3 w-3" /> Residuo a Saldo</CardTitle></CardHeader>
                          <CardContent className="pt-4"><p className="text-3xl font-black text-red-600 tracking-tighter">€{contractFinancials.remaining.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</p></CardContent>
                        </Card>
                      </div>

                      {/* Azioni Finanziarie */}
                      {isAdminOrOffice && (
                        <div className="flex gap-3">
                          <Button className="rounded-xl font-bold gap-2" onClick={() => setIsAddPaymentOpen(true)}>
                            <Plus className="h-4 w-4" /> Registra Incasso
                          </Button>
                          {!viewingContract.installments?.length && contractFinancials.remaining > 0 && (
                            <Button variant="outline" className="rounded-xl font-bold gap-2 border-primary/20 text-primary" onClick={() => setIsCreateInstallmentsOpen(true)}>
                              <Calculator className="h-4 w-4" /> Genera Piano Rateale
                            </Button>
                          )}
                          {contractFinancials.remaining <= 0 && !viewingContract.invoiceInfo && (
                            <Button variant="outline" className="rounded-xl font-bold gap-2 border-primary/20 text-primary" onClick={() => setIsInvoiceInfoModalOpen(true)}>
                              <FileCheck className="h-4 w-4" /> Associa Fattura
                            </Button>
                          )}
                        </div>
                      )}

                      {/* Storico Pagamenti Manuali */}
                      <div className="space-y-4">
                        <h3 className="text-sm font-black uppercase text-slate-500 tracking-widest flex items-center gap-2">
                          <History className="h-4 w-4" /> Storico Incassi Registrati
                        </h3>
                        <div className="border rounded-2xl overflow-hidden bg-white shadow-sm">
                          <Table>
                            <TableHeader className="bg-slate-50">
                              <TableRow>
                                <TableHead className="font-bold text-[10px] uppercase">Data</TableHead>
                                <TableHead className="font-bold text-[10px] uppercase">Metodo</TableHead>
                                <TableHead className="font-bold text-[10px] uppercase">Note</TableHead>
                                <TableHead className="text-right font-bold text-[10px] uppercase">Importo</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {(viewingContract.payments || []).map((p) => (
                                <TableRow key={p.id}>
                                  <TableCell className="text-xs font-medium">{formatDateSafe(p.date)}</TableCell>
                                  <TableCell className="text-xs uppercase font-bold text-slate-500">{p.method}</TableCell>
                                  <TableCell className="text-xs text-slate-600">{p.note || '—'}</TableCell>
                                  <TableCell className="text-right font-black text-green-600 text-sm">€{p.amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>
                                </TableRow>
                              ))}
                              {(!viewingContract.payments || viewingContract.payments.length === 0) && (
                                <TableRow>
                                  <TableCell colSpan={4} className="h-20 text-center text-muted-foreground italic text-xs">Nessun pagamento manuale registrato.</TableCell>
                                </TableRow>
                              )}
                            </TableBody>
                          </Table>
                        </div>
                      </div>

                      {/* Piano Rateale */}
                      {viewingContract.installments && viewingContract.installments.length > 0 && (
                        <div className="space-y-4">
                          <h3 className="text-sm font-black uppercase text-slate-500 tracking-widest flex items-center gap-2">
                            <Calendar className="h-4 w-4" /> Piano Scadenze Rateali
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {viewingContract.installments.map((inst, idx) => (
                              <Card key={idx} className={cn(
                                "border shadow-sm transition-all",
                                inst.paid ? "bg-green-50/50 border-green-100" : "bg-white border-slate-100"
                              )}>
                                <CardContent className="p-4">
                                  <div className="flex justify-between items-start mb-4">
                                    <div className="space-y-1">
                                      <p className="text-[10px] font-black uppercase text-muted-foreground">Rata #{idx + 1}</p>
                                      <p className="text-sm font-bold text-slate-700">{formatDateSafe(inst.date)}</p>
                                    </div>
                                    <Badge variant={inst.paid ? 'default' : 'outline'} className={cn(
                                      "uppercase text-[8px] font-black",
                                      inst.paid ? "bg-green-600" : "text-slate-400"
                                    )}>
                                      {inst.paid ? 'Incassata' : 'In attesa'}
                                    </Badge>
                                  </div>
                                  <div className="flex justify-between items-center">
                                    <p className="text-lg font-black text-primary">€{inst.amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</p>
                                    {isAdminOrOffice && (
                                      <Button 
                                        size="sm" 
                                        variant={inst.paid ? "ghost" : "default"}
                                        className={cn(
                                          "h-8 text-[9px] font-black uppercase rounded-lg",
                                          inst.paid ? "text-slate-400" : "bg-green-600 hover:bg-green-700"
                                        )}
                                        onClick={() => handleToggleInstallmentPaid(idx)}
                                      >
                                        {inst.paid ? 'Annulla Pagato' : 'Segna Pagata'}
                                      </Button>
                                    )}
                                  </div>
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </TabsContent>

                  <TabsContent value="allegati" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-4xl mx-auto space-y-12">
                      <div className="space-y-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 text-primary"><div className="p-2.5 bg-primary/10 rounded-xl shadow-sm"><Info className="h-6 w-6" /></div><h3 className="font-black text-xl uppercase tracking-tight text-slate-800">Istruzioni Operative</h3></div>
                          {isAdminOrOffice && (
                            <Button size="sm" variant="outline" className="h-9 font-black text-[10px] uppercase rounded-xl px-5 shadow-sm bg-white" onClick={handleUpdateDetailNotes}>Salva Istruzioni</Button>
                          )}
                        </div>
                        <Textarea 
                          value={editedOfficeNotes} 
                          onChange={(e) => setEditedOfficeNotes(e.target.value)} 
                          placeholder="Note tecniche..." 
                          className="min-h-[180px] bg-white rounded-3xl" 
                          readOnly={!isAdminOrOffice}
                        />
                      </div>
                      <div className="space-y-8">
                        <div className="flex items-center justify-between"><div className="flex items-center gap-3 text-primary"><div className="p-2.5 bg-primary/10 rounded-xl shadow-sm"><Paperclip className="h-6 w-6" /></div><h3 className="font-black text-xl uppercase tracking-tight text-slate-800">Fascicolo Digitale</h3></div></div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {(viewingContract?.attachments || []).map((file, i) => (
                            <div key={i} className="flex items-center justify-between p-5 bg-white border border-slate-100 rounded-3xl shadow-sm group">
                              <div className="flex items-center gap-4"><FileText className="h-6 w-6 text-slate-400" /><div className="flex flex-col"><span className="text-sm font-black text-slate-700 truncate max-w-[180px]">{file.name}</span><span className="text-[10px] text-muted-foreground uppercase font-black">{file.size}</span></div></div>
                              <Button variant="ghost" size="icon" onClick={() => {
                                if(file.url) {
                                  const link = document.createElement('a');
                                  link.href = file.url;
                                  link.download = file.name;
                                  link.click();
                                }
                              }}><FileDown className="h-5 w-5" /></Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="chat" className="h-full m-0 p-8 flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto mb-6 pr-4 space-y-6 max-w-4xl mx-auto w-full">
                      {viewingContract?.internalMessages?.map((msg, i) => (
                        <div key={i} className={cn("flex flex-col max-w-[85%]", msg.authorId === currentUserProfile?.id ? "ml-auto items-end" : "mr-auto items-start")}>
                          <div className={cn("px-5 py-4 rounded-3xl shadow-sm text-sm font-medium", msg.authorId === currentUserProfile?.id ? "bg-primary text-white rounded-tr-none" : "bg-white text-slate-700 rounded-tl-none")}>{msg.text}</div>
                          <p className="text-[9px] text-slate-400 font-bold uppercase mt-1 px-2">{msg.date}</p>
                        </div>
                      ))}
                    </div>
                    {isAdminOrOffice && (
                      <div className="max-w-4xl mx-auto w-full flex gap-3 items-center bg-white p-2 rounded-3xl border-2 border-slate-50 shadow-lg">
                        <Input placeholder="Messaggio..." className="border-none shadow-none h-12 px-4" value={chatMessage} onChange={e => setChatMessage(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSendMessage()} />
                        <Button size="icon" className="rounded-2xl h-12 w-12" onClick={handleSendMessage} disabled={!chatMessage.trim()}><Send className="h-5 w-5" /></Button>
                      </div>
                    )}
                  </TabsContent>
                </div>
              </Tabs>
            )}
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="outline" className="font-black text-xs uppercase rounded-2xl h-12 px-12" onClick={() => setViewingContractId(null)}>Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Hidden Container per PDF Contratto */}
        {viewingContract && (
          <div className="fixed -left-[2000px] top-0 pointer-events-none">
            <div id="export-contract-container" className="bg-white p-16 w-[800px] text-slate-800 flex flex-col min-h-[1100px] rounded-lg">
              <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
              <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
                <div className="space-y-2">{logo && <img src={logo.imageUrl} alt="Logo" width="140" className="mb-4 object-contain" />}<h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2><p className="text-[10px] leading-relaxed text-slate-500 font-bold max-w-[250px]">Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />P.IVA 01787260767 - Numero Verde 800980404</p></div>
                <div className="text-right space-y-1"><h1 className="text-4xl font-black tracking-tighter uppercase text-slate-900">Contratto</h1><p className="text-sm font-black text-primary">RIF: {viewingContract.id}</p><p className="text-[10px] font-bold text-slate-400">Emesso il {viewingContract.startDate}</p></div>
              </div>
              
              <div className="grid grid-cols-2 gap-12 mb-12">
                <div className="space-y-3">
                  <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Committente</h3>
                  <div className="space-y-0.5">
                    <p className="text-lg font-black text-slate-800">{allClients.find(c => c.id === viewingContract.clientId)?.name}</p>
                    <p className="text-xs text-slate-500 font-medium">{allClients.find(c => c.id === viewingContract.clientId)?.address}, {allClients.find(c => c.id === viewingContract.clientId)?.city}</p>
                    <p className="text-[10px] font-mono text-muted-foreground uppercase">P.IVA: {allClients.find(c => c.id === viewingContract.clientId)?.vatNumber}</p>
                  </div>
                </div>
                <div className="space-y-3 text-right">
                  <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Referente Chemichal</h3>
                  <p className="text-sm font-black text-slate-800">{users.find(u => u.id === viewingContract.createdBy)?.name}</p>
                </div>
              </div>

              <div className="border rounded-xl overflow-hidden mb-8">
                <Table>
                  <TableHeader className="bg-slate-50">
                    <TableRow>
                      <TableHead className="text-[10px] font-black uppercase py-4 pl-6">Servizio</TableHead>
                      <TableHead className="text-[10px] font-black text-right uppercase">Prezzo Unit.</TableHead>
                      <TableHead className="text-[10px] font-black text-center uppercase">Qtà</TableHead>
                      <TableHead className="text-[10px] font-black text-right uppercase pr-6">Totale</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {viewingContract.items?.map((item, idx) => {
                      const sDetail = catalogServices.find(s => s.id === item.serviceId);
                      return (
                        <TableRow key={idx} className="border-b border-slate-100 last:border-0">
                          <TableCell className="text-xs font-black py-5 pl-6">
                            {item.name}
                            <div className="flex gap-1 mt-1">
                              {sDetail?.category && <Badge variant="outline" className="text-[7px] h-3 px-1.5 border-primary/20 text-primary font-black uppercase bg-primary/5">{sDetail.category}</Badge>}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-right font-medium text-slate-600">€{item.price.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>
                          <TableCell className="text-xs text-center font-bold">{item.qty}</TableCell>
                          <TableCell className="text-xs text-right font-black pr-6">€{(item.price * item.qty).toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {viewingContract.paymentMethod === 'bonifico' && (
                <div className="mb-12 p-6 bg-blue-50/50 border-2 border-dashed border-blue-100 rounded-2xl">
                  <p className="text-[10px] font-black uppercase text-blue-600 mb-2">Coordinate Bancarie Chemichal S.p.A.</p>
                  <p className="text-xs font-bold text-slate-700">Intestatario: <span className="font-black">Chemichal S.p.A.</span></p>
                  <p className="text-sm font-mono font-black text-primary mt-1">IBAN: IT26T0542441990000000155732</p>
                </div>
              )}

              <div className="mt-auto space-y-3 bg-slate-50 p-8 rounded-2xl border-2 border-dashed">
                <div className="flex justify-between items-center text-xs font-bold text-slate-500"><span className="uppercase tracking-widest">Subtotale Imponibile</span><span>€{contractFinancials.subtotal.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>
                <div className="flex justify-between items-center text-xs font-bold text-slate-500"><span className="uppercase tracking-widest">IVA 22%</span><span>€{contractFinancials.tax.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>
                {viewingContract.discount > 0 && <div className="flex justify-between items-center text-xs font-black text-red-600"><span className="uppercase tracking-widest">Sconto Commerciale</span><span>- €{viewingContract.discount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>}
                <Separator className="my-4 bg-slate-200" />
                <div className="flex justify-between items-center"><span className="text-lg font-black uppercase tracking-tighter text-slate-900">Importo Totale</span><span className="text-3xl font-black text-primary tracking-tighter">€{contractFinancials.total.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>
              </div>

              <div className="mt-16 pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200">
                <div className="flex-1">
                  <p className="text-[9px] font-black uppercase text-slate-400 mb-12">Firma del Committente</p>
                  {viewingContract.signature?.data && <img src={viewingContract.signature.data} alt="Firma" className="h-16 object-contain" />}
                  {viewingContract.signature?.method === 'otp' && viewingContract.signature.otpDetails && (
                    <div className="text-[10px] font-black text-green-600 italic p-4 bg-green-50 rounded-2xl border border-green-100 space-y-1">
                      <p className="flex items-center gap-2"><Smartphone className="h-4 w-4" /> Validato tramite OTP WhatsApp</p>
                      <p className="text-slate-500 font-bold opacity-70">Transazione: {format(parseISO(viewingContract.signature.otpDetails.timestamp), 'dd/MM/yyyy HH:mm')}</p>
                    </div>
                  )}
                  {viewingContract.signature?.method === 'email_otp' && viewingContract.signature.otpDetails && (
                    <div className="text-[10px] font-black text-blue-600 italic p-4 bg-blue-50 rounded-2xl border border-blue-100 space-y-1">
                      <p className="flex items-center gap-2"><Mail className="h-4 w-4" /> Validato tramite OTP Email</p>
                      <p className="text-slate-500 font-bold opacity-70">Transazione: {format(parseISO(viewingContract.signature.otpDetails.timestamp), 'dd/MM/yyyy HH:mm')}</p>
                    </div>
                  )}
                </div>
                <div className="flex-1 text-right">
                  <p className="text-[9px] font-black uppercase text-slate-400 mb-12">L'Incaricato Chemichal S.p.A.</p>
                  <p className="text-sm font-black text-slate-800">{users.find(u => u.id === viewingContract.createdBy)?.name}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal Hidden Container per PDF Elenco Corsisti */}
        {viewingContract && (
          <div className="fixed -left-[2000px] top-0 pointer-events-none">
            <div id="export-trainees-container" className="bg-white p-16 w-[800px] text-slate-800 flex flex-col min-h-[1100px] rounded-lg">
              <div className="flex justify-between items-start border-b-2 border-primary pb-8 mb-10">
                <div className="space-y-2">
                  {logo && <img src={logo.imageUrl} alt="Logo" width={140} className="mb-2 object-contain" />}
                  <h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2>
                  <p className="text-[10px] leading-relaxed text-slate-500 font-bold">
                    Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                    P.IVA 01787260767 - Numero Verde 800980404
                  </p>
                </div>
                <div className="text-right">
                  <h1 className="text-2xl font-black uppercase tracking-tighter mb-1">Elenco Partecipanti</h1>
                  <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">Protocollo: {viewingContract.id}</p>
                  <p className="text-[10px] font-bold mt-2">Data Estrazione: {format(new Date(), 'dd/MM/yyyy HH:mm')}</p>
                </div>
              </div>

              <div className="mb-10 space-y-2">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-primary border-b pb-1">Committente</h3>
                <p className="text-sm font-black text-slate-800">{allClients.find(c => c.id === viewingContract.clientId)?.name}</p>
                <p className="text-xs text-slate-500 font-medium">{allClients.find(c => c.id === viewingContract.clientId)?.address}, {allClients.find(c => c.id === viewingContract.clientId)?.city}</p>
              </div>

              <div className="space-y-12 flex-1">
                {viewingContract.items?.filter(item => (item.trainees?.length || 0) > 0).map((item, idx) => {
                  const sDetail = catalogServices.find(s => s.id === item.serviceId);
                  return (
                    <div key={idx} className="space-y-4">
                      <div className="flex flex-col border-b-2 border-slate-100 pb-2">
                        <div className="flex items-center justify-between">
                          <h4 className="font-black text-primary uppercase text-xs tracking-widest">{item.name}</h4>
                          <p className="text-[10px] font-black text-slate-400 uppercase">{item.trainees?.length} Partecipanti</p>
                        </div>
                        <div className="flex gap-2 mt-1">
                          {sDetail?.category && <span className="text-[8px] font-bold text-slate-400 uppercase">Area: {sDetail.category}</span>}
                          {sDetail?.subcategory && <span className="text-[8px] font-bold text-slate-400 uppercase">• {sDetail.subcategory}</span>}
                        </div>
                      </div>
                      <Table>
                        <TableHeader className="bg-slate-50">
                          <TableRow>
                            <TableHead className="text-[9px] font-black uppercase">Nominativo</TableHead>
                            <TableHead className="text-[9px] font-black uppercase">Data/Luogo Nascita</TableHead>
                            <TableHead className="text-[9px] font-black uppercase">Mansione</TableHead>
                            <TableHead className="text-[9px] font-black uppercase text-right">Contatti</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {item.trainees?.map((t, tIdx) => (
                            <TableRow key={tIdx} className="border-b border-slate-100 last:border-0">
                              <TableCell className="text-[10px] font-black py-4">{t.name}</TableCell>
                              <TableCell className="text-[10px] font-medium text-slate-600">
                                {formatDateSafe(t.birthDate)}<br/>
                                <span className="text-[8px] font-bold text-slate-400 uppercase">{t.birthPlace || 'N/D'}</span>
                              </TableCell>
                              <TableCell className="text-[10px] font-black text-primary uppercase">{t.jobRole || '—'}</TableCell>
                              <TableCell className="text-[10px] text-right space-y-0.5">
                                <p className="font-medium text-slate-700">{t.email || '—'}</p>
                                <p className="font-bold text-slate-400">{t.phone || '—'}</p>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  );
                })}
              </div>

              <div className="mt-12 pt-8 border-t border-slate-100 flex justify-between items-end">
                <p className="text-[8px] text-muted-foreground italic">Documento generato dal sistema Vinsystem 2.0 AI</p>
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">© Chemichal S.p.A.</p>
              </div>
            </div>
          </div>
        )}

        {/* Assignment Modal */}
        <Dialog open={isAssignmentModalOpen} onOpenChange={setIsAssignmentModalOpen}>
          <DialogContent className="sm:max-w-[700px] rounded-[2.5rem] overflow-hidden p-0 border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-primary text-white rounded-2xl">
                  <UserPlus className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black">Pianificazione Lavorazione</DialogTitle>
                  <DialogDescription className="text-xs font-bold uppercase text-primary tracking-widest mt-1">Configurazione task e assegnazione team</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="max-h-[70vh]">
              <div className="p-8 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Team Ufficio Assegnato</Label>
                    <div className="grid gap-2 max-h-[250px] overflow-y-auto pr-2">
                      {assignableUsers.map(u => (
                        <div key={u.id} className={cn("p-3 rounded-xl border flex items-center justify-between cursor-pointer", assignUsers.includes(u.id) ? "bg-primary/5 border-primary" : "bg-white hover:bg-slate-50")} onClick={() => { const current = [...assignUsers]; if (current.includes(u.id)) { setAssignUsers(current.filter(id => id !== u.id)); } else { setAssignUsers([...current, u.id]); } }}>
                          <div className="flex items-center gap-3"><div className={cn("h-8 w-8 rounded-full flex items-center justify-center font-black text-xs", assignUsers.includes(u.id) ? "bg-primary text-white" : "bg-slate-100 text-slate-500")}>{u.name[0].toUpperCase()}</div><div><p className="text-xs font-bold text-slate-700">{u.name}</p></div></div>
                          {assignUsers.includes(u.id) && <CheckCircle2 className="h-4 w-4 text-primary" />}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-6">
                    <div className="space-y-2"><Label className="text-[10px] uppercase font-black text-muted-foreground">Scadenza Pianificata</Label><Input type="date" className="h-12 rounded-xl" value={assignDeadline} onChange={e => setAssignDeadline(e.target.value)} /></div>
                    <div className="space-y-2"><Label className="text-[10px] uppercase font-black text-muted-foreground">Note Operative</Label><Textarea placeholder="Istruzioni..." className="h-[120px]" value={assignNotes} onChange={e => setAssignNotes(e.target.value)} /></div>
                  </div>
                </div>

                <div className="space-y-4 pt-6 border-t">
                  <div className="flex items-center justify-between">
                    <Label className="text-[10px] uppercase font-black text-primary flex items-center gap-2 tracking-widest">
                      <ListTodo className="h-3.5 w-3.5" /> Checklist Operativa Lavorazione
                    </Label>
                    <Badge variant="secondary" className="font-bold">{assignChecklist.length} Task</Badge>
                  </div>
                  
                  <div className="flex gap-2">
                    <Input 
                      placeholder="Aggiungi un task operativo (es. Sopralluogo, Redazione documento...)" 
                      value={newChecklistItemLabel}
                      onChange={e => setNewChecklistItemLabel(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddChecklistItem();
                        }
                      }}
                      className="h-11 rounded-xl"
                    />
                    <Button type="button" onClick={handleAddChecklistItem} className="h-11 rounded-xl px-6 font-bold shadow-sm">
                      <Plus className="h-4 w-4 mr-2" /> Aggiungi
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
                    {assignChecklist.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl shadow-sm group hover:border-primary/30 transition-all animate-in zoom-in-95">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-2 w-2 rounded-full bg-primary/30 group-hover:bg-primary transition-colors shrink-0" />
                          <span className="text-xs font-bold text-slate-700 truncate pr-2 leading-tight">{item.label}</span>
                        </div>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-destructive hover:bg-red-50 hover:text-red-600 rounded-lg shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => setAssignChecklist(prev => prev.filter(i => i.id !== item.id))}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                    {assignChecklist.length === 0 && (
                      <div className="col-span-full py-8 flex flex-col items-center justify-center text-muted-foreground italic bg-slate-50 border border-dashed rounded-2xl">
                        <ListTodo className="h-8 w-8 mb-2 opacity-10" />
                        <p className="text-[10px] font-bold uppercase tracking-wider opacity-40">Nessun task operativo definito per questa lavorazione.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={() => setIsAssignmentModalOpen(false)} className="font-bold rounded-2xl h-12 px-8">Annulla</Button>
              <Button onClick={handleSaveAssignment} className="bg-primary text-white font-black px-10 rounded-xl h-12 shadow-lg gap-2">Salva Pianificazione <Check className="h-4 w-4" /></Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Global Planning Modal */}
        <Dialog open={isGlobalPlanningOpen} onOpenChange={setIsGlobalPlanningOpen}>
          <DialogContent className="sm:max-w-[1000px] h-[85vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-primary text-white rounded-2xl shadow-lg">
                  <LayoutGrid className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black">Pianificazione Globale Commessa</DialogTitle>
                  <DialogDescription className="text-xs font-bold uppercase text-primary mt-1">Gestione centralizzata di tutti i servizi del contratto</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden">
              <ScrollArea className="h-full p-8 bg-slate-50/30">
                <div className="space-y-10">
                  {/* Gestione Strategica Globale (Collapsible) */}
                  <Collapsible 
                    open={isStrategicSectionOpen} 
                    onOpenChange={setIsStrategicSectionOpen}
                    className="space-y-4"
                  >
                    <div className="flex items-center justify-between px-2">
                      <div className="flex items-center gap-3">
                        <Trophy className="h-6 w-6 text-primary" />
                        <h4 className="font-black text-lg text-slate-800 uppercase tracking-tight">Gestione Strategica della Commessa</h4>
                      </div>
                      <CollapsibleTrigger asChild>
                        <Button variant="ghost" size="sm" className="rounded-full gap-2 font-bold text-[10px] uppercase">
                          {isStrategicSectionOpen ? <><ChevronUp className="h-4 w-4" /> Nascondi Controlli</> : <><ChevronDown className="h-4 w-4" /> Espandi Controlli</>}
                        </Button>
                      </CollapsibleTrigger>
                    </div>

                    <CollapsibleContent className="animate-in fade-in slide-in-from-top-2 duration-300">
                      <Card className="border-none shadow-md bg-white overflow-hidden ring-4 ring-primary/5">
                        <div className="p-8 space-y-8">
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                            <div className="space-y-4">
                              <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-2">
                                <Users className="h-3 w-3" /> Responsabilità Globale
                              </Label>
                              <div className="grid gap-2 max-h-[200px] overflow-y-auto pr-2">
                                {assignableUsers.map(u => (
                                  <div key={u.id} className={cn("p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all", assignUsers.includes(u.id) ? "bg-primary border-primary text-white shadow-md" : "bg-white hover:bg-slate-50")} onClick={() => { const current = [...assignUsers]; if (current.includes(u.id)) { setAssignUsers(current.filter(id => id !== u.id)); } else { setAssignUsers([...current, u.id]); } }}>
                                    <div className="flex items-center gap-3">
                                      <div className={cn("h-8 w-8 rounded-full flex items-center justify-center font-black text-xs", assignUsers.includes(u.id) ? "bg-white text-primary" : "bg-slate-100 text-slate-500")}>{u.name[0].toUpperCase()}</div>
                                      <p className="text-xs font-bold">{u.name}</p>
                                    </div>
                                    {assignUsers.includes(u.id) && <CheckCircle2 className="h-4 w-4 text-white" />}
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div className="space-y-4">
                              <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-2">
                                <Calendar className="h-3 w-3" /> Scadenza Pianificazione Globale
                              </Label>
                              <Input 
                                type="date" 
                                className="h-12 rounded-xl bg-slate-50 border-none shadow-inner text-lg font-bold" 
                                value={assignDeadline} 
                                onChange={e => setAssignDeadline(e.target.value)} 
                              />
                              <Alert className="bg-blue-50 border-none">
                                <Info className="h-4 w-4 text-blue-600" />
                                <AlertDescription className="text-[10px] font-bold text-blue-800 leading-tight">
                                  L'impostazione di questa data aggiornerà automaticamente la scadenza di TUTTI i servizi contenuti nel contratto al momento del salvataggio.
                                </AlertDescription>
                              </Alert>
                            </div>
                            <div className="space-y-4">
                              <div className="flex items-center justify-between">
                                <Label className="text-[10px] uppercase font-black text-primary flex items-center gap-2 tracking-widest">
                                  <ListTodo className="h-3.5 w-3.5" /> Checklist Globale
                                </Label>
                                <Badge variant="secondary" className="font-bold">{assignChecklist.length} Task</Badge>
                              </div>
                              
                              <div className="flex gap-2">
                                <Input 
                                  placeholder="Nuova attività..." 
                                  value={newChecklistItemLabel}
                                  onChange={(e) => setNewChecklistItemLabel(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleAddChecklistItem();
                                    }
                                  }}
                                  className="h-11 rounded-xl bg-slate-50 border-none shadow-inner"
                                />
                                <Button onClick={handleAddChecklistItem} className="h-11 rounded-xl font-bold">Add</Button>
                              </div>

                              <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2">
                                {assignChecklist.map((item) => (
                                  <div key={item.id} className="flex items-center justify-between p-3 bg-slate-50 border rounded-xl group">
                                    <span className="text-xs font-bold text-slate-700">{item.label}</span>
                                    <Button variant="ghost" size="icon" className="h-3.5 w-3.5 text-destructive opacity-0 group-hover:opacity-100" onClick={() => setAssignChecklist(prev => prev.filter(i => i.id !== item.id))}>
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                          <div className="flex justify-end pt-4 border-t">
                            <Button className="font-black px-10 rounded-xl h-12 shadow-lg" onClick={handleSaveGlobalPlanning}>Salva Gestione Globale</Button>
                          </div>
                        </div>
                      </Card>
                    </CollapsibleContent>
                  </Collapsible>

                  <Separator />

                  {/* Lista Servizi Singoli */}
                  <div className="space-y-6">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Dettaglio Servizi in Pianificazione</h4>
                    {viewingContract?.items?.map((item, idx) => {
                      const isAssigned = (item.assignedToIds || []).length > 0;
                      return (
                        <Card key={idx} className="border-none shadow-sm bg-white overflow-hidden group">
                          <div className="p-6">
                            <div className="flex items-center justify-between mb-6">
                              <div className="flex items-center gap-4">
                                <div className="p-2.5 bg-slate-100 rounded-xl text-slate-500 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                                  <ShieldCheck className="h-5 w-5" />
                                </div>
                                <div>
                                  <h4 className="font-black text-slate-800 leading-tight">{item.name}</h4>
                                  <div className="flex items-center gap-3 mt-1">
                                    <Badge variant="outline" className="text-[8px] font-black uppercase bg-slate-50 text-slate-400 border-slate-200">QTÀ {item.qty}</Badge>
                                    <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                                      <Clock className="h-3 w-3" /> Scadenza: {formatDateSafe(assignDeadline || item.plannedDeadline || viewingContract.endDate)}
                                      {assignDeadline && assignDeadline !== item.plannedDeadline && (
                                        <Badge variant="outline" className="ml-2 text-[7px] bg-orange-50 text-orange-600 border-orange-200 py-0 px-1">IN AGGIORNAMENTO</Badge>
                                      )}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-4">
                                <div className="text-right hidden md:block">
                                  <p className="text-[9px] font-black uppercase text-slate-400 mb-1">Stato Lavorazione</p>
                                  <Badge className={cn(
                                    "uppercase text-[9px] font-black",
                                    item.status === 'completed' ? "bg-green-600" : 
                                    item.status === 'in_progress' ? "bg-blue-600" : 
                                    item.status === 'suspended' ? "bg-red-600" : "bg-slate-400"
                                  )}>
                                    {item.status || 'pending'}
                                  </Badge>
                                </div>
                                {isAdminOrOffice && (
                                  <Button 
                                    variant="outline" 
                                    size="sm" 
                                    className="h-10 rounded-xl font-bold border-primary/20 text-primary hover:bg-primary/5 gap-2"
                                    onClick={() => openAssignmentModal(idx)}
                                  >
                                    <UserCog className="h-4 w-4" /> Gestisci Task
                                  </Button>
                                )}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-100">
                              <div>
                                <p className="text-[10px] font-black uppercase text-slate-400 mb-3 flex items-center gap-2">
                                  <Users className="h-3 w-3" /> Team Assegnato
                                </p>
                                <div className="flex flex-wrap gap-2">
                                  {isAssigned ? item.assignedToIds?.map(uid => {
                                    const user = users.find(u => u.id === uid);
                                    return (
                                      <Badge key={uid} variant="secondary" className="h-7 px-3 rounded-lg gap-2 bg-slate-100 text-slate-700 font-bold border-none">
                                        <div className="h-4 w-4 rounded-full bg-primary text-white text-[8px] flex items-center justify-center font-black">
                                          {user?.name?.[0].toUpperCase()}
                                        </div>
                                        {user?.name}
                                      </Badge>
                                    );
                                  }) : (
                                    <span className="text-[10px] text-muted-foreground italic font-medium bg-slate-50 px-3 py-1.5 rounded-lg border border-dashed">Nessun operatore assegnato</span>
                                  )}
                                </div>
                              </div>
                              <div>
                                <p className="text-[10px] font-black uppercase text-slate-400 mb-3 flex items-center justify-between">
                                  <span className="flex items-center gap-2"><ListTodo className="h-3 w-3" /> Avanzamento Checklist</span>
                                  <span className="font-bold text-primary">{item.operationalChecklist?.filter(i => i.completed).length || 0}/{item.operationalChecklist?.length || 0} Task</span>
                                </p>
                                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                  <div 
                                    className="h-full bg-primary transition-all duration-500" 
                                    style={{ width: `${item.operationalChecklist?.length ? (item.operationalChecklist.filter(i => i.completed).length / item.operationalChecklist.length) * 100 : 0}%` }} 
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50">
              <Button onClick={handleSaveGlobalPlanning} className="font-black text-xs uppercase tracking-widest rounded-2xl h-12 px-12 shadow-lg">Salva e Chiudi Pianificazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Registra Pagamento */}
        <Dialog open={isAddPaymentOpen} onOpenChange={setIsAddPaymentOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-3xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-2xl font-black">
                <Euro className="h-6 w-6 text-primary" /> Registra Incasso
              </DialogTitle>
              <DialogDescription>Inserisci i dettagli del pagamento ricevuto.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-6 py-6">
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Importo Versato (€)</Label>
                <Input 
                  type="number" 
                  className="h-12 text-2xl font-black text-primary rounded-xl"
                  value={newPaymentData.amount}
                  onChange={e => setNewPaymentData({...newPaymentData, amount: parseFloat(e.target.value)})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Data Valuta</Label>
                  <Input 
                    type="date" 
                    className="h-11 rounded-xl"
                    value={newPaymentData.date}
                    onChange={e => setNewPaymentData({...newPaymentData, date: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Metodo</Label>
                  <Select value={newPaymentData.method} onValueChange={v => setNewPaymentData({...newPaymentData, method: v})}>
                    <SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bonifico">Bonifico</SelectItem>
                      <SelectItem value="contanti">Contanti</SelectItem>
                      <SelectItem value="assegno">Assegno</SelectItem>
                      <SelectItem value="digital">Digitale (Stripe)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Note / Causale</Label>
                <Input 
                  placeholder="es. Saldo acconto, CRO bonifico..."
                  className="h-11 rounded-xl"
                  value={newPaymentData.note}
                  onChange={(e) => setNewPaymentData({...newPaymentData, note: e.target.value})}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsAddPaymentOpen(false)}>Annulla</Button>
              <Button onClick={handleRegisterPayment} className="font-black px-10 rounded-xl h-12 shadow-lg" disabled={!newPaymentData.amount}>Salva Incasso</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Genera Piano Rateale Post-Stipula */}
        <Dialog open={isCreateInstallmentsOpen} onOpenChange={setIsCreateInstallmentsOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-3xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-2xl font-black">
                <Calculator className="h-6 w-6 text-primary" /> Crea Piano Rateale
              </DialogTitle>
              <DialogDescription>Suddividi il residuo di €{contractFinancials.remaining.toLocaleString('it-IT')} in più scadenze.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-6 py-6">
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Numero di Rate</Label>
                <Input 
                  type="number" 
                  min={2}
                  max={12}
                  className="h-12 text-xl font-bold rounded-xl"
                  value={postInstallmentPlan.count}
                  onChange={e => setPostInstallmentPlan({...postInstallmentPlan, count: parseInt(e.target.value)})}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Decorrenza Prima Rata</Label>
                <Input 
                  type="date" 
                  className="h-11 rounded-xl"
                  value={postInstallmentPlan.startDate}
                  onChange={e => setPostInstallmentPlan({...postInstallmentPlan, startDate: e.target.value})}
                />
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl border border-dashed text-center">
                <p className="text-[10px] font-black uppercase text-muted-foreground mb-1">Importo stimato per rata</p>
                <p className="text-2xl font-black text-primary">
                  €{(contractFinancials.remaining / postInstallmentPlan.count).toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsCreateInstallmentsOpen(false)}>Annulla</Button>
              <Button onClick={handleGeneratePostInstallments} className="font-black px-10 rounded-xl h-12 shadow-lg">Attiva Piano Rateale</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Invoice Confirmation AlertDialog */}
        <AlertDialog open={isInvoiceConfirmOpen} onOpenChange={setIsInvoiceConfirmOpen}>
          <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
            <AlertDialogHeader>
              <div className="flex items-center gap-3 text-primary mb-2">
                <div className="p-3 bg-primary/10 rounded-2xl">
                  <FileCheck className="h-6 w-6" />
                </div>
                <AlertDialogTitle className="text-2xl font-black tracking-tight">Saldo Completato</AlertDialogTitle>
              </div>
              <AlertDialogDescription className="text-sm font-medium text-slate-600 shadow-sm leading-relaxed">
                Il residuo a saldo per questo contratto è pari a zero. 
                <br /><br />
                <span className="font-bold text-slate-900 text-base">È stata già generata una fattura per questo saldo?</span>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2">
              <AlertDialogCancel onClick={() => setIsInvoiceConfirmOpen(false)} className="rounded-xl font-bold border-none shadow-none bg-transparent hover:bg-slate-200">No, più tardi</AlertDialogCancel>
              <AlertDialogAction 
                onClick={() => {
                  setIsInvoiceConfirmOpen(false);
                  setTimeout(() => setIsInvoiceInfoModalOpen(true), 300);
                }}
                className="rounded-xl font-black bg-primary hover:bg-primary/90 px-8"
              >
                Sì, inserisci dati
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Invoice Details Modal */}
        <Dialog open={isInvoiceInfoModalOpen} onOpenChange={setIsInvoiceInfoModalOpen}>
          <DialogContent className="sm:max-w-[450px] rounded-3xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-2xl font-black">
                <FileText className="h-6 w-6 text-primary" /> Dati Fattura
              </DialogTitle>
              <DialogDescription>Inserisci i riferimenti del documento fiscale emesso.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-6 py-6">
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Numero Fattura</Label>
                <Input 
                  placeholder="es. FATT-2024-001" 
                  className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold"
                  value={invoiceForm.number}
                  onChange={e => setInvoiceForm({...invoiceForm, number: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Data Emissione</Label>
                <Input 
                  type="date" 
                  className="h-12 rounded-xl bg-slate-50 border-none shadow-inner"
                  value={invoiceForm.date}
                  onChange={e => setInvoiceForm({...invoiceForm, date: e.target.value})}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsInvoiceInfoModalOpen(false)}>Salta</Button>
              <Button onClick={handleSaveInvoiceInfo} className="font-black px-10 rounded-xl h-12 shadow-lg" disabled={!invoiceForm.number}>Associa Fattura</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
