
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
  FileDown, 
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
  Copy,
  PlusCircle,
  ChevronLeft,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Users,
  LayoutGrid,
  History,
  Calculator,
  Tag,
  Banknote,
  Coins,
  Wallet,
  CreditCard,
  Percent,
  TrendingUp,
  Calendar,
  Zap,
  Phone,
  MessageSquare,
  FileCheck,
  Clock,
  MapPin,
  Euro,
  ListTodo,
  RefreshCw,
  Archive,
  ArchiveRestore,
  Edit2,
  UserPlus,
  AlertTriangle
} from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { format, parseISO, addMonths, addDays, isWeekend, differenceInDays, startOfMonth, endOfMonth, isWithinInterval, startOfDay, endOfDay } from "date-fns";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Contract, Client, TraineeInfo, ContractLineItem, Service, Installment, PaymentEntry, PaymentStatus, OperationalChecklistItem } from "@/lib/types";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useUser } from "@/firebase";
import { downloadPdf } from "@/lib/pdf-export";
import { cn } from "@/lib/utils";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import ClientForm from "@/components/clients/ClientForm";

/**
 * Calcola una data a X giorni lavorativi (Lun-Ven) da oggi
 */
function calculateWorkingDaysDeadline(daysToAdd: number) {
  let date = new Date();
  let addedDays = 0;
  while (addedDays < daysToAdd) {
    date = addDays(date, 1);
    if (!isWeekend(date)) {
      addedDays++;
    }
  }
  return format(date, 'yyyy-MM-dd');
}

