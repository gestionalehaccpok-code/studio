"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Search, 
  Check, 
  Trash2, 
  Eye, 
  Upload, 
  Send, 
  Building2, 
  Briefcase, 
  Filter, 
  X, 
  Loader2, 
  Printer, 
  Download,
  FileText, 
  Info, 
  Paperclip, 
  GraduationCap, 
  UserCog, 
  ClipboardList, 
  ChevronRight, 
  CheckCircle2, 
  Smartphone, 
  Mail,
  User as UserIcon,
  Layers,
  Scan,
  PlusCircle,
  ChevronLeft,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Users,
  LayoutGrid,
  History,
  Calculator,
  Banknote,
  Calendar,
  Zap,
  Phone,
  MessageSquare,
  Euro,
  ListTodo,
  RefreshCw,
  Archive,
  ArchiveRestore,
  Edit2,
  UserPlus,
  AlertTriangle,
  Wand2,
  Copy,
  CreditCard,
  Wallet,
  Tag,
  Settings2,
  Package,
  MapPin,
  ArrowDownToLine,
  Gift,
  FilePlus,
  Percent,
  Import,
  Save,
  PenTool,
  CheckCircle,
  Trash
} from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO, addMonths, addDays, differenceInDays, startOfMonth, endOfMonth, isWithinInterval, startOfDay, endOfDay, isValid, addBusinessDays } from "date-fns";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Contract, Client, TraineeInfo, ContractLineItem, Service, Installment, PaymentEntry, PaymentStatus, OperationalChecklistItem, User } from "@/lib/types";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useChat } from "@/lib/contexts/ChatContext";
import { useUser, useStorage } from "@/firebase";
import { cn } from "@/lib/utils";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { suggestContractClauses } from "@/ai/flows/ai-contract-clause-suggester";
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { uploadFileToStorage, deleteFileFromStorage } from "@/lib/storage-utils";
import ClientForm from "@/components/clients/ClientForm";

const IBAN_CHEMICHAL = "IT26T0542441990000000155732";

