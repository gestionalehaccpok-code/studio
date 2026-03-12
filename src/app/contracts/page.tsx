
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Plus, Search, Check, Trash2, Euro, PenTool, Wallet, Receipt, Eye, Upload, PlusCircle, FileCheck, MessageSquare, Send, Building2, History, Briefcase, Filter, X, Archive, Loader2, FileDown, FileText, AlertCircle, Info, Paperclip, GraduationCap, Calendar, Scan, AlertTriangle, Layers, Smartphone, CheckCircle2, UserPlus, UserCheck, Mail, Phone, User, GraduationCap as GraduateIcon, MinusCircle, UserCog, ClipboardList, ExternalLink, PauseCircle, Clock, ShieldCheck, ListTodo, Banknote, Calculator, ChevronRight, Sparkles, Users, CreditCard, Copy, RefreshCw, UserSearch, Edit2 } from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { addMonths, format, parseISO, isBefore, startOfYear, endOfYear, isWithinInterval, startOfDay } from "date-fns";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Contract, PaymentStatus, Installment, ContractLineItem, TraineeInfo, Client, OperationalChecklistItem, PaymentEntry } from "@/lib/types";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients as useClientsV2 } from "@/lib/contexts/ClientsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser } from "@/firebase";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import ClientForm from "@/components/clients/ClientForm";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { Alert, AlertDescription } from "@/components/ui/alert";
import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { downloadPdf } from "@/lib/pdf-export";
import { cn } from "@/lib/utils";

interface ServiceConfig {
  qty: number;
  price: number;
  taxRate: number;
  trainees: TraineeInfo[];
}

interface SuggestedService {
  serviceId: string;
  lastEndDate: string;
  isOverdue: boolean;
  trainees: TraineeInfo[];
}

