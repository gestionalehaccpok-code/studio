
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
  ClipboardList, Link2, ChevronLeft, ChevronDown, ChevronUp, UserSearch,
  Users, AlertCircle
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
  AlertDialogDescription, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger 
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { addMonths, format, parseISO, isBefore, startOfDay } from "date-fns";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { 
  Contract, PaymentStatus, Installment, ContractLineItem, 
  TraineeInfo, Client, OperationalChecklistItem, PaymentEntry 
} from "@/lib/types";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser, useFirestore } from "@/firebase";
import ClientForm from "@/components/clients/ClientForm";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { downloadPdf } from "@/lib/pdf-export";
import { cn } from "@/lib/utils";
import { PlaceHolderImages } from "@/lib/placeholder-images";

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
  const [step, setStep] = useState(1);
  const [clientSearch, setClientSearch] = useState("");
  const [searchService, setSearchService] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [isAddingNewClient, setIsAddingNewClient] = useState(false);
  const [selectedJobTypes, setSelectedJobTypes] = useState<string[]>([]);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [serviceConfigs, setServiceConfigs] = useState<Record<string, ServiceConfig>>({});
  const [officeNotes, setOfficeNotes] = useState("");
  const [attachments, setAttachments] = useState<Array<{ name: string, size: string, url?: string }>>([]);
  const wizardFileInputRef = useRef<HTMLInputElement>(null);
  
  // Proposed services filtering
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
  const updateAttachmentsRef = useRef<HTMLInputElement>(null);

  // Pool for trainees in session
  const [traineePool, setTraineePool] = useState<TraineeInfo[]>([]);
  const [selectedImportIds, setSelectedImportIds] = useState<string[]>([]);

  // Economic States
  const [adjustmentType, setAdjustmentType] = useState<'discount' | 'surcharge'>('discount');
  const [adjustmentAmount, setAdjustmentAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("bonifico");
  const [initialPayment, setInitialPayment] = useState(0);
  const [isInstallmentPlan, setIsInstallmentPlan] = useState(false);
  const [numInstallments, setNumInstallments] = useState(1);
  const [installments, setInstallments] = useState<Installment[]>([]);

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

  // Viewing state
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const viewingContract = useMemo(() => 
    allJobs.find(j => j.id === viewingContractId) || null, 
    [allJobs, viewingContractId]
  );

  // Detail View States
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

  // Payment Management States
  const [isAddManualPaymentOpen, setIsAddPaymentOpen] = useState(false);
  const [manualPayDate, setManualPayDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [manualPayAmount, setManualPayAmount] = useState(0);
  const [manualPayMethod, setManualPayMethod] = useState("bonifico");
  const [manualPayNote, setManualPayNote] = useState("");

  const [isConfirmInstallmentOpen, setIsConfirmInstallmentOpen] = useState(false);
  const [isInstallmentActivationOpen, setIsInstallmentActivationOpen] = useState(false);
  const [numNewInstallments, setNumNewInstallments] = useState(3);
  const [selectedInstallmentIdx, setSelectedInstallmentIdx] = useState<number | null>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (viewingContract) {
      setEditedOfficeNotes(viewingContract.officeNotes || "");
    }
  }, [viewingContract]);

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
  }, [isInstallmentPlan, numInstallments, wizardFinancials]);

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
      if (job.status !== 'active') return false;
      if (currentUserProfile.role === 'consulente' && job.createdBy !== currentUserProfile.id) return false;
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

  const accessibleClients = useMemo(() => {
    if (!currentUserProfile) return [];
    const { role, id: myId, managedConsultantIds = [] } = currentUserProfile;
    if (['superadmin', 'ufficio'].includes(role)) return allClients;
    const myTeamIds = [myId, ...managedConsultantIds];
    return allClients.filter(c => (c.assignedUserIds || []).some(uid => myTeamIds.includes(uid)));
  }, [allClients, currentUserProfile]);

  const [newClientData, setNewClientData] = useState<Partial<Client>>({
    name: "", vatNumber: "", address: "", city: "", province: "", email: "", phone: "", isLegalSameAsOperating: true
  });

  const handleSendOtpViaWhatsApp = () => {
    let phone = "";
    if (isAddingNewClient) {
      phone = newClientData.phone || "";
    } else {
      const client = allClients.find(c => c.id === selectedClientId);
      phone = client?.phone || "";
    }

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

  const handleCreateJob = () => {
    if (!currentUserProfile) return;
    let finalClientId = selectedClientId;
    let clientName = "";

    if (isAddingNewClient) {
      const newId = `CLI-${Date.now()}`;
      const superAdminIds = users.filter(u => u.role === 'superadmin').map(u => u.id);
      const clientToRegister: Client = {
        id: newId,
        name: newClientData.name!,
        legalRepresentative: newClientData.legalRepresentative || "",
        vatNumber: newClientData.vatNumber!,
        address: newClientData.address || "",
        city: newClientData.city || "",
        province: newClientData.province || "",
        isLegalSameAsOperating: newClientData.isLegalSameAsOperating || false,
        pec: "", sdi: "", email: newClientData.email!, phone: newClientData.phone || "",
        contractIds: [],
        assignedUserIds: Array.from(new Set([...superAdminIds, currentUserProfile.id])),
        createdAt: format(new Date(), 'yyyy-MM-dd'),
      };
      addClient(clientToRegister);
      finalClientId = newId;
      clientName = clientToRegister.name;
    } else {
      clientName = allClients.find(c => c.id === selectedClientId)?.name || "Cliente";
    }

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
      installments: isInstallmentPlan ? installments : [],
      payments: initialPayment > 0 ? [{ id: 'P-INITIAL', date: format(new Date(), 'yyyy-MM-dd'), amount: initialPayment, method: paymentMethod, note: 'Acconto alla firma' }] : [],
      items: items,
      clauses: [],
      paymentStatus: pStatus,
      createdBy: currentUserProfile.id,
      officeNotes: officeNotes,
      attachments: attachments,
      signature: signatureMethod === 'grafica' 
        ? { method: 'grafica', data: canvasRef.current?.toDataURL() } 
        : { method: 'otp', otpDetails: { code: randomOtpCode, phone: (isAddingNewClient ? newClientData.phone : allClients.find(c => c.id === selectedClientId)?.phone) || "", timestamp: otpTimestamp || new Date().toISOString() } }
    };

    addJob(newJob);
    toast({ title: "Contratto Creato", description: `Protocollo ${newJob.id} attivato.` });
    setIsNewJobOpen(false);
    resetWizard();
  };

  const resetWizard = () => {
    setStep(1); setClientSearch(""); setSearchService(""); setSelectedClientId(null); setIsAddingNewClient(false);
    setSelectedJobTypes([]); setSelectedServiceIds([]); setServiceConfigs({});
    setAdjustmentType('discount'); setAdjustmentAmount(0); setInitialPayment(0); setIsInstallmentPlan(false); setInstallments([]);
    setNumInstallments(1); setOfficeNotes(""); setAttachments([]); setHasSignature(false); setIsDrawing(false);
    setRandomOtpCode(""); setEnteredOtpCode(""); setIsOtpSent(false); setTraineePool([]);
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

    // Add to pool
    if (!traineePool.some(t => t.name.toLowerCase() === newTrainee.name.toLowerCase())) {
      setTraineePool(prev => [...prev, traineeWithId]);
    }

    setNewTrainee({ name: "", birthPlace: "", birthDate: "", jobRole: "", phone: "", email: "" });
    setIsAddTraineeOpen(false);
  };

  const handleSaveEditTrainee = () => {
    if (!editingTrainee || !editingTrainee.id) return;

    // 1. Update Pool
    setTraineePool(prev => prev.map(t => t.id === editingTrainee.id ? editingTrainee : t));

    // 2. Update all service configs (propagate changes)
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
    toast({ title: "Anagrafica Aggiornata", description: "Le modifiche sono state applicate a tutti i corsi associati." });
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
    toast({ title: "Corsisti Importati", description: `Aggiunti ${traineesToImport.length} nuovi corsisti.` });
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

        // Add to pool
        setTraineePool(prev => {
          const next = [...prev];
          newTrainees.forEach(nt => {
            if (!next.some(t => t.name.toLowerCase() === nt.name.toLowerCase())) {
              next.push(nt);
            }
          });
          return next;
        });

        toast({ title: "AI Scan Completato", description: `Estratti ${trainees.length} corsisti.` });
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
      toast({ title: "File aggiunti", description: `${newFiles.length} documenti pronti per il caricamento.` });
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
    toast({ title: "Pianificazione Salvata" });
  };

  const handleReactivateTask = (idx: number) => {
    if (!viewingContractId || !viewingContract?.items) return;
    const newItems = [...viewingContract.items];
    newItems[idx] = { ...newItems[idx], status: 'in_progress' };
    updateJob(viewingContractId, { items: newItems });
    toast({ title: "Lavorazione Riattivata" });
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

  const handleAddDetailAttachment = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!viewingContractId || !e.target.files) return;
    const files = Array.from(e.target.files).map(file => ({
      name: file.name, size: (file.size / 1024).toFixed(1) + " KB", url: URL.createObjectURL(file)
    }));
    const currentAttachments = viewingContract?.attachments || [];
    updateJob(viewingContractId, { attachments: [...currentAttachments, ...files] });
    toast({ title: "Allegati Aggiunti" });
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
    try { return format(parseISO(dateStr), 'dd/MM/yyyy'); } catch (e) { return '—'; }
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
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black text-muted-foreground uppercase">Protocollo</Label>
              <Input placeholder="es. PRT..." value={protocolFilter} onChange={e => setProtocolFilter(e.target.value)} className="h-9 text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black text-muted-foreground uppercase">Cliente</Label>
              <Input placeholder="Nome azienda..." value={clientFilter} onChange={e => setClientFilter(e.target.value)} className="h-9 text-xs" />
            </div>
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
                <SelectContent>
                  <SelectItem value="all">Tutto</SelectItem>
                  <SelectItem value="pending">Da iniziare</SelectItem>
                  <SelectItem value="in_progress">In corso</SelectItem>
                  <SelectItem value="completed">Completati</SelectItem>
                </SelectContent>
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
              <Archive className="h-4 w-4" /> Archivio Storico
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
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(contract.id)}>
                              <Eye className="h-4 w-4" />
                            </Button>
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
          <DialogContent className="sm:max-w-[950px] max-h-[90vh] flex flex-col p-0 overflow-hidden rounded-2xl">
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
                <div className="space-y-8">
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
                      <ScrollArea className="h-[250px] border rounded-xl p-2 bg-slate-50/50 shadow-inner">
                        {accessibleClients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (
                          <div key={c.id} className={cn("p-4 rounded-lg cursor-pointer transition-all border mb-2 flex items-center justify-between group", selectedClientId === c.id ? "bg-primary text-white border-primary shadow-md" : "bg-white hover:bg-slate-50")} onClick={() => setSelectedClientId(c.id)}>
                            <div className="flex items-center gap-3">
                              <div className={cn("p-2 rounded-lg", selectedClientId === c.id ? "bg-white/20" : "bg-slate-100")}>
                                <Building2 className="h-5 w-5" />
                              </div>
                              <div>
                                <p className="font-bold text-sm leading-none mb-1">{c.name}</p>
                                <p className={cn("text-[10px] font-mono", selectedClientId === c.id ? "text-white/70" : "text-muted-foreground")}>P.IVA: {c.vatNumber}</p>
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
                  <Separator />
                  <div className="space-y-4">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground px-1">Tipologia Pratica</Label>
                    <div className="grid grid-cols-2 gap-4">
                      {['nuovo', 'rinnovo'].map(type => (
                        <button key={type} className={cn("p-6 rounded-xl border-2 text-left transition-all relative overflow-hidden", selectedJobTypes.includes(type) ? "border-primary bg-primary/5 shadow-inner" : "hover:border-slate-300 bg-white")} onClick={() => setSelectedJobTypes([type])}>
                          <div className={cn("p-2 rounded-lg w-fit mb-3", selectedJobTypes.includes(type) ? "bg-primary text-white" : "bg-slate-100 text-slate-500")}>
                            {type === 'nuovo' ? <PlusCircle className="h-5 w-5" /> : <History className="h-5 w-5" />}
                          </div>
                          <p className="font-black uppercase text-[10px] tracking-widest">{type}</p>
                          {selectedJobTypes.includes(type) && <div className="absolute top-3 right-3 bg-primary text-white p-1 rounded-full"><Check className="h-3 w-3" /></div>}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="flex gap-6 h-[550px]">
                  <div className="w-64 flex flex-col gap-2 pr-4 border-r overflow-y-auto">
                    <Label className="text-[10px] font-black uppercase text-muted-foreground mb-2 px-2">Categorie</Label>
                    <button className={cn("text-left px-4 py-3 rounded-xl text-xs font-bold transition-all border", activeCategory === 'all' ? "bg-primary text-white border-primary shadow-sm" : "bg-white border-transparent hover:bg-slate-50")} onClick={() => { setActiveCategory('all'); setActiveSubcategory('all'); }}>
                      Tutte le Categorie
                    </button>
                    {catalogCategories.map(cat => (
                      <button key={cat.id} className={cn("text-left px-4 py-3 rounded-xl text-xs font-bold transition-all border", activeCategory === cat.name ? "bg-primary text-white border-primary shadow-sm" : "bg-white border-transparent hover:bg-slate-50")} onClick={() => { setActiveCategory(cat.name); setActiveSubcategory('all'); }}>
                        {cat.name}
                      </button>
                    ))}
                  </div>
                  <div className="flex-1 flex flex-col gap-6 overflow-hidden">
                    <div className="space-y-4">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Cerca servizio..." className="pl-10 h-11 rounded-xl bg-slate-50 border-none shadow-inner" value={searchService} onChange={(e) => setSearchService(e.target.value)} />
                      </div>
                      {activeCategory !== 'all' && (
                        <div className="flex flex-wrap gap-2">
                          <button className={cn("px-3 py-1.5 rounded-full text-[10px] font-black uppercase transition-all border", activeSubcategory === 'all' ? "bg-primary text-white border-primary" : "bg-white text-slate-500 hover:bg-slate-50 border-slate-200")} onClick={() => setActiveSubcategory('all')}>Tutte</button>
                          {catalogCategories.find(c => c.name === activeCategory)?.subcategories.map((sub, idx) => (
                            <button key={idx} className={cn("px-3 py-1.5 rounded-full text-[10px] font-black uppercase transition-all border", activeSubcategory === sub ? "bg-primary text-white border-primary" : "bg-white text-slate-500 hover:bg-slate-50 border-slate-200")} onClick={() => setActiveSubcategory(sub)}>{sub}</button>
                          ))}
                        </div>
                      )}
                    </div>
                    <ScrollArea className="flex-1 pr-2">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pb-4">
                        {catalogServices.filter(s => {
                          const matchesCat = activeCategory === 'all' || s.category === activeCategory;
                          const matchesSub = activeSubcategory === 'all' || s.subcategory === activeSubcategory;
                          const matchesSearch = !searchService || s.name.toLowerCase().includes(searchService.toLowerCase());
                          return matchesCat && matchesSub && matchesSearch;
                        }).map(service => (
                          <div key={service.id} className={cn("p-4 border rounded-xl cursor-pointer transition-all flex items-center justify-between group", selectedServiceIds.includes(service.id) ? "border-primary bg-primary/5 shadow-sm" : "bg-white hover:border-slate-300")} onClick={() => toggleService(service.id)}>
                            <div className="flex items-center gap-3">
                              <div className={cn("p-2 rounded-lg transition-colors", selectedServiceIds.includes(service.id) ? "bg-primary text-white" : "bg-slate-100 group-hover:bg-slate-200")}>
                                {service.type === 'formazione' ? <GraduationCap className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-slate-700 leading-tight truncate max-w-[180px]">{service.name}</p>
                                <div className="flex items-center gap-2 mt-1">
                                  <span className="text-[9px] font-black text-primary uppercase">€{service.price.toLocaleString('it-IT')}</span>
                                </div>
                              </div>
                            </div>
                            <Checkbox checked={selectedServiceIds.includes(service.id)} className="rounded-full pointer-events-none" />
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-10">
                  <div>
                    <h3 className="text-lg font-black tracking-tight">Configurazione Prestazioni</h3>
                    <p className="text-xs text-muted-foreground">Definisci prezzi, quantità e partecipanti per ogni servizio inserito.</p>
                  </div>
                  
                  <div className="space-y-6">
                    {selectedServiceIds.map((id) => {
                      const service = catalogServices.find(s => s.id === id);
                      const config = serviceConfigs[id];
                      const isTraining = service?.type === 'formazione';
                      
                      return (
                        <div key={id} className="p-6 border rounded-2xl bg-white shadow-sm space-y-6 relative group">
                          <div className="flex justify-between items-start">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-primary/10 text-primary rounded-lg">
                                {isTraining ? <GraduationCap className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
                              </div>
                              <div>
                                <p className="font-black text-slate-800">{service?.name}</p>
                                <p className="text-[10px] text-muted-foreground uppercase font-bold">{service?.category} / {service?.subcategory}</p>
                              </div>
                            </div>
                            <Button variant="ghost" size="icon" className="text-destructive h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => toggleService(id)}><Trash2 className="h-4 w-4" /></Button>
                          </div>

                          <div className="grid grid-cols-3 gap-6 pt-4 border-t border-dashed">
                            <div className="space-y-1.5">
                              <Label className="text-[10px] font-black uppercase text-muted-foreground">Prezzo Unitario (€)</Label>
                              <Input 
                                type="number" 
                                value={config.price} 
                                onChange={(e) => setServiceConfigs(prev => ({ ...prev, [id]: { ...config, price: parseFloat(e.target.value) || 0 } }))}
                                className="h-9 font-bold bg-slate-50 border-none shadow-inner"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-[10px] font-black uppercase text-muted-foreground">Quantità</Label>
                              <Input 
                                type="number" 
                                value={config.qty} 
                                readOnly={isTraining}
                                onChange={(e) => setServiceConfigs(prev => ({ ...prev, [id]: { ...config, qty: parseInt(e.target.value) || 1 } }))}
                                className={cn("h-9 font-bold bg-slate-50 border-none shadow-inner", isTraining && "opacity-50 cursor-not-allowed")}
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-[10px] font-black uppercase text-muted-foreground">Totale Parziale</Label>
                              <div className="h-9 flex items-center px-3 bg-slate-100 rounded-lg text-sm font-black text-slate-700">
                                €{(config.price * config.qty).toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                              </div>
                            </div>
                          </div>

                          {isTraining && (
                            <div className="pt-6 border-t space-y-4">
                              <div className="flex items-center justify-between">
                                <Label className="text-sm font-black uppercase text-primary flex items-center gap-2">
                                  <Users className="h-4 w-4" /> Gestione Corsisti ({config.trainees.length})
                                </Label>
                                <div className="flex gap-2">
                                  <Button variant="outline" size="sm" className="h-8 gap-2 text-[10px] font-bold" onClick={() => { setActiveServiceForTrainee(id); setIsImportTraineeOpen(true); }}>
                                    <Users className="h-3 w-3" /> Importa
                                  </Button>
                                  <Button variant="outline" size="sm" className="h-8 gap-2 text-[10px] font-bold" onClick={() => { setActiveServiceForTrainee(id); traineeFileInputRef.current?.click(); }} disabled={isExtractingTrainees}>
                                    {isExtractingTrainees ? <Loader2 className="h-3 w-3 animate-spin" /> : <Scan className="h-3 w-3" />} AI Scan
                                  </Button>
                                  <Button size="sm" className="h-8 gap-2 text-[10px] font-bold" onClick={() => { setActiveServiceForTrainee(id); setIsAddTraineeOpen(true); }}>
                                    <Plus className="h-3 w-3" /> Aggiungi
                                  </Button>
                                </div>
                              </div>
                              
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                                {config.trainees.map((t, tIdx) => (
                                  <div key={tIdx} className="p-3 bg-slate-50 rounded-xl border flex items-center justify-between group/t">
                                    <div className="min-w-0">
                                      <p className="text-xs font-bold text-slate-700 truncate">{t.name}</p>
                                      <p className="text-[9px] text-muted-foreground uppercase font-medium">{t.jobRole || 'Operaio'}</p>
                                    </div>
                                    <div className="flex gap-1">
                                      <Button variant="ghost" size="icon" className="h-6 w-6 text-primary opacity-0 group-hover/t:opacity-100 transition-opacity" onClick={() => {
                                        setEditingTrainee({ ...t });
                                        setIsEditTraineeOpen(true);
                                      }}>
                                        <Edit2 className="h-3 w-3" />
                                      </Button>
                                      <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive opacity-0 group-hover/t:opacity-100 transition-opacity" onClick={() => {
                                        const updated = config.trainees.filter((_, i) => i !== tIdx);
                                        setServiceConfigs(prev => ({ ...prev, [id]: { ...config, trainees: updated, qty: updated.length } }));
                                      }}>
                                        <Trash2 className="h-3 w-3" />
                                      </Button>
                                    </div>
                                  </div>
                                ))}
                                {config.trainees.length === 0 && (
                                  <div className="col-span-full py-6 text-center border-2 border-dashed border-slate-100 rounded-xl">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Nessun corsista inserito</p>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*" onChange={handleExtractTrainees} />
                </div>
              )}

              {step === 4 && (
                <div className="space-y-10">
                  <div>
                    <h3 className="text-lg font-black tracking-tight">Revisione ed Allegati</h3>
                    <p className="text-xs text-muted-foreground">Applica eventuali sconti ed inserisci la documentazione a corredo.</p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                    <div className="lg:col-span-2 space-y-8">
                      <div className="bg-white p-8 rounded-3xl border-2 border-primary/5 shadow-sm space-y-6">
                        <Label className="text-xs font-black uppercase text-slate-500 tracking-widest px-1">Adeguamento Imponibile (%)</Label>
                        <div className="flex items-center gap-6">
                          <RadioGroup value={adjustmentType} onValueChange={(v: any) => setAdjustmentType(v)} className="flex gap-4">
                            <div className={cn("flex items-center space-x-2 px-4 py-3 rounded-xl border transition-all cursor-pointer", adjustmentType === 'discount' ? "bg-green-50 border-green-200 text-green-700" : "bg-white hover:bg-slate-50")}>
                              <RadioGroupItem value="discount" id="discount" />
                              <Label htmlFor="discount" className="font-bold cursor-pointer">Sconto (-)</Label>
                            </div>
                            <div className={cn("flex items-center space-x-2 px-4 py-3 rounded-xl border transition-all cursor-pointer", adjustmentType === 'surcharge' ? "bg-orange-50 border-orange-200 text-orange-700" : "bg-white hover:bg-slate-50")}>
                              <RadioGroupItem value="surcharge" id="surcharge" />
                              <Label htmlFor="surcharge" className="font-bold cursor-pointer">Maggiorazione (+)</Label>
                            </div>
                          </RadioGroup>
                          <div className="flex-1 relative">
                            <Input 
                              type="number" 
                              value={adjustmentAmount} 
                              onChange={(e) => setAdjustmentAmount(parseFloat(e.target.value) || 0)}
                              className="h-14 rounded-2xl bg-slate-50 border-none shadow-inner text-xl font-black pl-6 pr-12"
                            />
                            <span className="absolute right-6 top-1/2 -translate-y-1/2 text-xl font-black text-slate-400">%</span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground px-1">Allegati della Pratica</Label>
                        <div 
                          className="border-2 border-dashed border-slate-200 rounded-2xl p-8 flex flex-col items-center justify-center bg-slate-50/50 hover:bg-primary/[0.02] hover:border-primary/30 transition-all cursor-pointer group"
                          onClick={() => wizardFileInputRef.current?.click()}
                        >
                          <Upload className="h-8 w-8 text-slate-300 mb-2 group-hover:text-primary transition-colors" />
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Trascina o clicca per allegare documenti (PDF, immagini)</p>
                          <input type="file" multiple className="hidden" ref={wizardFileInputRef} onChange={handleWizardFileChange} />
                        </div>
                        
                        {attachments.length > 0 && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
                            {attachments.map((file, idx) => (
                              <div key={idx} className="flex items-center justify-between p-3 bg-white border rounded-xl shadow-sm">
                                <div className="flex items-center gap-3">
                                  <div className="p-2 bg-slate-100 rounded-lg"><FileText className="h-4 w-4 text-slate-500" /></div>
                                  <div className="flex flex-col min-w-0">
                                    <span className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span>
                                    <span className="text-[9px] text-muted-foreground font-black">{file.size}</span>
                                  </div>
                                </div>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={(e) => { e.stopPropagation(); removeWizardFile(idx); }}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="space-y-4">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground px-1">Istruzioni / Note per l'Ufficio</Label>
                        <Textarea 
                          placeholder="Inserisci qui eventuali annotazioni operative, indicazioni per la fatturazione o dettagli specifici sulla gestione del contratto..." 
                          className="min-h-[120px] rounded-2xl bg-slate-50 border-none shadow-inner p-6 text-sm font-medium"
                          value={officeNotes}
                          onChange={(e) => setOfficeNotes(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="space-y-6">
                      <Card className="border-none shadow-lg bg-primary text-white rounded-3xl overflow-hidden">
                        <CardHeader className="pb-2 border-b border-white/10">
                          <CardTitle className="text-xs uppercase font-black tracking-[0.2em] opacity-70">Riepilogo Economico</CardTitle>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-4">
                          <div className="flex justify-between text-sm opacity-80">
                            <span>Imponibile Lordo</span>
                            <span className="font-bold">€{selectedServiceIds.reduce((acc, id) => acc + (serviceConfigs[id].price * serviceConfigs[id].qty), 0).toLocaleString('it-IT')}</span>
                          </div>
                          {adjustmentAmount > 0 && (
                            <div className={cn("flex justify-between text-sm font-black", adjustmentType === 'discount' ? "text-green-300" : "text-orange-300")}>
                              <span>{adjustmentType === 'discount' ? 'Sconto Commerciale' : 'Maggiorazione Gestionale'}</span>
                              <span>{adjustmentType === 'discount' ? '-' : '+'} €{wizardFinancials.adjustmentValue.toLocaleString('it-IT')}</span>
                            </div>
                          )}
                          <div className="flex justify-between text-sm opacity-80 pt-2 border-t border-white/10">
                            <span>Nuovo Imponibile</span>
                            <span className="font-bold">€{wizardFinancials.subtotal.toLocaleString('it-IT')}</span>
                          </div>
                          <div className="flex justify-between text-sm opacity-80">
                            <span>IVA (22%)</span>
                            <span className="font-bold">€{wizardFinancials.tax.toLocaleString('it-IT')}</span>
                          </div>
                          <Separator className="bg-white/20 my-4" />
                          <div className="flex justify-between items-end">
                            <span className="text-xs uppercase font-black opacity-70">Totale Contratto</span>
                            <span className="text-3xl font-black tracking-tighter">€{wizardFinancials.total.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-10">
                  <div>
                    <h3 className="text-lg font-black tracking-tight">Condizioni di Pagamento</h3>
                    <p className="text-xs text-muted-foreground">Definisci come il cliente intende regolare il saldo del contratto.</p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                    <div className="space-y-8">
                      <div className="space-y-4">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground">Canale di Incasso</Label>
                        <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod} className="grid grid-cols-2 gap-4">
                          {[
                            { id: 'bonifico', name: 'Bonifico Bancario', icon: Building2 },
                            { id: 'elettronico', name: 'Pagamento Elettronico', icon: CreditCard },
                            { id: 'contanti', name: 'Contanti / Assegno', icon: Banknote },
                            { id: 'pos', name: 'POS Mobile', icon: Smartphone }
                          ].map(m => (
                            <div key={m.id} className={cn("p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col gap-3", paymentMethod === m.id ? "border-primary bg-primary/5" : "bg-white hover:border-slate-300")} onClick={() => setPaymentMethod(m.id)}>
                              <div className={cn("p-2 rounded-lg w-fit", paymentMethod === m.id ? "bg-primary text-white" : "bg-slate-100 text-slate-500")}>
                                <m.icon className="h-5 w-5" />
                              </div>
                              <Label htmlFor={m.id} className="font-black text-xs uppercase cursor-pointer">{m.name}</Label>
                              <RadioGroupItem value={m.id} id={m.id} className="sr-only" />
                            </div>
                          ))}
                        </RadioGroup>
                      </div>

                      <div className="bg-slate-50 p-8 rounded-3xl border-2 border-dashed space-y-6">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm font-black uppercase text-slate-700 flex items-center gap-2">
                            <Layers className="h-4 w-4" /> Piano Rateale
                          </Label>
                          <Switch checked={isInstallmentPlan} onCheckedChange={setIsInstallmentPlan} />
                        </div>
                        {isInstallmentPlan && (
                          <div className="space-y-6 animate-in fade-in slide-in-from-top-2">
                            <div className="space-y-2">
                              <Label className="text-[10px] uppercase font-black text-muted-foreground">Numero di Rate</Label>
                              <Select value={numInstallments.toString()} onValueChange={v => setNumInstallments(parseInt(v))}>
                                <SelectTrigger className="h-12 rounded-xl bg-white border-none shadow-sm">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {[2, 3, 4, 5, 6, 12].map(n => <SelectItem key={n} value={n.toString()}>{n} Rate Mensili</SelectItem>)}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-3">
                              <Label className="text-[10px] uppercase font-black text-muted-foreground">Dettaglio Scadenze</Label>
                              <div className="bg-white rounded-2xl border p-4 space-y-2 max-h-[200px] overflow-y-auto">
                                {installments.map((inst, i) => (
                                  <div key={i} className="flex justify-between items-center text-xs font-bold py-2 border-b last:border-0 border-slate-50">
                                    <span className="text-slate-400">Rata #{i+1}</span>
                                    <span className="text-slate-500">{format(parseISO(inst.date), 'dd/MM/yyyy')}</span>
                                    <span className="text-primary font-black">€{inst.amount.toLocaleString('it-IT')}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="bg-white p-8 rounded-3xl border-2 shadow-sm space-y-6">
                        <Label className="text-sm font-black uppercase text-slate-700 flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-green-500" /> Acconto alla Firma
                        </Label>
                        <div className="space-y-4">
                          <div className="relative">
                            <Input 
                              type="number" 
                              value={initialPayment} 
                              onChange={(e) => setInitialPayment(parseFloat(e.target.value) || 0)}
                              className="h-14 rounded-2xl bg-slate-50 border-none shadow-inner text-xl font-black pl-12"
                            />
                            <Euro className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                          </div>
                          <p className="text-[10px] text-muted-foreground font-medium italic">Inserisci l'importo versato dal cliente contestualmente alla stipula del contratto.</p>
                        </div>
                      </div>

                      <div className="p-6 bg-blue-50 border border-blue-100 rounded-3xl flex gap-4">
                        <div className="p-2 bg-white rounded-xl shadow-sm text-blue-600 shrink-0 h-fit">
                          <Info className="h-5 w-5" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs font-black text-blue-800 uppercase tracking-widest">Nota Amministrativa</p>
                          <p className="text-[11px] text-blue-700 leading-relaxed font-medium">Il residuo a saldo di <strong>€{(wizardFinancials.total - initialPayment).toLocaleString('it-IT')}</strong> verrà gestito secondo il piano stabilito {isInstallmentPlan ? 'in rate mensili' : 'in soluzione unica'}.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 6 && (
                <div className="space-y-10">
                  <div className="flex items-center justify-between border-b pb-6">
                    <div>
                      <h3 className="text-lg font-black tracking-tight">Finalizzazione e Firma Digitale</h3>
                      <p className="text-xs text-muted-foreground">Verifica il riepilogo e acquisisci la firma del committente.</p>
                    </div>
                    <Badge variant="outline" className="h-10 px-6 rounded-full border-primary/20 bg-primary/5 text-primary font-black uppercase text-[10px] tracking-[0.2em]">Revisione Finale</Badge>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                    <div className="space-y-8">
                      <div className="bg-slate-50 rounded-[2rem] p-8 border space-y-6">
                        <h4 className="text-[10px] font-black uppercase text-primary tracking-widest border-b border-primary/10 pb-2">Riepilogo Oggetto Contratto</h4>
                        <div className="space-y-3">
                          {selectedServiceIds.map(id => (
                            <div key={id} className="flex justify-between items-center bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                              <span className="text-xs font-bold text-slate-700">{catalogServices.find(s => s.id === id)?.name}</span>
                              <Badge className="bg-slate-100 text-slate-500 font-black text-[9px] border-none">QTÀ {serviceConfigs[id].qty}</Badge>
                            </div>
                          ))}
                        </div>
                        <Separator />
                        <div className="flex justify-between items-end px-2">
                          <span className="text-[10px] font-black uppercase text-slate-400">Importo da Contrattualizzare</span>
                          <span className="text-2xl font-black text-slate-800">€{wizardFinancials.total.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm font-black uppercase text-slate-700 flex items-center gap-2">
                            <PenTool className="h-4 w-4" /> Modalità di Firma
                          </Label>
                          <Tabs value={signatureMethod} onValueChange={setSignatureMethod} className="w-auto">
                            <TabsList className="bg-slate-100">
                              <TabsTrigger value="grafica" className="text-xs font-bold gap-2">Grafica</TabsTrigger>
                              <TabsTrigger value="otp" className="text-xs font-bold gap-2">OTP WhatsApp</TabsTrigger>
                            </TabsList>
                          </Tabs>
                        </div>

                        {signatureMethod === 'grafica' ? (
                          <div className="relative bg-white border-2 rounded-3xl shadow-inner overflow-hidden">
                            <canvas ref={canvasRef} width={600} height={250} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={() => setIsDrawing(false)} onMouseLeave={() => setIsDrawing(false)} className="w-full cursor-crosshair h-[250px]" />
                            {!hasSignature && (
                              <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
                                <p className="text-sm font-black uppercase tracking-[0.3em] text-slate-400">Firma qui per accettazione</p>
                              </div>
                            )}
                            <Button variant="ghost" size="sm" className="absolute bottom-4 right-4 text-destructive font-black text-[9px] uppercase" onClick={() => { const ctx = canvasRef.current?.getContext('2d'); ctx?.clearRect(0,0,600,250); setHasSignature(false); }}>Cancella Firma</Button>
                          </div>
                        ) : (
                          <div className="p-8 bg-blue-50/50 border border-blue-100 rounded-[2rem] text-center space-y-6">
                            <div className="bg-white p-4 rounded-2xl shadow-sm w-fit mx-auto"><Smartphone className="h-8 w-8 text-blue-600" /></div>
                            <p className="text-xs font-medium text-blue-700 leading-relaxed">Genera un codice OTP da inviare al cliente tramite WhatsApp. Inserisci il codice comunicato dal cliente per validare legalmente il contratto.</p>
                            {!isOtpSent ? (
                              <Button className="w-full h-12 bg-blue-600 hover:bg-blue-700 font-black rounded-xl gap-2" onClick={handleSendOtpViaWhatsApp}><Send className="h-4 w-4" /> Invia Codice WhatsApp</Button>
                            ) : (
                              <div className="space-y-4">
                                <Input placeholder="Inserisci codice 6 cifre" className="h-14 text-center text-2xl font-black tracking-[0.5em]" value={enteredOtpCode} onChange={e => setEnteredOtpCode(e.target.value)} maxLength={6} />
                                {enteredOtpCode === randomOtpCode && <p className="text-[10px] font-black text-green-600 uppercase flex items-center justify-center gap-2"><CheckCircle2 className="h-4 w-4" /> Codice Validato con Successo</p>}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="bg-white border rounded-[2rem] p-10 flex flex-col items-center justify-center text-center space-y-6 shadow-sm">
                      <div className="p-6 bg-slate-50 rounded-full"><FileCheck className="h-16 w-16 text-slate-200" /></div>
                      <div className="space-y-2">
                        <h4 className="font-black text-xl text-slate-800 uppercase tracking-tighter leading-none">Pronto per l'attivazione</h4>
                        <p className="text-xs font-medium text-slate-500 leading-relaxed">Cliccando sul tasto sottostante il contratto verrà protocollo e le lavorazioni inserite nel piano operativo aziendale.</p>
                      </div>
                      <div className="w-full pt-6 space-y-3">
                        <Alert className="bg-amber-50 border-amber-100 rounded-2xl text-left">
                          <AlertCircle className="h-4 w-4 text-amber-600" />
                          <AlertDescription className="text-[10px] font-medium text-amber-800 leading-relaxed">L'accettazione digitale ha valore legale ai sensi delle normative vigenti sul trattamento dei dati e firma elettronica.</AlertDescription>
                        </Alert>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 border-t bg-slate-50/50 flex flex-row items-center justify-between sm:justify-between">
              <Button variant="ghost" className="font-black text-xs uppercase tracking-widest text-slate-400" onClick={() => step > 1 ? setStep(step - 1) : setIsNewJobOpen(false)}>{step === 1 ? "Annulla" : "Indietro"}</Button>
              <Button className="px-10 h-12 rounded-2xl font-black uppercase text-xs tracking-widest shadow-lg shadow-primary/20 gap-2" onClick={() => { if(step < 6) setStep(step + 1); else handleCreateJob(); }} disabled={step === 6 && ((signatureMethod === 'grafica' && !hasSignature) || (signatureMethod === 'otp' && enteredOtpCode !== randomOtpCode))}>
                {step < 6 ? "Prosegui" : "Attiva Contratto"} <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal Importa Corsisti dal Pool */}
        <Dialog open={isImportTraineeOpen} onOpenChange={setIsImportTraineeOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2rem]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-xl font-black">
                <Users className="h-6 w-6 text-primary" /> Importa Corsisti
              </DialogTitle>
              <DialogDescription>Seleziona i nominativi già inseriti in sessione.</DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <ScrollArea className="h-[300px] pr-4">
                <div className="space-y-2">
                  {traineePool.length > 0 ? traineePool.map((t) => (
                    <div key={t.id} className="flex items-center space-x-3 p-3 bg-slate-50 rounded-xl border group hover:ring-2 ring-primary/10 transition-all">
                      <Checkbox 
                        id={`import-${t.id}`} 
                        checked={selectedImportIds.includes(t.id!)}
                        onCheckedChange={(checked) => {
                          setSelectedImportIds(prev => checked ? [...prev, t.id!] : prev.filter(id => id !== t.id));
                        }}
                      />
                      <Label htmlFor={`import-${t.id}`} className="flex-1 cursor-pointer">
                        <p className="font-bold text-sm text-slate-700">{t.name}</p>
                        <p className="text-[10px] text-muted-foreground uppercase">{t.jobRole || 'Corsista'}</p>
                      </Label>
                    </div>
                  )) : (
                    <div className="h-40 flex flex-col items-center justify-center text-center opacity-40">
                      <Info className="h-8 w-8 mb-2" />
                      <p className="text-sm font-bold">Nessun corsista in archivio sessione.</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsImportTraineeOpen(false)}>Annulla</Button>
              <Button onClick={handleImportFromPool} className="font-black px-10 rounded-xl" disabled={selectedImportIds.length === 0}>
                Importa Selezionati ({selectedImportIds.length})
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Aggiungi Corsista Manuale */}
        <Dialog open={isAddTraineeOpen} onOpenChange={setIsAddTraineeOpen}>
          <DialogContent className="sm:max-w-[550px] rounded-[2rem]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-xl font-black">
                <UserPlus className="h-6 w-6 text-primary" /> Anagrafica Corsista
              </DialogTitle>
            </DialogHeader>
            <div className="grid gap-6 py-6">
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Nominativo Completo</Label>
                <Input value={newTrainee.name} onChange={e => setNewTrainee({...newTrainee, name: e.target.value})} placeholder="Nome e Cognome" className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Luogo di Nascita</Label>
                  <Input value={newTrainee.birthPlace} onChange={e => setNewTrainee({...newTrainee, birthPlace: e.target.value})} placeholder="Comune" className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Data di Nascita</Label>
                  <Input type="date" value={newTrainee.birthDate} onChange={e => setNewTrainee({...newTrainee, birthDate: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Mansione Aziendale</Label>
                <Input value={newTrainee.jobRole} onChange={e => setNewTrainee({...newTrainee, jobRole: e.target.value})} placeholder="es. Operaio, Addetto Cucina..." className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Email</Label>
                  <Input type="email" value={newTrainee.email} onChange={e => setNewTrainee({...newTrainee, email: e.target.value})} placeholder="nome@mail.it" className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Telefono</Label>
                  <Input value={newTrainee.phone} onChange={e => setNewTrainee({...newTrainee, phone: e.target.value})} placeholder="Recapito" className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsAddTraineeOpen(false)}>Annulla</Button>
              <Button onClick={handleAddTrainee} className="font-black px-10 rounded-xl h-12 shadow-lg shadow-primary/20">Registra Corsista</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Modifica Corsista */}
        <Dialog open={isEditTraineeOpen} onOpenChange={setIsEditTraineeOpen}>
          <DialogContent className="sm:max-w-[550px] rounded-[2rem]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-xl font-black">
                <Edit2 className="h-6 w-6 text-primary" /> Modifica Anagrafica Corsista
              </DialogTitle>
              <DialogDescription>Le modifiche verranno propagate a tutti i corsi del contratto.</DialogDescription>
            </DialogHeader>
            {editingTrainee && (
              <div className="grid gap-6 py-6">
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Nominativo Completo</Label>
                  <Input value={editingTrainee.name} onChange={e => setEditingTrainee({...editingTrainee, name: e.target.value})} placeholder="Nome e Cognome" className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Luogo di Nascita</Label>
                    <Input value={editingTrainee.birthPlace} onChange={e => setEditingTrainee({...editingTrainee, birthPlace: e.target.value})} placeholder="Comune" className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Data di Nascita</Label>
                    <Input type="date" value={editingTrainee.birthDate} onChange={e => setEditingTrainee({...editingTrainee, birthDate: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Mansione Aziendale</Label>
                  <Input value={editingTrainee.jobRole} onChange={e => setEditingTrainee({...editingTrainee, jobRole: e.target.value})} placeholder="Mansione" className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Email</Label>
                    <Input type="email" value={editingTrainee.email} onChange={e => setEditingTrainee({...editingTrainee, email: e.target.value})} placeholder="Email" className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Telefono</Label>
                    <Input value={editingTrainee.phone} onChange={e => setEditingTrainee({...editingTrainee, phone: e.target.value})} placeholder="Telefono" className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" />
                  </div>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsEditTraineeOpen(false)}>Annulla</Button>
              <Button onClick={handleSaveEditTrainee} className="font-black px-10 rounded-xl h-12 shadow-lg shadow-primary/20">Salva Modifiche</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Dettaglio Contratto (per Visualizzazione) */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">Protocollo {viewingContract?.id}</DialogTitle>
                    <DialogDescription className="font-bold text-xs uppercase text-slate-500 tracking-wide flex items-center gap-1.5">
                      <Building2 className="h-3 w-3" />{allClients.find(c => c.id === viewingContract?.clientId)?.name}
                    </DialogDescription>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Button variant="outline" size="sm" className="gap-2 font-black text-[10px] uppercase rounded-xl h-10 px-5 shadow-sm bg-white" onClick={handleDownloadPdf} disabled={isExporting}>
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Scarica Contratto
                  </Button>
                </div>
              </div>
            </DialogHeader>
            {viewingContract && (
              <Tabs defaultValue="anteprima" className="flex-1 flex flex-col overflow-hidden">
                <div className="px-8 bg-white border-b shadow-sm relative z-10">
                  <TabsList className="bg-transparent h-14 p-0 gap-8">
                    <TabsTrigger value="anteprima" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2">
                      <Eye className="h-4 w-4" /> Documento
                    </TabsTrigger>
                    {viewingContract.items?.some(i => catalogServices.find(s => s.id === i.serviceId)?.type === 'formazione') && (
                      <TabsTrigger value="adesione-corsi" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2">
                        <GraduationCap className="h-4 w-4" /> Adesione Corsi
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
                      <div id="export-contract-container" className="bg-white shadow-xl mx-auto p-16 min-h-[1100px] border border-slate-200 max-w-[800px] text-slate-800 flex flex-col relative rounded-lg">
                        <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
                        <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
                          <div className="space-y-2">
                            {logo && <img src={logo.imageUrl} alt="Logo" width="200" className="mb-4 object-contain" />}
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
                                <p className="text-xl font-black text-slate-800 leading-tight">{allClients.find(c => c.id === viewingContract?.clientId)?.name}</p>
                                <p className="text-xs text-slate-500 font-medium">{allClients.find(c => c.id === viewingContract?.clientId)?.address}, {allClients.find(c => c.id === viewingContract?.clientId)?.city} ({allClients.find(c => c.id === viewingContract?.clientId)?.province})</p>
                                <p className="text-[10px] font-mono font-bold text-slate-400 mt-2">P.IVA: {allClients.find(c => c.id === viewingContract?.clientId)?.vatNumber}</p>
                              </div>
                            </div>
                            <div className="space-y-4 text-right">
                              <h3 className="text-[10px] font-black uppercase text-primary border-b border-primary/10 pb-1 tracking-widest">Consulente Referente</h3>
                              <div className="space-y-1">
                                <p className="text-sm font-black text-slate-800">{users.find(u => u.id === viewingContract?.createdBy)?.name}</p>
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
                                        <p className="text-[10px] text-slate-400 mt-1 font-medium leading-relaxed italic max-w-[400px]">{item.description}</p>
                                      )}
                                    </TableCell>
                                    <TableCell className="text-center font-bold text-slate-600">{item.qty}</TableCell>
                                    <TableCell className="text-right pr-8 font-black text-slate-800">€{(item.price * item.qty).toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>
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
                                <span className="text-2xl font-black text-primary tracking-tighter">€{contractFinancials.total.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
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
                              <p className="text-sm font-black text-slate-800 underline underline-offset-8 decoration-slate-200 decoration-2">{users.find(u => u.id === viewingContract?.createdBy)?.name}</p>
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
                            {logo && <img src={logo.imageUrl} alt="Logo" width={200} className="mb-4 object-contain" />}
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
                                  <GraduationCap className="h-5 w-5 text-blue-600" />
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
                          <p className="text-[9px] leading-relaxed text-slate-400 italic">Il sottoscritto Rappresentante Legale della ditta in indirizzo, conferma l'adesione ai corsi di formazione sopra indicati e autorizza il trattamento dei dati personali ai sensi del Regolamento UE 2016/679 (GDPR).</p>
                          <div className="grid grid-cols-2 gap-20">
                            <div className="border-t-2 border-dashed border-slate-200 pt-4">
                              <p className="text-[8px] font-black uppercase text-slate-400 mb-12 tracking-widest">Timbro e Firma Committente</p>
                              {viewingContract?.signature?.data ? (
                                <img src={viewingContract.signature.data} alt="Firma" className="h-16 object-contain grayscale" />
                              ) : viewingContract?.signature?.method === 'otp' ? (
                                <div className="text-[8px] text-green-600 font-bold italic">Sottoscritto via OTP WhatsApp il {format(new Date(), 'dd/MM/yyyy')}</div>
                              ) : (
                                <div className="h-16 flex items-center justify-center border-2 border-dashed border-slate-100 rounded-xl"><p className="text-[10px] text-slate-200 font-black uppercase tracking-widest">Spazio per Firma</p></div>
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
                          <div className="p-3 bg-blue-100 text-blue-600 rounded-2xl"><ListTodo className="h-6 w-6" /></div>
                          <div>
                            <h3 className="font-black text-lg text-slate-800">Piano Operativo</h3>
                            <p className="text-xs font-medium text-slate-500">Monitora lo stato di ogni singola prestazione inclusa nel contratto.</p>
                          </div>
                        </div>
                        <Badge variant="outline" className="font-black text-[10px] h-8 px-4 bg-slate-50 border-slate-200 text-slate-600 uppercase">{viewingContract?.items?.length || 0} Task Totali</Badge>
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
                                    <Badge variant="outline" className="uppercase text-[9px] font-black">{item.status || 'pending'}</Badge>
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
                            <CardTitle className="text-[10px] font-black uppercase text-slate-500 tracking-widest flex items-center gap-2"><Euro className="h-3 w-3" /> Valore Contratto</CardTitle>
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
                            <CardTitle className="text-[10px] font-black uppercase text-green-600 tracking-widest flex items-center gap-2"><CheckCircle2 className="h-3 w-3" /> Somma Incassata</CardTitle>
                          </CardHeader>
                          <CardContent className="pt-4">
                            <p className="text-3xl font-black text-green-600 tracking-tighter">€{contractFinancials.paid.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</p>
                            <p className="text-[10px] font-bold text-slate-400 mt-2 uppercase tracking-tight">{( (contractFinancials.paid / (contractFinancials.total || 1)) * 100 ).toFixed(0)}% del totale</p>
                          </CardContent>
                        </Card>
                        <Card className="border-none shadow-sm bg-white overflow-hidden">
                          <CardHeader className="bg-red-50/50 pb-2">
                            <CardTitle className="text-[10px] font-black uppercase text-red-600 tracking-widest flex items-center gap-2"><Wallet className="h-3 w-3" /> Residuo a Saldo</CardTitle>
                          </CardHeader>
                          <CardContent className="pt-4">
                            <p className="text-3xl font-black text-red-600 tracking-tighter">€{contractFinancials.remaining.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</p>
                            <Badge variant={contractFinancials.remaining > 0 ? 'destructive' : 'default'} className="mt-2 uppercase text-[8px] font-black">{viewingContract?.paymentStatus?.replace('_', ' ')}</Badge>
                          </CardContent>
                        </Card>
                      </div>
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                        <div className="lg:col-span-2 space-y-6">
                          <div className="flex items-center justify-between">
                            <h3 className="font-black text-lg flex items-center gap-3 text-slate-800"><Calculator className="h-6 w-6 text-primary" />Piano di Ammortamento</h3>
                            <div className="flex gap-2">
                              {isAdmin && contractFinancials.remaining > 0 && (
                                <Button variant="outline" size="sm" className="h-9 gap-2 rounded-xl font-bold border-primary/20 text-primary" onClick={() => setIsInstallmentActivationOpen(true)}>
                                  <Banknote className="h-4 w-4" /> Genera Piano Rateale
                                </Button>
                              )}
                            </div>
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
                                          <Button size="sm" variant="outline" className="h-8 rounded-lg font-black text-[9px] uppercase border-primary/20 text-primary hover:bg-primary/5" onClick={() => { setSelectedInstallmentIdx(i); setIsConfirmInstallmentOpen(true); }}>Incassa Rata</Button>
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
                          <h3 className="font-black text-lg text-slate-800 flex items-center gap-2"><History className="h-5 w-5 text-slate-400" /> Movimenti</h3>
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
                                    <Badge className="bg-slate-50 text-slate-400 border-none text-[7px] font-black uppercase px-1.5 h-3.5 tracking-tighter">{pay.method}</Badge>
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
                            <div className="p-2.5 bg-primary/10 rounded-xl shadow-sm"><Info className="h-6 w-6" /></div>
                            <h3 className="font-black text-xl uppercase tracking-tight text-slate-800">Istruzioni Operative</h3>
                          </div>
                          {(isAdmin || isSuperadmin || viewingContract?.createdBy === currentUserProfile?.id) && (
                            <Button size="sm" variant="outline" className="h-9 font-black text-[10px] uppercase rounded-xl px-5 shadow-sm bg-white" onClick={handleUpdateDetailNotes}>Salva Istruzioni</Button>
                          )}
                        </div>
                        <Textarea value={editedOfficeNotes} onChange={(e) => setEditedOfficeNotes(e.target.value)} placeholder="Note tecniche..." className="min-h-[180px] bg-white border-2 border-slate-100 shadow-inner p-6 text-sm font-medium rounded-3xl" />
                      </div>
                      <Separator className="bg-slate-200/50" />
                      <div className="space-y-8">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 text-primary">
                            <div className="p-2.5 bg-primary/10 rounded-xl shadow-sm"><Paperclip className="h-6 w-6" /></div>
                            <h3 className="font-black text-xl uppercase tracking-tight text-slate-800">Fascicolo Digitale</h3>
                          </div>
                          <Badge variant="secondary" className="font-black text-[10px] px-3 h-6 bg-slate-100 text-slate-500 uppercase">{(viewingContract?.attachments || []).length} Documenti</Badge>
                        </div>
                        <div className="border-2 border-dashed border-slate-200 rounded-[2.5rem] p-12 flex flex-col items-center justify-center bg-white hover:bg-primary/[0.02] hover:border-primary/30 transition-all cursor-pointer group shadow-sm" onClick={() => updateAttachmentsRef.current?.click()}>
                          <div className="p-5 bg-slate-50 rounded-full mb-4 group-hover:bg-primary/10 transition-all"><Upload className="h-10 w-10 text-slate-300 group-hover:text-primary transition-colors" /></div>
                          <p className="text-sm font-black text-slate-600 uppercase tracking-widest">Trascina o clicca per aggiungere nuovi file</p>
                          <input type="file" multiple className="hidden" ref={updateAttachmentsRef} onChange={handleAddDetailAttachment} />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {(viewingContract?.attachments || []).map((file, i) => (
                            <div key={i} className="flex items-center justify-between p-5 bg-white border border-slate-100 rounded-3xl shadow-sm hover:ring-4 ring-primary/5 transition-all group">
                              <div className="flex items-center gap-4">
                                <div className="p-3.5 bg-slate-50 rounded-2xl text-slate-400 group-hover:bg-primary/10 group-hover:text-primary transition-colors"><FileText className="h-6 w-6" /></div>
                                <div className="flex flex-col min-w-0"><span className="text-sm font-black text-slate-700 truncate max-w-[180px] leading-tight mb-0.5">{file.name}</span><span className="text-[10px] text-muted-foreground uppercase font-black">{file.size}</span></div>
                              </div>
                              <div className="flex gap-1.5">
                                <Button variant="ghost" size="icon" className="h-10 w-10 text-primary bg-slate-50 hover:bg-primary hover:text-white rounded-xl" onClick={() => { if(file.url) window.open(file.url, '_blank'); }}><FileDown className="h-5 w-5" /></Button>
                                <Button variant="ghost" size="icon" className="h-10 w-10 text-destructive opacity-0 group-hover:opacity-100 transition-opacity bg-red-50 hover:bg-red-500 hover:text-white rounded-xl" onClick={() => handleRemoveDetailAttachment(i)}><Trash2 className="h-5 w-5" /></Button>
                              </div>
                            </div>
                          ))}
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
                              <div className={cn("px-6 py-5 rounded-3xl shadow-md text-sm font-medium leading-relaxed relative", isMe ? "bg-primary text-white rounded-tr-none shadow-primary/20" : "bg-slate-50 border border-slate-100 text-slate-700 rounded-tl-none")}>{msg.text}</div>
                              <div className="flex items-center gap-2 mt-2.5 px-2"><span className="text-[9px] font-black uppercase text-slate-400 tracking-widest">{author?.name}</span><div className="h-1 w-1 rounded-full bg-slate-200" /><span className="text-[9px] font-bold text-slate-300">{msg.date}</span></div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="flex gap-4 items-center bg-slate-50 p-3 rounded-2xl border border-slate-100 shadow-inner">
                        <Input placeholder="Messaggio..." className="border-none bg-transparent shadow-none h-12 px-4" value={chatMessage} onChange={e => setChatMessage(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSendMessage()} />
                        <Button size="icon" className="rounded-xl h-12 w-12 shrink-0 shadow-lg" onClick={handleSendMessage} disabled={!chatMessage.trim()}><Send className="h-5 w-5" /></Button>
                      </div>
                    </div>
                  </TabsContent>
                </div>
              </Tabs>
            )}
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex items-center justify-center">
              <Button variant="outline" className="font-black text-xs uppercase tracking-widest rounded-2xl h-12 px-12" onClick={() => setViewingContractId(null)}>Chiudi Dettaglio Pratica</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Generazione Rateale */}
        <Dialog open={isInstallmentActivationOpen} onOpenChange={setIsInstallmentActivationOpen}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader><DialogTitle>Attiva Piano Rateale</DialogTitle></DialogHeader>
            <div className="py-6 space-y-4">
              <Label>Numero di Rate</Label>
              <Select value={numNewInstallments.toString()} onValueChange={v => setNumNewInstallments(parseInt(v))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{[2,3,4,5,6,12].map(n => <SelectItem key={n} value={n.toString()}>{n} Rate</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsInstallmentActivationOpen(false)}>Annulla</Button>
              <Button onClick={() => {
                const remaining = contractFinancials.remaining;
                const amountPerInstallment = remaining / numNewInstallments;
                const newInst: Installment[] = [];
                const baseDate = new Date();
                for (let i = 0; i < numNewInstallments; i++) {
                  newInst.push({ date: format(addMonths(baseDate, i), 'yyyy-MM-dd'), amount: parseFloat(amountPerInstallment.toFixed(2)), paid: false });
                }
                updateJob(viewingContractId!, { installments: newInst, paymentStatus: 'pagamento_rateale' });
                setIsInstallmentActivationOpen(false);
                toast({ title: "Piano Generato" });
              }}>Genera</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Manual Payment */}
        <Dialog open={isAddManualPaymentOpen} onOpenChange={setIsAddPaymentOpen}>
          <DialogContent className="sm:max-w-[450px]">
            <DialogHeader><DialogTitle>Nuovo Incasso</DialogTitle></DialogHeader>
            <div className="py-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Data</Label><Input type="date" value={manualPayDate} onChange={e => setManualPayDate(e.target.value)} /></div>
                <div className="space-y-2">
                  <Label>Metodo</Label>
                  <Select value={manualPayMethod} onValueChange={setManualPayMethod}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="bonifico">Bonifico</SelectItem><SelectItem value="contanti">Contanti</SelectItem></SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2"><Label>Importo (€)</Label><Input type="number" value={manualPayAmount} onChange={e => setManualPayAmount(parseFloat(e.target.value))} /></div>
              <div className="space-y-2"><Label>Note</Label><Textarea value={manualPayNote} onChange={e => setManualPayNote(e.target.value)} /></div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsAddPaymentOpen(false)}>Annulla</Button>
              <Button onClick={() => {
                if (!viewingContractId || manualPayAmount <= 0) return;
                const contract = allJobs.find(j => j.id === viewingContractId);
                if (!contract) return;
                const newPayment: PaymentEntry = { id: `PAY-${Date.now()}`, date: manualPayDate, amount: manualPayAmount, method: manualPayMethod, note: manualPayNote };
                const updatedPayments = [...(contract.payments || []), newPayment];
                updateJob(viewingContractId, { payments: updatedPayments });
                setIsAddPaymentOpen(false);
                toast({ title: "Incasso Registrato" });
              }}>Registra</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