export default function ContrattiPage() {
  const { jobs: allJobs, addJob, updateJob, deleteJob } = useJobs();
  const { clients: allClients, addClient } = useClients();
  const { users } = useUsers();
  const { users: allUsers } = useUsers();
  const { services: catalogServices, categories } = useServices();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const storage = useStorage();
  const { toast } = useToast();

  const [isMounted, setIsMounted] = useState(false);
  
  // Filters State
  const [protocolFilter, setProtocolFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [creatorFilter, setCreatorFilter] = useState("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  
  const [activeListTab, setActiveListTab] = useState<"active" | "drafts" | "archived">("active");
  const [isNewJobOpen, setIsNewJobOpen] = useState(false);
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [assigningWorkId, setAssigningWorkId] = useState<string | null>(null);
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [viewingPaymentsId, setViewingPaymentsId] = useState<string | null>(null);

  // Wizard State
  const [wizardStep, setStep] = useState(1);
  const [isCreatingNewClient, setIsCreatingNewClient] = useState(false);
  const [newClientData, setNewClientData] = useState<Partial<Client>>({ name: "", vatNumber: "", email: "", city: "", address: "", assignedUserIds: [] });
  const [newContractData, setNewContractData] = useState<Partial<Contract>>({
    clientId: "",
    title: "",
    type: "consulenza",
    startDate: format(new Date(), 'yyyy-MM-dd'),
    items: [],
    clauses: [],
    value: 0,
    initialPayment: 0,
    officeNotes: "",
    attachments: [],
    adjustmentType: 'none',
    adjustmentPercentage: 0,
    paymentMethod: "bonifico",
    paymentProofName: ""
  });

  // Insolvency Check States
  const [insolventContracts, setInsolventContracts] = useState<Contract[]>([]);
  const [showInsolvencyWarning, setShowInsolvencyWarning] = useState(false);

  // Checklist Item adding state
  const [newChecklistLabels, setNewChecklistLabels] = useState<Record<string, string>>({});

  // Signature States
  const [signatureMethod, setSignatureMethod] = useState<'grafica' | 'otp' | 'email_otp'>('grafica');
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [randomOtp, setRandomOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [isScanningTrainees, setIsScanningTrainees] = useState<Record<number, boolean>>({});
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [isUploadingProof, setIsUploadingProof] = useState(false);
  const [clientSearch, setClientSearch] = useState("");
  const [selectedWizardCategory, setSelectedWizardCategory] = useState<string>("all");
  const [selectedWizardSubcategory, setSelectedWizardSubcategory] = useState<string>("all");

  const [isImportTraineeModalOpen, setIsImportTraineeModalOpen] = useState(false);
  const [targetTraineeItemIdx, setTargetTraineeItemIdx] = useState<number | null>(null);
  const [selectedTraineesToImport, setSelectedTraineesToImport] = useState<TraineeInfo[]>([]);

  const traineeFileInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const proofInputRef = useRef<HTMLInputElement>(null);

  // Payments registration states
  const [newPaymentAmount, setNewPaymentAmount] = useState<string>("");
  const [newPaymentMethod, setNewPaymentMethod] = useState<string>("bonifico");
  const [newPaymentNote, setNewPaymentNote] = useState<string>("");
  const [newInstallmentCount, setNewInstallmentCount] = useState<string>("2");

  const [traineeForm, setTraineeForm] = useState<TraineeInfo>({
    name: "",
    jobRole: "",
    birthPlace: "",
    birthDate: "",
    email: "",
    phone: "",
    isFree: false
  });

  useEffect(() => {
    setIsMounted(true);
    setDateFrom(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
    setDateTo(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return allUsers.find(u => u.id === authUser.uid) || allUsers.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, allUsers]);

  const isAdminOrOffice = useMemo(() => currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio', [currentUserProfile]);

  const calculateBusinessDeadline = (startDateStr?: string) => {
    if (!startDateStr) return format(addDays(new Date(), 15), 'yyyy-MM-dd');
    try {
      let date = parseISO(startDateStr);
      if (!isValid(date)) return format(addDays(new Date(), 15), 'yyyy-MM-dd');
      let count = 0;
      while (count < 15) {
        date = addDays(date, 1);
        if (date.getDay() !== 0 && date.getDay() !== 6) {
          count++;
        }
      }
      return format(date, 'yyyy-MM-dd');
    } catch (e) {
      return format(addDays(new Date(), 15), 'yyyy-MM-dd');
    }
  };

  const calculateContractValue = (items: ContractLineItem[]) => {
    return items.reduce((acc, item) => {
      const billableQty = item.trainees && item.trainees.length > 0 
        ? item.trainees.filter(t => !t.isFree).length 
        : item.qty;
      return acc + (item.price * billableQty);
    }, 0);
  };

  const adjustedTotal = useMemo(() => {
    const base = calculateContractValue(newContractData.items || []);
    const perc = newContractData.adjustmentPercentage || 0;
    if (newContractData.adjustmentType === 'discount') return base * (1 - perc / 100);
    if (newContractData.adjustmentType === 'surcharge') return base * (1 + perc / 100);
    return base;
  }, [newContractData.items, newContractData.adjustmentType, newContractData.adjustmentPercentage]);

  const vatAmount = useMemo(() => adjustedTotal * 0.22, [adjustedTotal]);
  const grandTotal = useMemo(() => adjustedTotal + vatAmount, [adjustedTotal, vatAmount]);

  const filteredJobs = useMemo(() => {
    if (!isMounted) return [];
    
    let baseJobs = allJobs;
    if (!isAdminOrOffice && currentUserProfile) {
      if (currentUserProfile.role === 'capo area') {
        const teamIds = [currentUserProfile.id, ...(currentUserProfile.managedConsultantIds || [])];
        baseJobs = allJobs.filter(j => teamIds.includes(j.createdBy || ""));
      } else {
        baseJobs = allJobs.filter(j => j.createdBy === currentUserProfile.id);
      }
    }

    baseJobs = baseJobs.filter(j => j.status !== 'scheduled');

    if (activeListTab === 'active') {
      baseJobs = baseJobs.filter(j => j.status === 'active');
    } else if (activeListTab === 'drafts') {
      baseJobs = baseJobs.filter(j => j.status === 'draft');
    } else {
      baseJobs = baseJobs.filter(j => j.status === 'archived');
    }

    return baseJobs.filter(j => {
      const client = allClients.find(c => c.id === j.clientId);
      const matchesProtocol = !protocolFilter || j.id.toLowerCase().includes(protocolFilter.toLowerCase());
      const matchesClient = !clientFilter || client?.name.toLowerCase().includes(clientFilter.toLowerCase());
      const matchesCreator = creatorFilter === "all" || j.createdBy === creatorFilter;
      
      let matchesPayment = paymentStatusFilter === "all" || j.paymentStatus === paymentStatusFilter;
      if (paymentStatusFilter === 'insoluto') {
        const totalCollected = (j.initialPayment || 0) + 
                               (j.payments || []).reduce((acc, p) => acc + p.amount, 0) + 
                               (j.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
        const residual = Math.max(0, (j.value || 0) - totalCollected);
        const daysPassed = differenceInDays(new Date(), parseISO(j.startDate));
        matchesPayment = residual > 0.01 && daysPassed > 60;
      }

      let matchesDate = true;
      if (dateFrom || dateTo) {
        const jDate = parseISO(j.startDate);
        const start = dateFrom ? startOfDay(parseISO(dateFrom)) : startOfDay(new Date(0));
        const end = dateTo ? endOfDay(parseISO(dateTo)) : endOfDay(new Date(8640000000000000));
        matchesDate = isWithinInterval(jDate, { start, end });
      }

      return matchesProtocol && matchesClient && matchesCreator && matchesPayment && matchesDate;
    }).sort((a, b) => b.id.localeCompare(a.id));
  }, [allJobs, allClients, isMounted, protocolFilter, clientFilter, creatorFilter, paymentStatusFilter, dateFrom, dateTo, activeListTab, currentUserProfile, isAdminOrOffice]);

  const wizardInstallments = useMemo(() => {
    if (!newContractData.installmentsCount || newContractData.installmentsCount <= 1) return [];
    const residual = adjustedTotal - (newContractData.initialPayment || 0);
    const amountPerInst = parseFloat((residual / newContractData.installmentsCount).toFixed(2));
    const list: Installment[] = [];
    let currentStartDate = parseISO(newContractData.startDate || format(new Date(), 'yyyy-MM-dd'));
    for (let i = 0; i < newContractData.installmentsCount; i++) {
      list.push({
        date: format(currentStartDate, 'dd/MM/yyyy'),
        amount: i === newContractData.installmentsCount - 1 ? residual - (amountPerInst * (newContractData.installmentsCount - 1)) : amountPerInst,
        paid: false
      });
      currentStartDate = addMonths(currentStartDate, 1);
    }
    return list;
  }, [newContractData.installmentsCount, newContractData.initialPayment, adjustedTotal, newContractData.startDate]);

  // Check for insolvencies when a client is selected
  useEffect(() => {
    if (newContractData.clientId && wizardStep === 1) {
      const clientInsolvents = allJobs.filter(j => {
        if (j.clientId !== newContractData.clientId) return false;
        if (j.status === 'draft' || j.status === 'archived') return false;
        
        const totalCollected = (j.initialPayment || 0) + 
                               (j.payments || []).reduce((acc, p) => acc + p.amount, 0) + 
                               (j.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
        const residual = Math.max(0, (j.value || 0) - totalCollected);
        const daysPassed = differenceInDays(new Date(), parseISO(j.startDate));
        
        return residual > 0.01 && daysPassed > 60;
      });

      if (clientInsolvents.length > 0) {
        setInsolventContracts(clientInsolvents);
        setShowInsolvencyWarning(true);
      } else {
        setInsolventContracts([]);
        setShowInsolvencyWarning(false);
      }
    }
  }, [newContractData.clientId, allJobs, wizardStep]);

  const handleNextStep = () => {
    if (wizardStep === 1) {
      if (isCreatingNewClient) {
        if (!newClientData.name || !newClientData.vatNumber || !newClientData.email) {
          toast({ title: "Attenzione", description: "Compila i dati obbligatori del nuovo cliente.", variant: "destructive" });
          return;
        }
        const adminAndOfficeIds = users.filter(u => u.role === 'superadmin' || u.role === 'ufficio').map(u => u.id);
        const assignedIds = Array.from(new Set([...adminAndOfficeIds, currentUserProfile!.id]));
        const cId = `CLI-${Date.now()}`;
        const newClient: Client = { ...newClientData, id: cId, assignedUserIds: assignedIds, createdAt: new Date().toISOString(), isArchived: false, documents: [], isLegalSameAsOperating: true } as Client;
        addClient(newClient);
        setNewContractData({ ...newContractData, clientId: cId });
        setIsCreatingNewClient(false);
      } else if (!newContractData.clientId) {
        toast({ title: "Attenzione", description: "Seleziona un cliente.", variant: "destructive" });
        return;
      }
    }
    if (wizardStep === 2 && (!newContractData.items || newContractData.items.length === 0)) {
      toast({ title: "Attenzione", description: "Seleziona almeno un servizio.", variant: "destructive" });
      return;
    }
    setStep(prev => prev + 1);
  };

  const handleBackStep = () => {
    if (wizardStep === 1 && isCreatingNewClient) {
      setIsCreatingNewClient(false);
    } else {
      setStep(prev => Math.max(1, prev - 1));
    }
  };

  const resetWizard = () => {
    setStep(1);
    setClientSearch("");
    setIsCreatingNewClient(false);
    setEditingDraftId(null);
    setNewContractData({ clientId: "", title: "", type: "consulenza", startDate: format(new Date(), 'yyyy-MM-dd'), items: [], attachments: [], adjustmentType: 'none', adjustmentPercentage: 0, paymentMethod: "bonifico", initialPayment: 0 });
    setSignatureMethod('grafica');
    setHasSignature(false);
    setOtpSent(false);
    setEnteredOtp("");
    setInsolventContracts([]);
    setShowInsolvencyWarning(false);
  };

  const handleEditDraft = (job: Contract) => {
    setEditingDraftId(job.id);
    setNewContractData({ ...job });
    setStep(1);
    setIsNewJobOpen(true);
  };

  const handleAddTrainee = (itemIdx: number) => {
    if (!traineeForm.name) return;
    const nextItems = [...(newContractData.items || [])];
    const item = nextItems[itemIdx];
    const newTrainee = { ...traineeForm, id: `TRN-${Date.now()}` };
    const updatedTrainees = [...(item.trainees || []), newTrainee];
    nextItems[itemIdx] = { ...item, trainees: updatedTrainees, qty: updatedTrainees.length };
    setNewContractData({ ...newContractData, items: nextItems });
    setTraineeForm({ name: "", jobRole: "", birthPlace: "", birthDate: "", email: "", phone: "", isFree: false });
  };

  const handleUploadProof = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingProof(true);
    try {
      const path = `contracts/proofs/${Date.now()}_${file.name}`;
      const url = await uploadFileToStorage(storage, file, path);
      setNewContractData({ ...newContractData, paymentProofUrl: url, paymentProofName: file.name });
      toast({ title: "Giustificativo Caricato" });
    } catch (err) {
      toast({ title: "Errore Caricamento", variant: "destructive" });
    } finally {
      setIsUploadingProof(false);
    }
  };

  const handleSaveContract = (status: 'active' | 'draft') => {
    if (!currentUserProfile) return;
    
    let finalSignature: any = null;
    if (signatureMethod === 'grafica') {
      finalSignature = hasSignature ? { method: 'grafica', data: canvasRef.current?.toDataURL() } : null;
    } else if (signatureMethod === 'otp' || signatureMethod === 'email_otp') {
      finalSignature = { method: signatureMethod, otpDetails: { code: randomOtp, timestamp: new Date().toISOString() } };
    }

    const finalContract: Contract = {
      ...newContractData,
      id: editingDraftId || `PRT-${format(new Date(), 'yyyy')}-${(allJobs.length + 1).toString().padStart(4, '0')}`,
      status: status,
      value: adjustedTotal,
      technicalDeadline: calculateBusinessDeadline(newContractData.startDate),
      createdBy: newContractData.createdBy || currentUserProfile.id,
      paymentStatus: status === 'draft' ? 'non_saldato' : (newContractData.initialPayment! >= adjustedTotal ? 'saldato' : (wizardInstallments.length > 0 ? 'pagamento_rateale' : 'da_incassare')),
      installments: wizardInstallments,
      signature: finalSignature,
      globalStatus: newContractData.globalStatus || 'pending',
      globalChecklist: newContractData.globalChecklist || []
    } as Contract;

    if (editingDraftId) {
      updateJob(editingDraftId, JSON.parse(JSON.stringify(finalContract)));
    } else {
      addJob(JSON.parse(JSON.stringify(finalContract)));
    }

    setIsNewJobOpen(false);
    resetWizard();
    toast({ title: status === 'active' ? "Contratto Acquisito" : "Bozza Salvata" });
  };

  const handleSendOtp = (method: 'otp' | 'email_otp') => {
    const client = allClients.find(c => c.id === newContractData.clientId);
    if (!client) {
      toast({ title: "Errore", description: "Cliente non trovato.", variant: "destructive" });
      return;
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setRandomOtp(code);
    setOtpSent(true);

    const messageText = `gentile cliente il codice per la validazione della lavorazione contratto é: ${code} . lo comunichi al proprio consulente per validare l'accettazione.`;

    if (method === 'otp') {
      if (!client.phone) {
        toast({ title: "Errore", description: "Il cliente non ha un numero di telefono registrato.", variant: "destructive" });
        return;
      }
      const url = `https://wa.me/${client.phone.replace(/\s+/g, '')}?text=${encodeURIComponent(messageText)}`;
      window.open(url, '_blank');
      toast({ title: "Codice WhatsApp Generato" });
    } else {
      if (!client.email) {
        toast({ title: "Errore", description: "Il cliente non ha un indirizzo email registrato.", variant: "destructive" });
        return;
      }
      const subject = "Codice Validazione Contratto - Vinsystem";
      window.location.href = `mailto:${client.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(messageText)}`;
      toast({ title: "Email Generata" });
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
    ctx.lineTo(x, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y); setHasSignature(true);
  };

  const selectedViewContract = useMemo(() => allJobs.find(j => j.id === viewingContractId), [allJobs, viewingContractId]);
  const selectedPaymentContract = useMemo(() => allJobs.find(j => j.id === viewingPaymentsId), [allJobs, viewingPaymentsId]);
  const selectedWorkContract = useMemo(() => allJobs.find(j => j.id === assigningWorkId), [allJobs, assigningWorkId]);

  const handleUpdateGlobalStatusFromChecklist = (contractId: string, items: ContractLineItem[], globalChecklist: OperationalChecklistItem[]) => {
    const allServiceItems = items.flatMap(i => i.operationalChecklist || []);
    const allChecklistItems = [...allServiceItems, ...globalChecklist];
    
    if (allChecklistItems.length === 0) return;

    const completedCount = allChecklistItems.filter(c => c.completed).length;
    let newStatus: 'pending' | 'in_progress' | 'completed' = 'pending';

    if (completedCount === allChecklistItems.length) {
      newStatus = 'completed';
    } else if (completedCount > 0) {
      newStatus = 'in_progress';
    }

    updateJob(contractId, { globalStatus: newStatus });
  };

  const handleAddChecklistItem = (itemIdx: number | 'global') => {
    const key = itemIdx === 'global' ? 'global' : itemIdx.toString();
    const label = newChecklistLabels[key];
    if (!label || !selectedWorkContract) return;

    const newItem: OperationalChecklistItem = {
      id: `CHK-${Date.now()}`,
      label: label,
      completed: false
    };

    if (itemIdx === 'global') {
      const nextGlobal = [...(selectedWorkContract.globalChecklist || []), newItem];
      updateJob(selectedWorkContract.id, { globalChecklist: nextGlobal });
      handleUpdateGlobalStatusFromChecklist(selectedWorkContract.id, selectedWorkContract.items || [], nextGlobal);
    } else {
      const nextItems = [...(selectedWorkContract.items || [])];
      nextItems[itemIdx].operationalChecklist = [...(nextItems[itemIdx].operationalChecklist || []), newItem];
      updateJob(selectedWorkContract.id, { items: nextItems });
      handleUpdateGlobalStatusFromChecklist(selectedWorkContract.id, nextItems, selectedWorkContract.globalChecklist || []);
    }
    
    setNewChecklistLabels({ ...newChecklistLabels, [key]: "" });
  };

  const handleRemoveChecklistItem = (itemIdx: number | 'global', chkId: string) => {
    if (!selectedWorkContract) return;
    
    if (itemIdx === 'global') {
      const nextGlobal = (selectedWorkContract.globalChecklist || []).filter(c => c.id !== chkId);
      updateJob(selectedWorkContract.id, { globalChecklist: nextGlobal });
      handleUpdateGlobalStatusFromChecklist(selectedWorkContract.id, selectedWorkContract.items || [], nextGlobal);
    } else {
      const nextItems = [...(selectedWorkContract.items || [])];
      nextItems[itemIdx].operationalChecklist = (nextItems[itemIdx].operationalChecklist || []).filter(c => c.id !== chkId);
      updateJob(selectedWorkContract.id, { items: nextItems });
      handleUpdateGlobalStatusFromChecklist(selectedWorkContract.id, nextItems, selectedWorkContract.globalChecklist || []);
    }
  };

  const handleToggleChecklistItem = (itemIdx: number | 'global', chkId: string) => {
    if (!selectedWorkContract) return;
    
    if (itemIdx === 'global') {
      const nextGlobal = [...(selectedWorkContract.globalChecklist || [])];
      const chkIdx = nextGlobal.findIndex(c => c.id === chkId);
      if (chkIdx !== -1) {
        const current = nextGlobal[chkIdx];
        const isDone = !current.completed;
        nextGlobal[chkIdx] = { 
          ...current, 
          completed: isDone,
          completedAt: isDone ? format(new Date(), 'dd/MM/yyyy HH:mm') : null,
          completedBy: isDone ? currentUserProfile?.name : null
        };
        updateJob(selectedWorkContract.id, { globalChecklist: nextGlobal });
        handleUpdateGlobalStatusFromChecklist(selectedWorkContract.id, selectedViewContract?.items || [], nextGlobal);
      }
    } else {
      const nextItems = [...(selectedWorkContract.items || [])];
      const chkIdx = nextItems[itemIdx].operationalChecklist?.findIndex(c => c.id === chkId);
      if (chkIdx !== undefined && chkIdx !== -1) {
        const current = nextItems[itemIdx].operationalChecklist![chkIdx];
        const isDone = !current.completed;
        nextItems[itemIdx].operationalChecklist![chkIdx] = { 
          ...current, 
          completed: isDone,
          completedAt: isDone ? format(new Date(), 'dd/MM/yyyy HH:mm') : null,
          completedBy: isDone ? currentUserProfile?.name : null
        };
        updateJob(selectedWorkContract.id, { items: nextItems });
        handleUpdateGlobalStatusFromChecklist(selectedWorkContract.id, nextItems, selectedWorkContract.globalChecklist || []);
      }
    }
  };

  const handleRegisterPayment = () => {
    if (!selectedPaymentContract || !newPaymentAmount) return;
    const amount = parseFloat(newPaymentAmount);
    if (isNaN(amount) || amount <= 0) return;

    const newEntry: PaymentEntry = {
      id: `PAY-${Date.now()}`,
      date: format(new Date(), 'dd/MM/yyyy'),
      amount: amount,
      method: newPaymentMethod,
      note: newPaymentNote
    };

    const nextPayments = [...(selectedPaymentContract.payments || []), newEntry];
    
    const totalCollected = (selectedPaymentContract.initialPayment || 0) + 
                           nextPayments.reduce((acc, p) => acc + p.amount, 0) + 
                           (selectedPaymentContract.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
    
    const newStatus = totalCollected >= selectedPaymentContract.value ? 'saldato' : 
                      (selectedPaymentContract.installments && selectedPaymentContract.installments.length > 0 ? 'pagamento_rateale' : 'da_incassare');

    updateJob(selectedPaymentContract.id, { 
      payments: nextPayments, 
      paymentStatus: newStatus as PaymentStatus 
    });

    setNewPaymentAmount("");
    setNewPaymentNote("");
    toast({ title: "Incasso Registrato" });
  };

  const handleCreateInstallments = () => {
    if (!selectedPaymentContract) return;
    const count = parseInt(newInstallmentCount);
    const totalCollected = (selectedPaymentContract.initialPayment || 0) + 
                           (selectedPaymentContract.payments || []).reduce((acc, p) => acc + p.amount, 0);
    
    const residual = Math.max(0, (selectedPaymentContract.value || 0) - totalCollected);
    if (residual <= 0) {
      toast({ title: "Attenzione", description: "Il residuo è pari a zero.", variant: "destructive" });
      return;
    }

    const amountPerInst = parseFloat((residual / count).toFixed(2));
    const list: Installment[] = [];
    let currentStartDate = parseISO(selectedPaymentContract.startDate || format(new Date(), 'yyyy-MM-dd'));
    
    for (let i = 0; i < count; i++) {
      list.push({
        date: format(currentStartDate, 'dd/MM/yyyy'),
        amount: i === count - 1 ? residual - (amountPerInst * (count - 1)) : amountPerInst,
        paid: false
      });
      currentStartDate = addMonths(currentStartDate, 1);
    }

    updateJob(selectedPaymentContract.id, { installments: list, paymentStatus: 'pagamento_rateale' });
    toast({ title: "Piano Rateale Creato" });
  };

  const handleClearInstallments = () => {
    if (!selectedPaymentContract) return;
    updateJob(selectedPaymentContract.id, { installments: [], paymentStatus: 'da_incassare' });
    toast({ title: "Piano Rateale Rimosso" });
  };

  const handlePrintContract = () => {
    const content = document.getElementById('contract-graphical-view');
    if (!content) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map(style => style.outerHTML)
      .join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Stampa Contratto - ${selectedViewContract?.id}</title>
          ${styles}
          <style>
            body { background: white !important; padding: 0 !important; margin: 0 !important; }
            #contract-graphical-view { box-shadow: none !important; border: none !important; margin: 0 auto !important; width: 100% !important; max-width: none !important; }
            @page { size: A4; margin: 15mm; }
            @media print {
              .no-print { display: none !important; }
              body { -webkit-print-color-adjust: exact; }
            }
          </style>
        </head>
        <body>
          ${content.outerHTML}
          <script>
            window.onload = () => {
              setTimeout(() => {
                window.print();
                window.close();
              }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tighter mb-2">Contratti Acquisiti</h1><p className="text-muted-foreground font-medium">Gestione ed archiviazione delle commesse contrattuali.</p></div>
          <Button onClick={() => setIsNewJobOpen(true)} className="gap-2 rounded-xl shadow-lg h-11 px-6"><Plus className="h-4 w-4" /> Nuovo Contratto</Button>
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6 items-end">
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Protocollo</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="PRT-..." className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs font-bold" value={protocolFilter} onChange={e=>setProtocolFilter(e.target.value)} />
              </div>
            </div>
            
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Cliente</Label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Filtra azienda..." className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs font-bold" value={clientFilter} onChange={e=>setClientFilter(e.target.value)} />
              </div>
            </div>

            {isAdminOrOffice && (
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Consulente</Label>
                <Select value={creatorFilter} onValueChange={setCreatorFilter}>
                  <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold"><SelectValue placeholder="Tutti" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti i consulenti</SelectItem>
                    {users.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Stato Incassi</Label>
              <Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold"><SelectValue placeholder="Tutti" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutti gli stati</SelectItem>
                  <SelectItem value="saldato">Saldato</SelectItem>
                  <SelectItem value="da_incassare">Da Incassare</SelectItem>
                  <SelectItem value="pagamento_rateale">Rateale</SelectItem>
                  <SelectItem value="insoluto">Insoluto</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Dal</Label>
              <Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold" />
            </div>

            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => { setProtocolFilter(""); setClientFilter(""); setCreatorFilter("all"); setPaymentStatusFilter("all"); setDateFrom(""); setDateTo(""); }} className="text-[10px] font-black uppercase gap-2 h-10 px-4">
                <X className="h-3 w-3" /> Reset
              </Button>
            </div>
          </div>
        </Card>

        <Tabs value={activeListTab} onValueChange={(v: any) => setActiveListTab(v)} className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <ClipboardList className="h-4 w-4" /> Contratti Attivi
            </TabsTrigger>
            <TabsTrigger value="drafts" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Save className="h-4 w-4" /> Bozze
            </TabsTrigger>
            <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Archive className="h-4 w-4" /> Archivio Storico
            </TabsTrigger>
          </TabsList>

          <Card className="shadow-sm border-none bg-white overflow-hidden">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/50 h-12">
                    <TableHead className="font-bold uppercase text-[10px] pl-6">ID Contratto</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Data</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Cliente</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Valore Totale</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Stato Incassi</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Lavorazione</TableHead>
                    <TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredJobs.map((job) => {
                    const client = allClients.find(c => c.id === job.clientId);
                    const creator = allUsers.find(u => u.id === job.createdBy);
                    
                    const totalCollected = (job.initialPayment || 0) + 
                                           (job.payments || []).reduce((acc, p) => acc + p.amount, 0) + 
                                           (job.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
                    const residual = Math.max(0, (job.value || 0) - totalCollected);
                    const daysPassed = differenceInDays(new Date(), parseISO(job.startDate));
                    const isOverdue = residual > 0.01 && daysPassed > 60;
                    
                    const isArchivable = residual <= 0.01 && job.globalStatus === 'completed';

                    return (
                      <TableRow key={job.id} className="hover:bg-slate-50/50 transition-colors group">
                        <TableCell className="pl-6">
                          <div className="flex flex-col">
                            <span className="font-black text-sm text-primary uppercase tracking-tight">{job.id}</span>
                            <span className="text-[9px] text-muted-foreground font-black uppercase">Cons: {creator?.name || 'N/D'}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs font-bold text-slate-600">{format(parseISO(job.startDate), 'dd/MM/yyyy')}</TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-bold text-sm text-slate-800 uppercase truncate max-w-[180px]">{client?.name || 'N/D'}</span>
                            <span className="text-[9px] text-muted-foreground uppercase font-black">{client?.city} ({client?.province})</span>
                          </div>
                        </TableCell>
                        <TableCell className="font-black text-sm text-slate-700">€{job.value?.toLocaleString('it-IT')}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn(
                            "text-[8px] font-black uppercase border-none px-2 h-5",
                            residual <= 0.01 ? "bg-green-100 text-green-700" :
                            isOverdue ? "bg-red-100 text-red-700" :
                            job.paymentStatus === 'pagamento_rateale' ? "bg-blue-100 text-blue-700" :
                            "bg-slate-100 text-slate-600"
                          )}>
                            {isOverdue ? 'insoluto' : (residual <= 0.01 ? 'saldato' : job.paymentStatus?.replace('_', ' '))}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn(
                            "font-black uppercase border-none px-2 h-5",
                            job.globalStatus === 'completed' ? "bg-green-100 text-green-700" :
                            job.globalStatus === 'in_progress' ? "bg-blue-100 text-blue-700" :
                            "bg-slate-100 text-slate-600"
                          )}>
                            {job.globalStatus?.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex justify-end gap-1">
                            {job.status === 'draft' ? (
                              <>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-amber-600" onClick={() => handleEditDraft(job)} title="Modifica e Finalizza">
                                  <Edit2 className="h-4 w-4" />
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(job.id)} title="Preview">
                                  <Eye className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600" onClick={() => setViewingPaymentsId(job.id)} title="Pagamenti">
                                  <Euro className="h-4 w-4" />
                                </Button>
                                {isAdminOrOffice && (
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => setAssigningWorkId(job.id)} title="Lavorazione">
                                    <ClipboardList className="h-4 w-4" />
                                  </Button>
                                )}
                              </>
                            )}
                            
                            {isAdminOrOffice && (
                              <>
                                {isArchivable && activeListTab === 'active' && (
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500" onClick={() => updateJob(job.id, { status: 'archived' })} title="Archivia">
                                    <Archive className="h-4 w-4" />
                                  </Button>
                                )}
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4" /></Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                    <AlertDialogHeader>
                                      <div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div>
                                      <AlertDialogTitle className="text-2xl font-black">Annulla Pratica</AlertDialogTitle>
                                      <AlertDialogDescription className="text-sm font-medium text-slate-600">Sei sicuro di voler eliminare definitivamente il protocollo <strong>{job.id}</strong>?</AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2">
                                      <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                      <AlertDialogAction onClick={() => deleteJob(job.id)} className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8">Elimina Definitivamente</AlertDialogAction>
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
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Tabs>

        {/* Modal Wizard Nuovo Contratto */}
        <Dialog open={isNewJobOpen} onOpenChange={(open) => { setIsNewJobOpen(open); if(!open) resetWizard(); }}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary text-white rounded-2xl shadow-lg">
                    {editingDraftId ? <Edit2 className="h-8 w-8" /> : <PlusCircle className="h-8 w-8" />}
                  </div>
                  <div>
                    <DialogTitle className="text-2xl font-black">{editingDraftId ? 'Riprendi Bozza' : 'Nuova Pratica Contrattuale'}</DialogTitle>
                    <p className="text-[10px] font-black uppercase text-primary mt-1">Step {wizardStep} di 6</p>
                  </div>
                </div>
                <div className="flex gap-1.5">{[1,2,3,4,5,6].map(s => (<div key={s} className={cn("h-2 w-10 rounded-full transition-all duration-500", s <= wizardStep ? "bg-primary" : "bg-slate-200")} />))}</div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-hidden flex flex-col bg-slate-50/30">
              {wizardStep === 1 && (
                <ScrollArea className="flex-1 p-10">
                  <div className="space-y-8 pb-12">
                    {!isCreatingNewClient ? (
                      <>
                        <div className="bg-white p-6 rounded-[2rem] shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 border border-primary/10">
                          <div className="flex items-center gap-4">
                            <div className="p-3 bg-primary/10 text-primary rounded-xl">
                              <UserPlus className="h-6 w-6" />
                            </div>
                            <div>
                              <h4 className="font-black text-sm uppercase tracking-tight">Nuovo Committente</h4>
                              <p className="text-xs text-muted-foreground font-medium">Se l'azienda non è ancora presente in database, inseriscila ora.</p>
                            </div>
                          </div>
                          <Button onClick={() => setIsCreatingNewClient(true)} className="w-full md:w-auto h-11 px-8 rounded-xl font-black gap-2 shadow-md">
                            <Plus className="h-4 w-4" /> Aggiungi Cliente
                          </Button>
                        </div>

                        <Separator className="bg-slate-200" />

                        <div className="space-y-4">
                          <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Oppure seleziona da anagrafica esistente</Label>
                          <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                            <Input 
                              placeholder="Cerca cliente per nome o P.IVA..." 
                              className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" 
                              value={clientSearch} 
                              onChange={e => setClientSearch(e.target.value)} 
                            />
                          </div>
                          
                          {clientSearch.trim().length >= 2 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2">
                              {allClients.filter(c => 
                                c.name.toLowerCase().includes(clientSearch.toLowerCase()) || 
                                (c.vatNumber || "").includes(clientSearch)
                              ).map(c => (
                                <Card key={c.id} className={cn("p-6 rounded-3xl border-2 cursor-pointer transition-all", newContractData.clientId === c.id ? "border-primary bg-primary/5 shadow-inner" : "border-transparent bg-white shadow-sm")} onClick={() => setNewContractData({...newContractData, clientId: c.id})}>
                                  <div className="flex items-center gap-4">
                                    <div className={cn("p-3 rounded-2xl", newContractData.clientId === c.id ? "bg-primary text-white" : "bg-slate-100")}>
                                      <Building2 className="h-6 w-6" />
                                    </div>
                                    <div>
                                      <p className="font-black text-slate-800 uppercase tracking-tight">{c.name}</p>
                                      <p className="text-[10px] font-bold text-muted-foreground uppercase">{c.address}, {c.city}</p>
                                    </div>
                                  </div>
                                </Card>
                              ))}
                            </div>
                          ) : (
                            <div className="flex flex-col items-center justify-center h-48 text-center space-y-4 bg-white/50 rounded-[2rem] border border-dashed">
                              <div className="p-4 bg-slate-100 rounded-full text-slate-400">
                                <Search className="h-8 w-8" />
                              </div>
                              <div className="space-y-1">
                                <p className="font-black text-slate-600 uppercase text-xs">Inizia a digitare il nome del cliente...</p>
                                <p className="text-[10px] text-muted-foreground font-medium">Inserisci almeno 2 caratteri per la ricerca.</p>
                              </div>
                            </div>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="max-w-4xl mx-auto space-y-8">
                        <div className="bg-white p-10 rounded-[2.5rem] shadow-xl">
                          <ClientForm formData={newClientData} setFormData={setNewClientData} hideAssignment />
                        </div>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              )}

              {wizardStep === 2 && (
                <div className="flex-1 flex overflow-hidden">
                  <div className="w-64 shrink-0 border-r bg-white flex flex-col">
                    <ScrollArea className="flex-1"><div className="p-2 space-y-1">
                      <button className={cn("w-full text-left px-4 py-3 rounded-xl text-xs font-bold uppercase", selectedWizardCategory === 'all' ? "bg-primary text-white shadow-md" : "hover:bg-slate-50")} onClick={() => setSelectedWizardCategory('all')}>Tutte le Categorie</button>
                      {categories.map(cat => (<button key={cat.id} className={cn("w-full text-left px-4 py-3 rounded-xl text-xs font-bold uppercase transition-colors", selectedWizardCategory === cat.name ? "bg-primary text-white shadow-md" : "hover:bg-slate-50")} onClick={() => { setSelectedWizardCategory(cat.name); setSelectedWizardSubcategory('all'); }}>{cat.name}</button>))}
                    </div></ScrollArea>
                  </div>
                  <div className="flex-1 flex flex-col bg-slate-50/50">
                    <div className="p-4 bg-white border-b flex flex-wrap gap-2">
                      <Button variant={selectedWizardSubcategory === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setSelectedWizardSubcategory('all')} className="h-8 text-[9px] font-black uppercase rounded-full">Tutte le Sottocategorie</Button>
                      {categories.find(c=>c.name===selectedWizardCategory)?.subcategories.map(sub => (<Button key={sub} variant={selectedWizardSubcategory === sub ? 'default' : 'outline'} size="sm" onClick={() => setSelectedWizardSubcategory(sub)} className="h-8 text-[9px] font-black uppercase rounded-full">{sub}</Button>))}
                    </div>
                    <ScrollArea className="flex-1 p-6"><div className="grid grid-cols-1 xl:grid-cols-2 gap-4 pb-12">
                      {catalogServices.filter(s => (selectedWizardCategory === 'all' || s.category === selectedWizardCategory) && (selectedWizardSubcategory === 'all' || s.subcategory === selectedWizardSubcategory)).map(service => (
                        <Card key={service.id} className={cn("p-5 border-none cursor-pointer transition-all hover:scale-[1.02]", newContractData.items?.some(i=>i.serviceId===service.id) ? "bg-primary text-white shadow-lg" : "bg-white shadow-sm")} onClick={() => {
                          const items = newContractData.items || [];
                          if (items.some(i=>i.serviceId===service.id)) {
                            setNewContractData({...newContractData, items: items.filter(i=>i.serviceId!==service.id)});
                          } else {
                            setNewContractData({...newContractData, items: [...items, { serviceId: service.id, name: service.name, qty: 1, price: service.price, taxRate: 22, status: 'pending', trainees: [], operationalChecklist: [] }]});
                          }
                        }}>
                          <div className="flex-1 min-w-0"><p className="font-black text-xs uppercase truncate">{service.name}</p><span className="text-[9px] uppercase opacity-70">{service.category} • {service.subcategory}</span></div>
                        </Card>
                      ))}
                    </div></ScrollArea>
                  </div>
                </div>
              )}

              {wizardStep === 3 && (
                <ScrollArea className="flex-1 p-10">
                  <div className="max-w-5xl mx-auto space-y-6 pb-12">
                    {newContractData.items?.map((item, idx) => {
                      const serviceInfo = catalogServices.find(s => s.id === item.serviceId);
                      const isFormazione = serviceInfo?.category?.toLowerCase().includes('formazione');
                      return (
                        <Card key={idx} className="bg-white border-none shadow-lg rounded-3xl overflow-hidden p-8 space-y-6">
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                            <div className="md:col-span-5"><p className="text-[10px] font-black uppercase text-primary mb-1">{serviceInfo?.category} • {serviceInfo?.subcategory}</p><h4 className="font-black text-slate-800 uppercase">{item.name}</h4></div>
                            <div className="md:col-span-2"><Label className="text-[9px] font-black uppercase text-slate-400">Quantità</Label><Input type="number" className="h-10 text-center font-black" value={item.qty} readOnly={isFormazione} onChange={e=>{ const next=[...(newContractData.items||[])]; next[idx].qty=parseInt(e.target.value); setNewContractData({...newContractData, items:next}); }} /></div>
                            <div className="md:col-span-3"><Label className="text-[9px] font-black uppercase text-slate-400">Prezzo Unitario (€)</Label><Input type="number" className="h-10 font-black" value={item.price} onChange={e=>{ const next=[...(newContractData.items||[])]; next[idx].price=parseFloat(e.target.value); setNewContractData({...newContractData, items:next}); }} /></div>
                            <div className="md:col-span-2 text-right"><p className="text-[9px] font-black uppercase text-slate-400">Totale</p><p className="font-black text-primary">€{(item.price * (item.trainees?.filter(t=>!t.isFree).length || item.qty)).toLocaleString('it-IT')}</p></div>
                          </div>
                          {isFormazione && (
                            <Tabs defaultValue="list" className="border-t pt-6"><div className="flex items-center justify-between mb-4"><TabsList className="bg-slate-50"><TabsTrigger value="list" className="text-[10px] font-black uppercase">Corsisti ({item.trainees?.length || 0})</TabsTrigger><TabsTrigger value="add" className="text-[10px] font-black uppercase">Aggiungi</TabsTrigger></TabsList>
                              <div className="flex gap-2">
                                <Button variant="outline" size="sm" className="h-8 rounded-lg font-bold text-[9px] uppercase gap-1.5" onClick={() => { setTargetTraineeItemIdx(idx); setIsImportTraineeModalOpen(true); }}><Import className="h-3 w-3" /> Importa</Button>
                                <Button variant="outline" size="sm" className="h-8 rounded-lg font-bold text-[9px] uppercase gap-1.5" onClick={() => traineeFileInputRef.current?.click()} disabled={isScanningTrainees[idx]}><Scan className="h-3 w-3" /> AI Scan</Button>
                                <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*" onChange={async (e) => {
                                  const file = e.target.files?.[0]; if(!file) return;
                                  setIsScanningTrainees({...isScanningTrainees, [idx]: true});
                                  const reader = new FileReader(); reader.onload = async (ev) => {
                                    try {
                                      const data = await extractTraineeData({ imageDataUri: ev.target?.result as string });
                                      const next = [...(newContractData.items||[])];
                                      const existing = next[idx].trainees || [];
                                      const newAdded = data.trainees.map(t => ({ ...t, id: `TRN-${Date.now()}-${Math.random()}`, isFree: false }));
                                      next[idx].trainees = [...existing, ...newAdded]; next[idx].qty = next[idx].trainees.length;
                                      setNewContractData({...newContractData, items: next});
                                      toast({ title: "Corsisti Estratti", description: `Added ${newAdded.length} names.` });
                                    } catch(err) { toast({ title: "AI Error", variant: "destructive" }); }
                                    finally { setIsScanningTrainees({...isScanningTrainees, [idx]: false}); }
                                  }; reader.readAsDataURL(file);
                                }} />
                              </div>
                            </div>
                              <TabsContent value="list"><div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {item.trainees?.map((t, tIdx) => (
                                  <div key={t.id} className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between shadow-sm">
                                    <div className="flex items-center gap-3"><div className="h-8 w-8 rounded-full bg-primary text-white flex items-center justify-center font-black text-xs">{tIdx+1}</div><div><div className="flex items-center gap-2"><span className="text-xs font-black uppercase">{t.name}</span>{t.isFree && <Badge className="bg-green-600 text-[8px]">OMAGGIO</Badge>}</div><span className="text-[9px] font-bold text-muted-foreground">{t.jobRole} • {t.email}</span></div></div>
                                    <div className="flex gap-1"><Button variant="ghost" size="icon" className={cn("h-8 w-8", t.isFree ? "text-green-600" : "text-slate-400")} onClick={()=>{ const next=[...(newContractData.items||[])]; next[idx].trainees![tIdx].isFree=!t.isFree; setNewContractData({...newContractData, items:next}); }}><Gift className="h-4 w-4" /></Button>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={()=>{ const next=[...(newContractData.items||[])]; next[idx].trainees=item.trainees!.filter(x=>x.id!==t.id); next[idx].qty=next[idx].trainees.length; setNewContractData({...newContractData, items:next}); }}><Trash2 className="h-4 w-4" /></Button></div>
                                  </div>
                                ))}
                              </div></TabsContent>
                              <TabsContent value="add" className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                  <div className="space-y-1"><Label className="text-[10px] font-black uppercase">Nominativo</Label><Input value={traineeForm.name} onChange={e=>setTraineeForm({...traineeForm, name:e.target.value})} className="h-11 rounded-xl" /></div>
                                  <div className="space-y-1"><Label className="text-[10px] font-black uppercase">Luogo e Data Nascita</Label><Input value={traineeForm.birthPlace} onChange={e=>setTraineeForm({...traineeForm, birthPlace:e.target.value})} className="h-11 rounded-xl" /></div>
                                  <div className="space-y-1"><Label className="text-[10px] font-black uppercase">Data Nascita</Label><Input type="date" value={traineeForm.birthDate} onChange={e=>setTraineeForm({...traineeForm, birthDate:e.target.value})} className="h-11 rounded-xl" /></div>
                                  <div className="space-y-1"><Label className="text-[10px] font-black uppercase">Mansione</Label><Input value={traineeForm.jobRole} onChange={e=>setTraineeForm({...traineeForm, jobRole:e.target.value})} className="h-11 rounded-xl" /></div>
                                  <div className="space-y-1"><Label className="text-[10px] font-black uppercase">Email</Label><Input type="email" value={traineeForm.email} onChange={e=>setTraineeForm({...traineeForm, email:e.target.value})} className="h-11 rounded-xl" /></div>
                                  <div className="space-y-1"><Label className="text-[10px] font-black uppercase">Telefono</Label><Input value={traineeForm.phone} onChange={e=>setTraineeForm({...traineeForm, phone:e.target.value})} className="h-11 rounded-xl" /></div>
                                </div>
                                <Button className="w-full h-12 rounded-xl font-black" onClick={()=>handleAddTrainee(idx)}>Aggiungi Corsista</Button>
                              </TabsContent>
                            </Tabs>
                          )}
                        </Card>
                      );
                    })}
                  </div>
                </ScrollArea>
              )}

              {wizardStep === 4 && (
                <ScrollArea className="flex-1 p-10">
                  <div className="max-w-4xl mx-auto space-y-10 pb-12">
                    <Card className="p-8 rounded-[2rem] bg-white shadow-sm space-y-6"><h3 className="text-xl font-black uppercase tracking-tight flex items-center gap-2"><Paperclip className="h-6 w-6 text-primary" /> Allegati</h3>
                      <div className="border-2 border-dashed rounded-3xl p-10 text-center bg-slate-50 cursor-pointer transition-all hover:bg-slate-100" onClick={()=>attachmentInputRef.current?.click()}><p className="font-black text-slate-600">Scegli file o trascina...</p><input type="file" className="hidden" ref={attachmentInputRef} onChange={async (e)=>{ const file=e.target.files?.[0]; if(!file)return; setIsUploadingAttachment(true); try { const url=await uploadFileToStorage(storage, file, `contracts/attachments/${Date.now()}_${file.name}`); setNewContractData({...newContractData, attachments:[...(newContractData.attachments||[]), {name:file.name, size: (file.size/1024).toFixed(1)+" KB", url}]}); } finally { setIsUploadingAttachment(false); } }} /></div>
                      <div className="grid gap-2">
                        {newContractData.attachments?.map((a, i) => (
                          <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                            <span className="text-xs font-bold">{a.name} ({a.size})</span>
                            <Button variant="ghost" size="icon" onClick={() => setNewContractData({...newContractData, attachments: newContractData.attachments?.filter((_, idx) => idx !== i)})}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                          </div>
                        ))}
                      </div>
                    </Card>
                    <Card className="p-8 rounded-[2rem] bg-white shadow-sm space-y-4"><h3 className="text-xl font-black uppercase flex items-center gap-2"><MessageSquare className="h-6 w-6 text-primary" /> Comunicazioni Ufficio</h3><Textarea placeholder="Note tecniche o istruzioni per l'ufficio..." className="min-h-[150px] rounded-2xl" value={newContractData.officeNotes} onChange={e=>setNewContractData({...newContractData, officeNotes:e.target.value})} /></Card>
                  </div>
                </ScrollArea>
              )}

              {wizardStep === 5 && (
                <ScrollArea className="flex-1 p-10 animate-in fade-in">
                  <div className="max-w-4xl mx-auto space-y-10 pb-12"><div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <Card className="p-8 rounded-[2.5rem] bg-white shadow-sm space-y-6">
                      <h3 className="text-lg font-black uppercase flex items-center gap-2"><Percent className="h-5 w-5 text-primary" /> Variazioni Economiche</h3>
                      <RadioGroup value={newContractData.adjustmentType} onValueChange={(v:any)=>setNewContractData({...newContractData, adjustmentType:v})} className="grid grid-cols-3 gap-4">
                        {['none','discount','surcharge'].map(t=>(<div key={t} className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center transition-all", newContractData.adjustmentType===t ? "border-primary bg-primary/5 shadow-inner":"border-slate-100 bg-slate-50")} onClick={()=>setNewContractData({...newContractData, adjustmentType:t as any})}>{t==='none'?'Nessuna':t==='discount'?'Sconto':'Magg.'}</div>))}
                      </RadioGroup>
                      {newContractData.adjustmentType!=='none' && (<div className="space-y-2"><Label className="text-[10px] font-black uppercase">Percentuale (%)</Label><Input type="number" value={newContractData.adjustmentPercentage} onChange={e=>setNewContractData({...newContractData, adjustmentPercentage:parseFloat(e.target.value)||0})} className="h-12 font-black" /></div>)}
                      <div className="pt-4 border-t border-dashed">
                        <div className="flex justify-between text-[10px] font-black uppercase text-muted-foreground"><span>Imponibile</span><span>€{adjustedTotal.toLocaleString('it-IT')}</span></div>
                        <div className="flex justify-between text-[10px] font-black uppercase text-muted-foreground"><span>IVA (22%)</span><span>€{vatAmount.toLocaleString('it-IT')}</span></div>
                        <div className="flex justify-between text-xl font-black text-primary mt-2"><span>TOTALE</span><span>€{grandTotal.toLocaleString('it-IT')}</span></div>
                      </div>
                    </Card>
                    <Card className="p-8 rounded-[2.5rem] bg-white shadow-sm space-y-6">
                      <h3 className="text-lg font-black uppercase flex items-center gap-2"><Wallet className="h-5 w-5 text-green-600" /> Pagamento Acconto</h3>
                      <div className="space-y-2"><Label className="text-[10px] font-black uppercase">Acconto Versato alla Stipula (€)</Label><Input type="number" value={newContractData.initialPayment} onChange={e=>setNewContractData({...newContractData, initialPayment:parseFloat(e.target.value)||0})} className="h-12 font-black text-green-700" /></div>
                      <div className="space-y-2"><Label className="text-[10px] font-black uppercase">Metodo Acconto</Label><Select value={newContractData.paymentMethod} onValueChange={v=>setNewContractData({...newContractData, paymentMethod:v})}><SelectTrigger className="h-12 rounded-xl"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="contanti">Contanti</SelectItem><SelectItem value="assegno">Assegno</SelectItem><SelectItem value="bonifico">Bonifico</SelectItem><SelectItem value="carta_credito">Carta di Credito</SelectItem></SelectContent></Select></div>
                      {['contanti','assegno','bonifico'].includes(newContractData.paymentMethod!) && (
                        <div className="p-4 bg-slate-50 rounded-2xl border border-dashed flex items-center justify-between"><div className="flex-1"><p className="text-[10px] font-black uppercase text-slate-400">Prova Pagamento</p><p className="text-xs font-bold truncate max-w-[150px]">{newContractData.paymentProofName || "Nessun file..."}</p></div><Button variant="outline" size="sm" className="rounded-lg font-bold" onClick={()=>proofInputRef.current?.click()}>{isUploadingProof ? <Loader2 className="animate-spin h-4 w-4" /> : "Carica"}</Button><input type="file" className="hidden" ref={proofInputRef} onChange={handleUploadProof} /></div>
                      )}
                      <div className="flex items-center space-x-3 p-4 bg-slate-50 rounded-2xl"><Checkbox id="plan" checked={(newContractData.installmentsCount || 0) > 1} onCheckedChange={checked=>setNewContractData({...newContractData, installmentsCount:checked?2:0})} /><Label htmlFor="plan" className="text-xs font-black uppercase cursor-pointer">Crea Piano Rateale per il residuo</Label></div>
                      { (newContractData.installmentsCount || 0) > 1 && (
                        <div className="space-y-4 animate-in fade-in zoom-in-95">
                          <Select value={(newContractData.installmentsCount || 2).toString()} onValueChange={v=>setNewContractData({...newContractData, installmentsCount:parseInt(v)})}>
                            <SelectTrigger className="h-10"><SelectValue /></SelectTrigger><SelectContent>{[2,3,4,5,6,12].map(n=>(<SelectItem key={n} value={n.toString()}>{n} Rate Mensili</SelectItem>))}</SelectContent>
                          </Select>
                          <div className="space-y-2 border-t pt-4">
                            {wizardInstallments.map((inst, i)=>(<div key={i} className="flex justify-between items-center text-[10px] font-bold text-slate-600"><span>Rata {i+1} ({inst.date})</span><span>€{inst.amount.toLocaleString('it-IT')}</span></div>))}
                          </div>
                        </div>
                      )}
                    </Card>
                  </div></div>
                </ScrollArea>
              )}

              {wizardStep === 6 && (
                <ScrollArea className="flex-1 p-10 animate-in fade-in">
                  <div className="max-w-2xl mx-auto space-y-8 text-center pb-12">
                    <div className="inline-flex p-4 bg-primary/10 text-primary rounded-3xl mb-4"><PenTool className="h-12 w-12" /></div><h3 className="text-3xl font-black">Sottoscrizione Digitale</h3>
                    <Card className="p-8 rounded-[3rem] bg-white shadow-xl space-y-8 border-none">
                      <Tabs value={signatureMethod} onValueChange={(v:any)=>setSignatureMethod(v)}><TabsList className="bg-slate-100 p-1 rounded-xl w-full"><TabsTrigger value="grafica" className="flex-1 font-black text-[10px] uppercase">Grafica</TabsTrigger><TabsTrigger value="otp" className="flex-1 font-black text-[10px] uppercase">WhatsApp</TabsTrigger><TabsTrigger value="email_otp" className="flex-1 font-black text-[10px] uppercase">Email</TabsTrigger></TabsList></Tabs>
                      {signatureMethod === 'grafica' ? (
                        <div className="space-y-4 flex flex-col items-center"><div className="bg-slate-50 border-2 border-dashed rounded-3xl w-full h-[250px] overflow-hidden shadow-inner"><canvas ref={canvasRef} width={500} height={250} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={()=>setIsDrawing(false)} className="w-full cursor-crosshair touch-none" /></div><Button variant="ghost" onClick={()=>{const ctx=canvasRef.current?.getContext('2d');ctx?.clearRect(0,0,500,250);setHasSignature(false);}} className="text-[10px] font-black uppercase text-destructive">Pulisci Area Firma</Button></div>
                      ) : (
                        <div className="space-y-6">{!otpSent ? (<Button className="w-full h-14 bg-primary text-white font-black rounded-2xl shadow-lg shadow-primary/20" onClick={() => handleSendOtp(signatureMethod)}>Invia Codice di Validazione</Button>) : (<div className="space-y-4"><Label className="text-[10px] uppercase font-black">Inserisci Codice Ricevuto</Label><Input placeholder="••••••" className="h-16 text-center text-3xl font-black rounded-2xl tracking-[0.5em] shadow-inner border-none bg-slate-50" value={enteredOtp} onChange={e=>setEnteredOtp(e.target.value)} maxLength={6} /></div>)}</div>
                      )}
                    </Card>
                  </div>
                </ScrollArea>
              )}
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <div className="flex gap-2"><Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => (wizardStep === 1 && isCreatingNewClient) ? handleBackStep() : (wizardStep > 1 ? handleBackStep() : setIsNewJobOpen(false))}>{ (wizardStep === 1 && !isCreatingNewClient) ? "Annulla" : "Indietro" }</Button>
              {wizardStep >= 2 && <Button variant="outline" className="font-bold rounded-2xl h-12 px-8 border-primary text-primary" onClick={()=>handleSaveContract('draft')}>Salva Bozza</Button>}</div>
              <Button onClick={wizardStep < 6 ? handleNextStep : ()=>handleSaveContract('active')} disabled={wizardStep===6 && (signatureMethod==='grafica'?!hasSignature:enteredOtp!==randomOtp)} className="bg-primary text-white font-black px-12 rounded-2xl h-14 shadow-lg shadow-primary/20 transition-all hover:scale-105 gap-2">{wizardStep < 6 ? "Prosegui" : "Acquisisci Contratto"} {wizardStep < 6 ? <ChevronRight className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Insolvency Warning Modal */}
        <AlertDialog open={showInsolvencyWarning} onOpenChange={setShowInsolvencyWarning}>
          <AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden max-w-xl">
            <AlertDialogHeader className="p-8 bg-red-50 border-b border-red-100">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-red-600 text-white rounded-2xl shadow-lg">
                  <AlertTriangle className="h-8 w-8" />
                </div>
                <div>
                  <AlertDialogTitle className="text-2xl font-black text-red-900">Segnalazione Insoluti</AlertDialogTitle>
                  <p className="text-[10px] font-black uppercase text-red-700 tracking-widest mt-1">Attenzione: Verifica Amministrativa Necessaria</p>
                </div>
              </div>
            </AlertDialogHeader>
            <div className="p-8 space-y-6">
              <Alert variant="destructive" className="rounded-2xl border-none bg-red-100 text-red-900 font-bold text-sm leading-relaxed">
                <Info className="h-5 w-5 mr-2" />
                La lavorazione del cliente potrebbe non essere conclusa prima del saldo totale degli insoluti.
              </Alert>

              <div className="space-y-4">
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Contratti con insoluti oltre 60 giorni:</p>
                <div className="space-y-2 max-h-[250px] overflow-y-auto pr-2">
                  {insolventContracts.map(job => {
                    const totalCollected = (job.initialPayment || 0) + 
                                           (job.payments || []).reduce((acc, p) => acc + p.amount, 0) + 
                                           (job.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
                    const residual = Math.max(0, (job.value || 0) - totalCollected);
                    
                    return (
                      <div key={job.id} className="p-4 bg-slate-50 border rounded-2xl flex items-center justify-between">
                        <div>
                          <p className="text-xs font-black text-slate-800 uppercase">{job.id}</p>
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Stipula: {format(parseISO(job.startDate), 'dd/MM/yyyy')}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] font-black uppercase text-red-600">Residuo</p>
                          <p className="text-lg font-black text-red-700">€{residual.toLocaleString('it-IT')}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            <AlertDialogFooter className="p-8 border-t bg-slate-50 flex flex-row items-center justify-end">
              <AlertDialogAction className="bg-red-600 hover:bg-red-700 text-white font-black px-10 rounded-xl h-12 shadow-lg" onClick={() => setShowInsolvencyWarning(false)}>
                Ho Preso Visione
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Modal Dettaglio */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl"><Briefcase className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">{selectedViewContract?.id}</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">Dettaglio Pratica Contrattuale</DialogDescription>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={handlePrintContract}>
                    <Printer className="h-4 w-4" /> Stampa Contratto
                  </Button>
                  <Badge className={cn("px-4 py-1.5 rounded-full font-black uppercase text-[10px] flex items-center", selectedViewContract?.status === 'active' ? "bg-green-600" : "bg-slate-400")}>{selectedViewContract?.status}</Badge>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col">
              <Tabs defaultValue="info" className="flex-1 flex flex-col min-h-0">
                <div className="px-8 border-b bg-white">
                  <TabsList className="bg-transparent border-none p-0 h-14">
                    <TabsTrigger value="info" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Informazioni Operative</TabsTrigger>
                    <TabsTrigger value="preview" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Anteprima Documento</TabsTrigger>
                  </TabsList>
                </div>
                
                <TabsContent value="info" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col min-h-0">
                  <ScrollArea className="flex-1">
                    <div className="p-10 max-w-4xl mx-auto space-y-10 pb-20">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><Building2 className="h-3 w-3" /> Anagrafica Cliente</h4>
                          <div>
                            <p className="font-black text-lg text-slate-800 uppercase">{allClients.find(c=>c.id===selectedViewContract?.clientId)?.name}</p>
                            <p className="text-[10px] font-bold text-slate-500 uppercase">{allClients.find(c=>c.id===selectedViewContract?.clientId)?.address}, {allClients.find(c=>c.id===selectedViewContract?.clientId)?.city}</p>
                          </div>
                        </Card>
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><History className="h-3 w-3" /> Timeline Pratica</h4>
                          <div className="grid grid-cols-1 gap-4">
                            <div><p className="text-[9px] font-black text-slate-400 uppercase">Data di Stipula</p><p className="font-bold text-xs">{selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd/MM/yyyy') : 'N/D'}</p></div>
                            <div><p className="text-[9px] font-black text-slate-400 uppercase">Creato Da</p><p className="font-bold text-xs uppercase text-primary">{allUsers.find(u=>u.id===selectedViewContract?.createdBy)?.name}</p></div>
                          </div>
                        </Card>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><MessageSquare className="h-3 w-3" /> Note Comunicazioni Ufficio</h4>
                          <div className="p-4 bg-slate-50 rounded-2xl border border-dashed text-xs font-medium text-slate-600 italic whitespace-pre-wrap">
                            {selectedViewContract?.officeNotes || "Nessuna nota aggiuntiva acquisita."}
                          </div>
                        </Card>
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><Paperclip className="h-3 w-3" /> Documenti Allegati</h4>
                          <div className="space-y-2">
                            {selectedViewContract?.attachments && selectedViewContract.attachments.length > 0 ? (
                              selectedViewContract.attachments.map((file, i) => (
                                <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer group" onClick={() => file.url && window.open(file.url, '_blank')}>
                                  <div className="flex items-center gap-3">
                                    <div className="p-2 bg-white rounded-lg border text-primary">
                                      <FileText className="h-4 w-4" />
                                    </div>
                                    <div className="flex flex-col">
                                      <span className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span>
                                      <span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span>
                                    </div>
                                  </div>
                                  <Download className="h-4 w-4 text-slate-400 group-hover:text-primary" />
                                </div>
                              ))
                            ) : (
                              <p className="text-[10px] italic text-muted-foreground text-center py-4">Nessun allegato presente.</p>
                            )}
                          </div>
                        </Card>
                      </div>

                      <div className="space-y-6">
                        <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2"><Layers className="h-4 w-4 text-primary" /> Prestazioni e Partecipanti</h4>
                        {selectedViewContract?.items?.map((item, idx) => (
                          <Card key={idx} className="bg-white border-none shadow-sm rounded-3xl overflow-hidden">
                            <div className="p-6 bg-slate-50/50 flex items-center justify-between border-b">
                              <div><p className="font-black text-sm text-slate-800 uppercase">{item.name}</p><p className="text-[9px] font-bold text-muted-foreground uppercase">Quantità: {item.qty} • Prezzo: €{item.price.toLocaleString('it-IT')}</p></div>
                              <Badge variant="outline" className="font-black text-[9px] uppercase">{item.status}</Badge>
                            </div>
                            {item.trainees && item.trainees.length > 0 && (
                              <div className="p-6 space-y-4"><p className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><Users className="h-3.5 w-3.5" /> Elenco Corsisti ({item.trainees.length})</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {item.trainees.map((t, tIdx) => (
                                    <div key={tIdx} className="p-4 bg-slate-50 rounded-2xl flex flex-col gap-1 border border-slate-100">
                                      <div className="flex items-center justify-between"><span className="font-black text-xs text-slate-700 uppercase">{t.name}</span>{t.isFree && <Badge className="bg-green-600 text-[8px] h-4">OMAGGIO</Badge>}</div>
                                      <div className="grid grid-cols-2 gap-2 text-[9px] font-bold text-slate-500 uppercase"><span>Mansione: {t.jobRole || 'N/D'}</span><span className="text-right">{t.birthPlace}, {t.birthDate}</span></div>
                                      <div className="pt-1 mt-1 border-t border-slate-200 flex items-center gap-3">{t.email && <span className="text-[9px] flex items-center gap-1"><Mail className="h-2.5 w-2.5" /> {t.email}</span>}{t.phone && <span className="text-[9px] flex items-center gap-1"><Phone className="h-2.5 w-2.5" /> {t.phone}</span>}</div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </Card>
                        ))}
                      </div>
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="preview" className="flex-1 overflow-hidden m-0 p-0 bg-slate-200/50 data-[state=active]:flex data-[state=active]:flex-col min-h-0">
                  <ScrollArea className="flex-1 w-full">
                    <div className="p-10 flex flex-col items-center pb-20">
                      <div id="contract-graphical-view" className="w-full max-w-[210mm] bg-white shadow-2xl p-[20mm] min-h-[297mm] text-slate-800 flex flex-col font-serif relative">
                        {/* Header Documento */}
                        <div className="flex justify-between items-start border-b-2 border-primary pb-8 mb-10">
                          <div className="space-y-2">
                            {logo && <img src={logo.imageUrl} alt="Logo" width="160" className="mb-4 object-contain" />}
                            <h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2>
                            <div className="text-[9px] font-medium leading-relaxed text-slate-500 max-w-[300px]">
                              Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                              P.IVA 01787260767 - Numero Verde 800980404<br />
                              Email: info@chemichal.net - Web: www.chemichal.net
                            </div>
                          </div>
                          <div className="text-right space-y-1">
                            <h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900">Contratto Servizi</h1>
                            <p className="text-sm font-black text-primary">Protocollo: {selectedViewContract?.id}</p>
                            <p className="text-[10px] font-bold text-slate-400">Data Sottoscrizione: {selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd/MM/yyyy') : 'N/D'}</p>
                          </div>
                        </div>

                        {/* Dati Parti */}
                        <div className="grid grid-cols-2 gap-12 mb-12">
                          <div className="space-y-3">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Committente</h3>
                            {(() => {
                              const client = allClients.find(c => c.id === selectedViewContract?.clientId);
                              return (
                                <div className="space-y-1">
                                  <p className="text-lg font-black text-slate-800 uppercase">{client?.name}</p>
                                  <p className="text-[10px] font-medium text-slate-600">Sede Operativa: {client?.address}, {client?.city} ({client?.province})</p>
                                  <p className="text-[10px] font-medium text-slate-600">P.IVA / C.F.: {client?.vatNumber}</p>
                                  <p className="text-[10px] font-medium text-slate-600">Email: {client?.email}</p>
                                </div>
                              );
                            })()}
                          </div>
                          <div className="space-y-3 text-right">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Incaricato</h3>
                            <p className="text-sm font-black text-slate-800 uppercase">{allUsers.find(u => u.id === selectedViewContract?.createdBy)?.name}</p>
                            <p className="text-[10px] font-medium text-slate-500">Chemichal S.p.A. - Divisione Vinsystem AI</p>
                          </div>
                        </div>

                        {/* Elenco Prestazioni */}
                        <div className="space-y-6 mb-12">
                          <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Oggetto della Commissione</h3>
                          <div className="border rounded-xl overflow-hidden shadow-sm">
                            <Table>
                              <TableHeader className="bg-slate-50">
                                <TableRow>
                                  <TableHead className="font-black text-[9px] uppercase">Descrizione Servizio / Area</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-center">Quantità</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-right">Prezzo Un.</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-right">Totale Riga</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {selectedViewContract?.items?.map((item, idx) => {
                                  const serviceInfo = catalogServices.find(s => s.id === item.serviceId);
                                  const billableQty = item.trainees && item.trainees.length > 0 
                                    ? item.trainees.filter(t => !t.isFree).length 
                                    : item.qty;
                                  return (
                                    <TableRow key={idx} className="border-b border-slate-100">
                                      <TableCell className="py-4">
                                        <p className="font-black text-[11px] uppercase text-slate-800">{item.name}</p>
                                        <p className="text-[8px] text-primary font-bold uppercase">{serviceInfo?.category} • {serviceInfo?.subcategory}</p>
                                      </TableCell>
                                      <TableCell className="text-center font-bold text-xs">{item.qty}</TableCell>
                                      <TableCell className="text-right font-medium text-xs">€{item.price.toLocaleString('it-IT')}</TableCell>
                                      <TableCell className="text-right font-black text-primary text-xs">€{(item.price * billableQty).toLocaleString('it-IT')}</TableCell>
                                    </TableRow>
                                  );
                                })}
                              </TableBody>
                            </Table>
                          </div>
                        </div>

                        {/* Riepilogo Economico e Pagamento */}
                        <div className="grid grid-cols-2 gap-8 mb-16">
                          <div className="space-y-4">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Modalità di Pagamento</h3>
                            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                              <p className="text-[10px] font-black uppercase text-slate-700">{selectedViewContract?.paymentMethod?.replace('_', ' ')}</p>
                              {selectedViewContract?.paymentMethod === 'bonifico' && (
                                <div className="mt-2 space-y-1">
                                  <p className="text-[9px] text-slate-500 font-bold uppercase">Coordinate Bancarie Chemichal S.p.A.</p>
                                  <p className="text-xs font-mono font-bold text-primary">{IBAN_CHEMICHAL}</p>
                                </div>
                              )}
                              {selectedViewContract?.installments && selectedViewContract.installments.length > 0 && (
                                <div className="mt-4 pt-4 border-t border-dashed border-slate-300 space-y-2">
                                  <p className="text-[9px] font-black uppercase text-slate-500">Piano di Ammortamento Rateale</p>
                                  {selectedViewContract.installments.map((inst, i) => (
                                    <div key={i} className="flex justify-between text-[10px] font-medium text-slate-600">
                                      <span>Rata {i+1} ({inst.date})</span>
                                      <span className="font-bold">€{inst.amount.toLocaleString('it-IT')}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="space-y-2 bg-slate-50 p-6 rounded-2xl border border-slate-200 shadow-inner h-fit self-end">
                            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase">
                              <span>Totale Servizi (Imponibile)</span>
                              <span>€{selectedViewContract?.value?.toLocaleString('it-IT')}</span>
                            </div>
                            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase">
                              <span>IVA (22%)</span>
                              <span>€{(selectedViewContract?.value! * 0.22).toLocaleString('it-IT')}</span>
                            </div>
                            <div className="h-px bg-slate-200 my-2"></div>
                            <div className="flex justify-between text-lg font-black text-primary">
                              <span>TOTALE CONTRATTO</span>
                              <span>€{(selectedViewContract?.value! * 1.22).toLocaleString('it-IT')}</span>
                            </div>
                          </div>
                        </div>

                        {/* Firme */}
                        <div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200">
                          <div className="flex-1">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12">Il Committente (Sottoscrizione Digitale)</p>
                            {selectedViewContract?.signature?.data && <img src={selectedViewContract.signature.data} alt="Firma" className="h-16 object-contain" />}
                            {selectedViewContract?.signature?.method === 'otp' && (
                              <div className="text-[9px] font-black text-green-600 italic p-3 bg-green-50 rounded-xl border border-green-100 flex items-center gap-2">
                                <CheckCircle className="h-3 w-3" /> Validato tramite OTP WhatsApp il {selectedViewContract.signature.otpDetails?.timestamp && format(parseISO(selectedViewContract.signature.otpDetails.timestamp), 'dd/MM/yyyy HH:mm')}
                              </div>
                            )}
                            {selectedViewContract?.signature?.method === 'email_otp' && (
                              <div className="text-[9px] font-black text-green-600 italic p-3 bg-green-50 rounded-xl border border-green-100 flex items-center gap-2">
                                <CheckCircle className="h-3 w-3" /> Validato tramite OTP Email il {selectedViewContract.signature.otpDetails?.timestamp && format(parseISO(selectedViewContract.signature.otpDetails.timestamp), 'dd/MM/yyyy HH:mm')}
                              </div>
                            )}
                          </div>
                          <div className="flex-1 text-right">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12">Per Accettazione Chemichal S.p.A.</p>
                            <p className="text-sm font-black text-slate-800 uppercase">{allUsers.find(u => u.id === selectedViewContract?.createdBy)?.name}</p>
                          </div>
                        </div>

                        {selectedViewContract?.items?.some(i => i.trainees && i.trainees.length > 0) && (
                          <div className="mt-20 pt-20 border-t-2 border-slate-100 page-break-before">
                            <div className="flex justify-between items-center mb-8">
                              <h2 className="text-xl font-black uppercase text-slate-900 tracking-tight">Allegato A: Elenco Partecipanti</h2>
                              <Badge variant="outline" className="font-bold">Contratto: {selectedViewContract.id}</Badge>
                            </div>
                            <p className="text-[10px] text-slate-500 mb-6 font-medium italic">Il presente allegato costituisce parte integrante della commissione di servizio sopra identificata.</p>
                            
                            {selectedViewContract.items.filter(i => i.trainees && i.trainees.length > 0).map((item, sIdx) => (
                              <div key={sIdx} className="mb-10 space-y-4">
                                <div className="p-3 bg-slate-50 border-l-4 border-primary">
                                  <p className="text-[9px] font-black uppercase text-primary">Servizio Formativo</p>
                                  <p className="text-sm font-black text-slate-800 uppercase">{item.name}</p>
                                </div>
                                <Table className="border rounded-xl">
                                  <TableHeader className="bg-slate-100">
                                    <TableRow>
                                      <TableHead className="font-black text-[8px] uppercase">Nominativo</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Luogo e Data Nascita</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Mansione</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Contatti</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {item.trainees?.map((t, tIdx) => (
                                      <TableRow key={tIdx} className="border-b border-slate-100">
                                        <TableCell className="font-black text-[10px] uppercase py-3">{t.name} {t.isFree && <span className="ml-2 text-[7px] text-green-600">(OMAGGIO)</span>}</TableCell>
                                        <TableCell className="text-[9px] font-medium text-slate-600 uppercase">{t.birthPlace}, {t.birthDate}</TableCell>
                                        <TableCell className="text-[9px] font-bold text-slate-700 uppercase">{t.jobRole}</TableCell>
                                        <TableCell>
                                          <div className="flex flex-col text-[8px] text-slate-500 gap-0.5">
                                            <span className="flex items-center gap-1"><Mail className="h-2.5 w-2.5" /> {t.email}</span>
                                            <span className="flex items-center gap-1"><Phone className="h-2.5 w-2.5" /> {t.phone}</span>
                                          </div>
                                        </TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <ScrollBar orientation="vertical" />
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-end">
              <Button variant="outline" className="font-black rounded-2xl px-10 h-12" onClick={() => setViewingContractId(null)}>Chiudi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Stato Pagamento */}
        <Dialog open={!!viewingPaymentsId} onOpenChange={(open) => !open && setViewingPaymentsId(null)}>
          <DialogContent className="sm:max-w-[800px] h-[85vh] flex flex-col p-0 rounded-3xl border-none shadow-2xl overflow-hidden">
            <DialogHeader className="p-8 border-b bg-green-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-600 text-white rounded-2xl shadow-lg"><Euro className="h-8 w-8" /></div>
                <div><DialogTitle className="text-2xl font-black">Stato Pagamento</DialogTitle><p className="text-[10px] font-black uppercase text-green-700">Protocollo {viewingPaymentsId}</p></div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-slate-50/30">
              <div className="p-8 space-y-8 pb-20">
                {selectedPaymentContract && (
                  <>
                    <div className="grid grid-cols-3 gap-4">
                      <Card className="p-4 border-none shadow-sm"><Label className="text-[9px] font-black uppercase text-slate-400">Totale Contratto</Label><p className="text-xl font-black text-slate-800">€{selectedPaymentContract.value?.toLocaleString('it-IT')}</p></Card>
                      <Card className="p-4 border-none shadow-sm bg-green-50/50"><Label className="text-[9px] font-black uppercase text-green-600">Somma Versata</Label><p className="text-xl font-black text-green-700">€{((selectedPaymentContract.initialPayment || 0) + (selectedPaymentContract.payments || []).reduce((acc, p) => acc + p.amount, 0) + (selectedPaymentContract.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0)).toLocaleString('it-IT')}</p></Card>
                      <Card className="p-4 border-none shadow-sm bg-orange-50/50"><Label className="text-[9px] font-black uppercase text-orange-600">Residuo da Versare</Label><p className="text-xl font-black text-orange-700">€{(selectedPaymentContract.value - ((selectedPaymentContract.initialPayment || 0) + (selectedPaymentContract.payments || []).reduce((acc, p) => acc + p.amount, 0) + (selectedPaymentContract.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0))).toLocaleString('it-IT')}</p></Card>
                    </div>

                    {isAdminOrOffice && (
                      <Card className="p-6 border-none shadow-sm space-y-4">
                        <h4 className="text-[10px] font-black uppercase text-slate-500 tracking-widest border-b pb-2 flex items-center gap-2"><Banknote className="h-3.5 w-3.5" /> Registra Nuovo Incasso</h4>
                        <div className="grid grid-cols-3 gap-4 items-end">
                          <div className="space-y-1.5"><Label className="text-[9px] font-black uppercase">Importo (€)</Label><Input type="number" value={newPaymentAmount} onChange={e=>setNewPaymentAmount(e.target.value)} className="h-10" /></div>
                          <div className="space-y-1.5"><Label className="text-[9px] font-black uppercase">Metodo</Label><Select value={newPaymentMethod} onValueChange={setNewPaymentMethod}><SelectTrigger className="h-10"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="contanti">Contanti</SelectItem><SelectItem value="assegno">Assegno</SelectItem><SelectItem value="bonifico">Bonifico</SelectItem><SelectItem value="carta_credito">Carta di Credito</SelectItem></SelectContent></Select></div>
                          <Button className="h-10 font-black bg-green-600 hover:bg-green-700" onClick={handleRegisterPayment}>Salva Incasso</Button>
                        </div>
                        <div className="space-y-1.5"><Label className="text-[9px] font-black uppercase">Note / Estremi</Label><Input value={newPaymentNote} onChange={e=>setNewPaymentNote(e.target.value)} placeholder="es. Bonifico n. 123 del..." className="h-10" /></div>
                      </Card>
                    )}

                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b pb-2">
                        <h4 className="text-[10px] font-black uppercase text-slate-500 tracking-widest flex items-center gap-2"><Calendar className="h-3.5 w-3.5" /> Piano Rateale</h4>
                        {isAdminOrOffice && (
                          selectedPaymentContract.installments && selectedPaymentContract.installments.length > 0 ? (
                            <Button variant="ghost" size="sm" className="text-destructive font-bold h-7 gap-1" onClick={handleClearInstallments}><Trash className="h-3 w-3" /> Annulla Piano</Button>
                          ) : (
                            <div className="flex items-center gap-2">
                              <Select value={newInstallmentCount} onValueChange={setNewInstallmentCount}><SelectTrigger className="h-8 w-24 text-xs"><SelectValue /></SelectTrigger><SelectContent>{[2,3,4,5,6,12].map(n=>(<SelectItem key={n} value={n.toString()}>{n} Rate</SelectItem>))}</SelectContent></Select>
                              <Button size="sm" className="h-8 font-black" onClick={handleCreateInstallments}>Crea Piano</Button>
                            </div>
                          )
                        )}
                      </div>
                      {selectedPaymentContract.installments && selectedPaymentContract.installments.length > 0 ? (
                        <div className="space-y-2">
                          {selectedPaymentContract.installments.map((inst, i) => (
                            <div key={i} className="flex items-center justify-between p-4 bg-white rounded-2xl shadow-sm border border-slate-100">
                              <div className="flex items-center gap-3">
                                <div className={cn("h-2 w-2 rounded-full", inst.paid ? "bg-green-500" : "bg-orange-400")} />
                                <div><p className="text-xs font-bold text-slate-700">Rata {i+1} ({inst.date})</p>{inst.paid && <p className="text-[9px] text-green-600 font-black">INCASSATA IL {inst.paidDate}</p>}</div>
                              </div>
                              <div className="flex items-center gap-4">
                                <span className="text-sm font-black">€{inst.amount.toLocaleString('it-IT')}</span>
                                <Checkbox 
                                  checked={inst.paid} 
                                  disabled={!isAdminOrOffice}
                                  onCheckedChange={(checked) => {
                                    if (!isAdminOrOffice) return;
                                    const nextInst = [...(selectedPaymentContract.installments || [])];
                                    nextInst[i] = { ...nextInst[i], paid: !!checked, paidDate: !!checked ? format(new Date(), 'dd/MM/yyyy') : null };
                                    const allPaid = nextInst.every(x => x.paid);
                                    updateJob(selectedPaymentContract.id, { installments: nextInst, paymentStatus: allPaid ? 'saldato' : 'pagamento_rateale' });
                                  }} 
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-8 text-center bg-white border border-dashed rounded-3xl text-slate-400 text-xs italic">Nessun piano rateale attivo per questa pratica.</div>
                      )}
                    </div>

                    {(selectedPaymentContract.payments || []).length > 0 && (
                      <div className="space-y-4 pb-6">
                        <h4 className="text-[10px] font-black uppercase text-slate-500 tracking-widest border-b pb-2 flex items-center gap-2"><History className="h-3.5 w-3.5" /> Storico Incassi</h4>
                        <div className="space-y-2">
                          {selectedPaymentContract.payments?.map((p, i) => (
                            <div key={i} className="flex items-center justify-between p-3 bg-slate-100/50 rounded-xl text-xs">
                              <div className="flex items-center gap-3"><Badge className="bg-white text-slate-600 border font-bold uppercase text-[8px]">{p.method}</Badge><div><p className="font-bold">{p.date}</p><p className="text-[9px] text-slate-500">{p.note}</p></div></div>
                              <span className="font-black text-green-700">€{p.amount.toLocaleString('it-IT')}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="outline" className="font-black rounded-2xl" onClick={() => setViewingPaymentsId(null)}>Chiudi Gestione</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Lavorazione e Assegnazione */}
        <Dialog open={!!assigningWorkId} onOpenChange={(open) => !open && setAssigningWorkId(null)}>
          <DialogContent className="sm:max-w-[900px] h-[85vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-blue-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg"><ClipboardList className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black">Gestione Operativa Commessa</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-blue-700">
                    {allClients.find(c => c.id === selectedWorkContract?.clientId)?.name} • {selectedWorkContract?.id}
                  </p>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-slate-50/30">
              <div className="p-10 space-y-8 pb-20">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                    <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><Calendar className="h-3 w-3" /> Pianificazione</Label>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex-1 space-y-1.5">
                          <p className="text-[9px] font-black text-slate-400 uppercase">Scadenza Consegna Prevista</p>
                          <Input 
                            type="date"
                            value={selectedWorkContract?.technicalDeadline || calculateBusinessDeadline(selectedWorkContract?.startDate)} 
                            onChange={(e) => updateJob(selectedWorkContract!.id, { technicalDeadline: e.target.value })}
                            className="h-10 font-bold border-none bg-slate-50"
                          />
                        </div>
                        <Badge variant="outline" className={cn(
                          "font-black uppercase text-[10px] border-none px-3 h-6",
                          selectedWorkContract?.globalStatus === 'completed' ? "bg-green-100 text-green-700" :
                          selectedWorkContract?.globalStatus === 'in_progress' ? "bg-blue-100 text-blue-700" :
                          "bg-slate-100 text-slate-600"
                        )}>{selectedWorkContract?.globalStatus?.replace('_', ' ')}</Badge>
                      </div>
                    </div>
                  </Card>
                  <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                    <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><Users className="h-3 w-3" /> Responsabili Lavorazione</Label>
                    <ScrollArea className="h-[120px] pr-2">
                      <div className="grid grid-cols-1 gap-2">
                        {allUsers.filter(u => u.role === 'superadmin' || u.role === 'ufficio').map(u => {
                          const isAssigned = (selectedWorkContract?.globalAssignedToIds || []).includes(u.id);
                          return (
                            <div key={u.id} className="flex items-center space-x-3 p-2 rounded-xl hover:bg-slate-50 transition-colors">
                              <Checkbox 
                                id={`resp-${u.id}`} 
                                checked={isAssigned}
                                onCheckedChange={(checked) => {
                                  const current = selectedWorkContract?.globalAssignedToIds || [];
                                  const next = checked ? [...current, u.id] : current.filter(id => id !== u.id);
                                  updateJob(selectedWorkContract!.id, { globalAssignedToIds: next });
                                }}
                              />
                              <Label htmlFor={`resp-${u.id}`} className="flex-1 cursor-pointer text-xs font-bold text-slate-700">{u.name} ({u.role})</Label>
                            </div>
                          );
                        })}
                      </div>
                    </ScrollArea>
                  </Card>
                </div>

                {/* Checklist Generale */}
                <div className="space-y-4">
                  <h4 className="text-[10px] font-black uppercase text-primary tracking-widest px-2 flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Checklist Generale</h4>
                  <Card className="p-6 rounded-3xl border-none shadow-sm space-y-6 bg-white">
                    <div className="space-y-4">
                      {(selectedWorkContract?.globalChecklist || []).map((chk) => (
                        <div key={chk.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl group">
                          <div className="flex items-center gap-3">
                            <Checkbox checked={chk.completed} onCheckedChange={() => handleToggleChecklistItem('global', chk.id)} />
                            <span className={cn("text-xs font-bold", chk.completed && "line-through text-muted-foreground")}>{chk.label}</span>
                          </div>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive opacity-0 group-hover:opacity-100" onClick={() => handleRemoveChecklistItem('global', chk.id)}>
                            <Trash className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ))}
                      <div className="flex gap-2">
                        <Input 
                          placeholder="Aggiungi compito generale..." 
                          className="h-10 rounded-xl border-dashed"
                          value={newChecklistLabels['global'] || ""}
                          onChange={(e) => setNewChecklistLabels({ ...newChecklistLabels, global: e.target.value })}
                          onKeyDown={(e) => e.key === 'Enter' && handleAddChecklistItem('global')}
                        />
                        <Button variant="outline" className="h-10 px-4 rounded-xl font-bold" onClick={() => handleAddChecklistItem('global')}>Aggiungi</Button>
                      </div>
                    </div>
                  </Card>
                </div>

                {/* Checklist per Servizio */}
                <div className="space-y-6">
                  <h4 className="text-[10px] font-black uppercase text-slate-500 tracking-widest px-2 flex items-center gap-2"><ListTodo className="h-4 w-4" /> Checklist per Servizio</h4>
                  {selectedWorkContract?.items?.map((item, idx) => (
                    <Card key={idx} className="p-6 rounded-3xl border-none shadow-sm space-y-6 bg-white">
                      <div className="flex items-center justify-between border-b pb-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-slate-100 rounded-xl text-slate-500"><Package className="h-5 w-5" /></div>
                          <div>
                            <p className="font-black text-sm uppercase tracking-tight">{item.name}</p>
                            <p className="text-[9px] font-bold text-muted-foreground uppercase">Quantità: {item.qty} • Prezzo: €{item.price.toLocaleString('it-IT')}</p>
                          </div>
                        </div>
                      </div>
                      
                      {item.trainees && item.trainees.length > 0 && (
                        <div className="space-y-3">
                          <Label className="text-[9px] font-black uppercase text-primary">Elenco Partecipanti ({item.trainees.length})</Label>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {item.trainees.map((t, tIdx) => (
                              <div key={tIdx} className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-[10px]">
                                <p className="font-black text-slate-700 uppercase">{t.name}</p>
                                <p className="text-slate-500 font-bold uppercase">{t.jobRole} • {t.birthPlace} ({t.birthDate})</p>
                                <div className="mt-1 pt-1 border-t border-slate-200 flex gap-2">
                                  <span className="flex items-center gap-1"><Mail className="h-2.5 w-2.5" /> {t.email}</span>
                                  <span className="flex items-center gap-1"><Phone className="h-2.5 w-2.5" /> {t.phone}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      <div className="space-y-4">
                        {(item.operationalChecklist || []).map((chk) => (
                          <div key={chk.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl group">
                            <div className="flex items-center gap-3">
                              <Checkbox checked={chk.completed} onCheckedChange={() => handleToggleChecklistItem(idx, chk.id)} />
                              <span className={cn("text-xs font-bold", chk.completed && "line-through text-muted-foreground")}>{chk.label}</span>
                            </div>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive opacity-0 group-hover:opacity-100" onClick={() => handleRemoveChecklistItem(idx, chk.id)}>
                              <Trash className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        ))}
                        
                        <div className="flex gap-2">
                          <Input 
                            placeholder="Aggiungi compito alla checklist..." 
                            className="h-10 rounded-xl border-dashed"
                            value={newChecklistLabels[idx.toString()] || ""}
                            onChange={(e) => setNewChecklistLabels({ ...newChecklistLabels, [idx.toString()]: e.target.value })}
                            onKeyDown={(e) => e.key === 'Enter' && handleAddChecklistItem(idx)}
                          />
                          <Button variant="outline" className="h-10 px-4 rounded-xl font-bold" onClick={() => handleAddChecklistItem(idx)}>Aggiungi</Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>

                <div className="space-y-4 pb-10">
                  <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Note Libere Lavorazione</Label>
                  <div className="bg-white rounded-[2rem] shadow-sm p-1">
                    <Textarea 
                      className="min-h-[150px] rounded-[2rem] border-none shadow-none p-6 focus-visible:ring-0" 
                      placeholder="Inserisci qui annotazioni, aggiornamenti o comunicazioni interne..."
                      value={selectedWorkContract?.officeNotes || ""}
                      onChange={(e) => updateJob(selectedWorkContract!.id, { officeNotes: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="outline" className="font-black rounded-2xl" onClick={() => setAssigningWorkId(null)}>Chiudi Gestione</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Importazione Corsisti (Wizard) */}
        <Dialog open={isImportTraineeModalOpen} onOpenChange={setIsImportTraineeModalOpen}>
          <DialogContent className="sm:max-w-[600px] rounded-3xl border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-6 bg-slate-50 border-b">
              <div className="flex items-center gap-3"><div className="p-2 bg-primary text-white rounded-xl"><Import className="h-6 w-6" /></div><DialogTitle className="text-xl font-black">Importa Corsisti</DialogTitle></div>
            </DialogHeader>
            <div className="p-6 space-y-4">
              <p className="text-xs font-bold text-slate-500 uppercase">Seleziona i partecipanti inseriti in altri corsi:</p>
              <ScrollArea className="h-[300px] pr-4">
                <div className="space-y-2">
                  {newContractData.items?.flatMap((item, sIdx) => {
                    if (sIdx === targetTraineeItemIdx) return [];
                    return (item.trainees || []).filter(t => !newContractData.items![targetTraineeItemIdx!]?.trainees?.some(ext => ext.name === t.name)).map(t => ({ ...t, sourceServiceName: item.name }));
                  }).map((t, idx) => (
                    <div key={idx} className="flex items-center space-x-3 p-3 bg-white border rounded-xl hover:bg-slate-50 transition-colors">
                      <Checkbox id={`import-${idx}`} checked={selectedTraineesToImport.some(x => x.name === t.name)} onCheckedChange={(checked) => {
                        if(checked) setSelectedTraineesToImport([...selectedTraineesToImport, t]);
                        else setSelectedTraineesToImport(selectedTraineesToImport.filter(x => x.name !== t.name));
                      }} />
                      <div className="flex-1"><Label htmlFor={`import-${idx}`} className="cursor-pointer"><p className="text-sm font-black uppercase text-slate-800">{t.name}</p><p className="text-[10px] text-muted-foreground font-bold">Da: {t.sourceServiceName}</p></Label></div>
                    </div>
                  ))}
                  {(!newContractData.items || newContractData.items.every((item, idx) => idx === targetTraineeItemIdx || !item.trainees || item.trainees.length === 0)) && (<p className="text-center py-10 text-xs italic text-muted-foreground">Nessun corsista disponibile per l'importazione.</p>)}
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-6 bg-slate-50 border-t">
              <Button variant="ghost" onClick={() => { setIsImportTraineeModalOpen(false); setSelectedTraineesToImport([]); }} className="font-bold">Annulla</Button>
              <Button onClick={() => {
                if (targetTraineeItemIdx !== null) {
                  const next = [...(newContractData.items||[])];
                  const existing = next[targetTraineeItemIdx].trainees || [];
                  const newAdded = selectedTraineesToImport.map(t => ({ ...t, id: `TRN-${Date.now()}-${Math.random()}` }));
                  next[targetTraineeItemIdx].trainees = [...existing, ...newAdded];
                  next[targetTraineeItemIdx].qty = next[targetTraineeItemIdx].trainees.length;
                  setNewContractData({...newContractData, items: next});
                  setIsImportTraineeModalOpen(false);
                  setSelectedTraineesToImport([]);
                  toast({ title: "Importazione Completata" });
                }
              }} className="font-black px-8">Importa {selectedTraineesToImport.length} Selezionati</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