export default function ContrattiPage() {
  const { jobs: allJobs, addJob, updateJob, deleteJob } = useJobs();
  const { clients: allClients, addClient } = useClientsV2();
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
  const [step, setStep] = useState(1);
  const [clientSearch, setClientSearch] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [isAddingNewClient, setIsAddingNewClient] = useState(false);
  const [selectedJobTypes, setSelectedJobTypes] = useState<string[]>([]);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [serviceConfigs, setServiceConfigs] = useState<Record<string, ServiceConfig>>({});
  const [officeNotes, setOfficeNotes] = useState("");
  const [attachments, setAttachments] = useState<Array<{ name: string, size: string, url?: string }>>([]);
  
  // Proposed services filtering
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [activeSubcategory, setActiveSubcategory] = useState<string>("all");

  // Suggested services for renewal
  const [suggestedServices, setSuggestedServices] = useState<SuggestedService[]>([]);

  // Trainee Management States
  const [isAddTraineeOpen, setIsAddTraineeOpen] = useState(false);
  const [isImportTraineeOpen, setIsImportTraineeOpen] = useState(false);
  const [activeServiceForTrainee, setActiveServiceForTrainee] = useState<string | null>(null);
  const [selectedImportTraineeIds, setSelectedImportTraineeIds] = useState<string[]>([]);
  const [editingTraineeId, setEditingTraineeId] = useState<string | null>(null);
  const [newTrainee, setNewTrainee] = useState<TraineeInfo>({
    name: "",
    birthPlace: "",
    birthDate: "",
    jobRole: "",
    hireDate: "",
    phone: "",
    email: ""
  });
  const [isExtractingTrainees, setIsExtractingTrainees] = useState(false);
  const traineeFileInputRef = useRef<HTMLInputElement>(null);
  const contractAttachmentsRef = useRef<HTMLInputElement>(null);
  const updateAttachmentsRef = useRef<HTMLInputElement>(null);

  // Economic States
  const [adjustmentType, setAdjustmentType] = useState<'discount' | 'surcharge'>('discount');
  const [adjustmentAmount, setAdjustmentAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("bonifico");
  const [initialPayment, setInitialPayment] = useState(0);
  const [isInstallmentPlan, setIsInstallmentPlan] = useState(false);
  const [numInstallments, setNumInstallments] = useState(1);
  const [installments, setInstallments] = useState<Installment[]>([]);
  const [paymentNote, setPaymentNote] = useState("");
  const [paymentProof, setPaymentProof] = useState<{name: string, size: string, url: string} | null>(null);
  const paymentProofInputRef = useRef<HTMLInputElement>(null);

  // Signature States
  const [signatureMethod, setSignatureMethod] = useState("grafica");
  const [hasSignature, setHasSignature] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  
  // OTP States
  const [randomOtpCode, setRandomOtpCode] = useState("");
  const [enteredOtpCode, setEnteredOtpCode] = useState("");
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [otpTimestamp, setOtpTimestamp] = useState<string | null>(null);

  // Viewing state (Synced with context via ID)
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const viewingContract = useMemo(() => 
    allJobs.find(j => j.id === viewingContractId) || null, 
    [allJobs, viewingContractId]
  );

  // Detail View Dynamic Edit States
  const [editedOfficeNotes, setEditedOfficeNotes] = useState("");

  const [chatMessage, setChatMessage] = useState("");
  const [isMounted, setIsMounted] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  // Assignment Modal States
  const [isAssignmentModalOpen, setIsAssignmentModalOpen] = useState(false);
  const [assignmentTargetIdx, setAssignmentTargetIdx] = useState<number | null>(null);
  const [assignDeadline, setAssignDeadline] = useState("");
  const [assignNotes, setAssignNotes] = useState("");
  const [assignUsers, setAssignUsers] = useState<string[]>([]);
  const [assignChecklist, setAssignChecklist] = useState<OperationalChecklistItem[]>([]);
  const [newChecklistItem, setNewChecklistItem] = useState("");

  // Payment Management States
  const [isAddManualPaymentOpen, setIsAddPaymentOpen] = useState(false);
  const [manualPayDate, setManualPayDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [manualPayAmount, setManualPayAmount] = useState(0);
  const [manualPayMethod, setManualPayMethod] = useState("bonifico");
  const [manualPayNote, setManualPayNote] = useState("");

  const [isConfirmInstallmentOpen, setIsConfirmInstallmentOpen] = useState(false);
  const [selectedInstallmentIdx, setSelectedInstallmentIdx] = useState<number | null>(null);
  const [actualCollectionDate, setActualCollectionDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Effect to sync detail states when a contract is selected
  useEffect(() => {
    if (viewingContract) {
      setEditedOfficeNotes(viewingContract.officeNotes || "");
    }
  }, [viewingContract]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending': return <Badge variant="outline" className="bg-slate-50 text-slate-600 border-slate-200 uppercase text-[9px] font-black">In attesa</Badge>;
      case 'in_progress': return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 uppercase text-[9px] font-black">In corso</Badge>;
      case 'completed': return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 uppercase text-[9px] font-black">Completato</Badge>;
      case 'suspended': return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 uppercase text-[9px] font-black">Sospeso</Badge>;
      default: return <Badge variant="secondary">{status}</Badge>;
    }
  };

  // Wizard Financials Memo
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

  // Handle Payment Method side effects
  useEffect(() => {
    if (paymentMethod !== 'pos') {
      setIsInstallmentPlan(false);
    } else {
      if (!isInstallmentPlan) {
        setInitialPayment(wizardFinancials.total);
      }
    }
  }, [paymentMethod, isInstallmentPlan, wizardFinancials.total]);

  // Effect to find suggestions for renewal with dates and trainees
  useEffect(() => {
    if (selectedClientId && selectedJobTypes.includes('rinnovo')) {
      const clientJobs = allJobs.filter(j => j.clientId === selectedClientId);
      const suggestionsMap: Record<string, { date: string, trainees: TraineeInfo[] }> = {};
      
      clientJobs.forEach(j => {
        j.items?.forEach(item => {
          if (item.serviceId) {
            const currentMax = suggestionsMap[item.serviceId];
            if (!currentMax || isBefore(parseISO(currentMax.date), parseISO(j.endDate))) {
              suggestionsMap[item.serviceId] = { 
                date: j.endDate, 
                trainees: item.trainees || [] 
              };
            }
          }
        });
      });

      const today = startOfDay(new Date());
      const srvs: SuggestedService[] = Object.entries(suggestionsMap).map(([id, info]) => ({
        serviceId: id,
        lastEndDate: info.date,
        isOverdue: info.date ? isBefore(parseISO(info.date), today) : false,
        trainees: info.trainees
      }));

      setSuggestedServices(srvs);
    } else {
      setSuggestedServices([]);
    }
  }, [selectedClientId, selectedJobTypes, allJobs]);

  // Effect to auto-generate installments for POS
  useEffect(() => {
    if (paymentMethod === 'pos' && isInstallmentPlan) {
      const { total } = wizardFinancials;
      const amountPerInstallment = total / numInstallments;
      const newInst: Installment[] = [];
      const baseDate = new Date();
      for (let i = 0; i < numInstallments; i++) {
        newInst.push({
          date: format(addMonths(baseDate, i), 'yyyy-MM-dd'),
          amount: parseFloat(amountPerInstallment.toFixed(2)),
          paid: false
        });
      }
      setInstallments(newInst);
    }
  }, [paymentMethod, isInstallmentPlan, numInstallments, wizardFinancials]);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdmin = useMemo(() => {
    return currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio' || currentUserProfile?.role === 'capo area';
  }, [currentUserProfile]);

  const isAdminOrOffice = useMemo(() => {
    return currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio';
  }, [currentUserProfile]);

  const isSuperadmin = currentUserProfile?.role === 'superadmin';
  const isConsultant = currentUserProfile?.role === 'consulente';

  const officeAndAdminUsers = useMemo(() => {
    return users.filter(u => u.role === 'ufficio' || u.role === 'superadmin');
  }, [users]);

  const teamUsers = useMemo(() => {
    if (!currentUserProfile) return [];
    if (isAdmin) return users.filter(u => u.role === 'consulente' || u.role === 'capo area');
    if (currentUserProfile.role === 'capo area') {
      const teamIds = [currentUserProfile.id, ...(currentUserProfile.managedConsultantIds || [])];
      return users.filter(u => teamIds.includes(u.id));
    }
    return users.filter(u => u.id === currentUserProfile.id);
  }, [users, currentUserProfile, isAdmin]);

  const calculateJobProgress = (items?: ContractLineItem[]) => {
    if (!items || items.length === 0) return 0;
    const itemsToConsider = items.filter(i => i.status !== 'not_renewed');
    if (itemsToConsider.length === 0) return 100;

    const points = itemsToConsider.reduce((acc, item) => {
      if (item.status === 'completed') return acc + 1;
      if (item.status === 'in_progress') return acc + 0.5;
      return acc;
    }, 0);
    return Math.round((points / itemsToConsider.length) * 100);
  };

  const filteredAcquisitiJobs = useMemo(() => {
    if (!currentUserProfile) return [];
    return allJobs.filter(job => {
      if (job.status !== 'active') return false;
      
      // Role-based filtering
      if (currentUserProfile.role === 'consulente' && job.createdBy !== currentUserProfile.id) return false;
      if (currentUserProfile.role === 'capo area') {
        const teamIds = [currentUserProfile.id, ...(currentUserProfile.managedConsultantIds || [])];
        if (!teamIds.includes(job.createdBy || "")) return false;
      }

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
      if (job.status !== 'terminated') return false;

      // Role-based filtering
      if (currentUserProfile.role === 'consulente' && job.createdBy !== currentUserProfile.id) return false;
      if (currentUserProfile.role === 'capo area') {
        const teamIds = [currentUserProfile.id, ...(currentUserProfile.managedConsultantIds || [])];
        if (!teamIds.includes(job.createdBy || "")) return false;
      }

      const client = allClients.find(c => c.id === job.clientId);
      const matchesProtocol = job.id.toLowerCase().includes(protocolFilter.toLowerCase());
      const matchesClient = client?.name.toLowerCase().includes(clientFilter.toLowerCase());
      return matchesProtocol && matchesClient;
    });
  }, [allJobs, currentUserProfile, allClients, protocolFilter, clientFilter]);

  const accessibleClients = useMemo(() => {
    if (!currentUserProfile) return [];
    const role = currentUserProfile.role;
    const myId = currentUserProfile.id;
    const managedIds = currentUserProfile.managedConsultantIds || [];

    if (role === 'superadmin' || role === 'ufficio') return allClients;
    if (role === 'capo area') {
      const myTeamIds = [myId, ...managedIds];
      return allClients.filter(c => (c.assignedUserIds || []).some(id => myTeamIds.includes(id)));
    }
    return allClients.filter(c => (c.assignedUserIds || []).includes(myId));
  }, [allClients, currentUserProfile]);

  const handleCreateJob = () => {
    if (!currentUserProfile) return;
    let finalClientId = selectedClientId;
    let clientName = "";

    if (isAddingNewClient) {
      const newId = `CLI-${Date.now()}`;
      const superAdminIds = users.filter(u => u.role === 'superadmin').map(u => u.id);
      let clientAssignedIds = Array.from(new Set([...superAdminIds, currentUserProfile.id]));

      const clientToRegister: Client = {
        id: newId,
        name: newClientData.name!,
        legalRepresentative: newClientData.legalRepresentative || "",
        osaResponsible: newClientData.osaResponsible || "",
        vatNumber: newClientData.vatNumber!,
        address: newClientData.address || "",
        city: newClientData.city || "",
        province: newClientData.province || "",
        isLegalSameAsOperating: newClientData.isLegalSameAsOperating || false,
        pec: "", sdi: "",
        email: newClientData.email!,
        phone: newClientData.phone || "",
        contractIds: [],
        assignedUserIds: clientAssignedIds,
        createdAt: format(new Date(), 'yyyy-MM-dd'),
      };
      addClient(clientToRegister);
      finalClientId = newId;
      clientName = clientToRegister.name;
    } else {
      const client = allClients.find(c => c.id === selectedClientId);
      clientName = client?.name || "Cliente";
    }

    const items: ContractLineItem[] = selectedServiceIds.map(id => {
      const s = catalogServices.find(x => x.id === id);
      const c = serviceConfigs[id];
      return {
        serviceId: id,
        name: s?.name || "Servizio",
        description: s?.description || "",
        qty: c.qty,
        price: c.price,
        taxRate: c.taxRate,
        status: 'pending',
        trainees: c.trainees,
        assignedToIds: [],
        operationalChecklist: []
      };
    });

    const { total, subtotal, adjustmentValue } = wizardFinancials;

    let pStatus: PaymentStatus = isInstallmentPlan ? 'pagamento_rateale' : (initialPayment === 0 ? 'non_saldato' : (initialPayment < total ? 'parziale' : 'saldato'));

    const finalAttachments = [...attachments];
    if (paymentProof) {
      finalAttachments.push(paymentProof);
    }

    const finalOfficeNotes = officeNotes + (paymentNote ? `\n\nANNOTAZIONE PAGAMENTO: ${paymentNote}` : "");

    const newJob: Contract = {
      id: `PRT-${format(new Date(), 'yyyy')}-${(allJobs.length + 1).toString().padStart(3, '0')}`,
      clientId: finalClientId!,
      title: `Contratto per ${clientName}`,
      status: 'active',
      type: selectedJobTypes.join(' + '),
      startDate: format(new Date(), 'yyyy-MM-dd'),
      endDate: format(addMonths(new Date(), 12), 'yyyy-MM-dd'),
      value: total,
      originalValue: subtotal,
      adjustmentType: adjustmentType,
      adjustmentAmount: adjustmentAmount,
      discount: adjustmentType === 'discount' ? adjustmentValue : 0,
      initialPayment: initialPayment,
      paymentMethod: paymentMethod,
      installments: isInstallmentPlan ? installments.map(i => ({ ...i, paid: false })) : [],
      payments: initialPayment > 0 ? [{ id: 'P-INITIAL', date: format(new Date(), 'yyyy-MM-dd'), amount: initialPayment, method: paymentMethod, note: paymentNote || 'Acconto alla firma' }] : [],
      items: items,
      clauses: [],
      paymentStatus: pStatus,
      createdBy: currentUserProfile.id,
      officeNotes: finalOfficeNotes,
      attachments: finalAttachments,
      internalMessages: [],
      signature: signatureMethod === 'grafica' 
        ? { method: 'grafica', data: canvasRef.current?.toDataURL() } 
        : { method: 'otp', otpDetails: { code: randomOtpCode, phone: allClients.find(c => c.id === selectedClientId)?.phone || "", timestamp: otpTimestamp || new Date().toISOString() } }
    };

    addJob(newJob);
    toast({ title: "Contratto Creato", description: `Protocollo ${newJob.id} attivato con successo.` });
    setIsNewJobOpen(false);
    resetWizard();
  };

  const [newClientData, setNewClientData] = useState<Partial<Client>>({
    name: "",
    legalRepresentative: "",
    osaResponsible: "",
    vatNumber: "",
    address: "",
    city: "",
    province: "",
    isLegalSameAsOperating: true,
    email: "",
    phone: "",
    assignedUserIds: [],
  });

  const resetWizard = () => {
    setStep(1); setClientSearch(""); setSelectedClientId(null); setIsAddingNewClient(false);
    setSelectedJobTypes([]); setSelectedServiceIds([]); setServiceConfigs({});
    setAdjustmentType('discount'); setAdjustmentAmount(0); setInitialPayment(0); setIsInstallmentPlan(false); setInstallments([]);
    setNumInstallments(1);
    setOfficeNotes(""); setAttachments([]); setHasSignature(false); setIsDrawing(false); setActiveCategory("all"); setActiveSubcategory("all");
    setRandomOtpCode(""); setEnteredOtpCode(""); setIsOtpSent(false); setOtpTimestamp(null);
    setPaymentNote(""); setPaymentProof(null);
  };

  const toggleService = (id: string, initialTrainees: TraineeInfo[] = []) => {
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
        [id]: { 
          qty: initialTrainees.length > 0 ? initialTrainees.length : 1, 
          price: s?.price || 0, 
          taxRate: s?.taxRate || 22, 
          trainees: initialTrainees 
        } 
      }));
    }
  };

  const handleAddTrainee = () => {
    if (!activeServiceForTrainee || !newTrainee.name) return;
    const currentConfig = serviceConfigs[activeServiceForTrainee];
    
    let updatedTrainees;
    if (editingTraineeId) {
      updatedTrainees = currentConfig.trainees.map(t => 
        t.id === editingTraineeId ? { ...newTrainee, id: editingTraineeId } : t
      );
    } else {
      updatedTrainees = [...(currentConfig?.trainees || []), { ...newTrainee, id: `TRN-${Date.now()}` }];
    }

    setServiceConfigs(prev => ({ 
      ...prev, 
      [activeServiceForTrainee]: { 
        ...currentConfig, 
        trainees: updatedTrainees, 
        qty: updatedTrainees.length 
      } 
    }));
    
    setNewTrainee({ name: "", birthPlace: "", birthDate: "", jobRole: "", hireDate: "", phone: "", email: "" });
    setEditingTraineeId(null);
    setIsAddTraineeOpen(false);
  };

  // Logic to collect all trainees already entered in other services
  const availableTraineesToImport = useMemo(() => {
    if (!activeServiceForTrainee) return [];
    
    // Create a map by name to deduplicate
    const allTraineesMap: Record<string, TraineeInfo> = {};
    
    Object.entries(serviceConfigs).forEach(([svcId, config]) => {
      // Don't include trainees from the current service we're importing to
      if (svcId === activeServiceForTrainee) return;
      
      config.trainees.forEach(t => {
        if (!allTraineesMap[t.name]) {
          allTraineesMap[t.name] = t;
        }
      });
    });
    
    return Object.values(allTraineesMap);
  }, [serviceConfigs, activeServiceForTrainee]);

  const handleImportTrainees = () => {
    if (!activeServiceForTrainee || selectedImportTraineeIds.length === 0) return;
    
    const currentConfig = serviceConfigs[activeServiceForTrainee];
    const currentTraineeNames = new Set(currentConfig.trainees.map(t => t.name.toLowerCase()));
    
    const traineesToAdd = availableTraineesToImport
      .filter(t => selectedImportTraineeIds.includes(t.name) && !currentTraineeNames.has(t.name.toLowerCase()))
      .map(t => ({ ...t, id: `TRN-IMP-${Date.now()}-${Math.random().toString(36).substr(2, 5)}` }));
    
    if (traineesToAdd.length > 0) {
      const updatedTrainees = [...currentConfig.trainees, ...traineesToAdd];
      setServiceConfigs(prev => ({
        ...prev,
        [activeServiceForTrainee]: {
          ...currentConfig,
          trainees: updatedTrainees,
          qty: updatedTrainees.length
        }
      }));
      toast({ title: "Corsisti Importati", description: `Aggiunti ${traineesToAdd.length} partecipanti.` });
    } else {
      toast({ title: "Nessun nuovo corsista", description: "I nominativi selezionati sono già presenti in questo corso." });
    }
    
    setIsImportTraineeOpen(false);
    setSelectedImportTraineeIds([]);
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
        const newTrainees = trainees.map(t => ({ 
          ...t, 
          id: `TRN-AI-${Math.random().toString(36).substr(2, 9)}`, 
          jobRole: "" 
        }));
        setServiceConfigs(prev => ({ 
          ...prev, 
          [activeServiceForTrainee]: { 
            ...currentConfig, 
            trainees: [...(currentConfig?.trainees || []), ...newTrainees], 
            qty: (currentConfig?.trainees.length || 0) + newTrainees.length 
          } 
        }));
        toast({ title: "AI: Estrazione Completata", description: `Rilevati ${trainees.length} corsisti.` });
      } catch (err) {
        toast({ title: "Errore Estrazione", description: "L'AI non è riuscita ad analizzare il documento.", variant: "destructive" });
      } finally {
        setIsExtractingTrainees(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSyncTraineesToAll = (sourceId: string) => {
    const sourceTrainees = serviceConfigs[sourceId]?.trainees || [];
    if (sourceTrainees.length === 0) {
      toast({ title: "Attenzione", description: "Inserisci almeno un corsista per copiare l'elenco.", variant: "destructive" });
      return;
    }

    const nextConfigs = { ...serviceConfigs };
    selectedServiceIds.forEach(id => {
      const s = catalogServices.find(x => x.id === id);
      if (s?.type === 'formazione' && id !== sourceId) {
        nextConfigs[id] = {
          ...nextConfigs[id],
          trainees: [...sourceTrainees],
          qty: sourceTrainees.length
        };
      }
    });
    setServiceConfigs(nextConfigs);
    toast({ title: "Corsisti Sincronizzati", description: "L'elenco è stato applicato a tutti i corsi di formazione selezionati." });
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

  const handleDownloadPdf = async () => {
    if (!viewingContract) return;
    setIsExporting(true);
    await downloadPdf('export-contract-container', `Contratto_${viewingContract.id}.pdf`);
    setIsExporting(false);
  };

  const handleDownloadTraineesPdf = async () => {
    if (!viewingContract) return;
    setIsExporting(true);
    await downloadPdf('export-trainee-list-container', `Adesione_Corsi_${viewingContract.id}.pdf`);
    setIsExporting(false);
  };

  const openAssignmentModal = (idx: number) => {
    const item = viewingContract?.items?.[idx];
    if (!item) return;
    setAssignmentTargetIdx(idx);
    setAssignDeadline(item.plannedDeadline || viewingContract?.endDate || "");
    setAssignNotes(item.assignmentNotes || "");
    setAssignUsers(item.assignedToIds || []);
    setAssignChecklist(item.operationalChecklist || []);
    setIsAssignmentModalOpen(true);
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
    toast({ title: "Pianificazione Salvata", description: "Lavorazione aggiornata correttamente." });
  };

  const handleReactivateTask = (idx: number) => {
    if (!viewingContractId || !viewingContract?.items) return;
    const newItems = [...viewingContract.items];
    newItems[idx] = { ...newItems[idx], status: 'in_progress' };
    updateJob(viewingContractId, { items: newItems });
    toast({ title: "Lavorazione Riattivata", description: "Lo stato è stato riportato 'In Corso'." });
  };

  const handleAddChecklistItem = () => {
    if (!newChecklistItem.trim()) return;
    const newItem: OperationalChecklistItem = {
      id: Date.now().toString(),
      label: newChecklistItem.trim(),
      completed: false
    };
    setAssignChecklist([...assignChecklist, newItem]);
    setNewChecklistItem("");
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
    toast({ title: "Note Aggiornate", description: "Istruzioni operative salvate correttamente." });
  };

  const handleAddDetailAttachment = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!viewingContractId || !e.target.files) return;
    const files = Array.from(e.target.files).map(file => ({
      name: file.name,
      size: (file.size / 1024).toFixed(1) + " KB",
      url: URL.createObjectURL(file)
    }));
    const currentAttachments = viewingContract?.attachments || [];
    updateJob(viewingContractId, { attachments: [...currentAttachments, ...files] });
    toast({ title: "Allegati Aggiunti", description: `Aggiunti ${files.length} file alla pratica.` });
  };

  const handleRemoveDetailAttachment = (idx: number) => {
    if (!viewingContractId || !viewingContract) return;
    const current = [...(viewingContract.attachments || [])];
    current.splice(idx, 1);
    updateJob(viewingContractId, { attachments: current });
    toast({ title: "Allegato Rimosso" });
  };

  const formatDateSafe = (dateStr?: string) => {
    if (!dateStr || dateStr.trim() === '') return '—';
    try {
      return format(parseISO(dateStr), 'dd/MM/yyyy');
    } catch (e) {
      return '—';
    }
  };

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

  const expectedPaymentStatus = useMemo(() => {
    const { total } = wizardFinancials;
    if (isInstallmentPlan) return 'pagamento_rateale';
    if (initialPayment >= total) return 'saldato';
    if (initialPayment > 0) return 'parziale';
    return 'non_saldato';
  }, [wizardFinancials, initialPayment, isInstallmentPlan]);

  const hasTraining = useMemo(() => {
    if (!viewingContract) return false;
    return viewingContract.items?.some(item => 
      catalogServices.find(s => s.id === item.serviceId)?.type === 'formazione'
    );
  }, [viewingContract, catalogServices]);

  const hasTrainingInWizard = useMemo(() => {
    return selectedServiceIds.some(id => 
      catalogServices.find(s => s.id === id)?.type === 'formazione'
    );
  }, [selectedServiceIds, catalogServices]);

  const trainingServicesCountInWizard = useMemo(() => {
    return selectedServiceIds.filter(id => 
      catalogServices.find(s => s.id === id)?.type === 'formazione'
    ).length;
  }, [selectedServiceIds, catalogServices]);

  const handleSendOtpViaWhatsApp = () => {
    const client = allClients.find(c => c.id === selectedClientId);
    if (!client || !client.phone) {
      toast({ title: "Errore", description: "Il cliente non ha un numero di cellulare registrato.", variant: "destructive" });
      return;
    }
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setRandomOtpCode(code);
    setIsOtpSent(true);
    setOtpTimestamp(new Date().toISOString());
    const message = `Gentile cliente, il tuo codice di validazione per il contratto Chemichal S.p.A. è: ${code}. Inseriscilo nel portale per completare la firma.`;
    const url = `https://wa.me/${client.phone.replace(/\s+/g, '')}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
    toast({ title: "Codice Inviato", description: `Controlla il dispositivo con WhatsApp per il codice: ${code}` });
  };

  const handlePaymentProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPaymentProof({
        name: `GIUSTIFICATIVO-${file.name}`,
        size: (file.size / 1024).toFixed(1) + " KB",
        url: URL.createObjectURL(file)
      });
      toast({ title: "Documento Acquisito", description: "Il giustificativo di pagamento verrà allegato al contratto." });
    }
  };

  const handleContractAttachmentsUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const newFiles = Array.from(files).map(file => ({
        name: file.name,
        size: (file.size / 1024).toFixed(1) + " KB",
        url: URL.createObjectURL(file)
      }));
      setAttachments(prev => [...prev, ...newFiles]);
      toast({ title: "Allegati Caricati", description: `Aggiunti ${newFiles.length} documenti alla pratica.` });
    }
  };

  const isStep6Valid = useMemo(() => {
    if (signatureMethod === 'grafica') return hasSignature;
    if (signatureMethod === 'otp') return isOtpSent && enteredOtpCode === randomOtpCode;
    return false;
  }, [signatureMethod, hasSignature, isOtpSent, enteredOtpCode, randomOtpCode]);

  const isStepValid = useMemo(() => {
    switch (step) {
      case 1:
        if (isAddingNewClient) return !!(newClientData.name && newClientData.vatNumber && newClientData.email);
        return !!selectedClientId;
      case 2:
        return selectedJobTypes.length === 1;
      case 3:
        return selectedServiceIds.length > 0;
      case 4:
        return selectedServiceIds.every(id => {
          const config = serviceConfigs[id];
          const s = catalogServices.find(x => x.id === id);
          const iisTraining = s?.type === 'formazione';
          // Per i servizi di formazione è obbligatorio inserire almeno un corsista
          if (iisTraining && (!config?.trainees || config.trainees.length === 0)) return false;
          return (config?.price ?? 0) >= 0;
        });
      case 5:
        if (isInstallmentPlan) {
          return installments.length > 0 && installments.every(i => i.amount > 0);
        }
        return !!paymentMethod && (initialPayment >= 0);
      case 6:
        return isStep6Valid;
      default:
        return true;
    }
  }, [step, selectedClientId, isAddingNewClient, newClientData, selectedJobTypes, selectedServiceIds, serviceConfigs, isStep6Valid, isInstallmentPlan, installments, paymentMethod, initialPayment, catalogServices]);

  const handleSaveManualPayment = () => {
    if (!viewingContractId || manualPayAmount <= 0) return;
    const contract = allJobs.find(j => j.id === viewingContractId);
    if (!contract) return;

    if (manualPayAmount > contractFinancials.remaining) {
      toast({
        title: "Importo non valido",
        description: `L'importo inserito (€${manualPayAmount.toLocaleString()}) supera il residuo da saldare (€${contractFinancials.remaining.toLocaleString()}).`,
        variant: "destructive"
      });
      return;
    }

    const newPayment: PaymentEntry = {
      id: `PAY-${Date.now()}`,
      date: manualPayDate,
      amount: manualPayAmount,
      method: manualPayMethod,
      note: manualPayNote
    };

    const updatedPayments = [...(contract.payments || []), newPayment];
    
    const totalPaid = updatedPayments.reduce((acc, p) => acc + p.amount, 0) + (contract.installments?.reduce((acc, i) => i.paid ? acc + i.amount : acc, 0) || 0);
    const subtotal = contract.items?.reduce((acc, item) => acc + (item.price * item.qty), 0) || 0;
    const tax = contract.items?.reduce((acc, item) => acc + ((item.price * item.qty) * (item.taxRate / 100)), 0) || 0;
    const totalContractValue = subtotal + tax - (contract.discount || 0);

    let newStatus: PaymentStatus = contract.paymentStatus || 'non_saldato';
    if (totalPaid >= totalContractValue) newStatus = 'saldato';
    else if (totalPaid > 0) newStatus = 'parziale';

    updateJob(viewingContractId, { 
      payments: updatedPayments,
      paymentStatus: newStatus
    });

    setIsAddPaymentOpen(false);
    setManualPayAmount(0);
    setManualPayNote("");
    toast({ title: "Pagamento Registrato", description: `Incassati €${newPayment.amount.toLocaleString()} in data ${newPayment.date}` });
  };

  const handleConfirmInstallment = () => {
    if (!viewingContractId || selectedInstallmentIdx === null) return;
    const contract = allJobs.find(j => j.id === viewingContractId);
    if (!contract) return;

    const updatedInstallments = [...(contract.installments || [])];
    const installment = updatedInstallments[selectedInstallmentIdx];
    
    updatedInstallments[selectedInstallmentIdx] = {
      ...installment,
      paid: true,
      date: actualCollectionDate
    };

    const newPaymentLog: PaymentEntry = {
      id: `PAY-INST-${Date.now()}`,
      date: actualCollectionDate,
      amount: installment.amount,
      method: contract.paymentMethod || 'bonifico',
      note: `Incasso Rata ${selectedInstallmentIdx + 1}`
    };

    const updatedPayments = [...(contract.payments || []), newPaymentLog];

    const totalPaid = updatedPayments.reduce((acc, p) => acc + p.amount, 0) + updatedInstallments.reduce((acc, i) => i.paid ? acc + i.amount : acc, 0);
    const subtotal = contract.items?.reduce((acc, item) => acc + (item.price * item.qty), 0) || 0;
    const tax = contract.items?.reduce((acc, item) => acc + ((item.price * item.qty) * (item.taxRate / 100)), 0) || 0;
    const totalContractValue = subtotal + tax - (contract.discount || 0);

    let newStatus: PaymentStatus = contract.paymentStatus || 'pagamento_rateale';
    if (totalPaid >= totalContractValue) newStatus = 'saldato';

    updateJob(viewingContractId, { 
      installments: updatedInstallments,
      payments: updatedPayments,
      paymentStatus: newStatus
    });

    setIsConfirmInstallmentOpen(false);
    setSelectedInstallmentIdx(null);
    toast({ title: "Rata Incassata", description: "Piano rateale aggiornato correttamente." });
  };

  const handleSaveInvoiceInfo = () => {
    if (!viewingContractId || !invoiceNumber) return;
    updateJob(viewingContractId, {
      invoiceInfo: {
        number: invoiceNumber,
        date: invoiceDate
      }
    });
    toast({ title: "Dati Fattura Salvati", description: "Riferimento fattura associato al contratto." });
  };

  const handleArchiveContract = (jobId: string) => {
    updateJob(jobId, { status: 'terminated' });
    toast({ title: "Contratto Archiviato", description: "La lavorazione è stata spostata nell'archivio storico." });
  };

  const handleDeletePermanent = (jobId: string) => {
    deleteJob(jobId);
    toast({
      title: "Contratto Eliminato",
      description: "Il protocollo e tutti i dati associati sono stati rimossi definitivamente.",
      variant: "destructive"
    });
  };

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Contratti Acquisiti</h1>
            <p className="text-muted-foreground font-medium">Gestione delle commesse e dei flussi di lavoro.</p>
          </div>
          <Button className="gap-2 rounded-xl shadow-lg" onClick={() => setIsNewJobOpen(true)}>
            <Plus className="h-4 w-4" /> Nuovo Contratto
          </Button>
        </div>

        {/* Filtri */}
        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
            <div className="space-y-1.5"><Label className="text-[10px] font-black text-muted-foreground uppercase">Protocollo</Label>
              <Input placeholder="es. PRT..." value={protocolFilter} onChange={e => setProtocolFilter(e.target.value)} className="h-9 text-xs" /></div>
            <div className="space-y-1.5"><Label className="text-[10px] font-black text-muted-foreground uppercase">Cliente</Label>
              <Input placeholder="Nome azienda..." value={clientFilter} onChange={e => setClientFilter(e.target.value)} className="h-9 text-xs" /></div>
            <div className="space-y-1.5"><Label className="text-[10px] font-black text-muted-foreground uppercase">Pagamento</Label>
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
            <div className="space-y-1.5"><Label className="text-[10px] font-black text-muted-foreground uppercase">Avanzamento</Label>
              <Select value={workFilter} onValueChange={setWorkFilter}>
                <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutto</SelectItem>
                  <SelectItem value="pending">Da iniziare</SelectItem>
                  <SelectItem value="in_progress">In corso</SelectItem>
                  <SelectItem value="completed">Completati</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {!isConsultant && (
              <div className="space-y-1.5">
                <Label className="text-[10px) font-black text-muted-foreground uppercase">Referente</Label>
                <Select value={createdByFilter} onValueChange={setCreatedByFilter}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti</SelectItem>
                    {teamUsers.map(u => (
                      <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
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
                      const progressValue = calculateJobProgress(contract.items);
                      return (
                        <TableRow key={contract.id} className="hover:bg-slate-50/50 transition-colors">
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
                              <Progress value={progressValue} className="h-1.5 w-24" />
                              <span className="text-[10px] font-bold text-muted-foreground">{progressValue}%</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-black text-primary">€{contract.value.toLocaleString('it-IT')}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              {progressValue === 100 && (
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-orange-600 hover:bg-orange-50" onClick={() => handleArchiveContract(contract.id)} title="Archivia">
                                  <Archive className="h-4 w-4" />
                                </Button>
                              )}
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(contract.id)}>
                                <Eye className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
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
                      <TableHead className="font-bold">Data Chiusura</TableHead>
                      <TableHead className="text-right font-bold">Importo</TableHead>
                      <TableHead className="text-right font-bold">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredArchivedJobs.map((contract) => {
                      const client = allClients.find(c => c.id === contract.clientId);
                      return (
                        <TableRow key={contract.id} className="opacity-80 group">
                          <TableCell className="font-mono text-xs font-bold text-slate-500">{contract.id}</TableCell>
                          <TableCell className="font-bold text-sm text-slate-700">{client?.name}</TableCell>
                          <TableCell className="text-xs">{contract.endDate}</TableCell>
                          <TableCell className="text-right font-black">€{contract.value.toLocaleString('it-IT')}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              {isSuperadmin && (
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity">
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent className="rounded-2xl border-none shadow-2xl bg-white p-6">
                                    <AlertDialogHeader>
                                      <div className="flex items-center gap-3 text-destructive mb-2">
                                        <div className="p-3 bg-red-100 rounded-2xl">
                                          <AlertTriangle className="h-6 w-6" />
                                        </div>
                                        <AlertDialogTitle className="text-2xl font-black tracking-tight">Eliminazione Definitiva</AlertDialogTitle>
                                      </div>
                                      <AlertDialogDescription asChild>
                                        <div className="text-sm font-medium text-slate-600 leading-relaxed">
                                          Sei assolutamente sicuro di voler eliminare il contratto <strong className="text-slate-900">{contract.id}</strong>?<br /><br />
                                          Questa azione rimuoverà <strong className="text-red-600">PERMANENTEMENTE</strong>:
                                          <ul className="list-disc list-inside mt-2 space-y-1 font-bold">
                                            <li>Tutti i servizi e le prestazioni incluse</li>
                                            <li>L'elenco dei corsisti e dei documenti di adesione</li>
                                            <li>Lo storico dei pagamenti e delle rate</li>
                                            <li>Tutti i messaggi e gli allegati interni</li>
                                          </ul>
                                          <span className="block mt-4 font-bold text-slate-800 italic bg-amber-50 p-2 rounded border border-amber-100">L'azione è irreversibile e i dati non potranno essere recuperati.</span>
                                        </div>
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-2xl border-t flex gap-2">
                                      <AlertDialogCancel className="rounded-xl font-bold border-none shadow-none bg-transparent hover:bg-slate-200">Annulla</AlertDialogCancel>
                                      <AlertDialogAction 
                                        className="rounded-xl font-black bg-red-600 hover:bg-red-700 shadow-lg shadow-red-100 px-8"
                                        onClick={() => handleDeletePermanent(contract.id)}
                                      >
                                        Elimina Tutto
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              )}
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(contract.id)}>
                                <Eye className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Wizard Nuovo Contratto */}
        <Dialog open={isNewJobOpen} onOpenChange={setIsNewJobOpen}>
          <DialogContent className="sm:max-w-[900px] max-h-[90vh] flex flex-col p-0 overflow-hidden rounded-2xl">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">Nuovo Contratto</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest">Step {step} di 6</DialogDescription>
                </div>
                <div className="flex gap-1">
                  {[1,2,3,4,5,6].map(s => (
                    <div key={s} className={cn("h-1.5 w-8 rounded-full transition-all", s <= step ? "bg-primary" : "bg-slate-200")} />
                  ))}
                </div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto p-8">
              {step === 1 && (
                <div className="space-y-6">
                  <div className="flex gap-4">
                    <Button variant={isAddingNewClient ? "outline" : "default"} className="flex-1 h-12 gap-2" onClick={() => setIsAddingNewClient(false)}>
                      <Search className="h-4 w-4" /> Cliente Esistente
                    </Button>
                    <Button variant={isAddingNewClient ? "default" : "outline"} className="flex-1 h-12 gap-2" onClick={() => setIsAddingNewClient(true)}>
                      <UserPlus className="h-4 w-4" /> Nuovo Cliente
                    </Button>
                  </div>
                  {!isAddingNewClient ? (
                    <div className="space-y-4">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Cerca azienda..." value={clientSearch} onChange={e => setClientSearch(e.target.value)} className="pl-10 h-11" />
                      </div>
                      <ScrollArea className="h-[300px] border rounded-xl p-2 bg-slate-50/50 shadow-inner overflow-hidden">
                        {accessibleClients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (
                          <div key={c.id} className={cn("p-4 rounded-lg cursor-pointer transition-all border mb-2 flex items-center justify-between group", selectedClientId === c.id ? "bg-primary text-white border-primary shadow-md" : "bg-white hover:bg-slate-50")} onClick={() => setSelectedClientId(c.id)}>
                            <div className="flex items-center gap-3">
                              <div className={cn("p-2 rounded-lg", selectedClientId === c.id ? "bg-white/20" : "bg-slate-100")}>
                                <Building2 className="h-5 w-5" />
                              </div>
                              <div>
                                <p className="font-bold text-sm leading-none mb-1">{c.name}</p>
                                <div className="flex flex-col gap-0.5">
                                  <p className={cn("text-[10px] font-mono", selectedClientId === c.id ? "text-white/70" : "text-muted-foreground")}>P.IVA: {c.vatNumber}</p>
                                  <p className={cn("text-[10px] italic", selectedClientId === c.id ? "text-white/60" : "text-muted-foreground/80")}>
                                    {c.address}, {c.city} ({c.province})
                                  </p>
                                </div>
                              </div>
                            </div>
                            {selectedClientId === c.id && <Check className="h-5 w-5" />}
                          </div>
                        ))}
                      </ScrollArea>
                    </div>
                  ) : (
                    <ClientForm formData={newClientData} setFormData={setNewClientData} />
                  )}
                </div>
              )}
              {step === 2 && (
                <div className="grid grid-cols-2 gap-6">
                  {['nuovo', 'rinnovo'].map(type => (
                    <button key={type} className={cn("p-8 rounded-2xl border-2 text-left transition-all group relative overflow-hidden", selectedJobTypes.includes(type) ? "border-primary bg-primary/5 shadow-inner" : "hover:border-slate-300 bg-white")} onClick={() => setSelectedJobTypes([type])}>
                      <div className={cn("p-3 rounded-xl w-fit mb-4 transition-colors", selectedJobTypes.includes(type) ? "bg-primary text-white" : "bg-slate-100 text-slate-500 group-hover:bg-slate-200")}>
                        {type === 'nuovo' ? <PlusCircle className="h-6 w-6" /> : <History className="h-6 w-6" />}
                      </div>
                      <p className="font-black uppercase text-xs tracking-widest mb-1">{type}</p>
                      {selectedJobTypes.includes(type) && <div className="absolute top-4 right-4 bg-primary text-white p-1 rounded-full"><Check className="h-3 w-3" /></div>}
                    </button>
                  ))}
                </div>
              )}
              {step === 3 && (
                <div className="flex gap-6 h-[500px]">
                  <div className="w-64 flex flex-col gap-2 pr-4 border-r overflow-y-auto">
                    <button 
                      className={cn("text-left px-4 py-3 rounded-xl text-xs font-bold transition-all border", activeCategory === 'all' ? "bg-primary text-white border-primary" : "bg-white border-transparent")} 
                      onClick={() => { setActiveCategory('all'); setActiveSubcategory('all'); }}
                    >
                      Tutte le Categorie
                    </button>
                    {catalogCategories.map(cat => (
                      <button 
                        key={cat.id} 
                        className={cn("text-left px-4 py-3 rounded-xl text-xs font-bold transition-all border", activeCategory === cat.name ? "bg-primary text-white border-primary" : "bg-white border-transparent")} 
                        onClick={() => { setActiveCategory(cat.name); setActiveSubcategory('all'); }}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>

                  <div className="flex-1 flex flex-col gap-6 overflow-hidden">
                    {selectedJobTypes.includes('rinnovo') && suggestedServices.length > 0 && activeCategory === 'all' && (
                      <div className="animate-in fade-in slide-in-from-top-4 duration-500 mb-2">
                        <div className="flex items-center gap-2 mb-3">
                          <Sparkles className="h-4 w-4 text-primary animate-pulse" />
                          <h4 className="text-[10px] font-black uppercase text-primary tracking-widest">Servizi Suggeriti dal Sistema (Storico Cliente)</h4>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {suggestedServices.map(sugg => {
                            const service = catalogServices.find(s => s.id === sugg.serviceId);
                            if (!service) return null;
                            const isTraining = service.type === 'formazione';
                            return (
                              <div 
                                key={`suggested-${sugg.serviceId}`} 
                                className={cn("p-4 border-2 rounded-xl cursor-pointer transition-all flex flex-col justify-between group h-full", selectedServiceIds.includes(sugg.serviceId) ? "border-primary bg-primary/5" : "bg-white border-primary/20 hover:border-primary shadow-sm")} 
                                onClick={() => toggleService(sugg.serviceId, sugg.trainees)}
                              >
                                <div className="flex items-start justify-between mb-2">
                                  <div className="flex items-center gap-3">
                                    <div className={cn("p-2 rounded-lg", selectedServiceIds.includes(service.id) ? "bg-primary text-white" : "bg-primary/10 text-primary")}>
                                      {isTraining ? <GraduateIcon className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
                                    </div>
                                    <div>
                                      <p className="text-sm font-bold text-slate-700 leading-tight">{service.name}</p>
                                      <Badge variant="outline" className="text-[8px] font-black uppercase mt-1 bg-primary text-white border-none">Rinnovo Consigliato</Badge>
                                    </div>
                                  </div>
                                  <Checkbox checked={selectedServiceIds.includes(service.id)} className="rounded-full h-5 w-5" />
                                </div>
                                
                                {isTraining && sugg.trainees && sugg.trainees.length > 0 && (
                                  <div className="mt-2 mb-3 space-y-1">
                                    <p className="text-[8px] font-black uppercase text-muted-foreground flex items-center gap-1">
                                      <Users className="h-2 w-2" /> Corsisti rilevati:
                                    </p>
                                    <div className="flex wrap gap-1">
                                      {sugg.trainees.map((t, tIdx) => (
                                        <Badge key={tIdx} variant="secondary" className="text-[8px] h-3.5 px-1 bg-blue-50 text-blue-700 border-none font-bold">
                                          {t.name}
                                        </Badge>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                <div className="mt-2 pt-2 border-t flex items-center justify-between">
                                  <div className="flex flex-col">
                                    <span className="text-[9px] font-black uppercase text-muted-foreground">Scadenza Precedente</span>
                                    <span className={cn("text-[10px] font-bold", sugg.isOverdue ? "text-red-600" : "text-slate-600")}>
                                      {sugg.lastEndDate ? format(parseISO(sugg.lastEndDate), 'dd/MM/yyyy') : 'N/D'}
                                    </span>
                                  </div>
                                  {sugg.isOverdue && (
                                    <Badge className="bg-red-100 text-red-700 border-red-200 text-[8px] font-black px-1.5 h-4">SCADUTA</Badge>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        <Separator className="my-6" />
                      </div>
                    )}

                    {activeCategory !== 'all' && (
                      <div className="flex flex-wrap gap-2 animate-in fade-in slide-in-from-left-2">
                        <button 
                          className={cn("px-3 py-1.5 rounded-full text-[10px] font-black uppercase transition-all border", activeSubcategory === 'all' ? "bg-primary text-white border-primary" : "bg-white text-slate-500 hover:bg-slate-50")}
                          onClick={() => setActiveSubcategory('all')}
                        >
                          Tutte le Sottocategorie
                        </button>
                        {catalogCategories.find(c => c.name === activeCategory)?.subcategories.map((sub, idx) => (
                          <button 
                            key={idx}
                            className={cn("px-3 py-1.5 rounded-full text-[10px] font-black uppercase transition-all border", activeSubcategory === sub ? "bg-primary text-white border-primary" : "bg-white text-slate-500 hover:bg-slate-50")}
                            onClick={() => setActiveSubcategory(sub)}
                          >
                            {sub}
                          </button>
                        ))}
                      </div>
                    )}

                    <ScrollArea className="flex-1 pr-2">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {catalogServices.filter(s => {
                          const matchesCat = activeCategory === 'all' || s.category === activeCategory;
                          const matchesSub = activeSubcategory === 'all' || s.subcategory === activeSubcategory;
                          return matchesCat && matchesSub;
                        }).map(service => (
                          <div 
                            key={service.id} 
                            className={cn("p-4 border rounded-xl cursor-pointer transition-all flex items-center justify-between group", selectedServiceIds.includes(service.id) ? "border-primary bg-primary/5" : "bg-white hover:border-slate-300")} 
                            onClick={() => toggleService(service.id)}
                          >
                            <div className="flex items-center gap-3">
                              <div className={cn("p-2 rounded-lg", selectedServiceIds.includes(service.id) ? "bg-primary text-white" : "bg-slate-100")}>
                                <ShieldCheck className="h-4 w-4" />
                              </div>
                              <div>
                                <p className="text-sm font-bold text-slate-700 leading-tight">{service.name}</p>
                                <div className="flex items-center gap-2 mt-1">
                                  <span className="text-[9px] font-black text-primary uppercase">€{service.price.toLocaleString('it-IT')}</span>
                                  {service.subcategory && (
                                    <Badge variant="outline" className="text-[8px] font-bold uppercase px-1 py-0 h-3.5 bg-slate-50 text-slate-400 border-slate-200">
                                      {service.subcategory}
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </div>
                            <Checkbox checked={selectedServiceIds.includes(service.id)} className="rounded-full" />
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                </div>
              )}
              {step === 4 && (
                <div className="space-y-10">
                  <div className="space-y-6">
                    <h3 className="text-sm font-black uppercase text-primary tracking-widest border-b pb-2 flex items-center gap-2">
                      <Briefcase className="h-4 w-4" /> Configurazione Servizi Inclusi
                    </h3>
                    {selectedServiceIds.map(id => {
                      const s = catalogServices.find(x => x.id === id);
                      const config = serviceConfigs[id];
                      const iisTraining = s?.type === 'formazione';
                      const hasNoTrainees = iisTraining && (!config?.trainees || config.trainees.length === 0);

                      return (
                        <Card key={id} className={cn("border-none shadow-sm bg-slate-50/50 overflow-hidden", hasNoTrainees && "ring-2 ring-red-200")}>
                          <CardHeader className="bg-white border-b py-3 px-4 flex flex-row items-center justify-between">
                            <div className="flex items-center gap-2">
                              {iisTraining ? <GraduateIcon className="h-4 w-4 text-primary" /> : <Briefcase className="h-4 w-4 text-primary" />}
                              <CardTitle className="text-sm font-bold">{s?.name}</CardTitle>
                            </div>
                            <div className="flex items-center gap-2">
                              {iisTraining && trainingServicesCountInWizard > 1 && config.trainees.length > 0 && (
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="h-7 text-[9px] font-black uppercase border-primary/20 text-primary hover:bg-primary/5 gap-1.5"
                                  onClick={() => handleSyncTraineesToAll(id)}
                                >
                                  <Copy className="h-3 w-3" /> Copia in tutti i corsi
                                </Button>
                              )}
                              {hasNoTrainees && (
                                <Badge variant="destructive" className="text-[8px] font-black uppercase animate-pulse">Inserimento Obbligatorio</Badge>
                              )}
                            </div>
                          </CardHeader>
                          <CardContent className="p-4 space-y-4">
                            <div className="grid grid-cols-3 gap-4">
                              <div className="space-y-1">
                                <Label className="text-[10px] font-black uppercase text-muted-foreground">Quantità</Label>
                                <Input 
                                  type="number" 
                                  min={1} 
                                  value={config.qty ?? 1} 
                                  onChange={e => {
                                    const val = parseInt(e.target.value);
                                    setServiceConfigs(prev => ({ ...prev, [id]: { ...prev[id], qty: isNaN(val) ? 1 : val } }));
                                  }} 
                                  disabled={iisTraining} 
                                  className="h-9 rounded-lg"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-[10px] font-black uppercase text-muted-foreground">Prezzo Unitario (€)</Label>
                                <Input 
                                  type="number" 
                                  value={config.price ?? 0} 
                                  onChange={e => {
                                    const val = parseFloat(e.target.value);
                                    setServiceConfigs(prev => ({ ...prev, [id]: { ...prev[id], price: isNaN(val) ? 0 : val } }));
                                  }} 
                                  className="h-9 rounded-lg"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-[10px] font-black uppercase text-muted-foreground">IVA (%)</Label>
                                <Select value={config.taxRate.toString()} onValueChange={v => setServiceConfigs(prev => ({ ...prev, [id]: { ...prev[id], taxRate: parseInt(v) } }))}>
                                  <SelectTrigger className="h-9 rounded-lg"><SelectValue /></SelectTrigger>
                                  <SelectContent><SelectItem value="22">22%</SelectItem><SelectItem value="10">10%</SelectItem></SelectContent>
                                </Select>
                              </div>
                            </div>
                            {iisTraining && (
                              <div className="pt-4 border-t space-y-4">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <h4 className="text-[10px] font-black uppercase text-slate-500">Corsisti ({config.trainees.length})</h4>
                                    {config.trainees.length === 0 && (
                                      <span className="text-[9px] text-red-500 font-bold italic flex items-center gap-1">
                                        <AlertCircle className="h-3 w-3" /> Inserisci almeno una persona
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex gap-2">
                                    <Button variant="outline" size="sm" className="h-8 text-[10px] font-bold" onClick={() => { setActiveServiceForTrainee(id); traineeFileInputRef.current?.click(); }} disabled={isExtractingTrainees}>
                                      {isExtractingTrainees ? <Loader2 className="h-3 w-3 animate-spin" /> : <Scan className="h-3 w-3" />} AI Scan
                                    </Button>
                                    <Button 
                                      variant="outline" 
                                      size="sm" 
                                      className="h-8 text-[10px] font-bold gap-1.5" 
                                      onClick={() => { setActiveServiceForTrainee(id); setIsImportTraineeOpen(true); }}
                                      disabled={availableTraineesToImport.length === 0}
                                    >
                                      <UserSearch className="h-3 w-3" /> Importa
                                    </Button>
                                    <Button size="sm" className="h-8 text-[10px] font-bold" onClick={() => { setEditingTraineeId(null); setActiveServiceForTrainee(id); setIsAddTraineeOpen(true); }}>Aggiungi</Button>
                                    <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*" onChange={handleExtractTrainees} />
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  {config.trainees.map(t => (
                                    <div key={t.id} className="bg-white p-2 rounded-lg border text-xs flex items-center justify-between">
                                      <span className="font-medium">{t.name}</span>
                                      <div className="flex gap-1">
                                        <Button variant="ghost" size="icon" className="h-6 w-6 text-primary" onClick={() => {
                                          setEditingTraineeId(t.id || null);
                                          setActiveServiceForTrainee(id);
                                          setNewTrainee(t);
                                          setIsAddTraineeOpen(true);
                                        }}>
                                          <Edit2 className="h-3 w-3" />
                                        </Button>
                                        <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => setServiceConfigs(prev => {
                                          const nextTrainees = prev[id].trainees.filter(x => x.id !== t.id);
                                          return { ...prev, [id]: { ...prev[id], trainees: nextTrainees, qty: Math.max(1, nextTrainees.length) } };
                                        })}>
                                          <Trash2 className="h-3 w-3" />
                                        </Button>
                                      </div>
                                    </div>
                                  ))}
                                  {config.trainees.length === 0 && (
                                    <div className="col-span-2 py-4 border border-dashed rounded-lg flex flex-col items-center justify-center text-muted-foreground italic">
                                      <UserPlus className="h-5 w-5 mb-1 opacity-20" />
                                      <p className="text-[10px] font-bold uppercase tracking-wider">Nessun corsista inserito</p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>

                  <div className="space-y-6 pt-6 border-t">
                    <h3 className="text-sm font-black uppercase text-primary tracking-widest flex items-center gap-2">
                      <Info className="h-4 w-4" /> Note e Documentazione Pratica
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-3">
                        <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-1">Comunicazioni all'Ufficio</Label>
                        <Textarea 
                          placeholder="Note operative (es. urgenze, dettagli sopralluogo...)"
                          className="min-h-[150px] rounded-2xl bg-slate-50 border-none shadow-inner p-4 text-sm"
                          value={officeNotes}
                          onChange={(e) => setOfficeNotes(e.target.value)}
                        />
                      </div>

                      <div className="space-y-4">
                        <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-1">Documentazione Allegata</Label>
                        <div 
                          className="border-2 border-dashed border-slate-200 rounded-2xl p-8 flex flex-col items-center justify-center bg-slate-50/50 hover:bg-slate-50 transition-colors cursor-pointer group"
                          onClick={() => contractAttachmentsRef.current?.click()}
                        >
                          <Paperclip className="h-10 w-10 text-slate-300 mb-2 group-hover:text-primary transition-colors" />
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Trascina o clicca per allegare file</p>
                          <input type="file" multiple className="hidden" ref={contractAttachmentsRef} onChange={handleContractAttachmentsUpload} />
                        </div>

                        {attachments.length > 0 && (
                          <div className="grid gap-2 max-h-[200px] overflow-y-auto pr-2">
                            {attachments.map((file, idx) => (
                              <div key={idx} className="flex items-center justify-between p-3 bg-white border rounded-xl shadow-sm animate-in zoom-in-95">
                                <div className="flex items-center gap-3">
                                  <div className="p-2 bg-primary/5 text-primary rounded-lg"><FileText className="h-4 w-4" /></div>
                                  <div className="flex flex-col">
                                    <span className="text-xs font-bold text-slate-700 truncate max-w-[180px]">{file.name}</span>
                                    <span className="text-[10px] text-muted-foreground font-black">{file.size}</span>
                                  </div>
                                </div>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-red-50" onClick={() => setAttachments(attachments.filter((_, i) => i !== idx))}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {step === 5 && (
                <div className="grid grid-cols-3 gap-8">
                  <div className="col-span-2 space-y-8">
                    <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label className="text-xs font-black uppercase text-muted-foreground">Somma Versata alla Firma (€)</Label>
                        <Input 
                          type="number" 
                          className="h-11 rounded-xl"
                          value={initialPayment ?? 0} 
                          disabled={paymentMethod === 'pos' && !isInstallmentPlan}
                          onChange={e => {
                            const val = parseFloat(e.target.value);
                            setInitialPayment(isNaN(val) ? 0 : val);
                          }} 
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-black uppercase text-muted-foreground">Metodo di Pagamento</Label>
                        <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                          <SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="bonifico">Bonifico</SelectItem>
                            <SelectItem value="contanti">Contanti</SelectItem>
                            <SelectItem value="assegno">Assegno</SelectItem>
                            <SelectItem value="pos">Carta / POS</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-4 pt-4 border-t">
                      <Label className="text-xs font-black uppercase text-primary tracking-widest">Regolazione Percentuale Imponibile Servizi</Label>
                      <div className="grid grid-cols-2 gap-6">
                        <RadioGroup value={adjustmentType} onValueChange={(v: any) => setAdjustmentType(v)} className="flex gap-4 items-center h-11">
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="discount" id="adj-discount" /><Label htmlFor="adj-discount" className="text-xs font-bold cursor-pointer">Sconto (%)</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="surcharge" id="adj-surcharge" /><Label htmlFor="adj-surcharge" className="text-xs font-bold cursor-pointer">Maggiorazione (%)</Label>
                          </div>
                        </RadioGroup>
                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground">Valore Regolazione (%)</Label>
                          <div className="relative">
                            <Input 
                              type="number" 
                              min={0}
                              max={100}
                              value={adjustmentAmount} 
                              onChange={e => setAdjustmentAmount(parseFloat(e.target.value) || 0)}
                              className="h-11 rounded-xl font-bold pr-8"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground font-black">%</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {['bonifico', 'contanti', 'assegno'].includes(paymentMethod) && (
                      <div className="space-y-4 pt-4 border-t animate-in slide-in-from-left-2">
                        <Label className="text-xs font-black uppercase text-primary tracking-widest">Dettagli Pagamento Manuale</Label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-1.5">
                            <Label className="text-[10px] uppercase font-bold text-muted-foreground">Note / Riferimenti</Label>
                            <Textarea 
                              placeholder="es. CRO bonifico, note incasso..." 
                              className="bg-slate-50 border-none shadow-inner h-24 text-sm"
                              value={paymentNote}
                              onChange={(e) => setPaymentNote(e.target.value)}
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[10px] uppercase font-bold text-muted-foreground">Giustificativo / Foto</Label>
                            <div 
                              className="border-2 border-dashed rounded-xl h-24 flex flex-col items-center justify-center bg-slate-50 hover:bg-white cursor-pointer transition-colors"
                              onClick={() => paymentProofInputRef.current?.click()}
                            >
                              {paymentProof ? (
                                <div className="flex items-center gap-2 text-xs font-bold text-green-600">
                                  <Check className="h-4 w-4" /> {paymentProof.name}
                                </div>
                              ) : (
                                <>
                                  <Upload className="h-6 w-6 text-slate-300 mb-1" />
                                  <span className="text-[10px] font-black text-slate-400 uppercase">Carica Doc/Foto</span>
                                </>
                              )}
                              <input type="file" className="hidden" ref={paymentProofInputRef} onChange={handlePaymentProofUpload} />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {paymentMethod === 'pos' && (
                      <div className="space-y-6 pt-4 border-t animate-in slide-in-from-left-2">
                        <div className="space-y-4">
                          <Label className="text-xs font-black uppercase text-primary tracking-widest">Modalità di Saldo Residuo</Label>
                          <RadioGroup value={isInstallmentPlan ? 'rateale' : 'unica'} onValueChange={(v) => setIsInstallmentPlan(v === 'rateale')} className="grid grid-cols-2 gap-4">
                            <div className={cn("p-4 border rounded-xl flex items-center space-x-2 cursor-pointer transition-all", !isInstallmentPlan && "border-primary bg-primary/5 shadow-sm")} onClick={() => setIsInstallmentPlan(false)}>
                              <RadioGroupItem value="unica" id="unica" /><Label htmlFor="unica" className="font-bold cursor-pointer">Unica Soluzione</Label>
                            </div>
                            <div className={cn("p-4 border rounded-xl flex items-center space-x-2 cursor-pointer transition-all", isInstallmentPlan && "border-primary bg-primary/5 shadow-sm")} onClick={() => setIsInstallmentPlan(true)}>
                              <RadioGroupItem value="rateale" id="rateale" /><Label htmlFor="rateale" className="font-bold cursor-pointer">Piano Rateale</Label>
                            </div>
                          </RadioGroup>
                        </div>

                        <Label className="text-xs font-black uppercase text-blue-600 flex items-center gap-2">
                          <CreditCard className="h-4 w-4" /> Dati Carta di Credito (Sandbox)
                        </Label>
                        <div className="p-6 bg-slate-50 border-2 rounded-2xl space-y-4">
                          <div className="space-y-1.5">
                            <Label className="text-[10px] uppercase font-bold text-muted-foreground">Numero Carta</Label>
                            <Input placeholder="**** **** **** ****" className="bg-white font-mono h-11" />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Scadenza (MM/AA)</Label>
                              <Input placeholder="MM / YY" className="bg-white text-center h-11" />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-[10px] uppercase font-bold text-muted-foreground">CVC</Label>
                              <Input placeholder="***" className="bg-white text-center h-11" />
                            </div>
                          </div>
                        </div>

                        {isInstallmentPlan && (
                          <div className="space-y-4 animate-in fade-in">
                            <div className="flex items-center justify-between bg-blue-50 p-4 rounded-xl border border-blue-100">
                              <div>
                                <Label className="text-xs font-black uppercase text-blue-700">Numero di Rate</Label>
                                <p className="text-[10px] text-blue-600 font-medium italic">Generazione automatica mensile.</p>
                              </div>
                              <Select value={numInstallments.toString()} onValueChange={(v) => setNumInstallments(parseInt(v))}>
                                <SelectTrigger className="w-32 bg-white rounded-xl h-10">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {[...Array(12)].map((_, i) => (
                                    <SelectItem key={i+1} value={(i+1).toString()}>{i+1} {i === 0 ? 'Rata' : 'Rate'}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            
                            <ScrollArea className="h-[250px] pr-4 border rounded-2xl p-4 bg-slate-50/50">
                              <div className="space-y-3">
                                {installments.map((inst, idx) => (
                                  <div key={idx} className="flex gap-3 items-end bg-white p-3 rounded-xl border group relative shadow-sm">
                                    <div className="flex-1 space-y-1">
                                      <Label className="text-[9px] font-black uppercase text-muted-foreground">Scadenza Rata {idx + 1}</Label>
                                      <Input type="date" value={inst.date} onChange={e => { const ni = [...installments]; ni[idx].date = e.target.value; setInstallments(ni); }} className="h-9 text-xs bg-slate-50 border-none shadow-inner" />
                                    </div>
                                    <div className="flex-1 space-y-1">
                                      <Label className="text-[9px] font-black uppercase text-muted-foreground">Importo (€)</Label>
                                      <Input 
                                        type="number" 
                                        value={inst.amount ?? 0} 
                                        onChange={e => {
                                          const ni = [...installments];
                                          const val = parseFloat(e.target.value);
                                          ni[idx].amount = isNaN(val) ? 0 : val;
                                          setInstallments(ni);
                                        }} 
                                        className="h-9 text-xs bg-slate-50 border-none shadow-inner font-bold"
                                      />
                                    </div>
                                    <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setInstallments(installments.filter((_, i) => i !== idx))}><Trash2 className="h-4 w-4" /></Button>
                                  </div>
                                ))}
                              </div>
                            </ScrollArea>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  
                  <div className="space-y-6">
                    <div className="bg-white p-8 rounded-3xl border-2 border-primary/10 shadow-xl flex flex-col h-fit sticky top-0">
                      <h3 className="font-black text-xs uppercase text-primary tracking-widest border-b border-primary/10 pb-3 mb-6">Riepilogo Economico</h3>
                      <div className="space-y-4">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-medium text-slate-500 uppercase tracking-wider">Imponibile Netto:</span>
                          <span className="font-black text-slate-800">€{wizardFinancials.subtotal.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-medium text-slate-500 uppercase tracking-wider">I.V.A. (Media):</span>
                          <span className="font-black text-slate-800">€{wizardFinancials.tax.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                        </div>
                        {adjustmentAmount > 0 && (
                          <div className={cn("flex justify-between items-center text-xs font-black p-2 rounded-lg", adjustmentType === 'discount' ? "bg-red-50 text-red-600" : "bg-green-50 text-green-600")}>
                            <span className="uppercase tracking-widest">{adjustmentType === 'discount' ? 'Sconto' : 'Maggiorazione'} ({adjustmentAmount}%)</span>
                            <span>{adjustmentType === 'discount' ? '-' : '+'} €{Math.abs(wizardFinancials.adjustmentValue).toLocaleString()}</span>
                          </div>
                        )}
                        <Separator className="my-2" />
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-black uppercase text-slate-900">Totale Contratto:</span>
                          <span className="text-xl font-black text-primary">€{wizardFinancials.total.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                        </div>
                        
                        <div className="pt-4 space-y-3 border-t-2 border-dashed">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-medium text-slate-500 uppercase tracking-wider">Somma Versata:</span>
                            <span className="font-black text-green-600">€{initialPayment.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                          </div>
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-medium text-slate-500 uppercase tracking-wider">Residuo da Saldare:</span>
                            <span className="font-black text-red-600">€{Math.max(0, wizardFinancials.total - initialPayment).toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                          </div>
                        </div>

                        <div className="pt-4">
                          <Badge className="w-full justify-center py-2 uppercase text-[10px] font-black rounded-xl border-none shadow-sm">
                            {expectedPaymentStatus.replace('_', ' ')}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {step === 6 && (
                <div className="space-y-8">
                  <div className="flex items-center justify-between border-b pb-4">
                    <h3 className="text-xl font-black tracking-tight flex items-center gap-3"><PenTool className="h-6 w-6 text-primary" />Sottoscrizione Documentazione</h3>
                  </div>
                  
                  {hasTrainingInWizard && (
                    <Alert className="bg-blue-50 border-blue-200">
                      <Info className="h-4 w-4 text-blue-600" />
                      <AlertDescription className="text-xs text-blue-800">
                        Questo contratto include corsi di formazione. Verrà generato automaticamente il modulo di <strong>Adesione Corsi Formazione</strong>.
                      </AlertDescription>
                    </Alert>
                  )}

                  <Tabs value={signatureMethod} onValueChange={(v: any) => setSignatureMethod(v)} className="w-full">
                    <TabsList className="grid w-full grid-cols-2 bg-slate-100 p-1 mb-8">
                      <TabsTrigger value="grafica" className="font-bold gap-2"><PenTool className="h-4 w-4" /> Firma Grafica</TabsTrigger>
                      <TabsTrigger value="otp" className="font-bold gap-2"><Smartphone className="h-4 w-4" /> WhatsApp OTP</TabsTrigger>
                    </TabsList>
                    <TabsContent value="grafica" className="space-y-6 animate-in fade-in">
                      <div className="bg-white border-2 rounded-2xl h-[300px] relative overflow-hidden shadow-inner">
                        <canvas ref={canvasRef} width={600} height={300} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={() => setIsDrawing(false)} onMouseLeave={() => setIsDrawing(false)} onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={() => setIsDrawing(false)} className="w-full h-full cursor-crosshair touch-none" />
                        {!hasSignature && <div className="absolute inset-0 flex flex-col items-center justify-center opacity-20 font-black uppercase tracking-widest pointer-events-none gap-2"><PenTool className="h-12 w-12" /><span>Sottoscrivi qui</span></div>}
                      </div>
                      <Button variant="ghost" size="sm" className="text-destructive font-bold uppercase text-[10px]" onClick={() => { const ctx = canvasRef.current?.getContext('2d'); ctx?.clearRect(0, 0, 600, 300); setHasSignature(false); }}><X className="h-3 w-3 mr-1" /> Cancella Firma</Button>
                    </TabsContent>
                    <TabsContent value="otp" className="space-y-6 animate-in fade-in">
                      <div className="max-w-md mx-auto p-8 bg-blue-50/50 border border-blue-100 rounded-3xl space-y-6 text-center shadow-sm">
                        <div className="p-4 bg-white rounded-2xl shadow-sm border border-blue-100 w-fit mx-auto"><MessageSquare className="h-8 w-8 text-blue-600" /></div>
                        <div className="space-y-2"><h4 className="font-bold text-slate-800">Sottoscrizione via WhatsApp</h4><p className="text-xs text-muted-foreground leading-relaxed">Genera un codice casuale da inviare al cliente ({allClients.find(c => c.id === selectedClientId)?.phone || "N/D"}).</p></div>
                        {!isOtpSent ? (
                          <Button className="w-full bg-blue-600 hover:bg-blue-700 h-11 font-bold rounded-xl gap-2 shadow-lg shadow-blue-100" onClick={handleSendOtpViaWhatsApp} disabled={!selectedClientId}><Send className="h-4 w-4" /> Invia Codice WhatsApp</Button>
                        ) : (
                          <div className="space-y-4 animate-in zoom-in duration-300">
                            <div className="space-y-2">
                              <Label className="text-[10px] font-black uppercase text-muted-foreground">Codice Ricevuto dal Cliente</Label>
                              <Input placeholder="123456" className="h-12 text-center text-xl font-black tracking-widest" value={enteredOtpCode} onChange={(e) => setEnteredOtpCode(e.target.value)} maxLength={6} />
                            </div>
                            {enteredOtpCode === randomOtpCode ? (
                              <div className="flex items-center justify-center gap-2 text-green-600 font-bold animate-in fade-in"><CheckCircle2 className="h-5 w-5" /> Codice Validato</div>
                            ) : (
                              enteredOtpCode.length === 6 && <div className="text-destructive text-[10px] font-bold">Codice non corretto</div>
                            )}
                          </div>
                        )}
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>
              )}
            </div>

            <DialogFooter className="p-6 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={() => step > 1 ? setStep(step - 1) : setIsNewJobOpen(false)}>{step === 1 ? "Annulla" : "Indietro"}</Button>
              {step < 6 ? (
                <Button className="px-8 font-bold" onClick={() => setStep(step + 1)} disabled={!isStepValid}>Prosegui</Button>
              ) : (
                <Button className="px-10 font-black" onClick={handleCreateJob} disabled={!isStep6Valid}>Finalizza Contratto</Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Aggiungi/Modifica Partecipante Corso */}
        <Dialog open={isAddTraineeOpen} onOpenChange={(open) => { setIsAddTraineeOpen(open); if(!open) setEditingTraineeId(null); }}>
          <DialogContent className="sm:max-w-[550px] rounded-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-xl font-black">
                {editingTraineeId ? <Edit2 className="h-5 w-5 text-primary" /> : <UserPlus className="h-5 w-5 text-primary" />} 
                {editingTraineeId ? 'Modifica Partecipante' : 'Aggiungi Partecipante Corso'}
              </DialogTitle>
            </DialogHeader>
            <div className="grid gap-6 py-4">
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Nominativo Completo</Label>
                <Input value={newTrainee.name} onChange={e => setNewTrainee({...newTrainee, name: e.target.value})} placeholder="Nome e Cognome" className="h-10 rounded-xl" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Luogo di Nascita</Label>
                  <Input value={newTrainee.birthPlace} onChange={e => setNewTrainee({...newTrainee, birthPlace: e.target.value})} placeholder="Comune" className="h-10 rounded-xl" />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Data di Nascita</Label>
                  <Input type="date" value={newTrainee.birthDate} onChange={e => setNewTrainee({...newTrainee, birthDate: e.target.value})} className="h-10 rounded-xl" />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Ruolo Aziendale</Label>
                <Input value={newTrainee.jobRole} onChange={e => setNewTrainee({...newTrainee, jobRole: e.target.value})} placeholder="es. Operaio, Impiegato, RSPP..." className="h-10 rounded-xl" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Email</Label>
                  <Input type="email" value={newTrainee.email} onChange={e => setNewTrainee({...newTrainee, email: e.target.value})} placeholder="nome@mail.it" className="h-10 rounded-xl" />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Recapito Telefonico</Label>
                  <Input value={newTrainee.phone} onChange={e => setNewTrainee({...newTrainee, phone: e.target.value})} placeholder="Cellulare" className="h-10 rounded-xl" />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsAddTraineeOpen(false)}>Annulla</Button>
              <Button onClick={handleAddTrainee} className="font-black px-8 rounded-xl">
                {editingTraineeId ? 'Aggiorna Dati' : 'Registra Corsista'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Importa Corsisti da altri servizi */}
        <Dialog open={isImportTraineeOpen} onOpenChange={setIsImportTraineeOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-2xl flex flex-col max-h-[80vh]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-xl font-black">
                <UserSearch className="h-5 w-5 text-primary" /> Importa Corsisti Esistenti
              </DialogTitle>
              <DialogDescription>
                Seleziona i nominativi già inseriti in altre lavorazioni di questo contratto.
              </DialogDescription>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto py-4">
              {availableTraineesToImport.length > 0 ? (
                <div className="space-y-2">
                  {availableTraineesToImport.map((t, idx) => (
                    <div 
                      key={idx} 
                      className={cn(
                        "flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer",
                        selectedImportTraineeIds.includes(t.name) ? "bg-primary/5 border-primary shadow-sm" : "bg-white hover:bg-slate-50"
                      )}
                      onClick={() => {
                        setSelectedImportTraineeIds(prev => 
                          prev.includes(t.name) ? prev.filter(id => id !== t.name) : [...prev, t.name]
                        );
                      }}
                    >
                      <Checkbox 
                        id={`import-${idx}`} 
                        checked={selectedImportTraineeIds.includes(t.name)}
                        onCheckedChange={() => {}} // Gestito dal div onClick
                      />
                      <div className="flex-1">
                        <Label htmlFor={`import-${idx}`} className="font-bold text-sm text-slate-700 cursor-pointer block">{t.name}</Label>
                        <p className="text-[10px] text-muted-foreground uppercase font-medium">{t.jobRole || 'Nessun ruolo'}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground italic flex flex-col items-center gap-3">
                  <Users className="h-10 w-10 opacity-10" />
                  <p className="text-sm">Nessun corsista inserito in altri servizi.</p>
                </div>
              )}
            </div>
            <DialogFooter className="pt-4 border-t">
              <Button variant="ghost" onClick={() => setIsImportTraineeOpen(false)}>Annulla</Button>
              <Button 
                onClick={handleImportTrainees} 
                disabled={selectedImportTraineeIds.length === 0}
                className="font-black px-8 rounded-xl"
              >
                Importa Selezionati ({selectedImportTraineeIds.length})
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Dettaglio Contratto */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-3xl border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm">
                    <Briefcase className="h-8 w-8" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <DialogTitle className="text-2xl font-black tracking-tight">Protocollo {viewingContract?.id}</DialogTitle>
                      <Badge variant="outline" className={cn(
                        "uppercase text-[9px] font-black tracking-widest h-5 px-2",
                        viewingContract?.status === 'active' ? "bg-green-50 text-green-700 border-green-200" :
                        viewingContract?.status === 'terminated' ? "bg-slate-50 text-slate-600 border-slate-200" :
                        "bg-blue-50 text-blue-700 border-blue-200"
                      )}>
                        {viewingContract?.status === 'active' ? 'Attivo' : viewingContract?.status === 'terminated' ? 'Archiviato' : 'In Corso'}
                      </Badge>
                    </div>
                    <DialogDescription className="font-bold text-xs uppercase text-slate-500 tracking-wide flex items-center gap-1.5">
                      <Building2 className="h-3 w-3" />
                      {allClients.find(c => c.id === viewingContract?.clientId)?.name}
                    </DialogDescription>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Button variant="outline" size="sm" className="gap-2 font-black text-[10px] uppercase rounded-xl h-10 px-5 shadow-sm hover:bg-slate-50" onClick={handleDownloadPdf} disabled={isExporting}>
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Scarica Contratto
                  </Button>
                </div>
              </div>
            </DialogHeader>
            
            <Tabs defaultValue="anteprima" className="flex-1 flex flex-col overflow-hidden">
              <div className="px-8 bg-white border-b shadow-sm relative z-10">
                <TabsList className="bg-transparent h-14 p-0 gap-8">
                  <TabsTrigger value="anteprima" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2">
                    <Eye className="h-4 w-4" /> Documento
                  </TabsTrigger>
                  {hasTraining && (
                    <TabsTrigger value="adesione-corsi" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2">
                      <GraduateIcon className="h-4 w-4" /> Adesione Corsi
                    </TabsTrigger>
                  )}
                  <TabsTrigger value="lavorazioni" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2">
                    <ClipboardList className="h-4 w-4" /> Lavorazioni
                  </TabsTrigger>
                  <TabsTrigger value="pagamenti" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2">
                    <Wallet className="h-4 w-4" /> Pagamenti
                  </TabsTrigger>
                  <TabsTrigger value="allegati" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2">
                    <Paperclip className="h-4 w-4" /> Note & Allegati
                  </TabsTrigger>
                  <TabsTrigger value="chat" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2">
                    <MessageSquare className="h-4 w-4" /> Chat
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="flex-1 overflow-hidden bg-slate-100/50">
                <TabsContent value="anteprima" className="h-full m-0 p-8 overflow-y-auto">
                  <div className="max-w-4xl mx-auto py-10">
                    <div id="export-contract-container" className="bg-white shadow-[0_0_50px_rgba(0,0,0,0.1)] mx-auto p-16 min-h-[1100px] border border-slate-200 max-w-[800px] text-slate-800 flex flex-col relative">
                      <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
                      
                      <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
                        <div className="space-y-2">
                          {logo && <img src={logo.imageUrl} alt="Logo" width={200} height={70} className="mb-4 object-contain" />}
                          <h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2>
                          <p className="text-[10px] leading-relaxed text-slate-500 font-bold max-w-[250px]">
                            Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                            P.IVA 01787260767 - Numero Verde 800980404
                          </p>
                        </div>
                        <div className="text-right space-y-1">
                          <h1 className="text-4xl font-black tracking-tighter uppercase text-slate-900">Contratto</h1>
                          <p className="text-sm font-black text-primary">RIF: {viewingContract?.id}</p>
                          <p className="text-[10px] font-bold text-slate-400">Emesso il {viewingContract?.startDate}</p>
                        </div>
                      </div>

                      <div className="space-y-12 flex-1">
                        <div className="grid grid-cols-2 gap-16">
                          <div className="space-y-4">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b border-primary/10 pb-1 tracking-widest">Committente</h3>
                            <div className="space-y-1">
                              <p className="text-xl font-black text-slate-800 leading-tight">
                                {allClients.find(c => c.id === viewingContract?.clientId)?.name}
                              </p>
                              <p className="text-xs text-slate-500 font-medium">
                                {allClients.find(c => c.id === viewingContract?.clientId)?.address}, {allClients.find(c => c.id === viewingContract?.clientId)?.city} ({allClients.find(c => c.id === viewingContract?.clientId)?.province})
                              </p>
                              <p className="text-[10px] font-mono font-bold text-slate-400 mt-2">
                                P.IVA: {allClients.find(c => c.id === viewingContract?.clientId)?.vatNumber}
                              </p>
                            </div>
                          </div>
                          <div className="space-y-4 text-right">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b border-primary/10 pb-1 tracking-widest">Consulente Referente</h3>
                            <div className="space-y-1">
                              <p className="text-sm font-black text-slate-800">
                                {users.find(u => u.id === viewingContract?.createdBy)?.name}
                              </p>
                              <p className="text-[10px] font-bold text-slate-400 uppercase">Chemichal S.p.A. - Divisione Tecnica</p>
                            </div>
                          </div>
                        </div>

                        <div className="rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
                          <Table>
                            <TableHeader className="bg-slate-50">
                              <TableRow className="border-none">
                                <TableHead className="text-[10px] font-black uppercase py-5 pl-8 text-slate-500">Descrizione Prestazione</TableHead>
                                <TableHead className="text-[10px] font-black text-center uppercase text-slate-500">Quantità</TableHead>
                                <TableHead className="text-[10px] font-black text-right uppercase pr-8 text-slate-500">Totale</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {viewingContract?.items?.map((item, idx) => (
                                <TableRow key={idx} className="border-slate-50">
                                  <TableCell className="py-6 pl-8">
                                    <p className="text-sm font-black text-slate-700 leading-tight">{item.name}</p>
                                    {item.description && (
                                      <p className="text-[10px] text-slate-400 mt-1 font-medium leading-relaxed italic max-w-[400px]">
                                        {item.description}
                                      </p>
                                    )}
                                  </TableCell>
                                  <TableCell className="text-center font-bold text-slate-600">{item.qty}</TableCell>
                                  <TableCell className="text-right pr-8 font-black text-slate-800">
                                    €{(item.price * item.qty).toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>

                        <div className="flex justify-end pt-6">
                          <div className="w-full max-w-[300px] space-y-3 bg-slate-50 p-8 rounded-3xl border border-slate-100">
                            <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                              <span>Imponibile</span>
                              <span>€{contractFinancials.subtotal.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                            </div>
                            <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                              <span>I.V.A. 22%</span>
                              <span>€{contractFinancials.tax.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                            </div>
                            {viewingContract && (viewingContract.discount ?? 0) > 0 && (
                              <div className="flex justify-between items-center text-[10px] font-black text-red-500 uppercase tracking-widest">
                                <span>Sconto</span>
                                <span>- €{viewingContract.discount?.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                              </div>
                            )}
                            <Separator className="bg-slate-200" />
                            <div className="flex justify-between items-center pt-2">
                              <span className="text-xs font-black uppercase text-slate-900 tracking-tighter">Totale Finale</span>
                              <span className="text-2xl font-black text-primary tracking-tighter">
                                €{contractFinancials.total.toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-24 grid grid-cols-2 gap-20">
                        <div className="space-y-10">
                          <div className="border-t-2 border-dashed border-slate-200 pt-4">
                            <p className="text-[8px] font-black uppercase text-slate-400 mb-12 tracking-widest">Firma per Accettazione (Il Committente)</p>
                            {viewingContract?.signature?.data ? (
                              <img src={viewingContract.signature.data} alt="Firma" className="h-16 object-contain grayscale" />
                            ) : viewingContract?.signature?.method === 'otp' ? (
                              <div className="bg-green-50/50 p-4 rounded-2xl border border-green-100 text-[9px] text-green-700 font-bold italic">
                                <p className="flex items-center gap-2 mb-1"><Smartphone className="h-3.5 w-3.5" /> Validato con OTP WhatsApp</p>
                                <p className="opacity-60">Cell: {viewingContract.signature.otpDetails?.phone}</p>
                                <p className="opacity-60">{format(parseISO(viewingContract.signature.otpDetails?.timestamp || new Date().toISOString()), 'dd/MM/yyyy HH:mm')}</p>
                              </div>
                            ) : (
                              <div className="h-16 flex items-center justify-center border-2 border-dashed border-slate-100 rounded-xl">
                                <p className="text-[10px] text-slate-300 font-black uppercase tracking-widest">In attesa di firma</p>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="space-y-10 text-right">
                          <div className="border-t-2 border-dashed border-slate-200 pt-4">
                            <p className="text-[8px] font-black uppercase text-slate-400 mb-12 tracking-widest">L'Incaricato Chemichal S.p.A.</p>
                            <p className="text-sm font-black text-slate-800 underline underline-offset-8 decoration-slate-200 decoration-2">
                              {users.find(u => u.id === viewingContract?.createdBy)?.name}
                            </p>
                          </div>
                        </div>
                      </div>
                      
                      <div className="mt-16 pt-8 border-t border-slate-50 flex justify-between items-center">
                        <p className="text-[7px] text-slate-300 font-bold uppercase tracking-tighter italic">Vinsystem 2.0 AI Management System - Documento Digitale</p>
                        <p className="text-[7px] text-slate-300 font-black">Pagina 1 di 1</p>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="adesione-corsi" className="h-full m-0 p-8 overflow-y-auto">
                  <div className="max-w-4xl mx-auto py-10 space-y-10">
                    <div className="flex justify-center">
                      <Button variant="outline" size="sm" className="gap-2 font-black text-[10px] uppercase rounded-xl h-10 px-6 shadow-md bg-white border-primary/20 text-primary" onClick={handleDownloadTraineesPdf} disabled={isExporting}>
                        {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Scarica Modulo Adesione PDF
                      </Button>
                    </div>

                    <div id="export-trainee-list-container" className="bg-white shadow-[0_0_50px_rgba(0,0,0,0.1)] mx-auto p-16 min-h-[1100px] border border-slate-200 max-w-[800px] text-slate-800 flex flex-col relative rounded-lg">
                      <div className="absolute top-0 left-0 w-full h-2 bg-blue-600" />
                      
                      <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
                        <div className="space-y-2">
                          {logo && <img src={logo.imageUrl} alt="Logo" width={200} height={70} className="mb-4 object-contain" />}
                          <h2 className="text-2xl font-black text-blue-700 uppercase">Chemichal S.p.A.</h2>
                          <p className="text-[10px] leading-relaxed text-slate-500 font-bold max-w-[250px]">
                            Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                            P.IVA 01787260767 - Divisione Formazione
                          </p>
                        </div>
                        <div className="text-right">
                          <h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900 leading-tight">Modulo Adesione<br />Corsi Formazione</h1>
                          <p className="text-sm font-bold text-blue-600 mt-2">RIF CONT: {viewingContract?.id}</p>
                        </div>
                      </div>

                      <div className="space-y-12 flex-1">
                        <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                          <h3 className="text-[10px] font-black uppercase text-blue-700 mb-3 tracking-widest">Dati Committente / Azienda</h3>
                          <div className="grid grid-cols-2 gap-8">
                            <div>
                              <p className="text-sm font-black text-slate-800">{allClients.find(c => c.id === viewingContract?.clientId)?.name}</p>
                              <p className="text-[10px] text-slate-500 font-medium">{allClients.find(c => c.id === viewingContract?.clientId)?.address}, {allClients.find(c => c.id === viewingContract?.clientId)?.city}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-[10px] font-bold text-slate-400 uppercase">Partita IVA</p>
                              <p className="text-xs font-mono font-bold text-slate-700">{allClients.find(c => c.id === viewingContract?.clientId)?.vatNumber}</p>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-10">
                          {viewingContract?.items?.filter(item => catalogServices.find(s => s.id === item.serviceId)?.type === 'formazione').map((course, idx) => (
                            <div key={idx} className="space-y-4">
                              <div className="flex items-center gap-3 border-b-2 border-slate-100 pb-2">
                                <GraduateIcon className="h-5 w-5 text-blue-600" />
                                <h4 className="text-md font-black text-slate-800 uppercase tracking-tight">{course.name}</h4>
                              </div>
                              
                              <div className="rounded-xl border border-slate-100 overflow-hidden shadow-sm">
                                <Table>
                                  <TableHeader className="bg-slate-50">
                                    <TableRow className="border-none">
                                      <TableHead className="text-[9px] font-black uppercase text-slate-500 py-3">Nominativo Partecipante</TableHead>
                                      <TableHead className="text-[9px] font-black uppercase text-slate-500 py-3">Nato a (Prov)</TableHead>
                                      <TableHead className="text-[9px] font-black uppercase text-slate-500 py-3">Data Nascita</TableHead>
                                      <TableHead className="text-[9px] font-black uppercase text-slate-500 py-3 text-right">Ruolo/Mansione</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {course.trainees?.map((t, tIdx) => (
                                      <TableRow key={tIdx} className="border-slate-50">
                                        <TableCell className="py-3 font-bold text-xs text-slate-700">{t.name}</TableCell>
                                        <TableCell className="py-3 text-[10px] font-medium text-slate-600">{t.birthPlace || '—'}</TableCell>
                                        <TableCell className="py-3 text-[10px] font-medium text-slate-600">{t.birthDate ? format(parseISO(t.birthDate), 'dd/MM/yyyy') : '—'}</TableCell>
                                        <TableCell className="py-3 text-[10px] font-black text-slate-500 text-right uppercase">{t.jobRole || 'Operaio'}</TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="mt-20 space-y-10">
                        <p className="text-[9px] leading-relaxed text-slate-400 italic">
                          Il sottoscritto Rappresentante Legale della ditta in indirizzo, conferma l'adesione ai corsi di formazione sopra indicati e autorizza il trattamento dei dati personali ai sensi del Regolamento UE 2016/679 (GDPR).
                        </p>
                        
                        <div className="grid grid-cols-2 gap-20">
                          <div className="border-t-2 border-dashed border-slate-200 pt-4">
                            <p className="text-[8px] font-black uppercase text-slate-400 mb-12 tracking-widest">Timbro e Firma Committente</p>
                            {viewingContract?.signature?.data ? (
                              <img src={viewingContract.signature.data} alt="Firma" className="h-16 object-contain grayscale" />
                            ) : viewingContract?.signature?.method === 'otp' ? (
                              <div className="text-[8px] text-green-600 font-bold italic">
                                Sottoscritto via OTP WhatsApp il {format(new Date(), 'dd/MM/yyyy')}
                              </div>
                            ) : (
                              <div className="h-16 flex items-center justify-center border-2 border-dashed border-slate-100 rounded-xl">
                                <p className="text-[10px] text-slate-200 font-black uppercase tracking-widest">Spazio per Firma</p>
                              </div>
                            )}
                          </div>
                          <div className="text-right border-t-2 border-dashed border-slate-200 pt-4">
                            <p className="text-[8px] font-black uppercase text-slate-400 mb-12 tracking-widest">L'Incaricato Chemichal S.p.A.</p>
                            <p className="text-sm font-black text-slate-800">{users.find(u => u.id === viewingContract?.createdBy)?.name}</p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-12 pt-6 border-t border-slate-50 flex justify-between items-center">
                        <p className="text-[7px] text-slate-300 font-bold uppercase tracking-tighter italic">Vinsystem 2.0 AI - Documento Adesione Corsi</p>
                        <p className="text-[7px] text-slate-300 font-black">Pagina 1 di 1</p>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="lavorazioni" className="h-full m-0 p-8 overflow-y-auto">
                  <div className="max-w-5xl mx-auto space-y-8">
                    <div className="flex items-center justify-between bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-blue-100 text-blue-600 rounded-2xl">
                          <ListTodo className="h-6 w-6" />
                        </div>
                        <div>
                          <h3 className="font-black text-lg text-slate-800">Piano Operativo</h3>
                          <p className="text-xs font-medium text-slate-500">Monitora lo stato di ogni singola prestazione inclusa nel contratto.</p>
                        </div>
                      </div>
                      <Badge variant="outline" className="font-black text-[10px] h-8 px-4 bg-slate-50 border-slate-200 text-slate-600 uppercase">
                        {viewingContract?.items?.length || 0} Task Totali
                      </Badge>
                    </div>

                    <div className="bg-white border border-slate-100 rounded-3xl shadow-sm overflow-hidden">
                      <Table>
                        <TableHeader className="bg-slate-50/50">
                          <TableRow className="border-b-slate-100">
                            <TableHead className="font-black uppercase text-[10px] py-5 pl-8 text-slate-500">Servizio</TableHead>
                            <TableHead className="font-black uppercase text-[10px] text-slate-500">Stato Avanzamento</TableHead>
                            <TableHead className="font-black uppercase text-[10px] text-slate-500">Responsabile Task</TableHead>
                            <TableHead className="text-right font-black uppercase text-[10px] pr-8 text-slate-500">Azioni</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {viewingContract?.items?.map((item, idx) => (
                            <TableRow key={idx} className="hover:bg-slate-50/30 transition-colors border-slate-50">
                              <TableCell className="py-6 pl-8">
                                <div className="space-y-1">
                                  <span className="font-black text-sm text-slate-700">{item.name}</span>
                                  <div className="flex items-center gap-3">
                                    <span className="text-[10px] text-slate-400 font-bold uppercase flex items-center gap-1">
                                      <Calendar className="h-2.5 w-2.5" /> Scadenza: {formatDateSafe(item.plannedDeadline || viewingContract.endDate)}
                                    </span>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-3">
                                  {getStatusBadge(item.status || 'pending')}
                                  {item.status === 'completed' && <CheckCircle2 className="h-4 w-4 text-green-500" />}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex -space-x-2">
                                  {item.assignedToIds?.length ? item.assignedToIds.map(id => {
                                    const u = users.find(x => x.id === id);
                                    return (
                                      <div key={id} className="h-8 w-8 rounded-full border-2 border-white bg-slate-100 flex items-center justify-center text-[9px] font-black text-slate-600 shadow-sm" title={u?.name}>
                                        {u?.name?.[0] || 'U'}
                                      </div>
                                    );
                                  }) : <span className="text-[10px] italic text-muted-foreground">Non assegnato</span>}
                                </div>
                              </TableCell>
                              <TableCell className="text-right pr-8">
                                <div className="flex justify-end gap-2">
                                  {item.status === 'completed' && isAdminOrOffice && (
                                    <Button variant="ghost" size="icon" className="h-9 w-9 text-primary bg-primary/5 hover:bg-primary/10 rounded-xl" onClick={() => handleReactivateTask(idx)} title="Riattiva Lavorazione">
                                      <RefreshCw className="h-4 w-4" />
                                    </Button>
                                  )}
                                  {isAdmin && (
                                    <Button variant="ghost" size="icon" className="h-9 w-9 text-primary hover:bg-slate-100 rounded-xl" onClick={() => openAssignmentModal(idx)} title="Pianifica / Assegna">
                                      <UserCog className="h-4 w-4" />
                                    </Button>
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="pagamenti" className="h-full m-0 p-8 overflow-y-auto">
                  <div className="max-w-5xl mx-auto space-y-10">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <Card className="border-none shadow-sm bg-white overflow-hidden">
                        <CardHeader className="bg-slate-50/50 pb-2">
                          <CardTitle className="text-[10px] font-black uppercase text-slate-500 tracking-widest flex items-center gap-2">
                            <Euro className="h-3 w-3" /> Valore Contratto
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-4">
                          <p className="text-3xl font-black text-slate-800 tracking-tighter">€{contractFinancials.total.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</p>
                          <div className="mt-2 flex items-center gap-2">
                            <Badge className="bg-blue-50 text-blue-700 border-none font-black text-[8px] uppercase">{viewingContract?.paymentMethod}</Badge>
                          </div>
                        </CardContent>
                      </Card>
                      <Card className="border-none shadow-sm bg-white overflow-hidden">
                        <CardHeader className="bg-green-50/50 pb-2">
                          <CardTitle className="text-[10px] font-black uppercase text-green-600 tracking-widest flex items-center gap-2">
                            <CheckCircle2 className="h-3 w-3" /> Somma Incassata
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-4">
                          <p className="text-3xl font-black text-green-600 tracking-tighter">€{contractFinancials.paid.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</p>
                          <p className="text-[10px] font-bold text-slate-400 mt-2 uppercase tracking-tight">{( (contractFinancials.paid / contractFinancials.total) * 100 ).toFixed(0)}% del totale</p>
                        </CardContent>
                      </Card>
                      <Card className="border-none shadow-sm bg-white overflow-hidden">
                        <CardHeader className="bg-red-50/50 pb-2">
                          <CardTitle className="text-[10px] font-black uppercase text-red-600 tracking-widest flex items-center gap-2">
                            <Wallet className="h-3 w-3" /> Residuo a Saldo
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-4">
                          <p className="text-3xl font-black text-red-600 tracking-tighter">€{contractFinancials.remaining.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</p>
                          <Badge variant={contractFinancials.remaining > 0 ? 'destructive' : 'default'} className="mt-2 uppercase text-[8px] font-black">
                            {viewingContract?.paymentStatus?.replace('_', ' ')}
                          </Badge>
                        </CardContent>
                      </Card>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                      <div className="lg:col-span-2 space-y-6">
                        <div className="flex items-center justify-between">
                          <h3 className="font-black text-lg flex items-center gap-3 text-slate-800">
                            <Calculator className="h-6 w-6 text-primary" />
                            Piano di Ammortamento
                          </h3>
                          {isAdmin && contractFinancials.remaining > 0 && (
                            <Button size="sm" className="h-9 gap-2 rounded-xl font-bold" onClick={() => setIsAddPaymentOpen(true)}>
                              <Plus className="h-4 w-4" /> Registra Pagamento
                            </Button>
                          )}
                        </div>

                        {viewingContract?.installments && viewingContract.installments.length > 0 ? (
                          <div className="bg-white border border-slate-100 rounded-3xl shadow-sm overflow-hidden">
                            <Table>
                              <TableHeader className="bg-slate-50/50">
                                <TableRow className="border-none">
                                  <TableHead className="text-[10px] font-black uppercase pl-8 text-slate-500">Rata</TableHead>
                                  <TableHead className="text-[10px] font-black uppercase text-slate-500">Scadenza</TableHead>
                                  <TableHead className="text-[10px] font-black uppercase text-slate-500">Importo</TableHead>
                                  <TableHead className="text-[10px] font-black uppercase text-slate-500 text-center">Stato</TableHead>
                                  <TableHead className="text-right font-black uppercase text-[10px] pr-8 text-slate-500">Azioni</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {viewingContract.installments.map((inst, i) => (
                                  <TableRow key={i} className="border-slate-50">
                                    <TableCell className="pl-8 py-5">
                                      <span className="font-black text-sm text-slate-700">Rata #{i + 1}</span>
                                    </TableCell>
                                    <TableCell className="text-xs font-medium text-slate-500">{formatDateSafe(inst.date)}</TableCell>
                                    <TableCell className="font-black text-sm text-slate-800">€{inst.amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>
                                    <TableCell className="text-center">
                                      {inst.paid ? (
                                        <Badge className="bg-green-100 text-green-700 border-none font-black text-[8px] uppercase">Saldata</Badge>
                                      ) : (
                                        <Badge variant="outline" className="bg-slate-50 text-slate-400 border-slate-200 font-black text-[8px] uppercase">Pendente</Badge>
                                      )}
                                    </TableCell>
                                    <TableCell className="text-right pr-8">
                                      {isAdmin && !inst.paid && (
                                        <Button size="sm" variant="outline" className="h-8 rounded-lg font-black text-[9px] uppercase border-primary/20 text-primary hover:bg-primary/5" onClick={() => { setSelectedInstallmentIdx(i); setIsConfirmInstallmentOpen(true); }}>
                                          Incassa Rata
                                        </Button>
                                      )}
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        ) : (
                          <div className="bg-white border-2 border-dashed border-slate-100 rounded-3xl p-16 flex flex-col items-center justify-center text-center">
                            <CreditCard className="h-12 w-12 text-slate-200 mb-4" />
                            <p className="text-sm font-bold text-slate-400">Nessun piano rateale attivo per questa pratica.</p>
                          </div>
                        )}
                      </div>

                      <div className="space-y-6">
                        <h3 className="font-black text-lg text-slate-800 flex items-center gap-2">
                          <History className="h-5 w-5 text-slate-400" /> Movimenti
                        </h3>
                        <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-6">
                          {viewingContract?.payments && viewingContract.payments.length > 0 ? (
                            viewingContract.payments.sort((a,b) => b.date.localeCompare(a.date)).map((pay, i) => (
                              <div key={pay.id} className="relative pl-6 pb-6 border-l-2 border-slate-100 last:pb-0 last:border-l-transparent">
                                <div className="absolute -left-[9px] top-0 h-4 w-4 rounded-full bg-white border-2 border-green-500 shadow-sm" />
                                <div className="space-y-1">
                                  <div className="flex justify-between items-center">
                                    <span className="text-xs font-black text-slate-800">€{pay.amount.toLocaleString('it-IT')}</span>
                                    <span className="text-[9px] font-bold text-slate-400 uppercase">{formatDateSafe(pay.date)}</span>
                                  </div>
                                  <p className="text-[10px] font-medium text-slate-500 leading-tight">{pay.note || 'Incasso registrato'}</p>
                                  <Badge className="bg-slate-50 text-slate-400 border-none text-[7px] font-black uppercase px-1.5 h-3.5 tracking-tighter">
                                    {pay.method}
                                  </Badge>
                                </div>
                              </div>
                            ))
                          ) : (
                            <p className="text-xs italic text-slate-400 text-center py-4">Nessun movimento registrato.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="allegati" className="h-full m-0 p-8 overflow-y-auto">
                  <div className="max-w-4xl mx-auto space-y-12">
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 text-primary">
                          <div className="p-2.5 bg-primary/10 rounded-xl shadow-sm">
                            <Info className="h-6 w-6" />
                          </div>
                          <h3 className="font-black text-xl uppercase tracking-tight text-slate-800">Istruzioni Operative</h3>
                        </div>
                        {(isAdmin || isSuperadmin || viewingContract?.createdBy === currentUserProfile?.id) && (
                          <Button size="sm" variant="outline" className="h-9 font-black text-[10px] uppercase rounded-xl px-5 shadow-sm bg-white" onClick={handleUpdateDetailNotes}>
                            Salva Istruzioni
                          </Button>
                        )}
                      </div>
                      <Textarea 
                        value={editedOfficeNotes}
                        onChange={(e) => setEditedOfficeNotes(e.target.value)}
                        placeholder="Inserisci note tecniche o istruzioni operative per chi dovrà gestire la pratica..."
                        className="min-h-[180px] bg-white border-2 border-slate-100 shadow-inner p-6 text-sm font-medium rounded-3xl leading-relaxed focus-visible:ring-primary/20 focus-visible:border-primary/30"
                      />
                    </div>

                    <Separator className="bg-slate-200/50" />

                    <div className="space-y-8">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 text-primary">
                          <div className="p-2.5 bg-primary/10 rounded-xl shadow-sm">
                            <Paperclip className="h-6 w-6" />
                          </div>
                          <h3 className="font-black text-xl uppercase tracking-tight text-slate-800">Fascicolo Digitale</h3>
                        </div>
                        <Badge variant="secondary" className="font-black text-[10px] px-3 h-6 bg-slate-100 text-slate-500 uppercase">
                          {(viewingContract?.attachments || []).length} Documenti
                        </Badge>
                      </div>

                      <div 
                        className="border-2 border-dashed border-slate-200 rounded-[2.5rem] p-12 flex flex-col items-center justify-center bg-white hover:bg-primary/[0.02] hover:border-primary/30 transition-all cursor-pointer group shadow-sm"
                        onClick={() => updateAttachmentsRef.current?.click()}
                      >
                        <div className="p-5 bg-slate-50 rounded-full mb-4 group-hover:bg-primary/10 group-hover:scale-110 transition-all duration-300">
                          <Upload className="h-10 w-10 text-slate-300 group-hover:text-primary transition-colors" />
                        </div>
                        <p className="text-sm font-black text-slate-600 uppercase tracking-widest">Trascina o clicca per aggiungere nuovi file</p>
                        <p className="text-[10px] text-slate-400 font-bold mt-2 uppercase">PDF, Immagini, Word (Max 10MB)</p>
                        <input type="file" multiple className="hidden" ref={updateAttachmentsRef} onChange={handleAddDetailAttachment} />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {(viewingContract?.attachments || []).map((file, i) => (
                          <div key={i} className="flex items-center justify-between p-5 bg-white border border-slate-100 rounded-3xl shadow-sm hover:ring-4 ring-primary/5 transition-all group">
                            <div className="flex items-center gap-4">
                              <div className="p-3.5 bg-slate-50 rounded-2xl text-slate-400 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                                <FileText className="h-6 w-6" />
                              </div>
                              <div className="flex flex-col min-w-0">
                                <span className="text-sm font-black text-slate-700 truncate max-w-[180px] leading-tight mb-0.5">{file.name}</span>
                                <span className="text-[10px] text-muted-foreground uppercase font-black">{file.size}</span>
                              </div>
                            </div>
                            <div className="flex gap-1.5">
                              <Button variant="ghost" size="icon" className="h-10 w-10 text-primary bg-slate-50 hover:bg-primary hover:text-white rounded-xl shadow-sm" onClick={() => { if(file.url) window.open(file.url, '_blank'); }}>
                                <FileDown className="h-5 w-5" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-10 w-10 text-destructive opacity-0 group-hover:opacity-100 transition-opacity bg-red-50 hover:bg-red-500 hover:text-white rounded-xl" onClick={() => handleRemoveDetailAttachment(i)}>
                                <Trash2 className="h-5 w-5" />
                              </Button>
                            </div>
                          </div>
                        ))}
                        {(!viewingContract?.attachments || viewingContract.attachments.length === 0) && (
                          <div className="col-span-2 py-20 flex flex-col items-center justify-center text-muted-foreground italic bg-white/50 border-2 border-dashed border-slate-100 rounded-[2.5rem]">
                            <Paperclip className="h-12 w-12 mb-4 opacity-10" />
                            <p className="text-sm font-bold opacity-30 uppercase tracking-widest">Nessun documento allegato alla pratica</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="chat" className="h-full m-0 p-8 flex flex-col overflow-hidden">
                  <div className="max-w-4xl mx-auto w-full flex-1 flex flex-col overflow-hidden bg-white rounded-[2.5rem] shadow-xl border border-slate-100 p-8">
                    <div className="flex-1 overflow-y-auto mb-8 pr-4 space-y-8 scrollbar-hide">
                      {viewingContract?.internalMessages?.map((msg, i) => {
                        const isMe = msg.authorId === currentUserProfile?.id;
                        const author = users.find(u => u.id === msg.authorId);
                        return (
                          <div key={i} className={cn("flex flex-col max-w-[80%]", isMe ? "ml-auto items-end" : "mr-auto items-start")}>
                            <div className={cn(
                              "px-6 py-5 rounded-3xl shadow-md text-sm font-medium leading-relaxed relative", 
                              isMe ? "bg-primary text-white rounded-tr-none shadow-primary/20" : "bg-slate-50 border border-slate-100 text-slate-700 rounded-tl-none"
                            )}>
                              {msg.text}
                            </div>
                            <div className="flex items-center gap-2 mt-2.5 px-2">
                              <span className="text-[9px] font-black uppercase text-slate-400 tracking-widest">{author?.name}</span>
                              <div className="h-1 w-1 rounded-full bg-slate-200" />
                              <span className="text-[9px] font-bold text-slate-300">{msg.date}</span>
                            </div>
                          </div>
                        );
                      })}
                      {(!viewingContract?.internalMessages || viewingContract.internalMessages.length === 0) && (
                        <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-30 text-center">
                          <div className="p-8 bg-slate-50 rounded-full mb-6">
                            <MessageSquare className="h-16 w-12" />
                          </div>
                          <p className="text-sm font-black uppercase tracking-[0.2em] mb-2">Canale Comunicazioni Interne</p>
                          <p className="text-xs font-medium italic">Avvia un dialogo con i collaboratori su questa specifica pratica.</p>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex gap-4 items-center bg-slate-50 p-3 rounded-2xl border border-slate-100 shadow-inner">
                      <Input 
                        placeholder="Digita un messaggio per i colleghi..." 
                        className="border-none bg-transparent shadow-none focus-visible:ring-0 text-sm font-medium h-12 px-4"
                        value={chatMessage}
                        onChange={e => setChatMessage(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
                      />
                      <Button 
                        size="icon" 
                        className="rounded-xl h-12 w-12 shrink-0 shadow-lg shadow-primary/20 transition-all hover:scale-105 active:scale-95"
                        onClick={handleSendMessage} 
                        disabled={!chatMessage.trim()}
                      >
                        <Send className="h-5 w-5" />
                      </Button>
                    </div>
                  </div>
                </TabsContent>
              </div>
            </Tabs>
            
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex items-center justify-center">
              <Button variant="outline" className="font-black text-xs uppercase tracking-widest rounded-2xl h-12 px-12 shadow-sm hover:bg-white border-slate-200" onClick={() => setViewingContractId(null)}>Chiudi Dettaglio Pratica</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Conferma Rata */}
        <Dialog open={isConfirmInstallmentOpen} onOpenChange={setIsConfirmInstallmentOpen}>
          <DialogContent className="sm:max-w-[400px] rounded-3xl">
            <DialogHeader className="pt-4"><DialogTitle className="font-black text-xl text-center">Conferma Incasso Rata</DialogTitle></DialogHeader>
            <div className="py-8 space-y-6">
              <div className="space-y-3">
                <Label className="text-[10px] uppercase font-black text-slate-500 tracking-widest ml-1">Data Effettiva Incasso</Label>
                <Input type="date" value={actualCollectionDate} onChange={e => setActualCollectionDate(e.target.value)} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold" />
              </div>
              <Alert className="bg-green-50 border-green-100 rounded-2xl py-3">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-[10px] text-green-800 font-bold">L'operazione aggiornerà lo stato del contratto e registrerà il movimento nello storico.</AlertDescription>
              </Alert>
            </div>
            <DialogFooter className="flex flex-row gap-3">
              <Button variant="ghost" className="flex-1 font-bold rounded-xl" onClick={() => setIsConfirmInstallmentOpen(false)}>Annulla</Button>
              <Button onClick={handleConfirmInstallment} className="flex-1 font-black px-8 rounded-xl bg-green-600 hover:bg-green-700 shadow-lg shadow-green-100">Conferma Rata</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Registrazione Pagamento Manuale */}
        <Dialog open={isAddManualPaymentOpen} onOpenChange={setIsAddPaymentOpen}>
          <DialogContent className="sm:max-w-[450px] rounded-3xl overflow-hidden p-0 border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary/10 text-primary rounded-2xl">
                  <Wallet className="h-6 w-6" />
                </div>
                <DialogTitle className="text-2xl font-black tracking-tight">Nuovo Incasso</DialogTitle>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Data</Label>
                  <Input type="date" value={manualPayDate} onChange={e => setManualPayDate(e.target.value)} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner" />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Metodo</Label>
                  <Select value={manualPayMethod} onValueChange={setManualPayMethod}>
                    <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none shadow-inner">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bonifico">Bonifico</SelectItem>
                      <SelectItem value="contanti">Contanti</SelectItem>
                      <SelectItem value="assegno">Ansegno</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Importo (€)</Label>
                <Input type="number" value={manualPayAmount} onChange={e => setManualPayAmount(parseFloat(e.target.value))} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner text-lg font-black" />
                <p className="text-[10px] text-red-500 font-bold italic">Residuo massimo: €{contractFinancials.remaining.toLocaleString()}</p>
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Note / Causale</Label>
                <Textarea value={manualPayNote} onChange={e => setManualPayNote(e.target.value)} placeholder="Inserisci dettagli sull'incasso..." className="rounded-xl bg-slate-50 border-none shadow-inner h-24 text-sm" />
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => setIsAddPaymentOpen(false)}>Annulla</Button>
              <Button onClick={handleSaveManualPayment} disabled={manualPayAmount <= 0} className="font-black px-10 rounded-xl h-12 shadow-lg shadow-primary/20">Registra Incasso</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODAL PIANIFICAZIONE / ASSEGNAZIONE LAVORAZIONE */}
        <Dialog open={isAssignmentModalOpen} onOpenChange={setIsAssignmentModalOpen}>
          <DialogContent className="sm:max-w-[750px] max-h-[90vh] flex flex-col p-0 overflow-hidden rounded-3xl border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-primary/5">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-md">
                  <UserCog className="h-7 w-7" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">Pianificazione Attività</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">
                    {assignmentTargetIdx !== null && viewingContract?.items?.[assignmentTargetIdx]?.name}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto p-8 bg-slate-50/30">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div className="space-y-2">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest ml-1">Assegna Collaboratori</Label>
                    <div className="p-4 bg-white rounded-2xl border-2 border-slate-100 shadow-sm space-y-3 max-h-[300px] overflow-y-auto">
                      {users.filter(u => u.role === 'ufficio' || u.role === 'consulente' || u.role === 'superadmin').map(user => (
                        <div key={user.id} className="flex items-center space-x-3 p-2 rounded-xl hover:bg-slate-50 transition-all cursor-pointer group" onClick={() => {
                          const next = assignUsers.includes(user.id) ? assignUsers.filter(id => id !== user.id) : [...assignUsers, user.id];
                          setAssignUsers(next);
                        }}>
                          <Checkbox 
                            id={`assign-${user.id}`} 
                            checked={assignUsers.includes(user.id)}
                            onCheckedChange={() => {}} // Gestito dal div onClick
                          />
                          <div className="flex-1">
                            <Label htmlFor={`assign-${user.id}`} className="font-bold text-sm text-slate-700 cursor-pointer block">{user.name}</Label>
                            <p className="text-[9px] text-muted-foreground uppercase font-black">{user.role}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest ml-1">Data Scadenza prevista</Label>
                    <div className="relative">
                      <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary" />
                      <Input 
                        type="date" 
                        value={assignDeadline} 
                        onChange={e => setAssignDeadline(e.target.value)} 
                        className="h-12 rounded-xl bg-white border-2 border-slate-100 pl-12 font-bold shadow-sm focus-visible:ring-primary/20"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest ml-1">Checklist Operativa</Label>
                      <Badge variant="secondary" className="font-black text-[9px] px-2">{assignChecklist.length} PUNTI</Badge>
                    </div>
                    <div className="bg-white rounded-2xl border-2 border-slate-100 shadow-sm overflow-hidden">
                      <div className="p-4 space-y-3 max-h-[250px] overflow-y-auto">
                        {assignChecklist.map((item, idx) => (
                          <div key={item.id} className="flex items-center gap-3 p-2.5 bg-slate-50 rounded-xl group/check animate-in slide-in-from-right-2">
                            <span className="flex-1 text-xs font-bold text-slate-600 leading-tight">{item.label}</span>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive opacity-0 group-hover/check:opacity-100 transition-opacity" onClick={() => setAssignChecklist(assignChecklist.filter((_, i) => i !== idx))}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        ))}
                        {assignChecklist.length === 0 && (
                          <div className="text-center py-8 text-muted-foreground italic space-y-2">
                            <ListTodo className="h-8 w-8 mx-auto opacity-10" />
                            <p className="text-[10px] font-bold uppercase tracking-wider">Nessuna procedura impostata</p>
                          </div>
                        )}
                      </div>
                      <div className="p-3 bg-slate-100/50 border-t flex gap-2">
                        <Input 
                          placeholder="Nuova voce checklist..." 
                          className="h-9 text-xs border-none bg-white shadow-inner"
                          value={newChecklistItem}
                          onChange={e => setNewChecklistItem(e.target.value)}
                          onKeyDown={e => e.key === 'Enter' && handleAddChecklistItem()}
                        />
                        <Button size="sm" className="h-9 px-3 rounded-lg" onClick={handleAddChecklistItem}>
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest ml-1">Istruzioni Operative Specifiche</Label>
                    <Textarea 
                      placeholder="Indica al collaboratore eventuali dettagli extra o modalità di esecuzione..." 
                      className="min-h-[120px] rounded-2xl border-2 border-slate-100 shadow-sm text-sm font-medium p-4 focus-visible:ring-primary/20"
                      value={assignNotes}
                      onChange={e => setAssignNotes(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => setIsAssignmentModalOpen(false)}>Annulla</Button>
              <Button onClick={handleSaveAssignment} className="bg-primary hover:bg-primary/90 text-white font-black px-10 rounded-2xl shadow-lg shadow-primary/20 h-12 gap-2 transition-all hover:scale-[1.02]">
                Salva Pianificazione <Check className="h-4 w-4" />
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