export default function ContrattiPage() {
  const { jobs: allJobs, addJob, updateJob, deleteJob } = useJobs();
  const { clients: allClients, addClient } = useClients();
  const { users } = useUsers();
  const { services: catalogServices, categories: catalogCategories } = useServices();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const { toast } = useToast();

  // Advanced Filters State
  const [protocolFilter, setProtocolFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [creatorFilter, setCreatorFilter] = useState("all");
  const [progressFilter, setProgressFilter] = useState("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [dateTo, setDateTo] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
  
  const [activeListTab, setActiveListTab] = useState<"active" | "archived">("active");
  
  const [isNewJobOpen, setIsNewJobOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [editingContractId, setEditingContractId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [chatMessage, setChatMessage] = useState("");

  // Quick Client State
  const [isNewClientModalOpen, setIsNewClientModalOpen] = useState(false);
  const [newClientFormData, setNewClientFormData] = useState<Partial<Client>>({
    name: "", vatNumber: "", email: "", isLegalSameAsOperating: true, assignedUserIds: []
  });

  // Wizard State
  const [newContractItems, setNewContractItems] = useState<ContractLineItem[]>([]);
  const [clientSearch, setClientSearch] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeItemForExtraction, setActiveItemForExtraction] = useState<number | null>(null);

  // Economic State
  const [adjustmentType, setAdjustmentType] = useState<'discount' | 'surcharge'>('discount');
  const [adjustmentPercentage, setAdjustmentPercentage] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'contanti' | 'assegno' | 'bonifico' | 'carta'>('bonifico');
  const [paymentJustification, setPaymentJustification] = useState("");
  const [initialPayment, setInitialPayment] = useState(0);
  const [installmentCount, setInstallmentCount] = useState(1);
  const [installments, setInstallments] = useState<Installment[]>([]);

  // Category view states for Step 2
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeSubcategory, setActiveSubcategory] = useState<string | null>(null);

  // OTP Email States
  const [randomEmailOtpCode, setRandomEmailOtpCode] = useState("");
  const [enteredEmailOtpCode, setEnteredEmailOtpCode] = useState("");
  const [isEmailOtpSent, setIsEmailOtpSent] = useState(false);
  const [signatureMethod, setSignatureMethod] = useState<"grafica" | "email_otp">("grafica");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hasSignature, setHasSignature] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);

  // Assignment Modal State
  const [isAssignmentModalOpen, setIsAssignmentModalOpen] = useState(false);
  const [isGlobalPlanningOpen, setIsGlobalPlanningOpen] = useState(false);
  const [assignmentTargetIdx, setAssignmentTargetIdx] = useState<number | null>(null);
  const [assignDeadline, setAssignDeadline] = useState("");
  const [assignNotes, setAssignNotes] = useState("");
  const [assignUsers, setAssignUsers] = useState<string[]>([]);
  const [assignChecklist, setAssignChecklist] = useState<OperationalChecklistItem[]>([]);
  const [newChecklistItemLabel, setNewChecklistItemLabel] = useState("");

  // Pagamenti & Rate States
  const [isAddPaymentOpen, setIsAddPaymentOpen] = useState(false);
  const [isCreateInstallmentsOpen, setIsCreateInstallmentsOpen] = useState(false);
  const [isConfirmInstallmentPaidOpen, setIsConfirmInstallmentPaidOpen] = useState(false);
  const [activeInstallmentIdx, setActiveInstallmentIdx] = useState<number | null>(null);
  const [installmentPaymentDate, setInstallmentPaymentDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  // Import Trainees from session state
  const [isImportTraineesModalOpen, setIsImportTraineesModalOpen] = useState(false);
  const [importTargetIdx, setImportTargetIdx] = useState<number | null>(null);

  const [newPaymentData, setNewPaymentData] = useState({
    amount: 0,
    method: "bonifico",
    date: format(new Date(), 'yyyy-MM-dd'),
    note: ""
  });
  const [postInstallmentPlan, setPostInstallmentPlan] = useState({
    count: 3,
    startDate: format(addMonths(new Date(), 1), 'yyyy-MM-dd')
  });

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => {
    return currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio';
  }, [currentUserProfile]);

  const isSuperadmin = currentUserProfile?.role === 'superadmin';

  const viewingContract = useMemo(() => 
    allJobs.find(j => j.id === viewingContractId) || null, 
    [allJobs, viewingContractId]
  );

  const calculateProgress = (items?: ContractLineItem[]) => {
    if (!items || items.length === 0) return 0;
    const completed = items.filter(i => i.status === 'completed').length;
    return Math.round((completed / items.length) * 100);
  };

  const subtotal = useMemo(() => {
    return newContractItems.reduce((acc, item) => acc + (item.price * item.qty), 0);
  }, [newContractItems]);

  const adjustmentValue = useMemo(() => {
    return (subtotal * (adjustmentPercentage / 100));
  }, [subtotal, adjustmentPercentage]);

  const totalNet = useMemo(() => {
    if (adjustmentType === 'discount') return Math.max(0, subtotal - adjustmentValue);
    return subtotal + adjustmentValue;
  }, [subtotal, adjustmentType, adjustmentValue]);

  const totalVat = useMemo(() => {
    return totalNet * 0.22;
  }, [totalNet]);

  const totalValue = useMemo(() => {
    return totalNet + totalVat;
  }, [totalNet, totalVat]);

  const remainingBalance = useMemo(() => {
    return Math.max(0, totalValue - initialPayment);
  }, [totalValue, initialPayment]);

  const contractFinancials = useMemo(() => {
    if (!viewingContract) return { subtotal: 0, tax: 0, total: 0, paid: 0, remaining: 0 };
    const subt = viewingContract.items?.reduce((acc, item) => acc + (item.price * item.qty), 0) || 0;
    const adj = (subt * ((viewingContract.adjustmentPercentage || 0) / 100));
    const net = viewingContract.adjustmentType === 'discount' ? Math.max(0, subt - adj) : subt + adj;
    const tax = net * 0.22;
    const total = net + tax;
    const manualPayments = viewingContract.payments?.reduce((acc, p) => acc + p.amount, 0) || 0;
    const paidInstallments = viewingContract.installments?.reduce((acc, i) => i.paid ? acc + i.amount : acc, 0) || 0;
    const totalPaid = (viewingContract.initialPayment || 0) + manualPayments + paidInstallments;
    return { subtotal: subt, tax, total, paid: totalPaid, remaining: Math.max(0, total - totalPaid) };
  }, [viewingContract]);

  const resetWizard = () => {
    setStep(1);
    setSelectedClientId(null);
    setEditingContractId(null);
    setNewContractItems([]);
    setRandomEmailOtpCode("");
    setEnteredEmailOtpCode("");
    setIsEmailOtpSent(false);
    setSignatureMethod("grafica");
    setHasSignature(false);
    setClientSearch("");
    setActiveCategory(null);
    setActiveSubcategory(null);
    setAdjustmentType('discount');
    setAdjustmentPercentage(0);
    setPaymentMethod('bonifico');
    setPaymentJustification("");
    setInitialPayment(0);
    setInstallmentCount(1);
    setInstallments([]);
  };

  const handleEditContract = (contract: Contract) => {
    setEditingContractId(contract.id);
    setSelectedClientId(contract.clientId);
    setNewContractItems(contract.items || []);
    setAdjustmentType(contract.adjustmentType || 'discount');
    setAdjustmentPercentage(contract.adjustmentPercentage || 0);
    setPaymentMethod((contract.paymentMethod as any) || 'bonifico');
    setPaymentJustification(contract.paymentProofName || "");
    setInitialPayment(contract.initialPayment || 0);
    setInstallments(contract.installments || []);
    setInstallmentCount(contract.installments?.length || 1);
    
    if (contract.signature) {
      setHasSignature(true);
      if (contract.signature.method === 'email_otp') {
        setSignatureMethod('email_otp');
        setEnteredEmailOtpCode(contract.signature.otpDetails?.code || "");
        setRandomEmailOtpCode(contract.signature.otpDetails?.code || "");
      } else {
        setSignatureMethod('grafica');
      }
    }

    setStep(1);
    setIsNewJobOpen(true);
  };

  const handleSaveQuickClient = () => {
    if (!newClientFormData.name || !newClientFormData.vatNumber || !newClientFormData.email || !currentUserProfile) {
      toast({ title: "Attenzione", description: "Compila i campi obbligatori del cliente.", variant: "destructive" });
      return;
    }

    const superadminIds = users.filter(u => u.role === 'superadmin').map(u => u.id);
    const assignedIds = Array.from(new Set([...superadminIds, currentUserProfile.id]));

    const clientId = `CLI-${Date.now()}`;
    const clientData: Client = {
      ...newClientFormData,
      id: clientId,
      assignedUserIds: assignedIds,
      createdAt: new Date().toISOString(),
      contractIds: [],
      orgChart: [],
      documents: [],
      isArchived: false,
    } as Client;

    addClient(clientData);
    setSelectedClientId(clientId);
    setIsNewClientModalOpen(false);
    setNewClientFormData({ name: "", vatNumber: "", email: "", isLegalSameAsOperating: true, assignedUserIds: [] });
    toast({ title: "Cliente Registrato", description: "Il nuovo cliente è stato creato e selezionato automaticamente." });
  };

  const handleGenerateInstallments = () => {
    if (installmentCount <= 1) {
      setInstallments([]);
      return;
    }
    const amountPerInstallment = remainingBalance / installmentCount;
    const newInst: Installment[] = [];
    const baseDate = new Date(); // Parte dalla data di stipula (oggi)
    for (let i = 0; i < installmentCount; i++) {
      newInst.push({
        date: format(addMonths(baseDate, i), 'yyyy-MM-dd'),
        amount: parseFloat(amountPerInstallment.toFixed(2)),
        paid: false
      });
    }
    setInstallments(newInst);
    toast({ title: "Piano Rateale Generato", description: "La prima rata scadrà oggi stesso." });
  };

  const handleSendOtpViaEmail = () => {
    const client = allClients.find(c => c.id === (selectedClientId || viewingContract?.clientId));
    if (!client || !client.email) {
      toast({ title: "Errore", description: "Indirizzo email mancante.", variant: "destructive" });
      return;
    }
    
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setRandomEmailOtpCode(code);
    setIsEmailOtpSent(true);
    
    const subject = "Codice Validazione Firma - Chemichal S.p.A.";
    const body = `Gentile cliente,\nil tuo codice di validazione per la firma digitale è: ${code}.\n\nCordiali saluti,\nChemichal S.p.A.`;
    window.location.href = `mailto:${client.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    toast({ title: "Email Generata" });
  };

  const handleAddService = (service: Service) => {
    const isAlreadyAdded = newContractItems.some(it => it.serviceId === service.id);
    if (isAlreadyAdded) {
      setNewContractItems(newContractItems.filter(it => it.serviceId !== service.id));
      toast({ title: "Servizio rimosso" });
      return;
    }

    const newItem: ContractLineItem = {
      serviceId: service.id,
      name: service.name,
      price: service.price,
      qty: 1,
      taxRate: service.taxRate,
      trainees: service.type === 'formazione' ? [] : undefined,
      status: 'pending'
    };
    setNewContractItems([...newContractItems, newItem]);
    toast({ title: "Servizio aggiunto" });
  };

  const handleRemoveItem = (index: number) => {
    setNewContractItems(newContractItems.filter((_, i) => i !== index));
  };

  const handleUpdateItem = (index: number, updates: Partial<ContractLineItem>) => {
    const next = [...newContractItems];
    next[index] = { ...next[index], ...updates };
    setNewContractItems(next);
  };

  const handleExtractTrainees = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || activeItemForExtraction === null) return;
    setIsExtracting(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      try {
        const { trainees } = await extractTraineeData({ imageDataUri: base64 });
        const current = [...newContractItems];
        current[activeItemForExtraction].trainees = [
          ...(current[activeItemForExtraction].trainees || []),
          ...trainees.map(t => ({ ...t, id: Math.random().toString(36).substr(2, 9) }))
        ];
        setNewContractItems(current);
        toast({ title: "Scansione Completata" });
      } catch (err) {
        toast({ title: "Errore Scansione", variant: "destructive" });
      } finally {
        setIsExtracting(false);
        setActiveItemForExtraction(null);
      }
    };
    reader.readAsDataURL(file);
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

  const handleSaveJob = () => {
    if (!selectedClientId || newContractItems.length === 0 || !currentUserProfile) return;

    let finalSignature: any = null;
    if (signatureMethod === 'grafica' && hasSignature) {
      finalSignature = { method: 'grafica', data: canvasRef.current?.toDataURL() };
    } else if (signatureMethod === 'email_otp' && enteredEmailOtpCode === randomEmailOtpCode) {
      finalSignature = { 
        method: 'email_otp', 
        otpDetails: { 
          code: randomEmailOtpCode, 
          email: allClients.find(c => c.id === selectedClientId)?.email || "N/D",
          timestamp: new Date().toISOString()
        } 
      };
    }

    const jobData: any = {
      clientId: selectedClientId,
      title: `Contratto ${allClients.find(c => c.id === selectedClientId)?.name}`,
      value: totalValue,
      originalValue: subtotal,
      adjustmentType,
      adjustmentPercentage,
      adjustmentAmount: adjustmentValue,
      discount: adjustmentType === 'discount' ? adjustmentValue : 0,
      initialPayment,
      paymentMethod,
      paymentProofName: paymentJustification,
      installments: installments.length > 0 ? installments : [],
      items: newContractItems,
      paymentStatus: initialPayment >= totalValue ? 'saldato' : installments.length > 0 ? 'pagamento_rateale' : initialPayment > 0 ? 'parziale' : 'da_incassare'
    };

    if (finalSignature) {
      jobData.signature = finalSignature;
    }

    if (editingContractId) {
      updateJob(editingContractId, jobData);
      toast({ title: "Contratto aggiornato" });
    } else {
      const newJob: Contract = {
        ...jobData,
        id: `PRT-${Date.now()}`,
        status: 'active',
        type: 'Nuova Commessa',
        startDate: format(new Date(), 'yyyy-MM-dd'),
        endDate: format(addMonths(new Date(), 12), 'yyyy-MM-dd'),
        clauses: [],
        createdBy: currentUserProfile.id,
      } as Contract;
      addJob(newJob);
      toast({ title: "Contratto salvato" });
    }

    setIsNewJobOpen(false);
    resetWizard();
  };

  const handleSendMessage = () => {
    if (!viewingContractId || !chatMessage.trim() || !currentUserProfile || !viewingContract) return;
    
    const newMessage = {
      id: Date.now().toString(),
      text: chatMessage,
      date: format(new Date(), 'dd/MM HH:mm'),
      authorId: currentUserProfile.id
    };

    const messages = [...(viewingContract.internalMessages || []), newMessage];
    updateJob(viewingContract.id, { internalMessages: messages });

    const client = allClients.find(c => c.id === viewingContract.clientId);
    const isAdmin = ['superadmin', 'ufficio'].includes(currentUserProfile.role);

    if (isAdmin) {
      if (viewingContract.createdBy && viewingContract.createdBy !== currentUserProfile.id) {
        addNotification({
          userId: viewingContract.createdBy,
          title: `Messaggio Ufficio - PRT ${viewingContract.id}`,
          message: `Risposta per il cliente ${client?.name || 'N/D'}`,
          type: 'system',
          link: `/contracts`
        });
      }
    } else {
      users.filter(u => ['superadmin', 'ufficio'].includes(u.role)).forEach(admin => {
        addNotification({
          userId: admin.id,
          title: `Messaggio da ${currentUserProfile.name}`,
          message: `Cliente ${client?.name || 'N/D'} (PRT ${viewingContract.id})`,
          type: 'system',
          link: `/contracts`
        });
      });
    }

    setChatMessage("");
    toast({ title: "Messaggio inviato" });
  };

  // Pianificazione Logic
  const openAssignmentModal = (idx: number) => {
    if (!viewingContract) return;
    const item = viewingContract.items?.[idx];
    if (!item) return;
    setAssignmentTargetIdx(idx);
    setAssignDeadline(item.plannedDeadline || viewingContract.endDate || "");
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

  const handleRemoveChecklistItem = (id: string) => {
    setAssignChecklist(prev => prev.filter(item => item.id !== id));
  };

  const handleSaveAssignment = () => {
    if (!viewingContractId || assignmentTargetIdx === null || !viewingContract) return;
    const newItems = [...(viewingContract.items || [])];
    newItems[assignmentTargetIdx] = { 
      ...newItems[assignmentTargetIdx], 
      assignedToIds: assignUsers, 
      plannedDeadline: assignDeadline, 
      assignmentNotes: assignNotes, 
      operationalChecklist: assignChecklist 
    };
    updateJob(viewingContractId, { items: newItems });
    setIsAssignmentModalOpen(false);
    toast({ title: "Pianificazione Salvata" });
  };

  const handleSaveGlobalPlanning = () => {
    if(!viewingContractId || !viewingContract) return;
    
    const updatedItems = (viewingContract.items || []).map(item => ({
      ...item,
      plannedDeadline: assignDeadline
    }));

    updateJob(viewingContractId, { 
      globalAssignedToIds: assignUsers, 
      globalChecklist: assignChecklist,
      items: updatedItems
    });
    
    setIsGlobalPlanningOpen(false);
    toast({ title: "Pianificazione Globale Salvata", description: "La scadenza è stata estesa a tutti i servizi." });
  };

  // Pagamenti Logic
  const handleRegisterPayment = () => {
    if (!viewingContractId || !newPaymentData.amount || !viewingContract) return;
    const payment: PaymentEntry = {
      id: `PAY-${Date.now()}`,
      date: newPaymentData.date || format(new Date(), 'yyyy-MM-dd'),
      amount: newPaymentData.amount,
      method: newPaymentData.method || "bonifico",
      note: newPaymentData.note
    };
    const updatedPayments = [...(viewingContract.payments || []), payment];
    const totalPaid = (viewingContract.initialPayment || 0) + updatedPayments.reduce((acc, p) => acc + p.amount, 0) + (viewingContract.installments?.reduce((acc, i) => i.paid ? acc + i.amount : acc, 0) || 0);
    
    let newStatus: PaymentStatus = 'parziale';
    if (totalPaid >= viewingContract.value) newStatus = 'saldato';
    
    updateJob(viewingContractId, { payments: updatedPayments, paymentStatus: viewingContract.installments?.length ? 'pagamento_rateale' : newStatus });
    setIsAddPaymentOpen(false);
    setNewPaymentData({ amount: 0, method: "bonifico", date: format(new Date(), 'yyyy-MM-dd'), note: "" });
    toast({ title: "Incasso Registrato" });
  };

  const handleGeneratePostInstallments = () => {
    if (!viewingContractId || !viewingContract) return;
    const alreadyPaid = (viewingContract.payments?.reduce((acc, p) => acc + p.amount, 0) || 0) + (viewingContract.initialPayment || 0);
    const residuo = Math.max(0, viewingContract.value - alreadyPaid);
    const amountPerInstallment = residuo / postInstallmentPlan.count;
    const newInst: Installment[] = [];
    const baseDate = parseISO(postInstallmentPlan.startDate);
    for (let i = 0; i < postInstallmentPlan.count; i++) {
      newInst.push({ date: format(addMonths(baseDate, i), 'yyyy-MM-dd'), amount: parseFloat(amountPerInstallment.toFixed(2)), paid: false });
    }
    updateJob(viewingContractId, { installments: newInst, paymentStatus: 'pagamento_rateale' });
    setIsCreateInstallmentsOpen(false);
    toast({ title: "Piano Rateale Generato" });
  };

  const handleToggleInstallmentPaid = (idx: number) => {
    if (!viewingContractId || !viewingContract) return;
    const currentStatus = viewingContract.installments?.[idx]?.paid;
    
    if (currentStatus) {
      const newInst = [...(viewingContract.installments || [])];
      newInst[idx] = { ...newInst[idx], paid: false, paidDate: undefined };
      updateJob(viewingContract.id, { installments: newInst });
      toast({ title: "Rata Ripristinata" });
    } else {
      setActiveInstallmentIdx(idx);
      setInstallmentPaymentDate(format(new Date(), 'yyyy-MM-dd'));
      setIsConfirmInstallmentPaidOpen(true);
    }
  };

  const handleConfirmInstallmentPayment = () => {
    if (!viewingContractId || activeInstallmentIdx === null || !viewingContract) return;
    
    const newInst = [...(viewingContract.installments || [])];
    newInst[activeInstallmentIdx] = { 
      ...newInst[activeInstallmentIdx], 
      paid: true, 
      paidDate: installmentPaymentDate 
    };
    
    updateJob(viewingContractId, { installments: newInst });
    setIsConfirmInstallmentPaidOpen(false);
    setActiveInstallmentIdx(null);
    toast({ title: "Incasso Rata Registrato" });
  };

  const handleDeleteInstallmentPlan = () => {
    if (!viewingContractId || !viewingContract) return;
    updateJob(viewingContractId, { 
      installments: [], 
      paymentStatus: (viewingContract.payments?.length || 0) > 0 ? 'parziale' : 'da_incassare' 
    });
    toast({ title: "Piano Rateale Eliminato" });
  };

  const getPaymentStatusBadge = (status?: PaymentStatus, startDate?: string) => {
    const isOverdue = startDate && status !== 'saldato' && differenceInDays(new Date(), parseISO(startDate)) > 60;
    
    if (isOverdue) {
      return <Badge variant="destructive" className="bg-red-600 uppercase text-[9px] font-black flex items-center gap-1"><AlertTriangle className="h-2.5 w-2.5" /> Insoluto (60gg+)</Badge>;
    }

    switch (status) {
      case 'saldato':
        return <Badge className="bg-green-600 uppercase text-[9px] font-black">Saldato</Badge>;
      case 'parziale':
        return <Badge variant="secondary" className="bg-amber-500 text-white uppercase text-[9px] font-black border-none">Parziale</Badge>;
      case 'pagamento_rateale':
        return <Badge variant="outline" className="text-primary border-primary uppercase text-[9px] font-black">Rateale</Badge>;
      case 'da_incassare':
      case 'non_saldato':
      default:
        return <Badge variant="outline" className="text-blue-600 border-blue-200 uppercase text-[9px] font-black bg-blue-50">Da Incassare</Badge>;
    }
  };

  const handleToggleArchive = (contractId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'archived' ? 'active' : 'archived';
    updateJob(contractId, { status: nextStatus });
    toast({ title: nextStatus === 'archived' ? "Contratto Archiviato" : "Contratto Ripristinato" });
  };

  const filteredContracts = useMemo(() => {
    if (!currentUserProfile) return [];

    const role = currentUserProfile.role;
    const myId = currentUserProfile.id;
    const managedIds = currentUserProfile.managedConsultantIds || [];

    return allJobs.filter(j => !j.id.startsWith('SCD-')).filter(contract => {
      // Visibility logic
      let isVisible = false;
      if (role === 'superadmin' || role === 'ufficio') {
        isVisible = true;
      } else if (role === 'capo area') {
        const teamIds = [myId, ...managedIds];
        isVisible = teamIds.includes(contract.createdBy || "");
      } else {
        isVisible = contract.createdBy === myId;
      }

      if (!isVisible) return false;

      const matchesSearch = contract.id.toLowerCase().includes(protocolFilter.toLowerCase());
      const client = allClients.find(c => c.id === contract.clientId);
      const matchesClient = !clientFilter || (client?.name.toLowerCase().includes(clientFilter.toLowerCase()));
      const matchesCreator = creatorFilter === "all" || contract.createdBy === creatorFilter;
      
      const progress = calculateProgress(contract.items);
      let matchesProgress = true;
      if (progressFilter === 'completed') matchesProgress = progress === 100;
      else if (progressFilter === 'in_progress') matchesProgress = progress > 0 && progress < 100;
      else if (progressFilter === 'pending') matchesProgress = progress === 0;

      const isOverdue = contract.startDate && contract.paymentStatus !== 'saldato' && differenceInDays(new Date(), parseISO(contract.startDate)) > 60;
      const effectiveStatus = isOverdue ? 'insoluto' : (contract.paymentStatus || 'da_incassare');
      const matchesPayment = paymentStatusFilter === "all" || effectiveStatus === paymentStatusFilter;

      const jobDate = parseISO(contract.startDate);
      const matchesDate = isWithinInterval(jobDate, { 
        start: startOfDay(parseISO(dateFrom)), 
        end: endOfDay(parseISO(dateTo)) 
      });

      const isArchivedTab = activeListTab === 'archived';
      const matchesStatusTab = isArchivedTab ? contract.status === 'archived' : contract.status !== 'archived';

      return matchesSearch && matchesClient && matchesCreator && matchesProgress && matchesPayment && matchesDate && matchesStatusTab;
    });
  }, [allJobs, protocolFilter, clientFilter, creatorFilter, progressFilter, paymentStatusFilter, dateFrom, dateTo, activeListTab, allClients, currentUserProfile]);

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  const availableSessionTrainees = useMemo(() => {
    const trainees: TraineeInfo[] = [];
    newContractItems.forEach(item => {
      (item.trainees || []).forEach(t => {
        if (!trainees.find(existing => existing.name === t.name)) {
          trainees.push(t);
        }
      });
    });
    return trainees;
  }, [newContractItems]);

  const handleImportSingleTrainee = (trainee: TraineeInfo) => {
    if (importTargetIdx === null) return;
    const next = [...newContractItems];
    const currentTrainees = next[importTargetIdx].trainees || [];
    
    if (!currentTrainees.some(t => t.name === trainee.name)) {
      next[importTargetIdx].trainees = [...currentTrainees, trainee];
      setNewContractItems(next);
      toast({ title: "Corsista Aggiunto", description: `${trainee.name} importato correttamente.` });
    } else {
      toast({ title: "Già presente", description: `${trainee.name} è già in lista per questo servizio.`, variant: "destructive" });
    }
  };

  const resetFilters = () => {
    setProtocolFilter("");
    setClientFilter("");
    setCreatorFilter("all");
    setProgressFilter("all");
    setPaymentStatusFilter("all");
    setDateFrom(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
    setDateTo(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tighter mb-2">Contratti Acquisiti</h1><p className="text-muted-foreground font-medium">Gestione ed archiviazione delle commesse contrattuali.</p></div>
          <Button onClick={() => { resetWizard(); setIsNewJobOpen(true); }} className="gap-2 rounded-xl shadow-lg h-11 px-6"><Plus className="h-4 w-4" /> Nuovo Contratto</Button>
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6 items-end">
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black">Protocollo</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="PRT-..." className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs" value={protocolFilter} onChange={e=>setProtocolFilter(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black">Ragione Sociale</Label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Filtra Cliente..." className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs" value={clientFilter} onChange={e=>setClientFilter(e.target.value)} />
              </div>
            </div>
            
            {(isAdminOrOffice) && (
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black">Consulente</Label>
                <Select value={creatorFilter} onValueChange={setCreatorFilter}>
                  <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti i consulenti</SelectItem>
                    {users.filter(u => u.role !== 'ufficio').map(u => (
                      <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black">Andamento</Label>
              <Select value={progressFilter} onValueChange={setProgressFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutti gli stati</SelectItem>
                  <SelectItem value="pending">In Attesa (0%)</SelectItem>
                  <SelectItem value="in_progress">In Corso (1-99%)</SelectItem>
                  <SelectItem value="completed">Completati (100%)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black">Stato Pagamento</Label>
              <Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutti</SelectItem>
                  <SelectItem value="saldato">Saldato</SelectItem>
                  <SelectItem value="parziale">Parziale</SelectItem>
                  <SelectItem value="da_incassare">Da Incassare</SelectItem>
                  <SelectItem value="pagamento_rateale">Rateale</SelectItem>
                  <SelectItem value="insoluto">Insoluto (+60gg)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black">Periodo Dal</Label>
              <Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black">Periodo Al</Label>
              <Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs" />
            </div>

            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={resetFilters} className="text-[10px] font-black uppercase gap-2 h-10 px-4">
                <X className="h-3 w-3" /> Reset
              </Button>
            </div>
          </div>
        </Card>

        <Tabs value={activeListTab} onValueChange={(v: any) => setActiveListTab(v)} className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Briefcase className="h-4 w-4" /> In Corso ({allJobs.filter(j => !j.id.startsWith('SCD-') && j.status !== 'archived').length})
            </TabsTrigger>
            <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Archive className="h-4 w-4" /> Archivio ({allJobs.filter(j => !j.id.startsWith('SCD-') && j.status === 'archived').length})
            </TabsTrigger>
          </TabsList>

          <Card className="shadow-sm border-none bg-white overflow-hidden">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/50 h-12">
                    <TableHead className="font-bold uppercase text-[10px] pl-6">Data Inizio</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Protocollo</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Cliente</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Andamento</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Stato Pagamento</TableHead>
                    <TableHead className="text-right font-bold uppercase text-[10px]">Valore</TableHead>
                    <TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredContracts.map((contract) => {
                    const progress = calculateProgress(contract.items);
                    const canArchive = progress === 100 && isAdminOrOffice;
                    return (
                      <TableRow key={contract.id} className="hover:bg-slate-50/50 transition-colors group">
                        <TableCell className="text-xs font-medium text-slate-500 pl-6">{contract.startDate}</TableCell>
                        <TableCell className="font-mono text-xs font-black text-primary uppercase">{contract.id}</TableCell>
                        <TableCell className="font-bold text-sm text-slate-700">{allClients.find(c => c.id === contract.clientId)?.name || 'N/D'}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3 w-full max-w-[120px]">
                            <Progress value={progress} className="h-1.5" />
                            <span className="text-[10px] font-black text-slate-500">{progress}%</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {getPaymentStatusBadge(contract.paymentStatus, contract.startDate)}
                        </TableCell>
                        <TableCell className="text-right font-black text-primary">€{contract.value.toLocaleString('it-IT')}</TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(contract.id)}><Eye className="h-4 w-4" /></Button>
                            
                            {isSuperadmin && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => handleEditContract(contract)}><Edit2 className="h-4 w-4" /></Button>
                            )}

                            {canArchive && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400" onClick={() => handleToggleArchive(contract.id, contract.status)}>
                                {contract.status === 'archived' ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                              </Button>
                            )}

                            {isSuperadmin && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4" /></Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                  <AlertDialogHeader>
                                    <div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div>
                                    <AlertDialogTitle className="text-2xl font-black">Elimina Lavorazione</AlertDialogTitle>
                                    <AlertDialogDescription className="text-sm font-medium text-slate-600 leading-relaxed">
                                      Sei sicuro di voler eliminare definitivamente il protocollo <strong className="text-slate-900">{contract.id}</strong>? <br />
                                      Tutti i dati, i pagamenti e le assegnazioni collegate verranno rimossi dal sistema.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2">
                                    <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => deleteJob(contract.id)} className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8">Elimina</AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {filteredContracts.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="h-48 text-center text-muted-foreground italic">Nessun contratto trovato per i criteri selezionati.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Tabs>

        {/* Wizard Nuovo Contratto / Modifica */}
        <Dialog open={isNewJobOpen} onOpenChange={(open) => { setIsNewJobOpen(open); if(!open) resetWizard(); }}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4"><div className="p-4 bg-primary text-white rounded-2xl shadow-lg"><PlusCircle className="h-8 w-8" /></div><div><DialogTitle className="text-3xl font-black">{editingContractId ? "Modifica Commessa" : "Nuova Commessa"}</DialogTitle><DialogDescription className="font-bold text-[10px] uppercase text-primary">Step {step} di 5</DialogDescription></div></div>
                <div className="flex gap-1.5">{[1,2,3,4,5].map(s => (<div key={s} className={cn("h-2 w-10 rounded-full transition-all duration-500", s <= step ? "bg-primary" : "bg-slate-200")} />))}</div>
              </div>
            </DialogHeader>

            <div className="flex-1 p-10 overflow-y-auto bg-slate-50/30">
              {step === 1 && (
                <div className="space-y-8">
                  <div className="flex items-center gap-4">
                    <div className="relative flex-1">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                      <Input placeholder="Cerca cliente..." className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" value={clientSearch} onChange={e => setClientSearch(e.target.value)} />
                    </div>
                    <Button 
                      onClick={() => setIsNewClientModalOpen(true)} 
                      className="h-14 px-8 rounded-2xl shadow-xl gap-2 font-black"
                    >
                      <UserPlus className="h-5 w-5" /> Nuovo Cliente
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {allClients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (
                      <div key={c.id} className={cn("p-6 rounded-3xl border-2 transition-all flex items-center justify-between bg-white cursor-pointer", selectedClientId === c.id ? "border-primary shadow-xl" : "border-transparent shadow-sm")} onClick={() => setSelectedClientId(c.id)}>
                        <div className="flex items-center gap-4">
                          <Building2 className="h-6 w-6 text-slate-400" />
                          <div>
                            <p className="font-black text-sm">{c.name}</p>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">{c.address}, {c.city}</p>
                          </div>
                        </div>
                        {selectedClientId === c.id && <Check className="h-5 w-5 text-primary" />}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-8 h-full flex flex-col">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-8 flex-1 min-h-0">
                    <div className="space-y-3 overflow-y-auto pr-2">
                      <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Aree Tematiche</Label>
                      <button onClick={() => { setActiveCategory(null); setActiveSubcategory(null); }} className={cn("w-full p-4 rounded-2xl text-left font-black text-xs uppercase transition-all flex items-center justify-between", !activeCategory ? "bg-primary text-white shadow-lg" : "bg-white text-slate-600 hover:bg-slate-50 border")}>Tutte le prestazioni{!activeCategory && <ChevronRight className="h-4 w-4" />}</button>
                      {catalogCategories.map(cat => (
                        <button key={cat.id} onClick={() => { setActiveCategory(cat.name); setActiveSubcategory(null); }} className={cn("w-full p-4 rounded-2xl text-left font-black text-xs uppercase transition-all flex items-center justify-between", activeCategory === cat.name ? "bg-primary text-white shadow-lg" : "bg-white text-slate-600 hover:bg-slate-50 border")}>{cat.name}{activeCategory === cat.name && <ChevronRight className="h-4 w-4" />}</button>
                      ))}
                    </div>
                    <div className="md:col-span-3 flex flex-col space-y-6 min-h-0">
                      {activeCategory && catalogCategories.find(c => c.name === activeCategory)?.subcategories.length ? (
                        <div className="flex flex-wrap gap-2 pb-2">
                          <Button variant="outline" size="sm" onClick={() => setActiveSubcategory(null)} className={cn("rounded-full text-[10px] font-black uppercase px-4", !activeSubcategory ? "bg-primary text-white" : "")}>Tutte le Sottocategorie</Button>
                          {catalogCategories.find(c => c.name === activeCategory)?.subcategories.map((sub, idx) => (<Button key={idx} variant="outline" size="sm" onClick={() => setActiveSubcategory(sub)} className={cn("rounded-full text-[10px] font-black uppercase px-4", activeSubcategory === sub ? "bg-primary text-white" : "")}>{sub}</Button>))}
                        </div>
                      ) : null}
                      <ScrollArea className="flex-1">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pb-4">
                          {catalogServices.filter(s => {
                            const matchesCat = !activeCategory || s.category === activeCategory;
                            const matchesSub = !activeSubcategory || s.subcategory === activeSubcategory;
                            return matchesCat && matchesSub;
                          }).map(s => (
                            <div key={s.id} onClick={() => handleAddService(s)} className={cn("p-5 bg-white rounded-[2rem] border-2 transition-all cursor-pointer flex items-center justify-between group hover:shadow-xl hover:scale-[1.02]", newContractItems.some(it=>it.serviceId===s.id) ? "border-primary bg-primary/5" : "border-transparent shadow-sm")}>
                              <div className="flex items-center gap-4">
                                <div className={cn("p-3 rounded-2xl shadow-sm transition-colors", newContractItems.some(it=>it.serviceId===s.id) ? "bg-primary text-white" : "bg-slate-50 text-slate-400 group-hover:bg-primary/10 group-hover:text-primary")}>{s.type === 'formazione' ? <GraduationCap className="h-6 w-6" /> : <ShieldCheck className="h-6 w-6" />}</div>
                                <div className="space-y-0.5"><p className="font-black text-sm text-slate-800 leading-tight">{s.name}</p><div className="flex items-center gap-2"><span className="text-xs font-black text-primary">€{s.price.toLocaleString('it-IT')}</span>{s.subcategory && <span className="text-[8px] font-black uppercase text-slate-400">• {s.subcategory}</span>}</div></div>
                              </div>
                              {newContractItems.some(it=>it.serviceId===s.id) ? (<div className="bg-primary text-white p-1.5 rounded-full shadow-lg"><Check className="h-4 w-4" /></div>) : (<PlusCircle className="h-6 w-6 text-slate-200 group-hover:text-primary/40 transition-colors" />)}
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-8">
                  {newContractItems.map((item, idx) => (
                    <Card key={idx} className="overflow-hidden border-none shadow-xl bg-white rounded-[2.5rem] p-8">
                      <div className="flex items-center justify-between mb-8">
                        <div className="flex items-center gap-4"><div className="p-4 bg-primary text-white rounded-2xl">{item.trainees ? <GraduationCap className="h-7 w-7" /> : <ShieldCheck className="h-7 w-7" />}</div><h4 className="text-xl font-black">{item.name}</h4></div>
                        <Button variant="ghost" size="icon" className="text-destructive h-10 w-10" onClick={() => handleRemoveItem(idx)}><Trash2 className="h-5 w-5" /></Button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Prezzo (€)</Label><Input type="number" value={item.price} onChange={e => handleUpdateItem(idx, { price: parseFloat(e.target.value) })} className="h-12 bg-slate-50 border-none rounded-xl font-black" /></div>
                        <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Quantità</Label><Input type="number" value={item.qty} onChange={e => handleUpdateItem(idx, { qty: parseInt(e.target.value) })} className="h-12 bg-slate-50 border-none rounded-xl font-black" /></div>
                        <div className="text-right flex flex-col justify-end"><p className="text-3xl font-black text-primary">€{(item.price * item.qty).toLocaleString('it-IT')}</p></div>
                      </div>
                      {item.trainees && (
                        <div className="mt-10 pt-8 border-t-2 border-dashed border-slate-100">
                          <div className="flex items-center justify-between mb-6">
                            <Label className="text-sm font-black uppercase text-slate-800">Partecipanti ({item.trainees.length})</Label>
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm" onClick={() => { setActiveItemForExtraction(idx); fileInputRef.current?.click(); }} disabled={isExtracting} className="rounded-xl font-bold"><Scan className="h-4 w-4 mr-2" /> AI Scan</Button>
                              <Button variant="outline" size="sm" onClick={() => {
                                setImportTargetIdx(idx);
                                setIsImportTraineesModalOpen(true);
                              }} className="rounded-xl font-bold border-primary/20 text-primary"><RefreshCw className="h-4 w-4 mr-2" /> Importa</Button>
                              <Button size="sm" onClick={() => { const next = [...newContractItems]; next[idx].trainees = [...(next[idx].trainees || []), { name: "", birthPlace: "", birthDate: "", jobRole: "", email: "", phone: "" }]; setNewContractItems(next); }} className="rounded-xl font-bold"><Plus className="h-4 w-4 mr-2" /> Aggiungi</Button>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {item.trainees.map((t, tIdx) => (
                              <div key={tIdx} className="p-5 bg-slate-50/50 rounded-3xl border relative group">
                                <div className="space-y-4">
                                  <Input placeholder="Nome e Cognome..." value={t.name} onChange={e => { const next = [...newContractItems]; const trs = [...(next[idx].trainees || [])]; trs[tIdx].name = e.target.value; next[idx].trainees = trs; setNewContractItems(next); }} className="h-10 text-xs font-black uppercase border-none bg-white shadow-sm" />
                                  <div className="grid grid-cols-2 gap-3">
                                    <Input placeholder="Luogo nascita..." value={t.birthPlace} onChange={e => { const next = [...newContractItems]; const trs = [...(next[idx].trainees || [])]; trs[tIdx].birthPlace = e.target.value; next[idx].trainees = trs; setNewContractItems(next); }} className="h-9 text-[10px] border-none bg-white" />
                                    <Input type="date" value={t.birthDate} onChange={e => { const next = [...newContractItems]; const trs = [...(next[idx].trainees || [])]; trs[tIdx].birthDate = e.target.value; next[idx].trainees = trs; setNewContractItems(next); }} className="h-9 text-[10px] border-none bg-white" />
                                  </div>
                                  <Input placeholder="Mansione..." value={t.jobRole} onChange={e => { const next = [...newContractItems]; const trs = [...(next[idx].trainees || [])]; trs[tIdx].jobRole = e.target.value; next[idx].trainees = trs; setNewContractItems(next); }} className="h-9 text-[10px] border-none bg-white" />
                                  <div className="grid grid-cols-2 gap-3">
                                    <Input placeholder="Email..." value={t.email} onChange={e => { const next = [...newContractItems]; const trs = [...(next[idx].trainees || [])]; trs[tIdx].email = e.target.value; next[idx].trainees = trs; setNewContractItems(next); }} className="h-9 text-[10px] border-none bg-white" />
                                    <Input placeholder="Telefono..." value={t.phone} onChange={e => { const next = [...newContractItems]; const trs = [...(next[idx].trainees || [])]; trs[tIdx].phone = e.target.value; next[idx].trainees = trs; setNewContractItems(next); }} className="h-9 text-[10px] border-none bg-white" />
                                  </div>
                                </div>
                                <Button variant="ghost" size="icon" className="absolute -top-2 -right-2 h-7 w-7 bg-red-100 text-red-600 rounded-full opacity-0 group-hover:opacity-100" onClick={() => { const next = [...newContractItems]; next[idx].trainees = next[idx].trainees?.filter((_, i) => i !== tIdx); setNewContractItems(next); }}><X className="h-3.5 w-3.5" /></Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              )}

              {step === 4 && (
                <div className="max-w-5xl mx-auto space-y-10">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <Card className="rounded-[2.5rem] bg-white p-8 space-y-8">
                      <div className="space-y-4">
                        <Label className="text-[10px] font-black uppercase text-slate-400">Regolazione Imponibile</Label>
                        <div className="grid grid-cols-2 gap-4">
                          <div className={cn("p-4 rounded-2xl border-2 flex items-center gap-3 cursor-pointer", adjustmentType === 'discount' ? "border-primary bg-primary/5" : "")} onClick={() => setAdjustmentType('discount')}><Percent className="h-4 w-4" /> <span className="font-black text-xs uppercase">Sconto</span></div>
                          <div className={cn("p-4 rounded-2xl border-2 flex items-center gap-3 cursor-pointer", adjustmentType === 'surcharge' ? "border-primary bg-primary/5" : "")} onClick={() => setAdjustmentType('surcharge')}><TrendingUp className="h-4 w-4" /> <span className="font-black text-xs uppercase">Incremento</span></div>
                        </div>
                        <Input type="number" value={adjustmentPercentage} onChange={e => setAdjustmentPercentage(parseFloat(e.target.value) || 0)} className="h-12 text-lg font-black bg-slate-50 border-none rounded-xl" placeholder="Percentuale %" />
                      </div>
                      <div className="space-y-4">
                        <Label className="text-[10px] font-black uppercase text-slate-400">Pagamento e Acconto</Label>
                        <div className="grid grid-cols-2 gap-2">
                          {['bonifico', 'contanti', 'assegno', 'carta'].map(m => (
                            <div key={m} className={cn("p-3 rounded-xl border-2 flex items-center gap-2 cursor-pointer transition-all", paymentMethod === m ? "border-primary bg-primary/5" : "border-slate-100")} onClick={() => setPaymentMethod(m as any)}><span className="text-[10px] font-black uppercase">{m}</span></div>
                          ))}
                        </div>
                        <div className="grid grid-cols-2 gap-4 pt-4">
                          <Input type="number" value={initialPayment} onChange={e => setInitialPayment(parseFloat(e.target.value) || 0)} className="h-10 font-black bg-slate-50 border-none" placeholder="Versato (€)" />
                          <Input placeholder="Giustificativo..." value={paymentJustification} onChange={e => setPaymentJustification(e.target.value)} className="h-10 bg-slate-50 border-none text-[10px]" />
                        </div>
                      </div>
                    </Card>
                    <Card className="rounded-[2.5rem] bg-slate-900 text-white p-8 space-y-8 flex flex-col">
                      <div className="space-y-6">
                        <div className="flex justify-between items-center text-slate-400 uppercase text-[10px] font-black border-b border-white/10 pb-4">
                          <span>Totale Imponibile Lordo</span>
                          <span className="text-white">€{subtotal.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div className="flex justify-between items-center text-slate-400 uppercase text-[10px] font-black border-b border-white/10 pb-4">
                          <span>{adjustmentType === 'discount' ? 'Sconto' : 'Maggiorazione'} {adjustmentPercentage}%</span>
                          <span className={cn(adjustmentType === 'discount' ? "text-red-400" : "text-green-400")}>
                            {adjustmentType === 'discount' ? '-' : '+'} €{adjustmentValue.toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-slate-400 uppercase text-[10px] font-black border-b border-white/10 pb-4">
                          <span>IVA (22% su €{totalNet.toLocaleString('it-IT')})</span>
                          <span className="text-white">€{totalVat.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div className="flex justify-between items-center bg-white/5 p-6 rounded-[2rem] border border-white/10 mt-4">
                          <span className="uppercase text-[10px] font-black text-primary">Totale Contratto</span>
                          <span className="text-4xl font-black">€{totalValue.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                        </div>
                      </div>
                      
                      <div className="mt-auto space-y-6 pt-8 border-t border-white/10">
                        <div className="flex justify-between items-center">
                          <div className="flex flex-col"><span className="text-[10px] font-black uppercase text-slate-400">Residuo da versare</span><span className="text-2xl font-black text-primary">€{remainingBalance.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>
                          {remainingBalance > 0 && (
                            <div className="flex items-center gap-2">
                              <Input type="number" min={1} value={installmentCount} onChange={e => setInstallmentCount(parseInt(e.target.value) || 1)} className="w-16 h-10 bg-white/10 border-none text-center font-black" />
                              <Button variant="outline" size="sm" onClick={handleGenerateInstallments} className="h-10 bg-white text-slate-900 border-none font-black text-[10px] uppercase">Genera Rate</Button>
                            </div>
                          )}
                        </div>

                        {installments.length > 0 && (
                          <div className="space-y-3 animate-in fade-in slide-in-from-bottom-2">
                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2">
                              <Calculator className="h-3 w-3" /> Prospetto Piano Rateale
                            </p>
                            <div className="grid gap-2 max-h-[150px] overflow-y-auto pr-2 custom-scrollbar">
                              {installments.map((inst, i) => (
                                <div key={i} className="flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/5">
                                  <span className="text-[9px] font-black uppercase text-slate-400">Rata #{i+1} - {format(parseISO(inst.date), 'dd/MM/yyyy')}</span>
                                  <span className="text-xs font-black text-primary">€{inst.amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </Card>
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="max-w-2xl mx-auto space-y-10">
                  <div className="text-center space-y-4"><div className="inline-flex p-4 bg-green-100 text-green-600 rounded-3xl"><CheckCircle2 className="h-12 w-12" /></div><h3 className="text-3xl font-black tracking-tighter">Finalizzazione Proposta</h3></div>
                  <div className="bg-white p-10 rounded-[3rem] shadow-2xl border-none space-y-8">
                    <Tabs value={signatureMethod} onValueChange={(v: any) => setSignatureMethod(v)}>
                      <TabsList className="bg-slate-100 p-1 rounded-xl h-10 w-full mb-8"><TabsTrigger value="grafica" className="flex-1 text-[10px] font-black uppercase">Firma Grafica</TabsTrigger><TabsTrigger value="email_otp" className="flex-1 text-[10px] font-black uppercase">Email OTP</TabsTrigger></TabsList>
                      <TabsContent value="grafica" className="space-y-6 flex flex-col items-center">
                        <div className="relative bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem] w-full h-[250px] overflow-hidden"><canvas ref={canvasRef} width={600} height={250} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={()=>setIsDrawing(false)} onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={()=>setIsDrawing(false)} className="w-full cursor-crosshair touch-none" /></div>
                        <Button variant="ghost" size="sm" className="text-destructive font-black uppercase text-[10px]" onClick={()=>{const ctx=canvasRef.current?.getContext('2d');ctx?.clearRect(0,0,600,250);setHasSignature(false);}}><Trash2 className="h-3 w-3 mr-2" /> Cancella</Button>
                      </TabsContent>
                      <TabsContent value="email_otp" className="space-y-8">
                        <div className="p-6 bg-slate-50 border rounded-3xl text-center space-y-4"><Mail className="h-8 w-8 mx-auto text-primary" /><p className="text-xs font-bold">Invia un codice di validazione alla mail del cliente.</p></div>
                        {!isEmailOtpSent ? (
                          <Button className="w-full h-14 bg-primary text-white font-black rounded-2xl" onClick={handleSendOtpViaEmail}><Send className="h-5 w-5 mr-3" /> Invia Codice</Button>
                        ) : (
                          <div className="space-y-4"><Input placeholder="Inserisci codice..." className="h-16 text-center text-3xl font-black rounded-2xl border-none bg-slate-50" value={enteredEmailOtpCode} onChange={e=>setEnteredEmailOtpCode(e.target.value)} maxLength={6} />{enteredEmailOtpCode === randomEmailOtpCode && <div className="text-green-600 font-bold text-center">Codice Validato</div>}</div>
                        )}
                      </TabsContent>
                    </Tabs>
                  </div>
                </div>
              )}
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => step > 1 ? setStep(step - 1) : setIsNewJobOpen(false)}>{step === 1 ? "Annulla" : "Indietro"}</Button>
              {step < 5 ? (
                <Button className="font-black px-10 rounded-2xl h-12 shadow-lg gap-2" onClick={() => { if(step === 1 && !selectedClientId) return; if(step === 2 && newContractItems.length === 0) return; setStep(step + 1); }}>Prosegui <ChevronRight className="h-4 w-4" /></Button>
              ) : (
                <Button onClick={handleSaveJob} disabled={(signatureMethod === 'grafica' && !hasSignature) || (signatureMethod === 'email_otp' && enteredEmailOtpCode !== randomEmailOtpCode)} className="bg-primary text-white font-black px-12 rounded-2xl shadow-xl h-14">Finalizza e Salva <Send className="h-5 w-5 ml-2" /></Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Creazione Rapida Cliente */}
        <Dialog open={isNewClientModalOpen} onOpenChange={setIsNewClientModalOpen}>
          <DialogContent className="sm:max-w-[800px] h-[80vh] flex flex-col p-0">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary text-white rounded-xl">
                  <UserPlus className="h-6 w-6" />
                </div>
                <div>
                  <DialogTitle className="text-xl font-black">Nuova Anagrafica Rapida</DialogTitle>
                  <DialogDescription className="text-[10px] font-bold uppercase text-muted-foreground">Inserisci il cliente e associalo al tuo team</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-6">
              <ClientForm formData={newClientFormData} setFormData={setNewClientFormData} />
            </div>
            <DialogFooter className="p-6 border-t bg-slate-50/50">
              <Button variant="ghost" onClick={() => setIsNewClientModalOpen(false)}>Annulla</Button>
              <Button onClick={handleSaveQuickClient} className="font-black px-8">Registra e Seleziona</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Importazione Corsisti Sessione */}
        <Dialog open={isImportTraineesModalOpen} onOpenChange={setIsImportTraineesModalOpen}>
          <DialogContent className="sm:max-w-[600px] h-[70vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary text-white rounded-xl shadow-sm">
                  <GraduationCap className="h-6 w-6" />
                </div>
                <div>
                  <DialogTitle className="text-xl font-black">Importa Partecipanti</DialogTitle>
                  <DialogDescription className="text-[10px] font-bold uppercase text-muted-foreground">Nominativi già presenti negli altri servizi di questa commessa</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden">
              <ScrollArea className="h-full p-6">
                <div className="space-y-4">
                  {availableSessionTrainees.length > 0 ? (
                    availableSessionTrainees.map((trainee, idx) => (
                      <div 
                        key={idx} 
                        className="p-4 bg-white border rounded-2xl flex items-center justify-between hover:ring-2 ring-primary/20 cursor-pointer transition-all shadow-sm"
                        onClick={() => handleImportSingleTrainee(trainee)}
                      >
                        <div className="flex items-center gap-4">
                          <div className="p-2 bg-slate-50 rounded-xl text-primary border shadow-sm">
                            <UserIcon className="h-5 w-5" />
                          </div>
                          <div className="flex flex-col">
                            <span className="font-bold text-sm text-slate-700 uppercase">{trainee.name}</span>
                            <span className="text-[9px] font-black text-muted-foreground uppercase">{trainee.birthDate} - {trainee.birthPlace}</span>
                          </div>
                        </div>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-primary">
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    ))
                  ) : (
                    <div className="flex flex-col items-center justify-center py-16 text-muted-foreground italic">
                      <Info className="h-10 w-10 opacity-10 mb-2" />
                      <p className="text-sm">Nessun corsista inserito negli altri servizi.</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-4 border-t bg-slate-50/50">
              <Button variant="ghost" className="rounded-xl font-bold" onClick={() => setIsImportTraineesModalOpen(false)}>Chiudi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Preview Contratto (Detail Modal) */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black">Protocollo {viewingContract?.id}</DialogTitle>
                    <DialogDescription className="font-bold text-xs uppercase text-primary tracking-wide">{allClients.find(c => c.id === viewingContract?.clientId)?.name}</DialogDescription>
                  </div>
                </div>
                <Button variant="outline" size="sm" className="gap-2 font-black text-[10px] uppercase rounded-xl h-10 px-5 shadow-sm bg-white" onClick={() => viewingContract && downloadPdf('contract-preview-container', `Contratto_${viewingContract.id}.pdf`)} disabled={isExporting}>
                  {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Scarica PDF
                </Button>
              </div>
            </DialogHeader>
            {viewingContract && (
              <Tabs defaultValue="anteprima" className="flex-1 flex flex-col overflow-hidden">
                <div className="px-8 bg-white border-b shadow-sm relative z-10">
                  <TabsList className="bg-transparent h-14 p-0 gap-8">
                    <TabsTrigger value="anteprima" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><Eye className="h-4 w-4" /> Documento</TabsTrigger>
                    {viewingContract.items?.some(item => (item.trainees?.length || 0) > 0) && (
                      <TabsTrigger value="formazione" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><GraduationCap className="h-4 w-4" /> Corsisti</TabsTrigger>
                    )}
                    <TabsTrigger value="lavorazioni" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><ClipboardList className="h-4 w-4" /> Pianificazione</TabsTrigger>
                    <TabsTrigger value="pagamenti" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><Wallet className="h-4 w-4" /> Pagamenti</TabsTrigger>
                    <TabsTrigger value="chat" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><MessageSquare className="h-4 w-4" /> Chat</TabsTrigger>
                  </TabsList>
                </div>
                <div className="flex-1 overflow-hidden bg-slate-100/50">
                  <TabsContent value="anteprima" className="h-full m-0 p-8 overflow-y-auto">
                    <div id="contract-preview-container" className="max-w-4xl mx-auto py-10 bg-white p-12 min-h-[1100px] border shadow-xl relative rounded-lg">
                      <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
                      <div className="flex justify-between border-b-2 pb-10 mb-12">
                        <div>{logo && <img src={logo.imageUrl} alt="Logo" width="140" className="mb-4" />}<h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2><p className="text-[10px] leading-relaxed text-slate-500 font-bold max-w-[250px]">Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />P.IVA 01787260767 - Numero Verde 800980404</p></div>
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
                          <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Riferimenti</h3>
                          <p className="text-sm font-black text-slate-800">{users.find(u => u.id === viewingContract.createdBy)?.name}</p>
                        </div>
                      </div>

                      <div className="border rounded-xl overflow-hidden mb-12">
                        <Table>
                          <TableHeader className="bg-slate-50">
                            <TableRow>
                              <TableHead className="text-[10px] font-black uppercase py-4 pl-6">Servizio / Descrizione</TableHead>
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
                                    <span className="block mb-1">{item.name}</span>
                                    <div className="flex flex-wrap gap-1 mb-2">
                                      {sDetail?.category && <Badge variant="outline" className="text-[7px] h-3 px-1.5 border-primary/20 text-primary font-black uppercase bg-primary/5">{sDetail.category}</Badge>}
                                      {sDetail?.subcategory && <Badge variant="outline" className="text-[7px] h-3 px-1.5 border-slate-200 text-slate-400 font-black uppercase">{sDetail.subcategory}</Badge>}
                                    </div>
                                    {sDetail?.description && <p className="text-[9px] font-medium text-slate-400 leading-relaxed max-w-md">{sDetail.description}</p>}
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

                      <div className="grid grid-cols-2 gap-8 mb-12">
                        <div className="space-y-6">
                          <div className="p-6 bg-blue-50/50 border-2 border-dashed border-blue-100 rounded-2xl">
                            <p className="text-[10px] font-black uppercase text-blue-600 mb-2 flex items-center gap-2">
                              <CreditCard className="h-3 w-3" /> Metodo di Pagamento
                            </p>
                            <p className="text-sm font-black text-slate-800 uppercase">{viewingContract.paymentMethod || 'Bonifico Bancario'}</p>
                            {viewingContract.paymentMethod === 'bonifico' && <p className="text-[10px] font-mono text-primary font-bold mt-1">IBAN: IT26T0542441990000000155732</p>}
                          </div>

                          {viewingContract.installments && viewingContract.installments.length > 0 && (
                            <div className="space-y-3">
                              <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2">
                                <Calculator className="h-3 w-3" /> Prospetto Piano Rateale
                              </p>
                              <div className="border rounded-xl overflow-hidden bg-slate-50/30">
                                <Table>
                                  <TableBody>
                                    {viewingContract.installments.map((inst, i) => (
                                      <TableRow key={i} className="border-b border-slate-100 last:border-0 h-10">
                                        <TableCell className="text-[9px] font-black text-slate-500 uppercase pl-4">RATA #{i+1}</TableCell>
                                        <TableCell className="text-[9px] font-bold text-slate-700">{format(parseISO(inst.date), 'dd/MM/yyyy')}</TableCell>
                                        <TableCell className="text-[9px] font-black text-right pr-4 text-primary">€{inst.amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="space-y-3 bg-slate-50 p-8 rounded-3xl border-2 border-dashed h-fit self-end">
                          <div className="flex justify-between items-center text-xs font-bold text-slate-500"><span className="uppercase tracking-widest">Imponibile Lordo</span><span>€{contractFinancials.subtotal.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>
                          <div className="flex justify-between items-center text-xs font-bold text-slate-500"><span className="uppercase tracking-widest">IVA 22%</span><span>€{contractFinancials.tax.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>
                          {viewingContract.discount > 0 && <div className="flex justify-between items-center text-xs font-black text-red-600"><span className="uppercase tracking-widest">Sconto {viewingContract.adjustmentPercentage}%</span><span>- €{viewingContract.discount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>}
                          <Separator className="my-4 bg-slate-200" />
                          <div className="flex justify-between items-center"><span className="text-lg font-black uppercase tracking-tighter text-slate-900">Totale Contratto</span><span className="text-3xl font-black text-primary tracking-tighter">€{contractFinancials.total.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>
                        </div>
                      </div>

                      <div className="mt-16 pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200">
                        <div className="flex-1">
                          <p className="text-[9px] font-black uppercase text-slate-400 mb-12">Firma del Committente</p>
                          {viewingContract.signature?.data ? (
                            <img src={viewingContract.signature.data} alt="Firma" className="h-16 object-contain" />
                          ) : viewingContract.signature?.method === 'email_otp' ? (
                            <div className="text-[10px] font-black text-green-600 italic p-4 bg-green-50 rounded-2xl border border-green-100 space-y-1">
                              <p className="flex items-center gap-2"><Mail className="h-4 w-4" /> Validato tramite OTP Email</p>
                              <p className="text-slate-500 font-bold opacity-70">Transazione: {format(parseISO(viewingContract.signature.otpDetails!.timestamp), 'dd/MM/yyyy HH:mm')}</p>
                            </div>
                          ) : (
                            <div className="h-16 border border-dashed rounded-xl" />
                          )}
                        </div>
                        <div className="flex-1 text-right">
                          <p className="text-[9px] font-black uppercase text-slate-400 mb-12">L'Incaricato Chemichal S.p.A.</p>
                          <p className="text-sm font-black text-slate-800 uppercase tracking-tight">{users.find(u => u.id === viewingContract.createdBy)?.name}</p>
                        </div>
                      </div>
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="formazione" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-5xl mx-auto space-y-8">
                      {viewingContract.items?.filter(it => (it.trainees?.length || 0) > 0).map((item, sIdx) => (
                        <div key={sIdx} className="space-y-4">
                          <h4 className="font-black text-primary uppercase text-sm border-b pb-2">{item.name}</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {item.trainees?.map((t, tIdx) => (
                              <Card key={tIdx} className="p-4 bg-white"><p className="font-black text-sm uppercase">{t.name}</p><p className="text-[10px] text-muted-foreground mt-1">{t.jobRole || 'Dipendente'}</p><p className="text-[10px] text-slate-400 mt-1">{t.birthDate} - {t.birthPlace}</p></Card>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </TabsContent>

                  <TabsContent value="lavorazioni" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-5xl mx-auto space-y-8">
                      <div className="flex items-center justify-between">
                        <div><h3 className="text-xl font-black tracking-tight text-slate-800 uppercase">Pianificazione Operativa</h3><p className="text-xs text-muted-foreground">Assegna i servizi al personale dell'ufficio.</p></div>
                        {isAdminOrOffice && (
                          <Button variant="outline" className="bg-primary/5 text-primary border-primary/20 px-4 h-10 rounded-xl font-bold gap-2" onClick={() => {
                            setAssignDeadline(calculateWorkingDaysDeadline(15));
                            setAssignNotes("");
                            setAssignUsers(viewingContract.globalAssignedToIds || []);
                            setAssignChecklist(viewingContract.globalChecklist || []);
                            setIsGlobalPlanningOpen(true);
                          }}><LayoutGrid className="h-4 w-4" /> Pianificazione Globale</Button>
                        )}
                      </div>
                      <div className="grid gap-4">
                        {viewingContract.items?.map((item, idx) => (
                          <Card key={idx} className="overflow-hidden border-none shadow-sm p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div className="flex items-center gap-4">
                              <div className="p-3 rounded-2xl bg-slate-100 text-slate-500">{item.trainees?.length ? <GraduationCap className="h-6 w-6" /> : <ClipboardList className="h-6 w-6" />}</div>
                              <div className="space-y-1">
                                <p className="font-black text-slate-800">{item.name}</p>
                                <div className="flex items-center gap-3">
                                  <Badge variant="outline" className="text-[9px] font-black uppercase">{item.status || 'pending'}</Badge>
                                  {item.plannedDeadline && <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1"><Clock className="h-3 w-3" /> Scadenza: {format(parseISO(item.plannedDeadline), 'dd/MM/yyyy')}</span>}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="flex -space-x-2">
                                {(item.assignedToIds || []).map(uid => (<div key={uid} className="h-8 w-8 rounded-full border-2 border-white bg-primary text-white text-[10px] font-black flex items-center justify-center shadow-sm" title={users.find(u=>u.id===uid)?.name}>{users.find(u=>u.id===uid)?.name?.[0].toUpperCase()}</div>))}
                                {!(item.assignedToIds?.length) && <div className="h-8 w-8 rounded-full border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400 text-[10px] font-black flex items-center justify-center">?</div>}
                              </div>
                              {isAdminOrOffice && <Button variant="outline" size="sm" className="font-black text-[10px] uppercase rounded-xl h-9 px-4" onClick={() => openAssignmentModal(idx)}><UserCog className="h-3.5 w-3.5 mr-1.5" /> Assegna</Button>}
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="pagamenti" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-5xl mx-auto space-y-10">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <Card className="p-6 bg-white shadow-sm border-none"><p className="text-[10px] font-black uppercase text-slate-500 mb-2">Valore Contratto</p><p className="text-3xl font-black">€{contractFinancials.total.toLocaleString('it-IT')}</p></Card>
                        <Card className="p-6 bg-white shadow-sm border-none"><p className="text-[10px] font-black uppercase text-green-600 mb-2">Incassato</p><p className="text-3xl font-black text-green-600">€{contractFinancials.paid.toLocaleString('it-IT')}</p></Card>
                        <Card className="p-6 bg-white shadow-sm border-none"><p className="text-[10px] font-black uppercase text-red-600 mb-2">Residuo</p><p className="text-3xl font-black text-red-600">€{contractFinancials.remaining.toLocaleString('it-IT')}</p></Card>
                      </div>
                      {isAdminOrOffice && (
                        <div className="flex gap-3">
                          <Button className="rounded-xl font-bold gap-2" onClick={() => setIsAddPaymentOpen(true)}><Plus className="h-4 w-4" /> Registra Incasso</Button>
                          {!viewingContract.installments?.length && contractFinancials.remaining > 0 ? (
                            <Button variant="outline" className="rounded-xl font-bold gap-2" onClick={() => setIsCreateInstallmentsOpen(true)}><Calculator className="h-4 w-4" /> Genera Piano Rateale</Button>
                          ) : viewingContract.installments?.length ? (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="outline" className="rounded-xl font-bold gap-2 border-red-200 text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /> Elimina Piano Rateale</Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Sei sicuro?</AlertDialogTitle>
                                  <AlertDialogDescription>L'eliminazione del piano rateale non cancellerà gli incassi già registrati, ma rimuoverà tutte le scadenze future previste.</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Annulla</AlertDialogCancel>
                                  <AlertDialogAction onClick={handleDeleteInstallmentPlan} className="bg-red-600">Elimina</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          ) : null}
                        </div>
                      )}
                      <div className="space-y-4">
                        <h3 className="text-sm font-black uppercase text-slate-500 flex items-center gap-2"><History className="h-4 w-4" /> Storico Incassi</h3>
                        <div className="border rounded-2xl overflow-hidden bg-white">
                          <Table>
                            <TableHeader><TableRow className="bg-slate-50"><TableHead className="font-bold text-[10px] uppercase">Data</TableHead><TableHead className="font-bold text-[10px] uppercase">Metodo</TableHead><TableHead className="text-right font-bold text-[10px] uppercase">Importo</TableHead></TableRow></TableHeader>
                            <TableBody>
                              <TableRow><TableCell className="text-xs font-medium">{viewingContract.startDate}</TableCell><TableCell className="text-xs uppercase font-bold text-slate-500">ACCONTO INIZIALE</TableCell><TableCell className="text-right font-black text-green-600 text-sm">€{(viewingContract.initialPayment || 0).toLocaleString('it-IT')}</TableCell></TableRow>
                              {(viewingContract.payments || []).map((p) => (<TableRow key={p.id}><TableCell className="text-xs font-medium">{p.date}</TableCell><TableCell className="text-xs uppercase font-bold text-slate-500">{p.method}</TableCell><TableCell className="text-right font-black text-green-600 text-sm">€{p.amount.toLocaleString('it-IT')}</TableCell></TableRow>))}
                            </TableBody>
                          </Table>
                        </div>
                      </div>
                      {viewingContract.installments && viewingContract.installments.length > 0 && (
                        <div className="space-y-4">
                          <h3 className="text-sm font-black uppercase text-slate-500 flex items-center gap-2"><Calendar className="h-4 w-4" /> Piano Scadenze</h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {viewingContract.installments.map((inst, idx) => (
                              <Card key={idx} className={cn("border p-4 transition-all", inst.paid ? "bg-green-50/50 border-green-100" : "bg-white border-slate-100")}>
                                <div className="flex justify-between items-start mb-4"><div><p className="text-[10px] font-black uppercase text-muted-foreground">Rata #{idx + 1}</p><p className="text-sm font-bold">{inst.date}</p></div><Badge variant={inst.paid ? 'default' : 'outline'} className={cn("uppercase text-[8px] font-black", inst.paid ? "bg-green-600" : "text-slate-400")}>{inst.paid ? 'Incassata' : 'In attesa'}</Badge></div>
                                <div className="flex justify-between items-center">
                                  <div className="flex flex-col">
                                    <p className="text-lg font-black text-primary">€{inst.amount.toLocaleString('it-IT')}</p>
                                    {inst.paid && inst.paidDate && <p className="text-[8px] font-black text-green-600 uppercase">Pagata il: {format(parseISO(inst.paidDate), 'dd/MM/yyyy')}</p>}
                                  </div>
                                  {isAdminOrOffice && <Button size="sm" variant={inst.paid ? "ghost" : "default"} className={cn("h-8 text-[9px] font-black uppercase", inst.paid ? "text-slate-400" : "bg-green-600")} onClick={() => handleToggleInstallmentPaid(idx)}>{inst.paid ? 'Ripristina' : 'Paga'}</Button>}
                                </div>
                              </Card>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </TabsContent>

                  <TabsContent value="chat" className="h-full m-0 p-8 flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto mb-6 pr-4 space-y-6 max-w-4xl mx-auto w-full">
                      {(viewingContract.internalMessages || []).map((msg, i) => (
                        <div key={i} className={cn("flex flex-col max-w-[85%]", msg.authorId === currentUserProfile?.id ? "ml-auto items-end" : "mr-auto items-start")}>
                          <div className={cn("px-5 py-4 rounded-3xl shadow-sm text-sm font-medium", msg.authorId === currentUserProfile?.id ? "bg-primary text-white rounded-tr-none" : "bg-white text-slate-700 rounded-tl-none shadow-slate-100")}>{msg.text}</div>
                          <div className="flex items-center gap-2 mt-2 px-2"><span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">{users.find(u=>u.id===msg.authorId)?.name}</span><span className="text-[10px] font-bold text-slate-400">{msg.date}</span></div>
                        </div>
                      ))}
                    </div>
                    <div className="max-w-4xl mx-auto w-full flex gap-3 items-center bg-white p-2 rounded-3xl border-2 shadow-lg">
                      <Input placeholder="Digita un messaggio..." className="border-none shadow-none text-sm font-medium h-12 px-4" value={chatMessage} onChange={e => setChatMessage(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSendMessage()} />
                      <Button size="icon" className="rounded-2xl h-12 w-12" onClick={handleSendMessage} disabled={!chatMessage.trim()}><Send className="h-5 w-5" /></Button>
                    </div>
                  </TabsContent>
                </div>
              </Tabs>
            )}
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="outline" className="font-black text-xs uppercase rounded-2xl h-12 px-10" onClick={() => setViewingContractId(null)}>Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Conferma Data Pagamento Rata */}
        <Dialog open={isConfirmInstallmentPaidOpen} onOpenChange={setIsConfirmInstallmentPaidOpen}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 font-black text-xl"><CheckCircle2 className="h-6 w-6 text-green-600" /> Conferma Incasso Rata</DialogTitle>
              <DialogDescription>Inserisci la data in cui è stato ricevuto effettivamente il pagamento della rata.</DialogDescription>
            </DialogHeader>
            <div className="py-6 space-y-4">
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Data di Incasso</Label>
                <Input type="date" value={installmentPaymentDate} onChange={e => setInstallmentPaymentDate(e.target.value)} className="h-12 rounded-xl text-lg font-black" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsConfirmInstallmentPaidOpen(false)}>Annulla</Button>
              <Button onClick={handleConfirmInstallmentPayment} className="bg-green-600 hover:bg-green-700 font-bold px-8">Conferma Pagamento</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Assegnazione Task */}
        <Dialog open={isAssignmentModalOpen} onOpenChange={setIsAssignmentModalOpen}>
          <DialogContent className="sm:max-w-[600px] rounded-3xl h-[85vh] flex flex-col p-0">
            <DialogHeader className="p-6 border-b"><DialogTitle className="flex items-center gap-2 text-2xl font-black"><UserCog className="h-6 w-6 text-primary" /> Pianificazione Servizio</DialogTitle></DialogHeader>
            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              <div className="space-y-4">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Incaricati Ufficio</Label>
                <div className="grid grid-cols-1 gap-2 p-4 bg-slate-50 rounded-2xl border max-h-[150px] overflow-y-auto">
                  {users.filter(u => u.role === 'ufficio' || u.role === 'superadmin').map(u => (
                    <div key={u.id} className="flex items-center space-x-3 p-2 bg-white rounded-xl border shadow-sm"><Checkbox id={`assign-${u.id}`} checked={assignUsers.includes(u.id)} onCheckedChange={(checked) => setAssignUsers(checked ? [...assignUsers, u.id] : assignUsers.filter(id => id !== u.id))} /><Label htmlFor={`assign-${u.id}`} className="flex-1 cursor-pointer text-xs font-bold">{u.name}</Label></div>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4"><div className="space-y-2"><Label className="text-[10px] uppercase font-black text-muted-foreground">Data Scadenza Task</Label><Input type="date" className="h-11 rounded-xl" value={assignDeadline} onChange={e=>setAssignDeadline(e.target.value)} /></div></div>
              
              <div className="space-y-4">
                <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-2"><ListTodo className="h-4 w-4" /> Checklist Operativa</Label>
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <Input placeholder="Aggiungi procedura..." value={newChecklistItemLabel} onChange={e => setNewChecklistItemLabel(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAddChecklistItem()} className="h-10 rounded-xl" />
                    <Button size="icon" onClick={handleAddChecklistItem} disabled={!newChecklistItemLabel.trim()} className="rounded-xl shrink-0"><Plus className="h-4 w-4" /></Button>
                  </div>
                  <div className="space-y-2">
                    {assignChecklist.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-3 bg-white border rounded-xl shadow-sm group">
                        <span className="text-xs font-medium text-slate-700">{item.label}</span>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive opacity-0 group-hover:opacity-100" onClick={() => handleRemoveChecklistItem(item.id)}><X className="h-3.5 w-3.5" /></Button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2"><Label className="text-[10px] uppercase font-black text-muted-foreground">Note Operative</Label><Textarea value={assignNotes} onChange={e=>setAssignNotes(e.target.value)} placeholder="Istruzioni specifiche per l'ufficio..." className="min-h-[100px] rounded-xl bg-slate-50 border-none shadow-inner" /></div>
            </div>
            <DialogFooter className="p-6 border-t bg-slate-50/50"><Button onClick={handleSaveAssignment} className="font-black px-10 rounded-xl h-12 w-full shadow-lg">Salva Pianificazione Servizio</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Pianificazione Globale */}
        <Dialog open={isGlobalPlanningOpen} onOpenChange={setIsGlobalPlanningOpen}>
          <DialogContent className="sm:max-w-[600px] rounded-3xl h-[85vh] flex flex-col p-0">
            <DialogHeader className="p-6 border-b bg-slate-50/50"><DialogTitle className="flex items-center gap-2 text-2xl font-black"><LayoutGrid className="h-6 w-6 text-primary" /> Responsabilità Globale Commessa</DialogTitle></DialogHeader>
            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              <Alert className="bg-primary/5 border-primary/10 rounded-2xl">
                <Info className="h-4 w-4 text-primary" />
                <AlertDescription className="text-xs font-bold text-primary/80">Salvando la pianificazione globale, la data di scadenza verrà applicata a tutti i singoli servizi del contratto.</AlertDescription>
              </Alert>

              <div className="space-y-4">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Responsabili Commessa (Ufficio/Admin)</Label>
                <div className="grid grid-cols-1 gap-2 p-4 bg-slate-50 rounded-2xl border max-h-[150px] overflow-y-auto">
                  {users.filter(u => u.role === 'ufficio' || u.role === 'superadmin').map(u => (
                    <div key={u.id} className="flex items-center space-x-3 p-2 bg-white rounded-xl border shadow-sm"><Checkbox id={`global-${u.id}`} checked={assignUsers.includes(u.id)} onCheckedChange={(checked) => setAssignUsers(checked ? [...assignUsers, u.id] : assignUsers.filter(id => id !== u.id))} /><Label htmlFor={`global-${u.id}`} className="flex-1 cursor-pointer text-xs font-bold">{u.name}</Label></div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Scadenza Globale (Default 15gg lavorativi)</Label>
                <Input type="date" className="h-11 rounded-xl bg-slate-50 font-black text-primary border-none shadow-inner" value={assignDeadline} onChange={e=>setAssignDeadline(e.target.value)} />
              </div>

              <div className="space-y-4">
                <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-2"><ListTodo className="h-4 w-4" /> Checklist Operativa Globale</Label>
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <Input placeholder="Aggiungi procedura globale..." value={newChecklistItemLabel} onChange={e => setNewChecklistItemLabel(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAddChecklistItem()} className="h-10 rounded-xl" />
                    <Button size="icon" onClick={handleAddChecklistItem} disabled={!newChecklistItemLabel.trim()} className="rounded-xl shrink-0"><Plus className="h-4 w-4" /></Button>
                  </div>
                  <div className="space-y-2">
                    {assignChecklist.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-3 bg-white border rounded-xl shadow-sm group">
                        <span className="text-xs font-medium text-slate-700">{item.label}</span>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive opacity-0 group-hover:opacity-100" onClick={() => handleRemoveChecklistItem(item.id)}><X className="h-3.5 w-3.5" /></Button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter className="p-6 border-t bg-slate-50/50"><Button onClick={handleSaveGlobalPlanning} className="font-black px-10 rounded-xl h-12 w-full shadow-lg">Salva Responsabili e Sincronizza Scadenze</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Registra Incasso */}
        <Dialog open={isAddPaymentOpen} onOpenChange={setIsAddPaymentOpen}>
          <DialogContent className="sm:max-w-[450px] rounded-3xl">
            <DialogHeader><DialogTitle className="flex items-center gap-2 text-2xl font-black"><Banknote className="h-6 w-6 text-primary" /> Registra Incasso</DialogTitle></DialogHeader>
            <div className="grid gap-6 py-6">
              <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Importo Incassato (€)</Label><Input type="number" className="h-12 rounded-xl text-lg font-black" value={newPaymentData.amount} onChange={e=>setNewPaymentData({...newPaymentData, amount: parseFloat(e.target.value)})} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Data Incasso</Label><Input type="date" className="h-11 rounded-xl" value={newPaymentData.date} onChange={e=>setNewPaymentData({...newPaymentData, date: e.target.value})} /></div>
                <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Metodo</Label><Select value={newPaymentData.method} onValueChange={(v:any)=>setNewPaymentData({...newPaymentData, method: v})}><SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="bonifico">Bonifico</SelectItem><SelectItem value="contanti">Contanti</SelectItem><SelectItem value="assegno">Assegno</SelectItem><SelectItem value="carta">Carta</SelectItem></SelectContent></Select></div>
              </div>
              <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Note / Giustificativo</Label><Input placeholder="CRO, Numero assegno..." className="h-11 rounded-xl" value={newPaymentData.note} onChange={e=>setNewPaymentData({...newPaymentData, note: e.target.value})} /></div>
            </div>
            <DialogFooter><Button onClick={handleRegisterPayment} className="font-black px-10 rounded-xl h-12 w-full shadow-lg">Conferma Incasso</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Genera Piano Rateale */}
        <Dialog open={isCreateInstallmentsOpen} onOpenChange={setIsCreateInstallmentsOpen}>
          <DialogContent className="sm:max-w-[450px] rounded-3xl">
            <DialogHeader><DialogTitle className="flex items-center gap-2 text-2xl font-black"><Calculator className="h-6 w-6 text-primary" /> Genera Piano Rateale</DialogTitle></DialogHeader>
            <div className="grid gap-6 py-6">
              <div className="p-4 bg-slate-50 rounded-2xl text-center"><p className="text-[10px] font-black uppercase text-slate-500 mb-1">Residuo da Rateizzare</p><p className="text-2xl font-black text-primary">€{contractFinancials.remaining.toLocaleString('it-IT')}</p></div>
              <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Numero Rate Mensili</Label><Input type="number" min={2} max={12} className="h-12 rounded-xl text-lg font-black" value={postInstallmentPlan.count} onChange={e=>setPostInstallmentPlan({...postInstallmentPlan, count: parseInt(e.target.value)})} /></div>
              <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Data Prima Rata</Label><Input type="date" className="h-11 rounded-xl" value={postInstallmentPlan.startDate} onChange={e=>setPostInstallmentPlan({...postInstallmentPlan, startDate: e.target.value})} /></div>
            </div>
            <DialogFooter><Button onClick={handleGeneratePostInstallments} className="font-black px-10 rounded-xl h-12 w-full shadow-lg">Genera Piano Rateale</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <input type="file" className="hidden" ref={fileInputRef} accept="image/*" onChange={handleExtractTrainees} />
      </div>
    </DashboardLayout>
  );
}
