
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Plus, Search, Check, Trash2, Euro, PenTool, Wallet, Receipt, Eye, Upload, PlusCircle, FileCheck, MessageSquare, Send, Building2, History, Briefcase, Filter, X, Archive, Loader2, FileDown, FileText, AlertCircle, Info, Paperclip, GraduationCap, Calendar, Scan, AlertTriangle, Layers, Smartphone, CheckCircle2, UserPlus, UserCheck, Mail, Phone, User, GraduationCap as GraduateIcon, MinusCircle, UserCog, ClipboardList, ExternalLink, PauseCircle, Clock, ShieldCheck, ListTodo } from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { addMonths, format, parseISO, isBefore, startOfYear, endOfYear, isWithinInterval } from "date-fns";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Contract, PaymentStatus, Installment, ContractLineItem, TraineeInfo, Client, OperationalChecklistItem } from "@/lib/types";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients as useClientsV2 } from "@/lib/contexts/ClientsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser } from "@/firebase";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import ClientForm from "@/components/clients/ClientForm";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { downloadPdf } from "@/lib/pdf-export";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface ServiceConfig {
  qty: number;
  price: number;
  taxRate: number;
  trainees: TraineeInfo[];
}

export default function ContrattiPage() {
  const { jobs: allJobs, addJob, updateJob, deleteJobs } = useJobs();
  const { clients: allClients, addClient } = useClientsV2();
  const { services: catalogServices, categories: catalogCategories } = useServices();
  const { users } = useUsers();
  const { user: authUser } = useUser();

  // Filters state
  const [protocolFilter, setProtocolFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [workFilter, setWorkFilter] = useState<string>("all");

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
  const [attachments, setAttachments] = useState<Array<{ name: string, size: string }>>([]);
  
  // Proposed services
  const [proposedDeadlines, setProposedDeadlines] = useState<any[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>("all");

  // Non-renewal state
  const [nonRenewalTarget, setNonRenewalTarget] = useState<any | null>(null);
  const [nonRenewalReason, setNonRenewalReason] = useState("");

  // Trainee Management States
  const [isAddTraineeOpen, setIsAddTraineeOpen] = useState(false);
  const [activeServiceForTrainee, setActiveServiceForTrainee] = useState<string | null>(null);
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
  const [isDrawing, setIsDrawing] = useState(false);
  const traineeFileInputRef = useRef<HTMLInputElement>(null);
  const attachmentFileInputRef = useRef<HTMLInputElement>(null);

  // Economic States
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("bonifico");
  const [initialPayment, setInitialPayment] = useState(0);
  const [isInstallmentPlan, setIsInstallmentPlan] = useState(false);
  const [installments, setInstallments] = useState<Installment[]>([]);

  // Signature States
  const [signatureMethod, setSignatureMethod] = useState("grafica");
  const [hasSignature, setHasSignature] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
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

  const [chatMessage, setChatMessage] = useState("");
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentDate, setPaymentDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [paymentNote, setPaymentNote] = useState("");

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

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdmin = useMemo(() => {
    return currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio';
  }, [currentUserProfile]);

  const officeAndAdminUsers = useMemo(() => {
    return users.filter(u => u.role === 'ufficio' || u.role === 'superadmin');
  }, [users]);

  useEffect(() => {
    if (selectedJobTypes.includes('rinnovo') && selectedClientId) {
      const now = new Date();
      const yearStart = startOfYear(now);
      const yearEnd = endOfYear(now);

      const pending = allJobs.filter(j => {
        if (j.clientId !== selectedClientId) return false;
        const jobDate = parseISO(j.endDate);
        const isPastOrCurrentYear = isBefore(jobDate, now) || isWithinInterval(jobDate, { start: yearStart, end: yearEnd });
        return isPastOrCurrentYear && j.status === 'active' && (j.items || []).some(i => i.status !== 'completed' && i.status !== 'not_renewed');
      }).flatMap(j => (j.items || []).filter(i => i.status !== 'completed' && i.status !== 'not_renewed').map(i => ({
        ...i, 
        jobId: j.id, 
        endDate: j.endDate,
        groupId: j.groupId 
      })));
      
      setProposedDeadlines(pending);
    } else {
      setProposedDeadlines([]);
    }
  }, [selectedJobTypes, selectedClientId, allJobs]);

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
    
    const role = currentUserProfile.role;
    const myId = currentUserProfile.id;
    const managedIds = currentUserProfile.managedConsultantIds || [];

    return allJobs.filter(job => {
      if (job.status !== 'active') return false;
      
      let hasAccess = false;
      if (role === 'superadmin' || role === 'ufficio') hasAccess = true;
      else if (role === 'capo area') hasAccess = [myId, ...managedIds].includes(job.createdBy || "");
      else hasAccess = job.createdBy === myId;

      if (!hasAccess) return false;

      const client = allClients.find(c => c.id === job.clientId);
      const matchesProtocol = job.id.toLowerCase().includes(protocolFilter.toLowerCase());
      const matchesClient = client?.name.toLowerCase().includes(clientFilter.toLowerCase());
      const matchesPayment = paymentFilter === "all" || job.paymentStatus === paymentFilter;
      const progress = calculateJobProgress(job.items);
      let matchesWork = true;
      if (workFilter === "completed") matchesWork = progress === 100;
      else if (workFilter === "in_progress") matchesWork = progress > 0 && progress < 100;
      else if (workFilter === "pending") matchesWork = progress === 0;

      return matchesProtocol && matchesClient && matchesPayment && matchesWork;
    });
  }, [allJobs, currentUserProfile, allClients, protocolFilter, clientFilter, paymentFilter, workFilter]);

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

  const [newClientData, setNewClientData] = useState<Partial<Client>>({
    name: "",
    legalRepresentative: "",
    vatNumber: "",
    address: "",
    city: "",
    province: "",
    isLegalSameAsOperating: true,
    email: "",
    phone: "",
    assignedUserIds: [],
  });

  const handleCreateJob = () => {
    if (!currentUserProfile) return;
    let finalClientId = selectedClientId;
    let clientName = "";

    if (isAddingNewClient) {
      const newId = `CLI-${Date.now()}`;
      const clientToRegister: Client = {
        id: newId,
        name: newClientData.name!,
        legalRepresentative: newClientData.legalRepresentative || "",
        vatNumber: newClientData.vatNumber!,
        address: newClientData.address || "",
        city: newClientData.city || "",
        province: newClientData.province || "",
        isLegalSameAsOperating: newClientData.isLegalSameAsOperating || false,
        pec: "", sdi: "",
        email: newClientData.email!,
        phone: newClientData.phone || "",
        contractIds: [],
        assignedUserIds: [currentUserProfile.id],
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
        qty: c.qty,
        price: c.price,
        taxRate: c.taxRate,
        status: 'pending',
        trainees: c.trainees,
        assignedToIds: [],
        operationalChecklist: []
      };
    });

    const subtotal = selectedServiceIds.reduce((acc, id) => acc + (serviceConfigs[id].price * serviceConfigs[id].qty), 0);
    const tax = selectedServiceIds.reduce((acc, id) => acc + ((serviceConfigs[id].price * serviceConfigs[id].qty) * (serviceConfigs[id].taxRate / 100)), 0);
    const finalValue = Math.max(0, (subtotal + tax) - discount);

    let pStatus: PaymentStatus = isInstallmentPlan ? 'pagamento_rateale' : (initialPayment === 0 ? 'non_saldato' : (initialPayment < finalValue ? 'parziale' : 'saldato'));

    const newJob: Contract = {
      id: `PRT-${format(new Date(), 'yyyy')}-${(allJobs.length + 1).toString().padStart(3, '0')}`,
      clientId: finalClientId!,
      title: `Contratto per ${clientName}`,
      status: 'active',
      type: selectedJobTypes.join(' + '),
      startDate: format(new Date(), 'yyyy-MM-dd'),
      endDate: format(addMonths(new Date(), 12), 'yyyy-MM-dd'),
      value: finalValue,
      originalValue: subtotal + tax,
      discount: discount,
      initialPayment: initialPayment,
      paymentMethod: paymentMethod,
      installments: isInstallmentPlan ? installments.map(i => ({ ...i, paid: false })) : [],
      payments: initialPayment > 0 ? [{ id: 'P-INITIAL', date: format(new Date(), 'yyyy-MM-dd'), amount: initialPayment, method: paymentMethod, note: 'Acconto alla firma' }] : [],
      items: items,
      clauses: [],
      paymentStatus: pStatus,
      createdBy: currentUserProfile.id,
      officeNotes: officeNotes,
      attachments: attachments,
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

  const handleNonRenewalConfirm = () => {
    if (!nonRenewalTarget || !nonRenewalReason.trim()) {
      toast({ title: "Attenzione", description: "Inserisci la motivazione del mancato rinnovo.", variant: "destructive" });
      return;
    }

    const { jobId, serviceId, groupId } = nonRenewalTarget;
    const job = allJobs.find(j => j.id === jobId);
    
    if (job && job.items) {
      const newItems = job.items.map(item => {
        if (item.serviceId === serviceId) {
          return { ...item, status: 'not_renewed', nonRenewalReason: nonRenewalReason };
        }
        return item;
      });
      updateJob(jobId, { items: newItems as any });
    }

    if (groupId) {
      const futureJobs = allJobs.filter(j => 
        j.groupId === groupId && 
        j.id !== jobId && 
        isBefore(new Date(), parseISO(j.endDate))
      );
      if (futureJobs.length > 0) {
        deleteJobs(futureJobs.map(j => j.id));
        toast({ title: "Scadenze Future Rimosse", description: `Cancellate ${futureJobs.length} occorrenze ricorrenti del servizio.` });
      }
    }

    toast({ title: "Mancato Rinnovo Registrato", description: "L'attività è stata marcata come NON RINNOVATA." });
    setNonRenewalTarget(null);
    setNonRenewalReason("");
  };

  const resetWizard = () => {
    setStep(1); setClientSearch(""); setSelectedClientId(null); setIsAddingNewClient(false);
    setSelectedJobTypes([]); setSelectedServiceIds([]); setServiceConfigs({});
    setDiscount(0); setInitialPayment(0); setIsInstallmentPlan(false); setInstallments([]);
    setOfficeNotes(""); setAttachments([]); setHasSignature(false); setIsDrawing(false); setActiveCategory("all");
    setRandomOtpCode(""); setEnteredOtpCode(""); setIsOtpSent(false); setOtpTimestamp(null);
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
      setServiceConfigs(prev => ({ ...prev, [id]: { qty: 1, price: s?.price || 0, taxRate: s?.taxRate || 22, trainees: [] } }));
    }
  };

  const handleAddTrainee = () => {
    if (!activeServiceForTrainee || !newTrainee.name) return;
    const currentConfig = serviceConfigs[activeServiceForTrainee];
    const updatedTrainees = [...currentConfig.trainees, { ...newTrainee, id: `TRN-${Date.now()}` }];
    setServiceConfigs(prev => ({ ...prev, [activeServiceForTrainee]: { ...currentConfig, trainees: updatedTrainees, qty: updatedTrainees.length } }));
    setNewTrainee({ name: "", birthPlace: "", birthDate: "", jobRole: "", hireDate: "", phone: "", email: "" });
    setIsAddTraineeOpen(false);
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
        const newTrainees = trainees.map(t => ({ ...t, id: `TRN-AI-${Math.random().toString(36).substr(2, 9)}`, jobRole: "", hireDate: "" }));
        setServiceConfigs(prev => ({ ...prev, [activeServiceForTrainee]: { ...currentConfig, trainees: [...currentConfig.trainees, ...newTrainees], qty: currentConfig.trainees.length + newTrainees.length } }));
        toast({ title: "AI: Estrazione Completata", description: `Rilevati ${trainees.length} corsisti.` });
      } catch (err) {
        toast({ title: "Errore Estrazione", description: "L'AI non è riuscita a leggere il documento.", variant: "destructive" });
      } finally {
        setIsExtractingTrainees(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAttachmentUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).map(f => ({ name: f.name, size: (f.size / 1024).toFixed(1) + ' KB' }));
      setAttachments(prev => [...prev, ...newFiles]);
    }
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

  const handleDownloadWizardPreview = async () => {
    setIsExporting(true);
    await downloadPdf('wizard-preview-container', `Anteprima_Contratto_${format(new Date(), 'yyyyMMdd_HHmm')}.pdf`);
    setIsExporting(false);
  };

  const handleDownloadTraineesPdf = async () => {
    if (!viewingContract) return;
    setIsExporting(true);
    await downloadPdf('export-training-container', `Corsisti_${viewingContract.id}.pdf`);
    setIsExporting(false);
  };

  const openAssignmentModal = (idx: number) => {
    if (!viewingContract || !viewingContract.items) return;
    const item = viewingContract.items[idx];
    setAssignmentTargetIdx(idx);
    setAssignDeadline(item.plannedDeadline || viewingContract.endDate);
    setAssignNotes(item.assignmentNotes || "");
    setAssignUsers(item.assignedToIds || []);
    setAssignChecklist(item.operationalChecklist || []);
    setIsAssignmentModalOpen(true);
  };

  const handleSaveAssignment = () => {
    if (!viewingContract || assignmentTargetIdx === null) return;
    
    const newItems = [...(viewingContract.items || [])];
    newItems[assignmentTargetIdx] = {
      ...newItems[assignmentTargetIdx],
      assignedToIds: assignUsers,
      plannedDeadline: assignDeadline,
      assignmentNotes: assignNotes,
      operationalChecklist: assignChecklist
    };
    
    updateJob(viewingContract.id, { items: newItems });
    setIsAssignmentModalOpen(false);
    setAssignmentTargetIdx(null);
    toast({ title: "Pianificazione Salvata", description: "Lavorazione aggiornata correttamente." });
  };

  const handleUpdateItemStatus = (itemIdx: number, status: string) => {
    if (!viewingContract || !isAdmin) return;
    const items = [...(viewingContract.items || [])];
    items[itemIdx] = { ...items[itemIdx], status: status as any };
    updateJob(viewingContract.id, { items });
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

  const handleRemoveChecklistItem = (id: string) => {
    setAssignChecklist(assignChecklist.filter(i => i.id !== id));
  };

  const handleSendMessage = () => {
    if (!viewingContract || !chatMessage.trim() || !currentUserProfile) return;
    const messages = [...(viewingContract.internalMessages || []), { id: Date.now().toString(), text: chatMessage, date: format(new Date(), 'dd/MM HH:mm'), authorId: currentUserProfile.id }];
    updateJob(viewingContract.id, { internalMessages: messages });
    setChatMessage("");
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

  const wizardFinancials = useMemo(() => {
    const subtotal = selectedServiceIds.reduce((acc, id) => acc + (serviceConfigs[id].price * serviceConfigs[id].qty), 0);
    const tax = selectedServiceIds.reduce((acc, id) => acc + ((serviceConfigs[id].price * serviceConfigs[id].qty) * (serviceConfigs[id].taxRate / 100)), 0);
    const total = subtotal + tax - discount;
    return { subtotal, tax, total };
  }, [selectedServiceIds, serviceConfigs, discount]);

  const handleRegisterPayment = () => {
    if (!viewingContract || paymentAmount <= 0) return;
    const payments = [...(viewingContract.payments || []), { id: `P-${Date.now()}`, amount: paymentAmount, date: paymentDate, method: 'registrato', note: paymentNote }];
    const manualTotal = payments.reduce((acc, p) => acc + p.amount, 0);
    const paidInstallments = viewingContract.installments?.reduce((acc, i) => i.paid ? acc + i.amount : acc, 0) || 0;
    const totalPaid = manualTotal + paidInstallments;
    const pStatus: PaymentStatus = totalPaid >= viewingContract.value ? 'saldato' : 'parziale';
    updateJob(viewingContract.id, { payments, paymentStatus: pStatus });
    setPaymentAmount(0); setPaymentNote("");
    toast({ title: "Pagamento Registrato" });
  };

  const handleToggleInstallmentPaid = (idx: number) => {
    if (!viewingContract || !viewingContract.installments) return;
    const newInstallments = [...viewingContract.installments];
    newInstallments[idx] = { ...newInstallments[idx], paid: !newInstallments[idx].paid };
    const manualTotal = viewingContract.payments?.reduce((acc, p) => acc + p.amount, 0) || 0;
    const paidInstallments = newInstallments.reduce((acc, i) => i.paid ? acc + i.amount : acc, 0);
    const totalPaid = manualTotal + paidInstallments;
    const pStatus: PaymentStatus = totalPaid >= viewingContract.value ? 'saldato' : 'parziale';
    updateJob(viewingContract.id, { installments: newInstallments, paymentStatus: pStatus });
    toast({ title: newInstallments[idx].paid ? "Rata Incassata" : "Rata ripristinata" });
  };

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

  const isStep6Valid = useMemo(() => {
    if (signatureMethod === 'grafica') return hasSignature;
    if (signatureMethod === 'otp') return isOtpSent && enteredOtpCode === randomOtpCode;
    return false;
  }, [signatureMethod, hasSignature, isOtpSent, enteredOtpCode, randomOtpCode]);

  const hasTrainingServices = useMemo(() => {
    return (viewingContract?.items || []).some(item => (item.trainees?.length || 0) > 0);
  }, [viewingContract]);

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'saldato': return <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-none uppercase text-[10px] font-black">Saldato</Badge>;
      case 'parziale': return <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-none uppercase text-[10px] font-black">Parziale</Badge>;
      case 'non_saldato': return <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-none uppercase text-[10px] font-black">Non Saldato</Badge>;
      default: return <Badge variant="secondary" className="uppercase text-[10px] font-black">{status}</Badge>;
    }
  };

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

        {/* Elenco Contratti */}
        <Card className="shadow-sm border-none bg-white overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b">
            <CardTitle>Lavorazioni in Corso</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50">
                  <TableHead className="font-bold">Protocollo</TableHead>
                  <TableHead className="font-bold">Cliente</TableHead>
                  <TableHead className="font-bold">Stato Pagamento</TableHead>
                  <TableHead className="font-bold">Avanzamento</TableHead>
                  <TableHead className="text-right font-bold">Importo</TableHead>
                  <TableHead className="text-right font-bold">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAcquisitiJobs.map((contract) => {
                  const client = allClients.find(c => c.id === contract.clientId);
                  const progressValue = calculateJobProgress(contract.items);
                  const isRateale = contract.paymentStatus === 'pagamento_rateale';
                  const isSuspended = (contract.items || []).some(item => item.status === 'suspended');
                  
                  return (
                    <TableRow key={contract.id} className={cn(
                      "hover:bg-slate-50/50 transition-colors", 
                      isRateale && "bg-amber-50/30",
                      isSuspended && "bg-red-50/40"
                    )}>
                      <TableCell className="font-mono text-xs font-black text-primary uppercase">
                        <div className="flex items-center gap-2">
                          {isRateale && <AlertTriangle className="h-3 w-3 text-amber-600" />}
                          {isSuspended && <PauseCircle className="h-3 w-3 text-red-600 animate-pulse" />}
                          {contract.id}
                        </div>
                      </TableCell>
                      <TableCell className="font-bold text-sm text-slate-700">{client?.name || 'N/D'}</TableCell>
                      <TableCell>
                        <Badge variant={contract.paymentStatus === 'saldato' ? 'default' : isRateale ? 'outline' : 'secondary'} className={cn("uppercase text-[9px] font-black", isRateale && "border-amber-200 text-amber-700 bg-amber-50")}>
                          {contract.paymentStatus?.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Progress value={progressValue} className={cn("h-1.5 w-24", isSuspended && "[&>div]:bg-red-500")} />
                          <span className={cn("text-[10px] font-bold", isSuspended ? "text-red-600" : "text-muted-foreground")}>{progressValue}%</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-black text-primary">
                        €{contract.value.toLocaleString('it-IT')}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-primary"
                          onClick={() => setViewingContractId(contract.id)}
                        >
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
                      <ScrollArea className="h-[300px] border rounded-xl p-2 bg-slate-50/50">
                        {accessibleClients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (
                          <div key={c.id} className={cn("p-4 rounded-lg cursor-pointer transition-all border mb-2 flex items-center justify-between group", selectedClientId === c.id ? "bg-primary text-white border-primary shadow-md" : "bg-white hover:bg-slate-50")} onClick={() => setSelectedClientId(c.id)}>
                            <div className="flex items-center gap-3">
                              <div className={cn("p-2 rounded-lg", selectedClientId === c.id ? "bg-white/20" : "bg-slate-100")}>
                                <Building2 className="h-5 w-5" />
                              </div>
                              <div>
                                <p className="font-bold text-sm leading-none mb-1">{c.name}</p>
                                <p className={cn("text-[10px] font-mono", selectedClientId === c.id ? "text-white/70" : "text-muted-foreground")}>{c.vatNumber}</p>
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
                <div className="space-y-8">
                  <div className="grid grid-cols-2 gap-6">
                    {['nuovo', 'rinnovo'].map(type => (
                      <button key={type} className={cn("p-8 rounded-2xl border-2 text-left transition-all group relative overflow-hidden", selectedJobTypes.includes(type) ? "border-primary bg-primary/5 shadow-inner" : "hover:border-slate-300 bg-white")} onClick={() => setSelectedJobTypes(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type])}>
                        <div className={cn("p-3 rounded-xl w-fit mb-4 transition-colors", selectedJobTypes.includes(type) ? "bg-primary text-white" : "bg-slate-100 text-slate-500 group-hover:bg-slate-200")}>
                          {type === 'nuovo' ? <PlusCircle className="h-6 w-6" /> : <History className="h-6 w-6" />}
                        </div>
                        <p className="font-black uppercase text-xs tracking-widest mb-1">{type}</p>
                        {selectedJobTypes.includes(type) && <div className="absolute top-4 right-4 bg-primary text-white p-1 rounded-full"><Check className="h-3 w-3" /></div>}
                      </button>
                    ))}
                  </div>
                  {selectedJobTypes.includes('rinnovo') && proposedDeadlines.length > 0 && (
                    <div className="p-6 bg-amber-50 border border-amber-200 rounded-2xl animate-in fade-in slide-in-from-top-4">
                      <div className="flex items-center gap-2 mb-4 text-amber-800">
                        <AlertCircle className="h-5 w-5" />
                        <h4 className="font-bold">Scadenze Pendenti Rilevate</h4>
                      </div>
                      <div className="space-y-2">
                        {proposedDeadlines.map((ps, idx) => (
                          <div key={idx} className="flex items-center justify-between p-3 bg-white rounded-xl border border-amber-100 group">
                            <div className="flex flex-col">
                              <span className="text-sm font-bold text-slate-700">{ps.name}</span>
                              <span className="text-[10px] text-muted-foreground uppercase font-bold">Scadenza: {format(parseISO(ps.endDate), 'dd/MM/yyyy')}</span>
                            </div>
                            <div className="flex gap-2">
                              <Button size="sm" variant={selectedServiceIds.includes(ps.serviceId) ? "secondary" : "outline"} onClick={() => toggleService(ps.serviceId)}>
                                {selectedServiceIds.includes(ps.serviceId) ? "Incluso" : "Includi"}
                              </Button>
                              <Button size="sm" variant="ghost" className="text-destructive hover:bg-destructive/10" onClick={() => setNonRenewalTarget(ps)}>
                                <MinusCircle className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
              {step === 3 && (
                <div className="flex gap-6 h-[500px]">
                  <div className="w-64 flex flex-col gap-2 pr-4 border-r overflow-y-auto">
                    <button className={cn("text-left px-4 py-3 rounded-xl text-xs font-bold transition-all border", activeCategory === 'all' ? "bg-primary text-white border-primary" : "bg-white border-transparent")} onClick={() => setActiveCategory('all')}>Tutti</button>
                    {catalogCategories.map(cat => (
                      <button key={cat.id} className={cn("text-left px-4 py-3 rounded-xl text-xs font-bold transition-all border", activeCategory === cat.name ? "bg-primary text-white border-primary" : "bg-white border-transparent")} onClick={() => setActiveCategory(cat.name)}>{cat.name}</button>
                    ))}
                  </div>
                  <ScrollArea className="flex-1 pr-2">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {catalogServices.filter(s => activeCategory === 'all' || s.category === activeCategory).map(service => (
                        <div key={service.id} className={cn("p-4 border rounded-xl cursor-pointer transition-all flex items-center justify-between group", selectedServiceIds.includes(service.id) ? "border-primary bg-primary/5" : "bg-white hover:border-slate-300")} onClick={() => toggleService(service.id)}>
                          <div className="flex items-center gap-3">
                            <div className={cn("p-2 rounded-lg", selectedServiceIds.includes(service.id) ? "bg-primary text-white" : "bg-slate-100")}>
                              <ShieldCheck className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-700 leading-tight">{service.name}</p>
                              <p className="text-[10px] font-black text-primary mt-0.5">€{service.price}</p>
                            </div>
                          </div>
                          <Checkbox checked={selectedServiceIds.includes(service.id)} className="rounded-full" />
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              )}
              {step === 4 && (
                <div className="space-y-6">
                  {selectedServiceIds.map(id => {
                    const s = catalogServices.find(x => x.id === id);
                    const config = serviceConfigs[id];
                    const isTraining = s?.type === 'formazione';
                    return (
                      <Card key={id} className="border-none shadow-sm bg-slate-50/50 overflow-hidden">
                        <CardHeader className="bg-white border-b py-3 px-4 flex flex-row items-center justify-between">
                          <div className="flex items-center gap-2">
                            {isTraining ? <GraduateIcon className="h-4 w-4 text-primary" /> : <Briefcase className="h-4 w-4 text-primary" />}
                            <CardTitle className="text-sm font-bold">{s?.name}</CardTitle>
                          </div>
                        </CardHeader>
                        <CardContent className="p-4 space-y-4">
                          <div className="grid grid-cols-3 gap-4">
                            <Input type="number" min={1} value={config.qty} onChange={e => setServiceConfigs(prev => ({ ...prev, [id]: { ...prev[id], qty: parseInt(e.target.value) } }))} disabled={isTraining} />
                            <Input type="number" value={config.price} onChange={e => setServiceConfigs(prev => ({ ...prev, [id]: { ...prev[id], price: parseFloat(e.target.value) } }))} />
                            <Select value={config.taxRate.toString()} onValueChange={v => setServiceConfigs(prev => ({ ...prev, [id]: { ...prev[id], taxRate: parseInt(v) } }))}>
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent><SelectItem value="22">22%</SelectItem><SelectItem value="10">10%</SelectItem></SelectContent>
                            </Select>
                          </div>
                          {isTraining && (
                            <div className="pt-4 border-t space-y-4">
                              <div className="flex items-center justify-between">
                                <h4 className="text-[10px] font-black uppercase text-slate-500">Corsisti ({config.trainees.length})</h4>
                                <div className="flex gap-2">
                                  <Button variant="outline" size="sm" className="h-8 text-[10px] font-bold" onClick={() => traineeFileInputRef.current?.click()} disabled={isExtractingTrainees}>
                                    {isExtractingTrainees ? <Loader2 className="h-3 w-3 animate-spin" /> : <Scan className="h-3 w-3" />} AI Scan
                                  </Button>
                                  <Button size="sm" className="h-8 text-[10px] font-bold" onClick={() => { setActiveServiceForTrainee(id); setIsAddTraineeOpen(true); }}>Aggiungi</Button>
                                  <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*" onChange={handleExtractTrainees} />
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                {config.trainees.map(t => (
                                  <div key={t.id} className="bg-white p-2 rounded-lg border text-xs flex items-center justify-between">
                                    <span>{t.name}</span>
                                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setServiceConfigs(prev => ({ ...prev, [id]: { ...prev[id], trainees: prev[id].trainees.filter(x => x.id !== t.id), qty: prev[id].trainees.length - 1 } }))}>
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                  <div className="grid grid-cols-2 gap-8 pt-6 border-t">
                    <div className="space-y-2">
                      <Label className="text-xs font-bold uppercase">Note Ufficio</Label>
                      <Textarea placeholder="Istruzioni..." className="min-h-[120px]" value={officeNotes} onChange={e => setOfficeNotes(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-bold uppercase">Allegati</Label>
                      <div className="border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center cursor-pointer" onClick={() => attachmentFileInputRef.current?.click()}>
                        <Upload className="h-8 w-8 text-muted-foreground mb-2" />
                        <span className="text-xs font-medium">Carica Documenti</span>
                        <input type="file" multiple className="hidden" ref={attachmentFileInputRef} onChange={handleAttachmentUpload} />
                      </div>
                      <div className="space-y-1 mt-2">
                        {attachments.map((a, i) => (
                          <div key={i} className="flex items-center justify-between text-xs p-2 bg-slate-50 rounded border">
                            <span>{a.name}</span>
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setAttachments(attachments.filter((_, idx) => idx !== i))}><Trash2 className="h-3 w-3" /></Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {step === 5 && (
                <div className="grid grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">Acconto (€)</Label>
                        <Input type="number" value={initialPayment} onChange={e => setInitialPayment(parseFloat(e.target.value) || 0)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">Metodo</Label>
                        <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="bonifico">Bonifico</SelectItem>
                            <SelectItem value="contanti">Contanti</SelectItem>
                            <SelectItem value="assegno">Assegno</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-4 pt-4 border-t">
                      <Label className="text-xs font-bold uppercase">Pianificazione Saldo</Label>
                      <RadioGroup value={isInstallmentPlan ? 'rateale' : 'unica'} onValueChange={(v) => setIsInstallmentPlan(v === 'rateale')} className="grid grid-cols-2 gap-4">
                        <div className={cn("p-4 border rounded-xl flex items-center space-x-2 cursor-pointer", !isInstallmentPlan && "border-primary bg-primary/5")} onClick={() => setIsInstallmentPlan(false)}>
                          <RadioGroupItem value="unica" id="unica" /><Label htmlFor="unica" className="font-bold">Unica Soluzione</Label>
                        </div>
                        <div className={cn("p-4 border rounded-xl flex items-center space-x-2 cursor-pointer", isInstallmentPlan && "border-primary bg-primary/5")} onClick={() => setIsInstallmentPlan(true)}>
                          <RadioGroupItem value="rateale" id="rateale" /><Label htmlFor="rateale" className="font-bold">Pagamento Rateale</Label>
                        </div>
                      </RadioGroup>
                    </div>
                    {isInstallmentPlan && (
                      <div className="space-y-4 animate-in slide-in-from-top-2">
                        <div className="flex justify-between items-center"><span className="text-xs font-black uppercase">Rate</span><Button size="sm" variant="outline" className="h-7 text-[10px]" onClick={() => setInstallments([...installments, { date: format(new Date(), 'yyyy-MM-dd'), amount: 0, paid: false }])}>Aggiungi Rata</Button></div>
                        {installments.map((inst, idx) => (
                          <div key={idx} className="flex gap-2 items-end"><Input type="date" value={inst.date} onChange={e => { const ni = [...installments]; ni[idx].date = e.target.value; setInstallments(ni); }} className="h-9" /><Input type="number" value={inst.amount} onChange={e => { const ni = [...installments]; ni[idx].amount = parseFloat(e.target.value) || 0; setInstallments(ni); }} className="h-9 font-bold" /><Button variant="ghost" size="icon" onClick={() => setInstallments(installments.filter((_, i) => i !== idx))}><Trash2 className="h-4 w-4" /></Button></div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="bg-slate-50 p-6 rounded-2xl border-2">
                    <h3 className="font-black text-xs uppercase mb-4 border-b pb-2">Riepilogo</h3>
                    <div className="space-y-4">
                      <div className="flex justify-between text-xs"><span>Totale:</span><span className="font-black">€{wizardFinancials.total.toLocaleString()}</span></div>
                      <div className="flex justify-between text-xs text-green-600"><span>Acconto:</span><span>- €{initialPayment.toLocaleString()}</span></div>
                      {(() => {
                        const installmentsSum = installments.reduce((acc, i) => acc + i.amount, 0);
                        const remaining = wizardFinancials.total - initialPayment - installmentsSum;
                        return (
                          <div className={cn("p-4 rounded-xl border-2 flex flex-col items-center", remaining === 0 ? "bg-green-50 border-green-200" : "bg-white")}>
                            <span className="text-[10px] font-black uppercase text-muted-foreground">Residuo</span>
                            <span className="text-2xl font-black">€{remaining.toLocaleString()}</span>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              )}
              {step === 6 && (
                <div className="space-y-8">
                  <div className="flex items-center justify-between border-b pb-4">
                    <div>
                      <h3 className="text-xl font-black tracking-tight flex items-center gap-3">
                        <PenTool className="h-6 w-6 text-primary" />
                        Sottoscrizione Contratto
                      </h3>
                      <p className="text-xs text-muted-foreground">Scegli la modalità di firma del committente.</p>
                    </div>
                    <Button variant="outline" size="sm" className="gap-2 font-bold" onClick={handleDownloadWizardPreview}>
                      <FileDown className="h-4 w-4" /> Scarica Anteprima Contratto
                    </Button>
                  </div>

                  <Tabs value={signatureMethod} onValueChange={(v: any) => setSignatureMethod(v)} className="w-full">
                    <TabsList className="grid w-full grid-cols-2 bg-slate-100 p-1 mb-8">
                      <TabsTrigger value="grafica" className="font-bold gap-2"><PenTool className="h-4 w-4" /> Firma Grafica</TabsTrigger>
                      <TabsTrigger value="otp" className="font-bold gap-2"><Smartphone className="h-4 w-4" /> WhatsApp OTP</TabsTrigger>
                    </TabsList>

                    <TabsContent value="grafica" className="space-y-6 animate-in fade-in">
                      <div className="bg-white border-2 rounded-2xl h-[300px] relative overflow-hidden shadow-inner">
                        <canvas 
                          ref={canvasRef} 
                          width={600} 
                          height={300} 
                          onMouseDown={startDrawing} 
                          onMouseMove={draw} 
                          onMouseUp={() => setIsDrawing(false)} 
                          onMouseLeave={() => setIsDrawing(false)}
                          onTouchStart={startDrawing}
                          onTouchMove={draw}
                          onTouchEnd={() => setIsDrawing(false)}
                          className="w-full h-full cursor-crosshair touch-none" 
                        />
                        {!hasSignature && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center opacity-20 font-black uppercase tracking-widest pointer-events-none gap-2">
                            <PenTool className="h-12 w-12" />
                            <span>Sottoscrivi qui</span>
                          </div>
                        )}
                      </div>
                      <Button variant="ghost" size="sm" className="text-destructive font-bold uppercase text-[10px]" onClick={() => { const ctx = canvasRef.current?.getContext('2d'); ctx?.clearRect(0, 0, 600, 300); setHasSignature(false); }}>
                        <X className="h-3 w-3 mr-1" /> Cancella Firma
                      </Button>
                    </TabsContent>

                    <TabsContent value="otp" className="space-y-6 animate-in fade-in">
                      <div className="max-w-md mx-auto p-8 bg-blue-50/50 border border-blue-100 rounded-3xl space-y-6 text-center shadow-sm">
                        <div className="p-4 bg-white rounded-2xl shadow-sm border border-blue-100 w-fit mx-auto">
                          <MessageSquare className="h-8 w-8 text-blue-600" />
                        </div>
                        <div className="space-y-2">
                          <h4 className="font-bold text-slate-800">Sottoscrizione via WhatsApp</h4>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            Genera un codice casuale da inviare al cliente ({allClients.find(c => c.id === selectedClientId)?.phone || "N/D"}).
                            Il cliente dovrà comunicarti il codice ricevuto per validare la firma.
                          </p>
                        </div>

                        {!isOtpSent ? (
                          <Button 
                            className="w-full bg-blue-600 hover:bg-blue-700 h-11 font-bold rounded-xl gap-2 shadow-lg shadow-blue-100"
                            onClick={handleSendOtpViaWhatsApp}
                            disabled={!selectedClientId}
                          >
                            <Send className="h-4 w-4" /> Invia Codice di Sottoscrizione
                          </Button>
                        ) : (
                          <div className="space-y-4 animate-in zoom-in duration-300">
                            <div className="space-y-2">
                              <Label className="text-[10px] font-black uppercase text-muted-foreground">Inserisci il codice ricevuto dal cliente</Label>
                              <Input 
                                placeholder="Esempio: 123456" 
                                className="h-12 text-center text-xl font-black tracking-[0.5em] rounded-xl border-2 focus:border-blue-500"
                                value={enteredOtpCode}
                                onChange={(e) => setEnteredOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                maxLength={6}
                              />
                            </div>
                            <Button variant="ghost" size="sm" className="text-blue-600 font-bold" onClick={() => setIsOtpSent(false)}>
                              <History className="h-3 w-3 mr-2" /> Invia nuovamente
                            </Button>
                            {enteredOtpCode.length === 6 && enteredOtpCode === randomOtpCode && (
                              <div className="flex items-center justify-center gap-2 text-green-600 font-bold animate-in fade-in">
                                <CheckCircle2 className="h-5 w-5" /> Codice Validato
                              </div>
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
                <Button className="px-8 font-bold" onClick={() => setStep(step + 1)}>Prosegui</Button>
              ) : (
                <Button className="px-10 font-black" onClick={handleCreateJob} disabled={!isStep6Valid}>Finalizza Contratto</Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Motivazione Mancato Rinnovo */}
        <AlertDialog open={!!nonRenewalTarget} onOpenChange={(open) => !open && setNonRenewalTarget(null)}>
          <AlertDialogContent className="sm:max-w-[500px]">
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2 text-destructive">
                <AlertCircle className="h-5 w-5" /> Registra Mancato Rinnovo
              </AlertDialogTitle>
              <AlertDialogDescription className="space-y-4 pt-2">
                <p>Stai marcando il servizio <strong>{nonRenewalTarget?.name}</strong> come non rinnovato per questo cliente.</p>
                <div className="bg-amber-50 p-3 rounded-lg border border-amber-200 flex gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
                  <p className="text-xs text-amber-800">
                    <strong>Attenzione:</strong> Se esistono scadenze future ricorrenti per questo servizio, verranno rimosse dallo scadenzario.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase">Motivazione Obbligatoria</Label>
                  <Textarea 
                    placeholder="Indica il motivo (es. cambio fornitore, cessata attività, servizio non più necessario...)" 
                    value={nonRenewalReason}
                    onChange={(e) => setNonRenewalReason(e.target.value)}
                    className="min-h-[100px]"
                  />
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => { setNonRenewalTarget(null); setNonRenewalReason(""); }}>Annulla</AlertDialogCancel>
              <AlertDialogAction 
                onClick={handleNonRenewalConfirm}
                className="bg-destructive hover:bg-destructive/90"
                disabled={!nonRenewalReason.trim()}
              >
                Conferma NON RINNOVO
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Modal Aggiungi Corsista */}
        <Dialog open={isAddTraineeOpen} onOpenChange={setIsAddTraineeOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader><DialogTitle>Nuovo Corsista</DialogTitle></DialogHeader>
            <div className="grid grid-cols-2 gap-4 py-4">
              <div className="col-span-2 space-y-1.5"><Label className="text-xs font-bold uppercase">Nome e Cognome</Label><Input value={newTrainee.name} onChange={e => setNewTrainee({...newTrainee, name: e.target.value})} /></div>
              <div className="space-y-1.5"><Label className="text-xs font-bold uppercase">Luogo Nascita</Label><Input value={newTrainee.birthPlace} onChange={e => setNewTrainee({...newTrainee, birthPlace: e.target.value})} /></div>
              <div className="space-y-1.5"><Label className="text-xs font-bold uppercase">Data Nascita</Label><Input type="date" value={newTrainee.birthDate} onChange={e => setNewTrainee({...newTrainee, birthDate: e.target.value})} /></div>
              <div className="space-y-1.5"><Label className="text-xs font-bold uppercase">Mansione</Label><Input value={newTrainee.jobRole} onChange={e => setNewTrainee({...newTrainee, jobRole: e.target.value})} /></div>
              <div className="space-y-1.5"><Label className="text-xs font-bold uppercase">Data Assunzione</Label><Input type="date" value={newTrainee.hireDate} onChange={e => setNewTrainee({...newTrainee, hireDate: e.target.value})} /></div>
              <div className="space-y-1.5"><Label className="text-xs font-bold uppercase">Email</Label><Input type="email" value={newTrainee.email} onChange={e => setNewTrainee({...newTrainee, email: e.target.value})} /></div>
              <div className="space-y-1.5"><Label className="text-xs font-bold uppercase">Telefono</Label><Input value={newTrainee.phone} onChange={e => setNewTrainee({...newTrainee, phone: e.target.value})} /></div>
            </div>
            <DialogFooter><Button onClick={handleAddTrainee} disabled={!newTrainee.name} className="w-full font-bold">Aggiungi Corsista</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Dettaglio Contratto */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-2xl">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight flex items-center gap-3">
                    <Briefcase className="h-6 w-6 text-primary" />
                    Gestione Contratto {viewingContract?.id}
                  </DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary mt-1">
                    {allClients.find(c => c.id === viewingContract?.clientId)?.name}
                  </DialogDescription>
                </div>
                <div className="flex items-center gap-3">
                  <Button variant="outline" size="sm" className="gap-2 font-bold" onClick={handleDownloadPdf} disabled={isExporting}>
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Scarica Contratto
                  </Button>
                </div>
              </div>
            </DialogHeader>
            
            <Tabs defaultValue="anteprima" className="flex-1 flex flex-col overflow-hidden">
              <div className="px-6 bg-slate-100/50 border-b">
                <TabsList className="bg-transparent h-12 p-0 gap-6">
                  <TabsTrigger value="anteprima" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-bold gap-2">
                    <Eye className="h-4 w-4" /> Anteprima
                  </TabsTrigger>
                  {hasTrainingServices && (
                    <TabsTrigger value="formazione" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-bold gap-2">
                      <GraduateIcon className="h-4 w-4" /> Formazione
                    </TabsTrigger>
                  )}
                  <TabsTrigger value="allegati" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-bold gap-2">
                    <Paperclip className="h-4 w-4" /> Note e Allegati
                  </TabsTrigger>
                  <TabsTrigger value="pagamenti" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-bold gap-2">
                    <Wallet className="h-4 w-4" /> Pagamenti
                  </TabsTrigger>
                  <TabsTrigger value="lavorazioni" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-bold gap-2">
                    <ClipboardList className="h-4 w-4" /> Lavorazioni
                  </TabsTrigger>
                  <TabsTrigger value="chat" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-bold gap-2">
                    <MessageSquare className="h-4 w-4" /> Chat Interna
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="flex-1 overflow-hidden bg-slate-50/50">
                <TabsContent value="anteprima" className="h-full m-0 p-8 overflow-y-auto">
                  <div className="bg-white shadow-xl mx-auto p-12 min-h-[1000px] border max-w-[800px] text-slate-800 flex flex-col">
                    <div className="flex justify-between items-start border-b-2 border-primary pb-6 mb-8">
                      <div className="space-y-1">
                        {logo && <Image src={logo.imageUrl} alt="Logo" width={180} height={60} className="mb-2 object-contain" />}
                        <h2 className="text-2xl font-black text-primary uppercase">Chemichal S.p.A.</h2>
                        <p className="text-[10px] leading-relaxed">
                          Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                          P.IVA 01787260767 - Numero Verde 800980404
                        </p>
                      </div>
                      <div className="text-right">
                        <h1 className="text-3xl font-black tracking-tighter uppercase">Contratto</h1>
                        <p className="text-sm font-bold text-muted-foreground">ID: {viewingContract?.id}</p>
                        <p className="text-xs">Data: {viewingContract?.startDate}</p>
                      </div>
                    </div>
                    <div className="space-y-8 flex-1">
                      <div className="grid grid-cols-2 gap-8">
                        <div className="space-y-2">
                          <h3 className="text-[10px] font-black uppercase text-primary border-b">Committente</h3>
                          <p className="text-sm font-black">{allClients.find(c => c.id === viewingContract?.clientId)?.name}</p>
                          <p className="text-xs text-muted-foreground">{allClients.find(c => c.id === viewingContract?.clientId)?.address}, {allClients.find(c => c.id === viewingContract?.clientId)?.city}</p>
                        </div>
                        <div className="space-y-2 text-right">
                          <h3 className="text-[10px] font-black uppercase text-primary border-b">Consulente Rif.</h3>
                          <p className="text-xs font-bold">{users.find(u => u.id === viewingContract?.createdBy)?.name}</p>
                        </div>
                      </div>
                      <Table>
                        <TableHeader><TableRow><TableHead className="text-[10px] font-black">DESCRIZIONE</TableHead><TableHead className="text-[10px] font-black text-center">QTÀ</TableHead><TableHead className="text-[10px] font-black text-right">TOTALE</TableHead></TableRow></TableHeader>
                        <TableBody>
                          {viewingContract?.items?.map((item, idx) => (
                            <TableRow key={idx} className="border-b">
                              <TableCell className="text-xs font-bold py-4">
                                {item.name}
                                {item.status === 'not_renewed' && (
                                  <div className="mt-1">
                                    <Badge variant="outline" className="text-[8px] border-destructive text-destructive font-black uppercase">NON RINNOVATO</Badge>
                                    <p className="text-[9px] text-muted-foreground italic mt-0.5">Motivo: {item.nonRenewalReason}</p>
                                  </div>
                                )}
                              </TableCell>
                              <TableCell className="text-xs text-center">{item.qty}</TableCell>
                              <TableCell className="text-xs text-right font-black">€{(item.price * item.qty).toLocaleString('it-IT')}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>

                      <div className="mt-8 space-y-4 border-t-2 pt-6">
                        <div className="grid grid-cols-2 gap-8">
                          <div className="space-y-4">
                            {viewingContract?.initialPayment! > 0 && (
                              <div className="p-3 bg-green-50 border border-green-100 rounded-lg">
                                <p className="text-[9px] font-black uppercase text-green-700 mb-1">Acconto Versato ({viewingContract?.paymentMethod})</p>
                                <p className="text-sm font-black text-green-800">€{viewingContract?.initialPayment?.toLocaleString('it-IT')}</p>
                              </div>
                            )}
                            {viewingContract?.installments && viewingContract.installments.length > 0 && (
                              <div className="space-y-2">
                                <h4 className="text-[9px] font-black uppercase text-primary border-b pb-1">Piano Rateale Pattuito</h4>
                                <div className="space-y-1">
                                  {viewingContract.installments.map((inst, idx) => (
                                    <div key={idx} className="flex justify-between items-center text-[10px] font-medium py-1 border-b border-slate-50">
                                      <span className={cn(inst.paid && "line-through text-muted-foreground")}>Rata {idx + 1} ({format(parseISO(inst.date), 'dd/MM/yyyy')})</span>
                                      <span className={cn("font-bold", inst.paid ? "text-green-600" : "text-slate-700")}>€{inst.amount.toLocaleString('it-IT')}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                          <div className="flex flex-col gap-2 text-right">
                            <div className="flex justify-between items-center text-xs">
                              <span className="text-muted-foreground font-bold uppercase">Totale Servizi</span>
                              <span className="font-bold">€{contractFinancials.subtotal.toLocaleString('it-IT')}</span>
                            </div>
                            <div className="flex justify-between items-center text-xs">
                              <span className="text-muted-foreground font-bold uppercase">IVA Totale</span>
                              <span className="font-bold">€{contractFinancials.tax.toLocaleString('it-IT')}</span>
                            </div>
                            <Separator className="my-1" />
                            <div className="flex justify-between items-center">
                              <span className="text-sm font-black uppercase">Totale Contratto</span>
                              <span className="text-2xl font-black text-primary">€{contractFinancials.total.toLocaleString('it-IT')}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-12 pt-12 flex justify-between gap-12">
                      <div className="flex-1 border-t-2 border-dashed pt-2">
                        <p className="text-[8px] font-black uppercase text-muted-foreground mb-10">Firma Committente</p>
                        {viewingContract?.signature?.data && (
                          <img src={viewingContract.signature.data} alt="Firma" className="h-16 object-contain" />
                        )}
                        {viewingContract?.signature?.method === 'otp' && viewingContract.signature.otpDetails && (
                          <div className="text-[9px] font-bold text-green-600 italic space-y-0.5">
                            <p className="flex items-center gap-2"><Smartphone className="h-3 w-3" /> Sottoscritto tramite WhatsApp OTP</p>
                            <p className="text-slate-500 font-medium">Cell: {viewingContract.signature.otpDetails.phone}</p>
                            <p className="text-slate-500 font-medium">Data/Ora: {format(parseISO(viewingContract.signature.otpDetails.timestamp), 'dd/MM/yyyy HH:mm')}</p>
                            <p className="text-[8px] text-muted-foreground uppercase font-black">Codice validato: {viewingContract.signature.otpDetails.code}</p>
                          </div>
                        )}
                      </div>
                      <div className="flex-1 border-t-2 border-dashed pt-2 text-right">
                        <p className="text-[8px] font-black uppercase text-muted-foreground mb-10">Firma Chemichal S.p.A.</p>
                        <p className="text-[10px] font-bold">{users.find(u => u.id === viewingContract?.createdBy)?.name}</p>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="formazione" className="h-full m-0 p-8 overflow-y-auto">
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2"><GraduateIcon className="h-5 w-5 text-primary" /><h3 className="font-bold text-lg">Registro Corsisti</h3></div>
                      <Button variant="outline" size="sm" onClick={handleDownloadTraineesPdf} className="gap-2"><FileDown className="h-4 w-4" /> Esporta Registro</Button>
                    </div>
                    <div className="bg-white border rounded-xl overflow-hidden shadow-sm">
                      <Table>
                        <TableHeader className="bg-slate-50"><TableRow><TableHead className="text-[10px] font-black uppercase">Corsista</TableHead><TableHead className="text-[10px] font-black uppercase">Mansione</TableHead><TableHead className="text-[10px] font-black uppercase">Data Nascita</TableHead><TableHead className="text-[10px] font-black uppercase">Contatti</TableHead><TableHead className="text-[10px] font-black uppercase">Corso Rif.</TableHead></TableRow></TableHeader>
                        <TableBody>
                          {viewingContract?.items?.filter(i => (i.trainees?.length || 0) > 0).flatMap(item => item.trainees!.map((t, idx) => (
                            <TableRow key={`${item.serviceId}-${idx}`}>
                              <TableCell><p className="font-bold text-sm">{t.name}</p><p className="text-[10px] text-muted-foreground uppercase">{t.birthPlace}</p></TableCell>
                              <TableCell><span className="text-xs font-medium">{t.jobRole}</span></TableCell>
                              <TableCell><span className="text-xs">{t.birthDate}</span></TableCell>
                              <TableCell><div className="flex flex-col gap-0.5 text-[10px] font-medium"><span className="flex items-center gap-1"><Mail className="h-2.5 w-2.5" /> {t.email}</span><span className="flex items-center gap-1"><Phone className="h-2.5 w-2.5" /> {t.phone}</span></div></TableCell>
                              <TableCell><Badge variant="outline" className="text-[9px] uppercase bg-primary/5 text-primary border-primary/10">{item.name}</Badge></TableCell>
                            </TableRow>
                          )))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="allegati" className="h-full m-0 p-8 overflow-y-auto">
                  <div className="space-y-8">
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-primary"><Info className="h-5 w-5" /><h3 className="font-bold text-lg">Istruzioni del Consulente</h3></div>
                      <Card className="bg-white border-primary/10 shadow-inner"><CardContent className="p-6 text-sm text-slate-700 leading-relaxed italic">{viewingContract?.officeNotes || "Nessuna istruzione aggiuntiva inserita dal consulente."}</CardContent></Card>
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-primary"><Paperclip className="h-5 w-5" /><h3 className="font-bold text-lg">Documentazione Allegata</h3></div>
                      <div className="grid grid-cols-2 gap-4">
                        {viewingContract?.attachments?.map((file, i) => (
                          <div key={i} className="flex items-center justify-between p-4 bg-white border rounded-xl shadow-sm hover:ring-2 ring-primary/10 transition-all group">
                            <div className="flex items-center gap-3"><div className="p-2 bg-slate-50 rounded-lg"><FileText className="h-5 w-5 text-slate-500" /></div><div className="flex flex-col"><span className="text-sm font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span><span className="text-[9px] text-muted-foreground uppercase font-black">{file.size}</span></div></div>
                            <Button variant="ghost" size="icon" className="text-primary opacity-0 group-hover:opacity-100 transition-opacity"><ExternalLink className="h-4 w-4" /></Button>
                          </div>
                        ))}
                        {(!viewingContract?.attachments || viewingContract.attachments.length === 0) && <div className="col-span-2 py-12 flex flex-col items-center justify-center text-muted-foreground italic bg-white border border-dashed rounded-xl"><Paperclip className="h-8 w-8 mb-2 opacity-10" /><p className="text-sm">Nessun allegato presente.</p></div>}
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="pagamenti" className="h-full m-0 p-8 overflow-y-auto">
                  <div className="grid grid-cols-3 gap-8">
                    <div className="col-span-2 space-y-10">
                      {viewingContract?.installments && viewingContract.installments.length > 0 && (
                        <div className="space-y-4">
                          <h3 className="font-bold text-lg flex items-center gap-2"><Calendar className="h-5 w-5 text-amber-600" /> Piano di Ammortamento</h3>
                          <div className="bg-white border rounded-xl overflow-hidden shadow-sm">
                            <Table>
                              <TableHeader className="bg-amber-50/50">
                                <TableRow>
                                  <TableHead className="w-12 text-center">Spunta</TableHead>
                                  <TableHead className="font-black uppercase text-[10px]">Scadenza Rata</TableHead>
                                  <TableHead className="font-black uppercase text-[10px]">Stato</TableHead>
                                  <TableHead className="text-right font-black uppercase text-[10px]">Importo</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {viewingContract.installments.map((inst, i) => (
                                  <TableRow key={i} className={cn("transition-colors", inst.paid ? "bg-green-50/30" : "hover:bg-slate-50")}>
                                    <TableCell className="text-center">
                                      <Checkbox 
                                        checked={inst.paid} 
                                        onCheckedChange={() => handleToggleInstallmentPaid(i)}
                                        className="h-5 w-5"
                                      />
                                    </TableCell>
                                    <TableCell className={cn("text-sm font-bold", inst.paid ? "text-slate-400" : "text-slate-700")}>
                                      {format(parseISO(inst.date), 'dd/MM/yyyy')}
                                    </TableCell>
                                    <TableCell>{getStatusBadge(inst.paid ? 'saldato' : 'non_saldato')}</TableCell>
                                    <TableCell className={cn("text-right font-black", inst.paid ? "text-slate-400" : "text-primary")}>
                                      €{inst.amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        </div>
                      )}

                      <div className="space-y-4">
                        <div className="flex items-center justify-between"><h3 className="font-bold text-lg flex items-center gap-2"><Receipt className="h-5 w-5 text-primary" /> Storico Movimenti Cassa</h3><Badge variant="outline" className="font-black uppercase text-[10px]">{viewingContract?.paymentStatus?.replace('_', ' ')}</Badge></div>
                        <div className="bg-white border rounded-xl overflow-hidden shadow-sm">
                          <Table>
                            <TableHeader className="bg-slate-50"><TableRow><TableHead className="text-[10px] font-black uppercase">Data</TableHead><TableHead className="text-[10px] font-black uppercase">Metodo</TableHead><TableHead className="text-[10px) font-black uppercase">Note</TableHead><TableHead className="text-[10px] font-black uppercase text-right">Importo</TableHead></TableRow></TableHeader>
                            <TableBody>
                              {viewingContract?.payments?.map((p, i) => (
                                <TableRow key={i}><TableCell className="text-xs font-medium">{p.date}</TableCell><TableCell><Badge variant="secondary" className="text-[9px] uppercase font-bold">{p.method}</Badge></TableCell><TableCell className="text-xs italic text-muted-foreground">{p.note}</TableCell><TableCell className="text-right font-black text-green-600">€{p.amount.toLocaleString()}</TableCell></TableRow>
                              ))}
                              {(!viewingContract?.payments || viewingContract.payments.length === 0) && <TableRow><TableCell colSpan={4} className="h-20 text-center text-muted-foreground italic text-xs">Nessun pagamento registrato.</TableCell></TableRow>}
                            </TableBody>
                          </Table>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-6">
                      <Card className="bg-primary/5 border-primary/10 shadow-sm"><CardHeader><CardTitle className="text-sm font-black uppercase tracking-widest">Registra Pagamento</CardTitle></CardHeader><CardContent className="space-y-4">
                        <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Importo (€)</Label><Input type="number" value={paymentAmount} onChange={e => setPaymentAmount(parseFloat(e.target.value))} className="h-9 font-bold" /></div>
                        <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Data Valuta</Label><Input type="date" value={paymentDate} onChange={e => setPaymentDate(e.target.value)} className="h-9" /></div>
                        <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Note</Label><Input value={paymentNote} onChange={e => setPaymentNote(e.target.value)} className="h-9" placeholder="es. Saldo fattura..." /></div>
                        <Button className="w-full h-10 font-bold" disabled={paymentAmount <= 0} onClick={handleRegisterPayment}>Conferma Incasso</Button>
                      </CardContent></Card>
                      <Card className="bg-white border-2 shadow-sm"><CardContent className="p-6 space-y-4">
                        <div className="flex flex-col items-center text-center space-y-1">
                          <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Residuo a Saldo</span>
                          <span className="text-3xl font-black text-primary">€{contractFinancials.remaining.toLocaleString('it-IT')}</span>
                        </div>
                        <Separator />
                        <div className="flex justify-between text-xs font-bold"><span>Totale Contratto</span><span>€{viewingContract?.value.toLocaleString('it-IT')}</span></div>
                      </CardContent></Card>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="lavorazioni" className="h-full m-0 p-8 overflow-y-auto">
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ClipboardList className="h-5 w-5 text-primary" />
                        <h3 className="font-bold text-lg">Pianificazione e Assegnazione Servizi</h3>
                      </div>
                      <div className="flex items-center gap-4">
                        <Badge variant="outline" className="font-bold">{viewingContract?.items?.length || 0} Servizi a Contratto</Badge>
                        {!isAdmin && (
                          <Badge className="bg-amber-100 text-amber-700 border-none flex items-center gap-1">
                            <Info className="h-3 w-3" /> Solo Admin
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div className="bg-white border rounded-xl overflow-hidden shadow-sm">
                      <Table>
                        <TableHeader className="bg-slate-50/50">
                          <TableRow>
                            <TableHead className="font-black text-[10px] uppercase">Servizio</TableHead>
                            <TableHead className="font-black text-[10px] uppercase">Pianificazione</TableHead>
                            <TableHead className="font-black text-[10px] uppercase">Stato</TableHead>
                            <TableHead className="text-right font-black text-[10px] uppercase">Azioni</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {viewingContract?.items?.map((item, idx) => {
                            const assignedUsers = users.filter(u => item.assignedToIds?.includes(u.id));
                            const isNotRenewed = item.status === 'not_renewed';
                            const isSuspended = item.status === 'suspended';
                            const checklistCount = item.operationalChecklist?.length || 0;
                            const completedCount = item.operationalChecklist?.filter(i => i.completed).length || 0;
                            
                            return (
                              <TableRow key={idx} className={cn(isNotRenewed && "bg-slate-50/50 opacity-60", isSuspended && "bg-red-50/20")}>
                                <TableCell className="py-4">
                                  <div className="flex flex-col gap-0.5">
                                    <span className="font-bold text-sm text-slate-700">{item.name}</span>
                                    <div className="flex items-center gap-2">
                                      <span className="text-[10px] text-muted-foreground uppercase font-medium">Qtà: {item.qty}</span>
                                      {checklistCount > 0 && (
                                        <Badge variant="outline" className="text-[8px] px-1 h-4 bg-blue-50 text-blue-600 font-bold uppercase">
                                          Checklist: {completedCount}/{checklistCount}
                                        </Badge>
                                      )}
                                    </div>
                                    {isSuspended && item.suspensionInfo && (
                                      <div className="mt-2 p-2 bg-white border border-red-100 rounded-lg shadow-sm">
                                        <p className="text-[9px] font-black text-red-600 uppercase flex items-center gap-1">
                                          <AlertCircle className="h-2.5 w-2.5" /> Sospeso il {item.suspensionInfo.date}
                                        </p>
                                        <p className="text-[10px] text-slate-700 italic mt-1 font-medium leading-tight">
                                          "{item.suspensionInfo.reason}"
                                        </p>
                                      </div>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <div className="flex flex-col gap-1">
                                    <div className="flex flex-wrap gap-1">
                                      {assignedUsers.map(u => (
                                        <Badge key={u.id} variant="secondary" className="text-[10px] bg-blue-50 text-blue-700 border-blue-100 py-0 px-2">
                                          {u.name}
                                        </Badge>
                                      ))}
                                      {assignedUsers.length === 0 && !isNotRenewed && (
                                        <span className="text-[10px] text-muted-foreground italic">Non assegnato</span>
                                      )}
                                    </div>
                                    {item.plannedDeadline && (
                                      <span className="text-[9px] font-black text-primary uppercase flex items-center gap-1">
                                        <Clock className="h-2.5 w-2.5" /> Scade il: {format(parseISO(item.plannedDeadline), 'dd/MM/yyyy')}
                                      </span>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <Badge 
                                    variant="outline" 
                                    className={cn(
                                      "uppercase text-[9px] font-black px-2",
                                      item.status === 'pending' ? "border-slate-200 text-slate-600 bg-slate-50" :
                                      item.status === 'in_progress' ? "border-blue-200 text-blue-600 bg-blue-50" :
                                      item.status === 'completed' ? "border-green-200 text-green-600 bg-green-50" :
                                      item.status === 'suspended' ? "border-red-200 text-red-600 bg-red-50" :
                                      item.status === 'not_renewed' ? "border-destructive/20 text-destructive bg-destructive/5" :
                                      "border-slate-200 text-slate-600"
                                    )}
                                  >
                                    {item.status?.replace('_', ' ') || 'in attesa'}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                  <div className="flex justify-end gap-2">
                                    {!isNotRenewed && isAdmin && (
                                      <>
                                        <Button 
                                          variant="ghost" 
                                          size="icon" 
                                          className="h-8 w-8 text-primary hover:bg-primary/10" 
                                          title="Gestisci Assegnazione, Scadenza e Checklist"
                                          onClick={() => openAssignmentModal(idx)}
                                        >
                                          <UserCog className="h-4 w-4" />
                                        </Button>

                                        <Select 
                                          value={item.status || 'pending'} 
                                          onValueChange={(v) => handleUpdateItemStatus(idx, v)}
                                        >
                                          <SelectTrigger className="h-8 w-[130px] text-[10px] font-bold uppercase">
                                            <SelectValue />
                                          </SelectTrigger>
                                          <SelectContent>
                                            <SelectItem value="pending">In attesa</SelectItem>
                                            <SelectItem value="in_progress">In corso</SelectItem>
                                            <SelectItem value="completed">Completata</SelectItem>
                                            <SelectItem value="suspended">Sospesa</SelectItem>
                                          </SelectContent>
                                        </Select>
                                      </>
                                    )}
                                    {!isAdmin && (
                                      <span className="text-[10px] text-muted-foreground italic px-2">Sola Lettura</span>
                                    )}
                                  </div>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="chat" className="h-full m-0 p-8 flex flex-col overflow-hidden">
                  <div className="flex-1 overflow-y-auto mb-6 pr-4 space-y-4">
                    {viewingContract?.internalMessages?.map((msg, i) => {
                      const isMe = msg.authorId === currentUserProfile?.id;
                      const author = users.find(u => u.id === msg.authorId);
                      return (
                        <div key={i} className={cn("flex flex-col max-w-[80%]", isMe ? "ml-auto items-end" : "mr-auto items-start")}>
                          <div className={cn("px-4 py-3 rounded-2xl shadow-sm text-sm", isMe ? "bg-primary text-white rounded-tr-none" : "bg-white border text-slate-700 rounded-tl-none")}>{msg.text}</div>
                          <div className="flex items-center gap-2 mt-1 px-1"><span className="text-[9px] font-black uppercase text-muted-foreground">{author?.name}</span><span className="text-[9px] text-slate-400">{msg.date}</span></div>
                        </div>
                      );
                    })}
                    {(!viewingContract?.internalMessages || viewingContract.internalMessages.length === 0) && <div className="h-full flex flex-col items-center justify-center text-muted-foreground italic"><MessageSquare className="h-10 w-10 opacity-10 mb-2" /><p className="text-sm">Inizia una conversazione con il consulente per questa lavorazione.</p></div>}
                  </div>
                  <div className="flex gap-2 items-center bg-white p-2 rounded-2xl border shadow-sm"><Input placeholder="Scrivi un messaggio interno..." className="border-none shadow-none focus-visible:ring-0" value={chatMessage} onChange={e => setChatMessage(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSendMessage()} /><Button size="icon" className="rounded-xl h-10 w-10 shrink-0" onClick={handleSendMessage} disabled={!chatMessage.trim()}><Send className="h-4 w-4" /></Button></div>
                </TabsContent>
              </div>
            </Tabs>
            
            <DialogFooter className="p-6 border-t bg-slate-50/50"><Button variant="outline" className="font-bold rounded-xl px-8" onClick={() => setViewingContractId(null)}>Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Gestione Assegnazione (Dialog) */}
        <Dialog open={isAssignmentModalOpen} onOpenChange={setIsAssignmentModalOpen}>
          <DialogContent className="sm:max-w-[650px] rounded-2xl overflow-hidden p-0 max-h-[90vh] flex flex-col">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-primary/10 text-primary rounded-xl">
                  <UserCog className="h-6 w-6" />
                </div>
                <div>
                  <DialogTitle className="text-xl font-black tracking-tight">Pianificazione Avanzata Lavorazione</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest">
                    {assignmentTargetIdx !== null && viewingContract?.items?.[assignmentTargetIdx].name}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <ScrollArea className="flex-1">
              <div className="p-6 space-y-8">
                {/* 1. Incaricati */}
                <div className="space-y-3">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">1. Seleziona Incaricati (Team Ufficio)</Label>
                  <div className="grid grid-cols-1 gap-2 p-3 bg-slate-50 border rounded-xl max-h-[180px] overflow-y-auto">
                    {officeAndAdminUsers.map(user => {
                      const isSelected = assignUsers.includes(user.id);
                      return (
                        <button 
                          key={user.id}
                          type="button"
                          className={cn(
                            "w-full flex items-center space-x-3 p-2.5 rounded-lg transition-all text-left border",
                            isSelected ? "bg-white border-primary shadow-sm" : "bg-transparent border-transparent hover:bg-white hover:border-slate-200"
                          )}
                          onClick={() => {
                            setAssignUsers(prev => prev.includes(user.id) ? prev.filter(id => id !== user.id) : [...prev, user.id]);
                          }}
                        >
                          <div className={cn(
                            "h-5 w-5 rounded border-2 flex items-center justify-center transition-colors shrink-0",
                            isSelected ? "bg-primary border-primary text-white" : "border-slate-300 bg-white"
                          )}>
                            {isSelected && <Check className="h-3.5 w-3.5" />}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-xs font-bold text-slate-700 leading-none">{user.name}</span>
                            <span className="text-[9px] text-muted-foreground font-medium uppercase mt-1">{user.role}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">2. Scadenza Lavorazione</Label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                      <Input 
                        type="date" 
                        className="h-11 rounded-xl pl-10"
                        value={assignDeadline}
                        onChange={(e) => setAssignDeadline(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="bg-amber-50 p-3 rounded-xl border border-amber-100 flex items-start gap-2">
                    <Info className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-[10px] text-amber-800 leading-tight">
                      Questa data verrà visualizzata nello scadenzario dell'operatore come termine massimo.
                    </p>
                  </div>
                </div>

                {/* 3. Checklist */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest flex items-center gap-2">
                      <ListTodo className="h-3 w-3" /> 3. Checklist Operativa
                    </Label>
                    <Badge variant="secondary" className="font-black h-5">{assignChecklist.length} Passaggi</Badge>
                  </div>
                  
                  <div className="flex gap-2">
                    <Input 
                      placeholder="Aggiungi una fase di lavoro (es. Invio bozza...)" 
                      value={newChecklistItem}
                      onChange={(e) => setNewChecklistItem(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddChecklistItem()}
                      className="h-10 rounded-xl"
                    />
                    <Button type="button" size="icon" onClick={handleAddChecklistItem} disabled={!newChecklistItem.trim()}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="space-y-2">
                    {assignChecklist.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-3 bg-white border rounded-xl shadow-sm group">
                        <span className="text-xs font-bold text-slate-700">{item.label}</span>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemoveChecklistItem(item.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                    {assignChecklist.length === 0 && (
                      <div className="py-8 text-center bg-slate-50 border border-dashed rounded-xl">
                        <p className="text-[10px] text-muted-foreground italic uppercase font-bold">Nessun punto checklist definito</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">4. Note ed Istruzioni per il Team</Label>
                  <Textarea 
                    placeholder="Inserisci dettagli tecnici, priorità o specifiche..."
                    className="min-h-[100px] bg-slate-50 border-none shadow-inner rounded-xl text-sm"
                    value={assignNotes}
                    onChange={(e) => setAssignNotes(e.target.value)}
                  />
                </div>
              </div>
            </ScrollArea>

            <DialogFooter className="p-6 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={() => setIsAssignmentModalOpen(false)} className="font-bold rounded-xl px-6">Annulla</Button>
              <Button onClick={handleSaveAssignment} className="font-black px-10 rounded-xl shadow-lg shadow-primary/20 h-11">
                Salva Pianificazione
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Hidden Export Containers (PDF) */}
        <div className="fixed -left-[2000px] top-0 pointer-events-none">
          <div id="export-contract-container" className="bg-white p-12 w-[800px] text-slate-800 flex flex-col min-h-[1100px]">
            {viewingContract && (
              <>
                <div className="flex justify-between items-start border-b-2 border-primary pb-6 mb-10">
                  <div className="space-y-1">
                    {logo && <img src={logo.imageUrl} alt="Logo" width={180} className="mb-2" />}
                    <h2 className="text-2xl font-black text-primary uppercase">Chemichal S.p.A.</h2>
                    <p className="text-[9px]">
                      Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                      P.IVA 01787260767 - Numero Verde 800980404
                    </p>
                  </div>
                  <div className="text-right">
                    <h1 className="text-2xl font-black uppercase tracking-tighter">Contratto</h1>
                    <p className="text-sm font-bold text-muted-foreground">ID: {viewingContract.id}</p>
                    <p className="text-xs">Data: {viewingContract.startDate}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-12 mb-10">
                  <div className="space-y-3">
                    <h3 className="text-[10px] font-black uppercase text-primary border-b">Committente</h3>
                    <div className="text-xs">
                      <p className="font-black">{allClients.find(c => c.id === viewingContract.clientId)?.name}</p>
                      <p>{allClients.find(c => c.id === viewingContract.clientId)?.address}</p>
                      <p>{allClients.find(c => c.id === viewingContract.clientId)?.city} ({allClients.find(c => c.id === viewingContract.clientId)?.province})</p>
                      <p>P.IVA: {allClients.find(c => c.id === viewingContract.clientId)?.vatNumber}</p>
                    </div>
                  </div>
                </div>
                <Table>
                  <TableHeader className="bg-slate-50"><TableRow><TableHead className="text-[10px] font-black uppercase">Descrizione</TableHead><TableHead className="text-[10px] font-black uppercase text-center">Qtà</TableHead><TableHead className="text-[10px] font-black uppercase text-right">Totale</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {viewingContract.items?.map((item, i) => (
                      <TableRow key={i}>
                        <TableCell className="text-xs font-bold py-4">
                          {item.name}
                          {item.status === 'not_renewed' && <span className="block text-[8px] text-destructive font-black">NON RINNOVATO</span>}
                        </TableCell>
                        <TableCell className="text-xs text-center">{item.qty}</TableCell>
                        <TableCell className="text-xs text-right font-black">€{(item.price * item.qty).toLocaleString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                <div className="mt-8 grid grid-cols-2 gap-12">
                  <div className="space-y-4">
                    {viewingContract.initialPayment! > 0 && (
                      <div className="p-3 bg-slate-50 border rounded-lg">
                        <p className="text-[8px] font-black uppercase text-slate-500">Acconto alla sottoscrizione</p>
                        <p className="text-xs font-black">€{viewingContract.initialPayment?.toLocaleString('it-IT')} ({viewingContract.paymentMethod})</p>
                      </div>
                    )}
                    {viewingContract.installments && viewingContract.installments.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-[8px] font-black uppercase text-primary border-b">Scadenze Rateali</p>
                        {viewingContract.installments.map((inst, i) => (
                          <div key={i} className="flex justify-between text-[9px] font-bold">
                            <span className={cn(inst.paid && "line-through opacity-50")}>Rata {i + 1} del {format(parseISO(inst.date), 'dd/MM/yyyy')}</span>
                            <span className={cn("inst.paid" && "text-green-600")}>€{inst.amount.toLocaleString('it-IT')}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="text-right space-y-1">
                    <div className="flex justify-between text-[9px] font-bold text-slate-500 uppercase"><span>Imponibile Servizi</span><span>€{contractFinancials.subtotal.toLocaleString('it-IT')}</span></div>
                    <div className="flex justify-between text-[9px] font-bold text-slate-500 uppercase"><span>Imposta (IVA)</span><span>€{contractFinancials.tax.toLocaleString('it-IT')}</span></div>
                    <div className="border-t border-slate-200 mt-2 pt-2">
                      <p className="text-[9px] font-black uppercase text-muted-foreground">Totale Contratto</p>
                      <p className="text-3xl font-black text-primary">€{contractFinancials.total.toLocaleString('it-IT')}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-auto pt-12 flex justify-between gap-12">
                  <div className="flex-1 border-t-2 border-dashed pt-2">
                    <p className="text-[8px] font-black uppercase text-muted-foreground mb-10">Firma Committente</p>
                    {viewingContract.signature?.data && <img src={viewingContract.signature.data} className="h-12" />}
                    {viewingContract.signature?.method === 'otp' && viewingContract.signature.otpDetails && (
                      <div className="text-[9px] font-bold text-green-600 italic">
                        <p>Sottoscritto tramite WhatsApp OTP</p>
                        <p className="text-slate-500">Cell: {viewingContract.signature.otpDetails.phone}</p>
                        <p className="text-slate-500">Data/Ora: {format(parseISO(viewingContract.signature.otpDetails.timestamp), 'dd/MM/yyyy HH:mm')}</p>
                        <p className="text-muted-foreground text-[7px] uppercase font-black">Codice: {viewingContract.signature.otpDetails.code}</p>
                      </div>
                    )}
                  </div>
                  <div className="flex-1 border-t-2 border-dashed pt-2 text-right">
                    <p className="text-[8px] font-black uppercase text-muted-foreground mb-10">Firma Chemichal S.p.A.</p>
                    <p className="text-[10px] font-bold">{users.find(u => u.id === viewingContract.createdBy)?.name}</p>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Hidden Container per Anteprima Wizard */}
          <div id="wizard-preview-container" className="bg-white p-12 w-[800px] text-slate-800 flex flex-col min-h-[1100px]">
            <div className="flex justify-between items-start border-b-2 border-primary pb-6 mb-10">
              <div className="space-y-1">
                {logo && <img src={logo.imageUrl} alt="Logo" width={180} className="mb-2" />}
                <h2 className="text-2xl font-black text-primary uppercase">Chemichal S.p.A.</h2>
                <p className="text-[9px]">
                  Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                  P.IVA 01787260767 - Numero Verde 800980404
                </p>
              </div>
              <div className="text-right">
                <h1 className="text-2xl font-black uppercase tracking-tighter mb-1">Bozza Contratto</h1>
                <p className="text-xs">Data: {format(new Date(), 'dd/MM/yyyy')}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-12 mb-10">
              <div className="space-y-3">
                <h3 className="text-[10px] font-black uppercase text-primary border-b">Committente</h3>
                <div className="text-xs">
                  <p className="font-black">{allClients.find(c => c.id === selectedClientId)?.name || "N/D"}</p>
                  <p>{allClients.find(c => c.id === selectedClientId)?.address}</p>
                  <p>{allClients.find(c => c.id === selectedClientId)?.city}</p>
                </div>
              </div>
            </div>
            <Table>
              <TableHeader className="bg-slate-50"><TableRow><TableHead className="text-[10px] font-black uppercase">Descrizione</TableHead><TableHead className="text-[10px] font-black uppercase text-center">Qtà</TableHead><TableHead className="text-[10px] font-black uppercase text-right">Totale</TableHead></TableRow></TableHeader>
              <TableBody>
                {selectedServiceIds.map((id, i) => {
                  const s = catalogServices.find(x => x.id === id);
                  const c = serviceConfigs[id];
                  return (
                    <TableRow key={i}>
                      <TableCell className="text-xs font-bold py-4">{s?.name}</TableCell>
                      <TableCell className="text-xs text-center">{c.qty}</TableCell>
                      <TableCell className="text-xs text-right font-black">€{(c.price * c.qty).toLocaleString()}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            <div className="mt-8 grid grid-cols-2 gap-12">
              <div className="space-y-4">
                {initialPayment > 0 && <div className="p-3 bg-slate-50 border rounded-lg text-xs font-bold">Acconto Pattuito: €{initialPayment.toLocaleString()} ({paymentMethod})</div>}
                {isInstallmentPlan && installments.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-[8px] font-black uppercase text-primary border-b">Piano Rateale</p>
                    {installments.map((inst, i) => (
                      <div key={i} className="flex justify-between text-[9px] font-bold"><span>Rata {i + 1} del {format(parseISO(inst.date), 'dd/MM/yyyy')}</span><span>€{inst.amount.toLocaleString()}</span></div>
                    ))}
                  </div>
                )}
              </div>
              <div className="text-right space-y-1">
                <div className="flex justify-between text-[9px] font-bold text-slate-500 uppercase"><span>Imponibile</span><span>€{wizardFinancials.subtotal.toLocaleString()}</span></div>
                <div className="flex justify-between text-[9px] font-bold text-slate-500 uppercase"><span>IVA</span><span>€{wizardFinancials.tax.toLocaleString()}</span></div>
                <div className="border-t border-slate-200 mt-2 pt-2">
                  <p className="text-[9px] font-black uppercase text-muted-foreground">Totale</p>
                  <p className="text-3xl font-black text-primary">€{wizardFinancials.total.toLocaleString()}</p>
                </div>
              </div>
            </div>
            <div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200">
              <div className="flex-1">
                <p className="text-[8px] font-black uppercase text-muted-foreground mb-10">Firma Committente</p>
                {signatureMethod === 'grafica' && hasSignature && canvasRef.current && <img src={canvasRef.current.toDataURL()} className="h-12" />}
                {signatureMethod === 'otp' && enteredOtpCode === randomOtpCode && (
                  <div className="text-[9px] font-bold text-green-600 italic">
                    <p>Sottoscritto tramite WhatsApp OTP</p>
                    <p className="text-slate-500">Cell: {allClients.find(c => c.id === selectedClientId)?.phone}</p>
                    <p className="text-slate-500">Data/Ora: {format(parseISO(otpTimestamp || new Date().toISOString()), 'dd/MM/yyyy HH:mm')}</p>
                  </div>
                )}
              </div>
              <div className="flex-1 text-right">
                <p className="text-[8px] font-black uppercase text-muted-foreground mb-10">Firma Chemichal S.p.A.</p>
                <p className="text-[10px] font-bold">{currentUserProfile?.name}</p>
              </div>
            </div>
          </div>

          <div id="export-training-container" className="bg-white p-12 w-[800px] text-slate-800 flex flex-col min-h-[1100px]">
            {viewingContract && (
              <>
                <div className="flex justify-between items-start border-b-2 border-primary pb-6 mb-10">
                  <div className="space-y-1">
                    {logo && <img src={logo.imageUrl} alt="Logo" width={180} className="mb-2" />}
                    <h2 className="text-2xl font-black text-primary uppercase">Chemichal S.p.A.</h2>
                    <p className="text-[9px]">
                      Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                      P.IVA 01787260767 - Numero Verde 800980404
                    </p>
                  </div>
                  <div className="text-right">
                    <h1 className="text-xl font-black uppercase tracking-tighter">Registro Formazione</h1>
                    <p className="text-xs font-bold text-muted-foreground">Protocollo Rif: {viewingContract.id}</p>
                  </div>
                </div>
                <Table>
                  <TableHeader className="bg-slate-50"><TableRow><TableHead className="text-[10px] font-black uppercase">Corsista</TableHead><TableHead className="text-[10px] font-black uppercase">Luogo/Data Nascita</TableHead><TableHead className="text-[10px] font-black uppercase">Mansione</TableHead><TableHead className="text-[10px] font-black uppercase">Data Assunz.</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {viewingContract.items?.filter(i => (i.trainees?.length || 0) > 0).flatMap(item => item.trainees!.map((t, i) => (
                      <TableRow key={i}><TableCell className="text-xs font-bold py-4">{t.name}</TableCell><TableCell className="text-[10px]">{t.birthPlace} - {t.birthDate}</TableCell><TableCell className="text-[10px] font-medium">{t.jobRole}</TableCell><TableCell className="text-[10px]">{t.hireDate}</TableCell></TableRow>
                    )))}
                  </TableBody>
                </Table>
                <div className="mt-12 p-6 bg-slate-50 rounded-xl border"><p className="text-[10px] font-black uppercase text-primary border-b mb-4">Dichiarazione di conformità</p><p className="text-[10px] leading-relaxed italic text-slate-600">I corsisti sopra indicati sono stati regolarmente iscritti ai moduli formativi come da accordi contrattuali sottoscritti tra le parti. La presente costituisce prova di registrazione per l'avvio delle attività didattiche.</p></div>
              </>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
