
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
  Users, AlertCircle, Clock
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
import { addMonths, format, parseISO } from "date-fns";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Contract, PaymentStatus, Installment, ContractLineItem, 
  TraineeInfo, Client, OperationalChecklistItem, Category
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
  
  // Step 2 & 3 Catalog Filtering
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

  // Manual Payment States
  const [isAddPaymentOpen, setIsAddPaymentOpen] = useState(false);
  const [selectedInstallmentIdx, setSelectedInstallmentIdx] = useState<number | null>(null);
  const [isConfirmInstallmentOpen, setIsConfirmInstallmentOpen] = useState(false);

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
      const residuo = Math.max(0, total - initialPayment);
      const amountPerInstallment = residuo / numInstallments;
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

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdmin = useMemo(() => {
    return currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio' || currentUserProfile?.role === 'capo area';
  }, [currentUserProfile]);

  const assignableUsers = useMemo(() => 
    users.filter(u => u.role === 'superadmin' || u.role === 'ufficio'), 
  [users]);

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
      payments: initialPayment > 0 ? [{ id: 'P-INITIAL', date: format(new Date(), 'yyyy-MM-dd'), amount: initialPayment, method: paymentMethod, note: paymentProofNote || 'Acconto alla firma' }] : [],
      items: items,
      clauses: [],
      paymentStatus: pStatus,
      createdBy: currentUserProfile.id,
      officeNotes: officeNotes,
      attachments: attachments,
      ...(paymentProofFile?.name && { paymentProofName: paymentProofFile.name }),
      signature: signatureMethod === 'grafica' 
        ? { method: 'grafica', data: canvasRef.current?.toDataURL() } 
        : { 
            method: 'otp', 
            otpDetails: { 
              code: randomOtpCode, 
              phone: (isAddingNewClient ? newClientData.phone : allClients.find(c => c.id === selectedClientId)?.phone) || "", 
              timestamp: otpTimestamp || new Date().toISOString() 
            } 
          }
    };

    addJob(newJob);
    toast({ title: "Contratto Inviato", description: `Protocollo ${newJob.id} attivato e inviato all'amministrazione.` });
    setIsNewJobOpen(false);
    resetWizard();
  };

  const resetWizard = () => {
    setStep(1); setClientSearch(""); setSearchService(""); setSelectedClientId(null); setIsAddingNewClient(false);
    setSelectedJobTypes([]); setSelectedServiceIds([]); setServiceConfigs({});
    setAdjustmentType('discount'); setAdjustmentAmount(0); setInitialPayment(0); setIsInstallmentPlan(false); setInstallments([]);
    setNumInstallments(1); setOfficeNotes(""); setAttachments([]); setHasSignature(false); setIsDrawing(false);
    setRandomOtpCode(""); setEnteredOtpCode(""); setIsOtpSent(false); setTraineePool([]);
    setPaymentProofNote(""); setPaymentProofFile(null);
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

  const handleDownloadPdf = async () => {
    if (!viewingContract) return;
    setIsExporting(true);
    await downloadPdf('export-contract-container', `Contratto_${viewingContract.id}.pdf`);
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

        {/* Detail Dialog */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">Protocollo {viewingContract?.id}</DialogTitle>
                    <DialogDescription className="font-bold text-xs uppercase text-slate-500 tracking-wide flex items-center gap-1.5"><Building2 className="h-3 w-3" />{allClients.find(c => c.id === viewingContract?.clientId)?.name}</DialogDescription>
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
                    <TabsTrigger value="anteprima" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><Eye className="h-4 w-4" /> Documento</TabsTrigger>
                    <TabsTrigger value="lavorazioni" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><ClipboardList className="h-4 w-4" /> Pianificazione</TabsTrigger>
                    <TabsTrigger value="pagamenti" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><Wallet className="h-4 w-4" /> Pagamenti</TabsTrigger>
                    <TabsTrigger value="allegati" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><Paperclip className="h-4 w-4" /> Note & Allegati</TabsTrigger>
                    <TabsTrigger value="chat" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><MessageSquare className="h-4 w-4" /> Chat</TabsTrigger>
                  </TabsList>
                </div>
                <div className="flex-1 overflow-hidden bg-slate-100/50">
                  <TabsContent value="anteprima" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-4xl mx-auto py-10">
                      <div id="export-contract-container" className="bg-white shadow-xl mx-auto p-16 min-h-[1100px] border border-slate-200 max-w-[800px] text-slate-800 flex flex-col relative rounded-lg">
                        <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
                        <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
                          <div className="space-y-2">{logo && <img src={logo.imageUrl} alt="Logo" width="200" className="mb-4 object-contain" />}<h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2><p className="text-[10px] leading-relaxed text-slate-500 font-bold max-w-[250px]">Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />P.IVA 01787260767 - Numero Verde 800980404</p></div>
                          <div className="text-right space-y-1"><h1 className="text-4xl font-black tracking-tighter uppercase text-slate-900">Contratto</h1><p className="text-sm font-black text-primary">RIF: {viewingContract?.id}</p><p className="text-[10px] font-bold text-slate-400">Emesso il {viewingContract?.startDate}</p></div>
                        </div>
                        {/* Contenuto documento ... */}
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
                        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-4 h-8 rounded-full font-bold">
                          {viewingContract.items?.length || 0} Servizi Contrattualizzati
                        </Badge>
                      </div>

                      <div className="grid gap-4">
                        {viewingContract.items?.map((item, idx) => {
                          const isAssigned = (item.assignedToIds || []).length > 0;
                          return (
                            <Card key={idx} className="overflow-hidden border-none shadow-sm hover:ring-2 ring-primary/10 transition-all">
                              <CardContent className="p-0">
                                <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                                  <div className="flex items-center gap-4">
                                    <div className={cn(
                                      "p-3 rounded-2xl shadow-sm",
                                      item.status === 'completed' ? "bg-green-100 text-green-600" : "bg-slate-100 text-slate-500"
                                    )}>
                                      <ClipboardList className="h-6 w-6" />
                                    </div>
                                    <div className="space-y-1">
                                      <p className="font-black text-slate-800 leading-tight">{item.name}</p>
                                      <div className="flex items-center gap-3">
                                        <Badge variant="outline" className="text-[9px] font-black uppercase bg-slate-50 text-slate-500">QTÀ {item.qty}</Badge>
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
                                    <Button 
                                      variant="outline" 
                                      size="sm" 
                                      className="font-black text-[10px] uppercase rounded-xl h-9 px-4 border-primary/20 text-primary"
                                      onClick={() => openAssignmentModal(idx)}
                                    >
                                      <UserCog className="h-3.5 w-3.5 mr-1.5" /> 
                                      {isAssigned ? "Modifica" : "Assegna"}
                                    </Button>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          );
                        })}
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
                                <>
                                  <Button variant="outline" size="sm" className="h-9 gap-2 rounded-xl font-bold border-primary/20 text-primary"><Banknote className="h-4 w-4" /> Genera Piano Rateale</Button>
                                  <Button size="sm" className="h-9 gap-2 rounded-xl font-bold" onClick={() => setIsAddPaymentOpen(true)}><Plus className="h-4 w-4" /> Registra Pagamento</Button>
                                </>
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
                                      <TableCell className="pl-8 py-5"><span className="font-black text-sm text-slate-700">Rata #{i + 1}</span></TableCell>
                                      <TableCell className="text-xs font-medium text-slate-500">{formatDateSafe(inst.date)}</TableCell>
                                      <TableCell className="font-black text-sm text-slate-800">€{inst.amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>
                                      <TableCell className="text-center">{inst.paid ? (<Badge className="bg-green-100 text-green-700 border-none font-black text-[8px] uppercase">Saldata</Badge>) : (<Badge variant="outline" className="bg-slate-50 text-slate-400 border-slate-200 font-black text-[8px] uppercase">Pendente</Badge>)}</TableCell>
                                      <TableCell className="text-right pr-8">{isAdmin && !inst.paid && (<Button size="sm" variant="outline" className="h-8 rounded-lg font-black text-[9px] uppercase border-primary/20 text-primary hover:bg-primary/5" onClick={() => { setSelectedInstallmentIdx(i); setIsConfirmInstallmentOpen(true); }}>Incassa Rata</Button>)}</TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </div>
                          ) : (
                            <div className="bg-white border-2 border-dashed border-slate-100 rounded-3xl p-16 flex flex-col items-center justify-center text-center"><CreditCard className="h-12 w-12 text-slate-200 mb-4" /><p className="text-sm font-bold text-slate-400">Nessun piano rateale attivo per questa pratica.</p></div>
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
                                    <div className="flex justify-between items-center"><span className="text-xs font-black text-slate-800">€{pay.amount.toLocaleString('it-IT')}</span><span className="text-[9px] font-bold text-slate-400 uppercase">{formatDateSafe(pay.date)}</span></div>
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
                          {(isAdmin || viewingContract?.createdBy === currentUserProfile?.id) && (
                            <Button size="sm" variant="outline" className="h-9 font-black text-[10px] uppercase rounded-xl px-5 shadow-sm bg-white" onClick={handleUpdateDetailNotes}>Salva Istruzioni</Button>
                          )}
                        </div>
                        <Textarea value={editedOfficeNotes} onChange={(e) => setEditedOfficeNotes(e.target.value)} placeholder="Note tecniche per chi dovrà gestire la pratica..." className="min-h-[180px] bg-white border-2 border-slate-100 shadow-inner p-6 text-sm font-medium rounded-3xl leading-relaxed focus-visible:ring-primary/20 focus-visible:border-primary/30" />
                      </div>
                      <Separator className="bg-slate-200/50" />
                      <div className="space-y-8">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 text-primary"><div className="p-2.5 bg-primary/10 rounded-xl shadow-sm"><Paperclip className="h-6 w-6" /></div><h3 className="font-black text-xl uppercase tracking-tight text-slate-800">Fascicolo Digitale</h3></div>
                          <Badge variant="secondary" className="font-black text-[10px] px-3 h-6 bg-slate-100 text-slate-500 uppercase">{(viewingContract?.attachments || []).length} Documenti</Badge>
                        </div>
                        <div className="border-2 border-dashed border-slate-200 rounded-[2.5rem] p-12 flex flex-col items-center justify-center bg-white hover:bg-primary/[0.02] hover:border-primary/30 transition-all cursor-pointer group shadow-sm" onClick={() => updateAttachmentsRef.current?.click()}>
                          <div className="p-5 bg-slate-50 rounded-full mb-4 group-hover:bg-primary/10 group-hover:scale-110 transition-all duration-300"><Upload className="h-10 w-10 text-slate-300 group-hover:text-primary transition-colors" /></div>
                          <p className="text-sm font-black text-slate-600 uppercase tracking-widest">Aggiungi nuovi file</p>
                          <input type="file" multiple className="hidden" ref={updateAttachmentsRef} onChange={handleAddDetailAttachment} />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {(viewingContract?.attachments || []).map((file, i) => (
                            <div key={i} className="flex items-center justify-between p-5 bg-white border border-slate-100 rounded-3xl shadow-sm hover:ring-4 ring-primary/5 transition-all group">
                              <div className="flex items-center gap-4">
                                <div className="p-3.5 bg-slate-50 rounded-2xl text-slate-400 group-hover:bg-primary/10 group-hover:text-primary transition-colors"><FileText className="h-6 w-6" /></div>
                                <div className="flex flex-col min-w-0">
                                  <span className="text-sm font-black text-slate-700 truncate max-w-[180px] leading-tight mb-0.5">{file.name}</span>
                                  <span className="text-[10px] text-muted-foreground uppercase font-black">{file.size}</span>
                                </div>
                              </div>
                              <div className="flex gap-1.5">
                                <Button variant="ghost" size="icon" className="h-10 w-10 text-primary bg-slate-50 hover:bg-primary hover:text-white rounded-xl shadow-sm" onClick={() => { if(file.url) window.open(file.url, '_blank'); }}><FileDown className="h-5 w-5" /></Button>
                                <Button variant="ghost" size="icon" className="h-10 w-10 text-destructive opacity-0 group-hover:opacity-100 transition-opacity bg-red-50 hover:bg-red-500 hover:text-white rounded-xl" onClick={() => handleRemoveDetailAttachment(i)}><Trash2 className="h-5 w-5" /></Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="chat" className="h-full m-0 p-8 flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto mb-6 pr-4 space-y-6 max-w-4xl mx-auto w-full">
                      {viewingContract?.internalMessages?.map((msg, i) => {
                        const isMe = msg.authorId === currentUserProfile?.id;
                        const author = users.find(u => u.id === msg.authorId);
                        return (
                          <div key={i} className={cn("flex flex-col max-w-[85%]", isMe ? "ml-auto items-end" : "mr-auto items-start")}>
                            <div className={cn("px-5 py-4 rounded-3xl shadow-sm text-sm font-medium leading-relaxed", isMe ? "bg-primary text-white rounded-tr-none" : "bg-white border-2 border-slate-50 text-slate-700 rounded-tl-none")}>
                              {msg.text}
                            </div>
                            <div className="flex items-center gap-2 mt-2 px-2">
                              <span className="text-[10px] font-black uppercase text-muted-foreground">{author?.name}</span>
                              <div className="h-1 w-1 rounded-full bg-slate-300" />
                              <span className="text-[10px] font-bold text-slate-400">{msg.date}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="max-w-4xl mx-auto w-full flex gap-3 items-center bg-white p-2 rounded-3xl border-2 border-slate-50 shadow-lg">
                      <Input placeholder="Scrivi un messaggio..." className="border-none shadow-none h-12 px-4" value={chatMessage} onChange={e => setChatMessage(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSendMessage()} />
                      <Button size="icon" className="rounded-2xl h-12 w-12" onClick={handleSendMessage} disabled={!chatMessage.trim()}><Send className="h-5 w-5" /></Button>
                    </div>
                  </TabsContent>
                </div>
              </Tabs>
            )}
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex items-center justify-center"><Button variant="outline" className="font-black text-xs uppercase tracking-widest rounded-2xl h-12 px-12" onClick={() => setViewingContractId(null)}>Chiudi Dettaglio Pratica</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Assignment Modal */}
        <Dialog open={isAssignmentModalOpen} onOpenChange={setIsAssignmentModalOpen}>
          <DialogContent className="sm:max-w-[650px] rounded-[2.5rem] overflow-hidden p-0 border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-primary text-white rounded-2xl shadow-lg shadow-primary/20"><UserPlus className="h-8 w-8" /></div>
                <div><DialogTitle className="text-2xl font-black tracking-tight">Pianificazione Lavorazione</DialogTitle><DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">Assegnazione personale Ufficio & Scadenze</DialogDescription></div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest flex items-center gap-2"><Users className="h-3 w-3" /> Team Ufficio Assegnato</Label>
                  <div className="grid gap-2 max-h-[250px] overflow-y-auto pr-2">
                    {assignableUsers.map(u => (
                      <div key={u.id} className={cn("p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all", assignUsers.includes(u.id) ? "bg-primary/5 border-primary shadow-sm" : "bg-white hover:bg-slate-50")} onClick={() => { const current = [...assignUsers]; if (current.includes(u.id)) { setAssignUsers(current.filter(id => id !== u.id)); } else { setAssignUsers([...current, u.id]); } }}>
                        <div className="flex items-center gap-3"><div className={cn("h-8 w-8 rounded-full flex items-center justify-center font-black text-xs", assignUsers.includes(u.id) ? "bg-primary text-white" : "bg-slate-100 text-slate-500")}>{u.name[0].toUpperCase()}</div><div><p className="text-xs font-bold text-slate-700">{u.name}</p><p className="text-[9px] uppercase font-black text-muted-foreground opacity-70">{u.role}</p></div></div>
                        {assignUsers.includes(u.id) && <CheckCircle2 className="h-4 w-4 text-primary" />}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="space-y-6">
                  <div className="space-y-2"><Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest flex items-center gap-2"><Calendar className="h-3 w-3" /> Scadenza Pianificata</Label><Input type="date" className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={assignDeadline} onChange={e => setAssignDeadline(e.target.value)} /></div>
                  <div className="space-y-2"><Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest flex items-center gap-2"><MessageSquare className="h-3 w-3" /> Note Operative</Label><Textarea placeholder="Istruzioni specifiche..." className="h-[120px] rounded-2xl bg-slate-50 border-none shadow-inner text-sm font-medium" value={assignNotes} onChange={e => setAssignNotes(e.target.value)} /></div>
                </div>
              </div>
              <div className="space-y-4 pt-4 border-t">
                <div className="flex items-center justify-between"><Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest flex items-center gap-2"><ListTodo className="h-3 w-3" /> Checklist Procedure</Label><Button variant="ghost" size="sm" className="h-7 text-[9px] font-black uppercase text-primary" onClick={() => setAssignChecklist([...assignChecklist, { id: Date.now().toString(), label: "Nuova operazione", completed: false }])}><Plus className="h-3 w-3 mr-1" /> Aggiungi Task</Button></div>
                <div className="grid gap-2">
                  {assignChecklist.map((item, idx) => (
                    <div key={item.id} className="flex items-center gap-3 bg-slate-50 p-2 rounded-lg group">
                      <Checkbox checked={item.completed} disabled /><Input className="h-8 text-xs bg-white border-none shadow-sm flex-1" value={item.label} onChange={e => { const newList = [...assignChecklist]; newList[idx].label = e.target.value; setAssignChecklist(newList); }} /><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100" onClick={() => setAssignChecklist(assignChecklist.filter((_, i) => i !== idx))}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={() => setIsAssignmentModalOpen(false)} className="font-bold rounded-2xl h-12 px-8">Annulla</Button>
              <Button onClick={handleSaveAssignment} className="bg-primary hover:bg-primary/90 text-white font-black px-10 rounded-xl h-12 shadow-lg shadow-primary/20 gap-2">Salva Pianificazione <Check className="h-4 w-4" /></Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Wizard Dialog */}
        <Dialog open={isNewJobOpen} onOpenChange={setIsNewJobOpen}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 relative">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-4 bg-primary text-white rounded-2xl shadow-lg shadow-primary/20"><PlusCircle className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-3xl font-black tracking-tighter">Nuova Acquisizione Contratto</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">Step {step} di 6 • Configurazione pratica digitale</DialogDescription>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  {[1,2,3,4,5,6].map(s => (<div key={s} className={cn("h-2 w-10 rounded-full transition-all duration-500", s <= step ? "bg-primary shadow-sm" : "bg-slate-200")} />))}
                </div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto p-10 bg-slate-50/30">
              {step === 1 && (
                <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className="space-y-4">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest ml-1">1. Seleziona Tipologia Pratica</Label>
                    <RadioGroup value={selectedJobTypes.includes('rinnovo') ? 'rinnovo' : 'nuovo'} onValueChange={(v) => setSelectedJobTypes([v])} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className={cn("p-6 border-2 rounded-3xl cursor-pointer transition-all bg-white hover:ring-4 ring-primary/5", selectedJobTypes.includes('nuovo') ? "border-primary shadow-xl scale-[1.02]" : "border-slate-100 shadow-sm")} onClick={() => setSelectedJobTypes(['nuovo'])}>
                        <div className="flex items-center gap-4"><div className={cn("p-3 rounded-2xl shadow-sm", selectedJobTypes.includes('nuovo') ? "bg-primary text-white" : "bg-slate-100 text-slate-400")}><PlusCircle className="h-6 w-6" /></div><div><p className="font-black text-slate-800">Nuovo Contratto</p><p className="text-xs text-muted-foreground font-medium">Prima attivazione per nuovo cliente</p></div></div>
                      </div>
                      <div className={cn("p-6 border-2 rounded-3xl cursor-pointer transition-all bg-white hover:ring-4 ring-primary/5", selectedJobTypes.includes('rinnovo') ? "border-primary shadow-xl scale-[1.02]" : "border-slate-100 shadow-sm")} onClick={() => setSelectedJobTypes(['rinnovo'])}>
                        <div className="flex items-center gap-4"><div className={cn("p-3 rounded-2xl shadow-sm", selectedJobTypes.includes('rinnovo') ? "bg-primary text-white" : "bg-slate-100 text-slate-400")}><RefreshCw className="h-6 w-6" /></div><div><p className="font-black text-slate-800">Rinnovo Contrattuale</p><p className="text-xs text-muted-foreground font-medium">Estensione servizi cliente esistente</p></div></div>
                      </div>
                    </RadioGroup>
                  </div>
                  {/* Selezione Cliente logic ... */}
                </div>
              )}

              {step === 2 && (
                <div className="space-y-8 animate-in fade-in duration-500 h-full flex flex-col">
                  {/* Selezione Servizi dal Catalogo ... */}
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
                              <div className="flex items-center gap-4"><div className="p-3 bg-white rounded-2xl shadow-sm text-primary">{isTraining ? <GraduationCap className="h-6 w-6" /> : <ShieldCheck className="h-6 w-6" />}</div><div><CardTitle className="text-lg font-black text-slate-800">{service?.name}</CardTitle><CardDescription className="text-[10px] font-bold uppercase tracking-widest">{service?.type}</CardDescription></div></div>
                              <div className="flex items-center gap-6">
                                <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Prezzo Un. (€)</Label><Input type="number" className="h-9 w-24 rounded-xl text-xs font-bold" value={config.price} onChange={e => setServiceConfigs({...serviceConfigs, [id]: {...config, price: parseFloat(e.target.value)}})} /></div>
                                <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Qtà</Label><Input type="number" className="h-9 w-16 rounded-xl text-xs font-bold" value={config.qty} onChange={e => setServiceConfigs({...serviceConfigs, [id]: {...config, qty: parseInt(e.target.value)}})} disabled={isTraining} /></div>
                              </div>
                            </div>
                          </CardHeader>
                          {isTraining && (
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

              {/* Step 4, 5, 6 logic ... */}
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => step > 1 ? setStep(step - 1) : setIsNewJobOpen(false)}>Annulla</Button>
              <div className="flex gap-3">
                {step < 6 ? (
                  <Button className="font-black px-10 rounded-2xl h-12 shadow-lg shadow-primary/20 gap-2" onClick={() => { if(step === 1 && !selectedClientId && !isAddingNewClient) return; setStep(step + 1); }}>Prosegui <ChevronRight className="h-4 w-4" /></Button>
                ) : (
                  <Button onClick={handleCreateJob} disabled={(signatureMethod === 'grafica' && !hasSignature) || (signatureMethod === 'otp' && enteredOtpCode !== randomOtpCode)} className="bg-primary hover:bg-primary/90 text-white font-black px-12 rounded-2xl shadow-xl shadow-primary/20 h-14 text-lg">Invia Contratto <Send className="h-5 w-5 ml-2" /></Button>
                )}
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Trainee Modals (Add, Edit, Import) ... */}
        <Dialog open={isAddTraineeOpen} onOpenChange={setIsAddTraineeOpen}>
          <DialogContent className="sm:max-w-[550px] rounded-3xl">
            <DialogHeader><DialogTitle className="flex items-center gap-3 text-2xl font-black"><UserPlus className="h-7 w-7 text-primary" /> Anagrafica Corsista</DialogTitle></DialogHeader>
            <div className="grid gap-6 py-6">
              <div className="space-y-2"><Label className="text-[10px] uppercase font-black ml-1">Nominativo Completo</Label><Input value={newTrainee.name} onChange={e => setNewTrainee({...newTrainee, name: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label className="text-[10px] uppercase font-black ml-1">Luogo Nascita</Label><Input value={newTrainee.birthPlace} onChange={e => setNewTrainee({...newTrainee, birthPlace: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                <div className="space-y-2"><Label className="text-[10px] uppercase font-black ml-1">Data Nascita</Label><Input type="date" value={newTrainee.birthDate} onChange={e => setNewTrainee({...newTrainee, birthDate: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label className="text-[10px] uppercase font-black ml-1">Email</Label><Input type="email" value={newTrainee.email} onChange={e => setNewTrainee({...newTrainee, email: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                <div className="space-y-2"><Label className="text-[10px] uppercase font-black ml-1">Cellulare</Label><Input value={newTrainee.phone} onChange={e => setNewTrainee({...newTrainee, phone: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
              </div>
            </div>
            <DialogFooter><Button onClick={handleAddTrainee} className="font-black px-10 rounded-xl h-12">Salva Corsista</Button></DialogFooter>
          </DialogContent>
        </Dialog>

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
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Email</Label><Input type="email" value={editingTrainee.email || ""} onChange={e => setEditingTrainee({...editingTrainee, email: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                  <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Cellulare</Label><Input value={editingTrainee.phone || ""} onChange={e => setEditingTrainee({...editingTrainee, phone: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                </div>
              </div>
            )}
            <DialogFooter><Button onClick={handleSaveEditTrainee} className="font-black px-10 rounded-xl h-12">Salva Modifiche</Button></DialogFooter>
          </DialogContent>
        </Dialog>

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
      </div>
    </DashboardLayout>
  );
}
