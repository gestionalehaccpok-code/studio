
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
  AlertTriangle,
  ListChecks,
  PlayCircle,
  PauseCircle
} from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO, addMonths, addDays, isWeekend, differenceInDays, startOfMonth, endOfMonth, isWithinInterval, startOfDay, endOfDay, isValid } from "date-fns";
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

const IBAN_CHEMICHAL = "IT26T0542441990000000155732";

export default function ContrattiPage() {
  const { jobs: allJobs, addJob, updateJob, deleteJob } = useJobs();
  const { clients: allClients, addClient } = useClients();
  const { users } = useUsers();
  const { services: catalogServices, categories: catalogCategories } = useServices();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const { toast } = useToast();

  const [isMounted, setIsMounted] = useState(false);
  const [protocolFilter, setProtocolFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [creatorFilter, setCreatorFilter] = useState("all");
  const [progressFilter, setProgressFilter] = useState("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  
  const [activeListTab, setActiveListTab] = useState<"active" | "archived">("active");
  const [isNewJobOpen, setIsNewJobOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [editingContractId, setEditingContractId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingTrainees, setIsExportingTrainees] = useState(false);
  const [chatMessage, setChatMessage] = useState("");

  // Pagamenti Detail States
  const [isAddPaymentOpen, setIsAddPaymentOpen] = useState(false);
  const [isCreateInstallmentsOpen, setIsCreateInstallmentsOpen] = useState(false);
  const [isConfirmInstallmentOpen, setIsConfirmInstallmentOpen] = useState(false);
  const [selectedInstallmentIdx, setSelectedInstallmentIdx] = useState<number | null>(null);
  const [paymentFormData, setPaymentFormData] = useState({
    amount: 0,
    date: format(new Date(), 'yyyy-MM-dd'),
    method: 'bonifico',
    note: ''
  });
  const [installmentPlanConfig, setInstallmentPlanConfig] = useState({
    count: 3,
    startDate: format(addMonths(new Date(), 1), 'yyyy-MM-dd')
  });
  const [confirmInstallmentDate, setConfirmInstallmentDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  // Assignment Modal States
  const [isAssignmentModalOpen, setIsAssignmentModalOpen] = useState(false);
  const [assigningContractId, setAssigningContractId] = useState<string | null>(null);
  const [assignDeadline, setAssignDeadline] = useState("");
  const [assignNotes, setAssignNotes] = useState("");
  const [assignUsers, setAssignUsers] = useState<string[]>([]);
  const [assignChecklist, setAssignChecklist] = useState<OperationalChecklistItem[]>([]);
  const [newChecklistItemLabel, setNewChecklistItemLabel] = useState("");
  
  // Per gestire i singoli servizi in modale assegnazione
  const [localContractItems, setLocalContractItems] = useState<ContractLineItem[]>([]);
  const [newSubChecklistLabel, setNewSubChecklistLabel] = useState<Record<number, string>>({});

  const [isNewClientModalOpen, setIsNewClientModalOpen] = useState(false);
  const [newClientFormData, setNewClientFormData] = useState<Partial<Client>>({
    name: "", vatNumber: "", email: "", isLegalSameAsOperating: true, assignedUserIds: []
  });

  const [newContractItems, setNewContractItems] = useState<ContractLineItem[]>([]);
  const [clientSearch, setClientSearch] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const [activeItemForExtraction, setActiveItemForExtraction] = useState<number | null>(null);

  const [isImportTraineesOpen, setIsImportTraineesOpen] = useState(false);
  const [importTargetItemIdx, setImportTargetItemIdx] = useState<number | null>(null);

  const [adjustmentType, setAdjustmentType] = useState<'discount' | 'surcharge'>('discount');
  const [adjustmentPercentage, setAdjustmentPercentage] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'contanti' | 'assegno' | 'bonifico' | 'carta'>('bonifico');
  const [paymentJustification, setPaymentJustification] = useState("");
  const [initialPayment, setInitialPayment] = useState(0);
  const [installmentCount, setInstallmentCount] = useState(1);
  const [installments, setInstallments] = useState<Installment[]>([]);

  // Nuovi stati per Note e Allegati
  const [officeNotes, setOfficeNotes] = useState("");
  const [contractAttachments, setContractAttachments] = useState<Array<{ name: string, size: string, url?: string }>>([]);
  const [isUploadingAttachments, setIsUploadingAttachments] = useState(false);

  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeSubcategory, setActiveSubcategory] = useState<string | null>(null);

  const [randomEmailOtpCode, setRandomEmailOtpCode] = useState("");
  const [enteredEmailOtpCode, setEnteredEmailOtpCode] = useState("");
  const [isEmailOtpSent, setIsEmailOtpSent] = useState(false);

  const [randomOtpCode, setRandomOtpCode] = useState("");
  const [enteredOtpCode, setEnteredOtpCode] = useState("");
  const [isOtpSent, setIsOtpSent] = useState(false);

  const [signatureMethod, setSignatureMethod] = useState<"grafica" | "otp" | "email_otp">("grafica");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hasSignature, setHasSignature] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    setDateFrom(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
    setDateTo(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
  }, []);

  useEffect(() => {
    let hasChanges = false;
    const syncedItems = newContractItems.map(item => {
      if (item.trainees !== undefined) {
        const payingCount = item.trainees.filter(t => !t.isFree).length;
        if (item.qty !== payingCount) {
          hasChanges = true;
          return { ...item, qty: payingCount };
        }
      }
      return item;
    });

    if (hasChanges) {
      setNewContractItems(syncedItems);
    }
  }, [newContractItems]);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio', [currentUserProfile]);
  const isSuperadmin = currentUserProfile?.role === 'superadmin';

  const formatDisplayDate = (dateStr?: string) => {
    if (!dateStr || dateStr.trim() === '') return '—';
    try {
      if (dateStr.includes('-')) return format(parseISO(dateStr), 'dd/MM/yyyy');
      return dateStr;
    } catch (e) {
      return dateStr;
    }
  };

  const handleFileDownload = (url: string, filename: string) => {
    if (!url) return;
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    link.setAttribute('target', '_blank');
    link.setAttribute('rel', 'noopener noreferrer');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: "Download Avviato", description: filename });
  };

  const handleFileView = (url: string) => {
    if (!url) return;
    if (url.startsWith('data:')) {
      const base64 = url.split(',')[1];
      const type = url.split(',')[0].split(':')[1].split(';')[0];
      const byteCharacters = atob(base64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], {type: type});
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, '_blank');
    } else {
      window.open(url, '_blank');
    }
  };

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

  const subtotal = useMemo(() => newContractItems.reduce((acc, item) => acc + (item.price * item.qty), 0), [newContractItems]);
  const adjustmentValue = useMemo(() => (subtotal * (adjustmentPercentage / 100)), [subtotal, adjustmentPercentage]);
  const totalNet = adjustmentType === 'discount' ? Math.max(0, subtotal - adjustmentValue) : subtotal + adjustmentValue;
  const totalVat = totalNet * 0.22;
  const totalValue = totalNet + totalVat;
  const remainingBalance = Math.max(0, totalValue - initialPayment);

  const currentSessionTrainees = useMemo(() => {
    const list: TraineeInfo[] = [];
    newContractItems.forEach(item => {
      item.trainees?.forEach(t => {
        if (!list.some(existing => existing.name.toLowerCase() === t.name.toLowerCase())) {
          list.push(t);
        }
      });
    });
    return list;
  }, [newContractItems]);

  const openAssignmentModal = (contract: Contract) => {
    setAssigningContractId(contract.id);
    
    // Scadenza predefinita: 15 giorni dalla stipula (startDate)
    let calculatedDeadline = "";
    if (contract.startDate) {
      try {
        const stipulaDate = parseISO(contract.startDate);
        if (isValid(stipulaDate)) {
          calculatedDeadline = format(addDays(stipulaDate, 15), 'yyyy-MM-dd');
        } else {
          calculatedDeadline = format(addDays(new Date(), 15), 'yyyy-MM-dd');
        }
      } catch (e) {
        calculatedDeadline = format(addDays(new Date(), 15), 'yyyy-MM-dd');
      }
    } else {
      calculatedDeadline = format(addDays(new Date(), 15), 'yyyy-MM-dd');
    }

    setAssignDeadline(contract.endDate || calculatedDeadline);
    setAssignNotes("");
    setAssignUsers(contract.globalAssignedToIds || []);
    setAssignChecklist(contract.globalChecklist || []);
    setLocalContractItems(contract.items || []);
    setNewChecklistItemLabel("");
    setNewSubChecklistLabel({});
    setIsAssignmentModalOpen(true);
  };

  const handleAddChecklistItem = () => {
    if (!newChecklistItemLabel.trim()) return;
    const newItem: OperationalChecklistItem = {
      id: `CHK-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      label: newChecklistItemLabel.trim(),
      completed: false
    };
    setAssignChecklist([...assignChecklist, newItem]);
    setNewChecklistItemLabel("");
  };

  const handleRemoveChecklistItem = (id: string) => {
    setAssignChecklist(assignChecklist.filter(item => item.id !== id));
  };

  const handleToggleChecklistItem = (id: string) => {
    setAssignChecklist(assignChecklist.map(item => item.id === id ? { ...item, completed: !item.completed } : item));
  };

  const handleUpdateItemStatus = (idx: number, newStatus: string) => {
    const next = [...localContractItems];
    next[idx] = { ...next[idx], status: newStatus as any };
    setLocalContractItems(next);
  };

  const handleAddItemChecklist = (idx: number) => {
    const label = newSubChecklistLabel[idx];
    if (!label?.trim()) return;
    const next = [...localContractItems];
    const newItem: OperationalChecklistItem = {
      id: `SUBCHK-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      label: label.trim(),
      completed: false
    };
    next[idx] = { 
      ...next[idx], 
      operationalChecklist: [...(next[idx].operationalChecklist || []), newItem] 
    };
    setLocalContractItems(next);
    setNewSubChecklistLabel({ ...newSubChecklistLabel, [idx]: "" });
  };

  const handleRemoveItemChecklist = (itemIdx: number, chkId: string) => {
    const next = [...localContractItems];
    next[itemIdx] = { 
      ...next[itemIdx], 
      operationalChecklist: (next[itemIdx].operationalChecklist || []).filter(c => c.id !== chkId) 
    };
    setLocalContractItems(next);
  };

  const handleToggleItemChecklist = (itemIdx: number, chkId: string) => {
    const next = [...localContractItems];
    const checklist = [...(next[itemIdx].operationalChecklist || [])];
    const chkIdx = checklist.findIndex(c => c.id === chkId);
    if (chkIdx !== -1) {
      checklist[chkIdx] = { ...checklist[chkIdx], completed: !checklist[chkIdx].completed };
      next[itemIdx].operationalChecklist = checklist;
      setLocalContractItems(next);
    }
  };

  const handleSaveAssignment = () => {
    if (!assigningContractId) return;
    
    const contract = allJobs.find(j => j.id === assigningContractId);
    const client = allClients.find(c => c.id === contract?.clientId);
    
    // Notifiche per servizi sospesi
    localContractItems.forEach((newItem, idx) => {
      const oldItem = contract?.items?.[idx];
      if (newItem.status === 'suspended' && oldItem?.status !== 'suspended' && contract?.createdBy) {
        addNotification({
          userId: contract.createdBy,
          title: "Servizio Sospeso",
          message: `Il servizio "${newItem.name}" per ${client?.name || 'un cliente'} è stato sospeso dall'ufficio.`,
          type: 'suspension',
          link: `/contracts`
        });
      }
    });

    updateJob(assigningContractId, JSON.parse(JSON.stringify({
      globalAssignedToIds: assignUsers,
      endDate: assignDeadline,
      globalChecklist: assignChecklist,
      items: localContractItems,
      globalStatus: 'pending'
    })));
    setIsAssignmentModalOpen(false);
    toast({ title: "Assegnazione Completata", description: "La lavorazione e i relativi servizi sono stati pianificati." });
  };

  const resetWizard = () => {
    setStep(1); setSelectedClientId(null); setEditingContractId(null); setNewContractItems([]);
    setRandomEmailOtpCode(""); setEnteredEmailOtpCode(""); setIsEmailOtpSent(false);
    setRandomOtpCode(""); setEnteredOtpCode(""); setIsOtpSent(false);
    setSignatureMethod("grafica"); setHasSignature(false); setClientSearch("");
    setActiveCategory(null); setActiveSubcategory(null); setAdjustmentType('discount');
    setAdjustmentPercentage(0); setPaymentMethod('bonifico'); setPaymentJustification("");
    setInitialPayment(0); setInstallmentCount(1); setInstallments([]);
    setOfficeNotes(""); setContractAttachments([]); setIsUploadingAttachments(false);
  };

  const handleEditContract = (contract: Contract) => {
    setEditingContractId(contract.id); setSelectedClientId(contract.clientId);
    setNewContractItems(contract.items || []); setAdjustmentType(contract.adjustmentType || 'discount');
    setAdjustmentPercentage(contract.adjustmentPercentage || 0); setPaymentMethod((contract.paymentMethod as any) || 'bonifico');
    setPaymentJustification(contract.paymentProofName || ""); setInitialPayment(contract.initialPayment || 0);
    setInstallments(contract.installments || []); setInstallmentCount(contract.installments?.length || 1);
    setOfficeNotes(contract.officeNotes || ""); setContractAttachments(contract.attachments || []);
    if (contract.signature) {
      setHasSignature(true);
      if (contract.signature.method === 'email_otp') {
        setSignatureMethod('email_otp'); setEnteredEmailOtpCode(contract.signature.otpDetails?.code || "");
        setRandomEmailOtpCode(contract.signature.otpDetails?.code || "");
      } else if (contract.signature.method === 'otp') {
        setSignatureMethod('otp'); setEnteredOtpCode(contract.signature.otpDetails?.code || "");
        setRandomOtpCode(contract.signature.otpDetails?.code || "");
      } else { setSignatureMethod('grafica'); }
    }
    setStep(1); setIsNewJobOpen(true);
  };

  const handleSaveQuickClient = () => {
    if (!newClientFormData.name || !newClientFormData.vatNumber || !newClientFormData.email || !currentUserProfile) return;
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
      isArchived: false 
    } as Client;
    addClient(JSON.parse(JSON.stringify(clientData))); 
    setSelectedClientId(clientId); 
    setIsNewClientModalOpen(false);
    setNewClientFormData({ name: "", vatNumber: "", email: "", isLegalSameAsOperating: true, assignedUserIds: [] });
    toast({ title: "Cliente Creato", description: "Il nuovo cliente è stato selezionato nel wizard." });
  };

  const handleGenerateInstallments = () => {
    if (remainingBalance <= 0) { setInstallments([]); return; }
    const amountPerInstallment = remainingBalance / installmentCount;
    const newInst: Installment[] = [];
    const baseDate = new Date(); 
    for (let i = 0; i < installmentCount; i++) {
      newInst.push({ date: format(addMonths(baseDate, i), 'yyyy-MM-dd'), amount: parseFloat(amountPerInstallment.toFixed(2)), paid: false });
    }
    setInstallments(newInst);
  };

  const handleRegisterDetailPayment = () => {
    if (!viewingContractId || !paymentFormData.amount) return;
    const viewingContract = allJobs.find(j => j.id === viewingContractId)!;
    const newPayment: PaymentEntry = {
      id: `PAY-${Date.now()}`,
      amount: paymentFormData.amount,
      date: paymentFormData.date,
      method: paymentFormData.method,
      note: paymentFormData.note
    };
    const updatedPayments = [...(viewingContract.payments || []), newPayment];
    updateJob(viewingContractId, JSON.parse(JSON.stringify({ payments: updatedPayments })));
    setIsAddPaymentOpen(false);
    setPaymentFormData({ amount: 0, date: format(new Date(), 'yyyy-MM-dd'), method: 'bonifico', note: '' });
    toast({ title: "Incasso Registrato", description: `Ricevuto importo di €${newPayment.amount}` });
  };

  const handleGeneratePostInstallments = () => {
    if (!viewingContractId) return;
    const viewingContract = allJobs.find(j => j.id === viewingContractId)!;
    const currentPaid = (viewingContract.payments?.reduce((acc, p) => acc + p.amount, 0) || 0) + (viewingContract.initialPayment || 0);
    const balance = Math.max(0, viewingContract.value - currentPaid);
    
    if (balance <= 0) {
      toast({ title: "Attenzione", description: "Il contratto risulta già saldato.", variant: "destructive" });
      return;
    }

    const amountPerInstallment = balance / installmentPlanConfig.count;
    const newInst: Installment[] = [];
    const baseDate = parseISO(installmentPlanConfig.startDate);
    for (let i = 0; i < installmentPlanConfig.count; i++) {
      newInst.push({ 
        date: format(addMonths(baseDate, i), 'yyyy-MM-dd'), 
        amount: parseFloat(amountPerInstallment.toFixed(2)), 
        paid: false 
      });
    }
    updateJob(viewingContractId, JSON.parse(JSON.stringify({ installments: newInst, paymentStatus: 'pagamento_rateale' })));
    setIsCreateInstallmentsOpen(false);
    toast({ title: "Piano Rateale Generato", description: `Create ${installmentPlanConfig.count} rate.` });
  };

  const handleConfirmInstallmentPaid = () => {
    if (!viewingContractId || selectedInstallmentIdx === null) return;
    const viewingContract = allJobs.find(j => j.id === viewingContractId)!;
    const updatedInstallments = [...(viewingContract.installments || [])];
    
    updatedInstallments[selectedInstallmentIdx] = {
      ...updatedInstallments[selectedInstallmentIdx],
      paid: true,
      paidDate: confirmInstallmentDate
    };

    updateJob(viewingContractId, JSON.parse(JSON.stringify({ installments: updatedInstallments })));
    setIsConfirmInstallmentOpen(false);
    setSelectedInstallmentIdx(null);
    toast({ title: "Rata Saldata", description: `Incasso confermato per il ${formatDisplayDate(confirmInstallmentDate)}` });
  };

  const handleSendOtpViaEmail = () => {
    const client = allClients.find(c => c.id === selectedClientId);
    if (!client || !client.email) return;
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setRandomEmailOtpCode(code); setIsEmailOtpSent(true);
    const subject = "Codice Validazione Firma - Chemichal S.p.A.";
    const body = `Gentile cliente,\nil tuo codice di validazione per la firma digitale del contratto è: ${code}.\n\nCordiali saluti,\nChemichal S.p.A.`;
    window.location.href = `mailto:${client.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleSendOtpViaWhatsApp = () => {
    const client = allClients.find(c => c.id === selectedClientId);
    if (!client || !client.phone) {
      toast({ title: "Errore", description: "Il cliente non ha un numero telefonico registrato.", variant: "destructive" });
      return;
    }
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setRandomOtpCode(code);
    setIsOtpSent(true);
    const message = `Gentile cliente,\nil tuo codice di validazione per la firma del contratto Chemichal S.p.A. è: ${code}.\n\nCordiali saluti.`;
    const url = `https://wa.me/${client.phone.replace(/\s+/g, '')}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  const handleAddService = (service: Service) => {
    const isAlreadyAdded = newContractItems.some(it => it.serviceId === service.id);
    if (isAlreadyAdded) { setNewContractItems(newContractItems.filter(it => it.serviceId !== service.id)); return; }
    const newItem: any = { 
      serviceId: service.id, 
      name: service.name, 
      price: service.price, 
      qty: 1, 
      taxRate: service.taxRate, 
      status: 'pending' 
    };
    if (service.type === 'formazione') {
      newItem.trainees = [];
    }
    setNewContractItems([...newContractItems, newItem as ContractLineItem]);
  };

  const handleUpdateItem = (index: number, updates: Partial<ContractLineItem>) => {
    const next = [...newContractItems]; 
    next[index] = { ...next[index], ...updates }; 
    setNewContractItems(next);
  };

  const handleExtractTrainees = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file || activeItemForExtraction === null) return;
    setIsExtracting(true); const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      try {
        const { trainees } = await extractTraineeData({ imageDataUri: base64 });
        const current = [...newContractItems];
        current[activeItemForExtraction].trainees = [...(current[activeItemForExtraction].trainees || []), ...trainees.map(t => ({ ...t, id: Math.random().toString(36).substring(2, 11), isFree: false }))];
        setNewContractItems(current);
        toast({ title: "Dati Estratti", description: `Rilevati ${trainees.length} partecipanti.` });
      } catch (err) { toast({ title: "Errore Scansione", variant: "destructive" }); }
      finally { setIsExtracting(false); setActiveItemForExtraction(null); }
    };
    reader.readAsDataURL(file);
  };

  const handleImportParticipant = (trainee: TraineeInfo) => {
    if (importTargetItemIdx === null) return;
    const current = [...newContractItems];
    const targetTrainees = current[importTargetItemIdx].trainees || [];
    
    if (targetTrainees.some(t => t.name.toLowerCase() === trainee.name.toLowerCase())) {
      toast({ title: "Già presente", description: "Questo corsista è già registrato nel servizio selezionato.", variant: "destructive" });
      return;
    }

    current[importTargetItemIdx].trainees = [...targetTrainees, { ...trainee, id: Math.random().toString(36).substring(2, 11), isFree: false }];
    setNewContractItems(current);
    toast({ title: "Corsista Importato", description: trainee.name });
  };

  const handleUploadAttachment = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setIsUploadingAttachments(true);
      const files = Array.from(e.target.files);
      let loadedCount = 0;

      files.forEach(file => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = reader.result as string;
          setContractAttachments(prev => [...prev, {
            name: file.name,
            size: (file.size / 1024).toFixed(1) + " KB",
            url: base64
          }]);
          
          loadedCount++;
          if (loadedCount === files.length) {
            setIsUploadingAttachments(false);
            toast({ title: "Allegati Caricati", description: `${files.length} file sono stati processati correttamente.` });
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const handleRemoveAttachment = (index: number) => {
    setContractAttachments(contractAttachments.filter((_, i) => i !== index));
  };

  const handleSaveJob = () => {
    if (!selectedClientId || newContractItems.length === 0 || !currentUserProfile || isUploadingAttachments) return;
    
    let finalSignature: any = null;
    if (signatureMethod === 'grafica' && hasSignature) finalSignature = { method: 'grafica', data: canvasRef.current?.toDataURL() };
    else if (signatureMethod === 'email_otp' && enteredEmailOtpCode === randomEmailOtpCode) {
      finalSignature = { method: 'email_otp', otpDetails: { code: randomEmailOtpCode, email: allClients.find(c => c.id === selectedClientId)?.email || "N/D", timestamp: new Date().toISOString() } };
    }
    else if (signatureMethod === 'otp' && enteredOtpCode === randomOtpCode) {
      finalSignature = { method: 'otp', otpDetails: { code: randomOtpCode, phone: allClients.find(c => c.id === selectedClientId)?.phone || "N/D", timestamp: new Date().toISOString() } };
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
      paymentProofName: paymentJustification || "", 
      installments: installments.length > 0 ? installments : [], 
      items: newContractItems,
      officeNotes,
      attachments: contractAttachments,
      paymentStatus: initialPayment >= totalValue ? 'saldato' : installments.length > 0 ? 'pagamento_rateale' : initialPayment > 0 ? 'parziale' : 'da_incassare'
    };
    if (finalSignature) jobData.signature = finalSignature;
    
    const cleanData = JSON.parse(JSON.stringify(jobData));

    if (editingContractId) {
      updateJob(editingContractId, cleanData);
    } else {
      addJob({ 
        ...cleanData, 
        id: `PRT-${Date.now()}`, 
        status: 'active', 
        type: 'Nuova Commessa', 
        startDate: format(new Date(), 'yyyy-MM-dd'), 
        endDate: format(addMonths(new Date(), 12), 'yyyy-MM-dd'), 
        clauses: [], 
        createdBy: currentUserProfile.id 
      } as Contract);
    }
    
    setIsNewJobOpen(false); 
    resetWizard();
    toast({ title: editingContractId ? "Contratto Aggiornato" : "Contratto Acquisito" });
  };

  const filteredContracts = useMemo(() => {
    if (!currentUserProfile || !isMounted) return [];
    const role = currentUserProfile.role; const myId = currentUserProfile.id; const managedIds = currentUserProfile.managedConsultantIds || [];
    return allJobs.filter(j => !j.id.startsWith('SCD-')).filter(contract => {
      let isVisible = role === 'superadmin' || role === 'ufficio' || (role === 'capo area' && [myId, ...managedIds].includes(contract.createdBy || "")) || contract.createdBy === myId;
      if (!isVisible) return false;
      const matchesSearch = contract.id.toLowerCase().includes(protocolFilter.toLowerCase());
      const client = allClients.find(c => c.id === contract.clientId);
      const matchesClient = !clientFilter || (client?.name.toLowerCase().includes(clientFilter.toLowerCase()));
      const matchesCreator = creatorFilter === "all" || contract.createdBy === creatorFilter;
      
      const calculateProgress = (items?: any[]) => {
        if (!items || items.length === 0) return 0;
        const completed = items.filter(i => i.status === 'completed').length;
        return Math.round((completed / items.length) * 100);
      };
      
      const progress = calculateProgress(contract.items);
      let matchesProgress = progressFilter === 'completed' ? progress === 100 : progressFilter === 'in_progress' ? progress > 0 && progress < 100 : progressFilter === 'pending' ? progress === 0 : true;
      const isOverdue = contract.startDate && contract.paymentStatus !== 'saldato' && differenceInDays(new Date(), parseISO(contract.startDate)) > 60;
      const effectiveStatus = isOverdue ? 'insoluto' : (contract.paymentStatus || 'da_incassare');
      const matchesPayment = paymentStatusFilter === "all" || effectiveStatus === paymentStatusFilter;
      const jobDate = parseISO(contract.startDate);
      const matchesDate = isWithinInterval(jobDate, { start: startOfDay(parseISO(dateFrom || "1970-01-01")), end: endOfDay(parseISO(dateTo || "2100-01-01")) });
      const matchesStatusTab = activeListTab === 'archived' ? contract.status === 'archived' : contract.status !== 'archived';
      return matchesSearch && matchesClient && matchesCreator && matchesProgress && matchesPayment && matchesDate && matchesStatusTab;
    });
  }, [allJobs, protocolFilter, clientFilter, creatorFilter, progressFilter, paymentStatusFilter, dateFrom, dateTo, activeListTab, allClients, currentUserProfile, isMounted]);

  const startDrawing = (e: any) => { setIsDrawing(true); draw(e); };
  const draw = (e: any) => {
    if (!isDrawing || !canvasRef.current) return;
    const canvas = canvasRef.current; const ctx = canvas.getContext('2d'); if (!ctx) return;
    const rect = canvas.getBoundingClientRect(); const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left; const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = '#000'; ctx.lineTo(x, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y); setHasSignature(true);
  };

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tighter mb-2">Contratti Acquisiti</h1><p className="text-muted-foreground font-medium">Gestione ed archiviazione delle commesse contrattuali.</p></div>
          <Button onClick={() => { resetWizard(); setIsNewJobOpen(true); }} className="gap-2 rounded-xl shadow-lg h-11 px-6"><Plus className="h-4 w-4" /> Nuovo Contratto</Button>
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6 items-end">
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Protocollo</Label><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="PRT-..." className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs" value={protocolFilter} onChange={e=>setProtocolFilter(e.target.value)} /></div></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Ragione Sociale</Label><div className="relative"><Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Filtra Cliente..." className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs" value={clientFilter} onChange={e=>setClientFilter(e.target.value)} /></div></div>
            {isAdminOrOffice && (<div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Consulente</Label><Select value={creatorFilter} onValueChange={setCreatorFilter}><SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutti i consulenti</SelectItem>{users.filter(u => u.role !== 'ufficio').map(u => (<SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>))}</SelectContent></Select></div>)}
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Andamento</Label><Select value={progressFilter} onValueChange={setProgressFilter}><SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutti gli stati</SelectItem><SelectItem value="pending">In Attesa (0%)</SelectItem><SelectItem value="in_progress">In Corso (1-99%)</SelectItem><SelectItem value="completed">Completati (100%)</SelectItem></SelectContent></Select></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Stato Pagamento</Label><Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}><SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutti</SelectItem><SelectItem value="saldato">Saldato</SelectItem><SelectItem value="parziale">Parziale</SelectItem><SelectItem value="da_incassare">Da Incassare</SelectItem><SelectItem value="pagamento_rateale">Rateale</SelectItem><SelectItem value="insoluto">Insoluto (+60gg)</SelectItem></SelectContent></Select></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Periodo Dal</Label><Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs" /></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Periodo Al</Label><Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs" /></div>
            <div className="flex items-center gap-2"><Button variant="ghost" size="sm" onClick={() => { setProtocolFilter(""); setClientFilter(""); setCreatorFilter("all"); setProgressFilter("all"); setPaymentStatusFilter("all"); setDateFrom(format(startOfMonth(new Date()), 'yyyy-MM-dd')); setDateTo(format(endOfMonth(new Date()), 'yyyy-MM-dd')); }} className="text-[10px] font-black uppercase gap-2 h-10 px-4"><X className="h-3 w-3" /> Reset</Button></div>
          </div>
        </Card>

        <Tabs value={activeListTab} onValueChange={(v: any) => setActiveListTab(v)} className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><Briefcase className="h-4 w-4" /> In Corso ({allJobs.filter(j => !j.id.startsWith('SCD-') && j.status !== 'archived').length})</TabsTrigger>
            <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><Archive className="h-4 w-4" /> Archivio ({allJobs.filter(j => !j.id.startsWith('SCD-') && j.status === 'archived').length})</TabsTrigger>
          </TabsList>

          <Card className="shadow-sm border-none bg-white overflow-hidden">
            <CardContent className="p-0">
              <Table>
                <TableHeader><TableRow className="bg-slate-50/50 h-12"><TableHead className="font-bold uppercase text-[10px] pl-6">Data Inizio</TableHead><TableHead className="font-bold uppercase text-[10px]">Protocollo</TableHead><TableHead className="font-bold uppercase text-[10px]">Cliente</TableHead><TableHead className="font-bold uppercase text-[10px]">Andamento</TableHead><TableHead className="font-bold uppercase text-[10px]">Stato Pagamento</TableHead><TableHead className="text-right font-black uppercase text-[10px]">Valore</TableHead><TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead></TableRow></TableHeader>
                <TableBody>
                  {filteredContracts.map((contract) => {
                    const calculateProgress = (items?: any[]) => {
                      if (!items || items.length === 0) return 0;
                      const completed = items.filter(i => i.status === 'completed').length;
                      return Math.round((completed / items.length) * 100);
                    };
                    const progress = calculateProgress(contract.items); const canArchive = progress === 100 && isAdminOrOffice;
                    const isOverdue = contract.startDate && contract.paymentStatus !== 'saldato' && differenceInDays(new Date(), parseISO(contract.startDate)) > 60;
                    return (
                      <TableRow key={contract.id} className="hover:bg-slate-50/50 transition-colors group">
                        <TableCell className="text-xs font-medium text-slate-500 pl-6">{formatDisplayDate(contract.startDate)}</TableCell>
                        <TableCell className="font-mono text-xs font-black text-primary uppercase">{contract.id}</TableCell>
                        <TableCell className="font-bold text-sm text-slate-700">{allClients.find(c => c.id === contract.clientId)?.name || 'N/D'}</TableCell>
                        <TableCell><div className="flex items-center gap-3 w-full max-w-[120px]"><Progress value={progress} className="h-1.5" /><span className="text-[10px] font-black text-slate-500">{progress}%</span></div></TableCell>
                        <TableCell>
                          {isOverdue ? <Badge variant="destructive" className="bg-red-600 uppercase text-[9px] font-black flex items-center gap-1"><AlertTriangle className="h-2.5 w-2.5" /> Insoluto (60gg+)</Badge> : 
                           contract.paymentStatus === 'saldato' ? <Badge className="bg-green-600 uppercase text-[9px] font-black">Saldato</Badge> : 
                           contract.paymentStatus === 'parziale' ? <Badge variant="secondary" className="bg-amber-500 text-white uppercase text-[9px] font-black border-none">Parziale</Badge> : 
                           contract.paymentStatus === 'pagamento_rateale' ? <Badge variant="outline" className="text-primary border-primary uppercase text-[9px] font-black">Rateale</Badge> : 
                           <Badge variant="outline" className="text-blue-600 border-blue-200 uppercase text-[9px] font-black bg-blue-50">Da Incassare</Badge>}
                        </TableCell>
                        <TableCell className="text-right font-black text-primary">€{contract.value.toLocaleString('it-IT')}</TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => { setViewingContractId(contract.id); }}><Eye className="h-4 w-4" /></Button>
                            {isAdminOrOffice && (
                              <>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => openAssignmentModal(contract)}><UserCog className="h-4 w-4" /></Button>
                                {isSuperadmin && <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => handleEditContract(contract)}><Edit2 className="h-4 w-4" /></Button>}
                                {canArchive && <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400" onClick={() => updateJob(contract.id, { status: contract.status === 'archived' ? 'active' : 'archived' })}>{contract.status === 'archived' ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}</Button>}
                                {isSuperadmin && (
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4" /></Button></AlertDialogTrigger>
                                    <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                      <AlertDialogHeader>
                                        <div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div>
                                        <AlertDialogTitle className="text-2xl font-black">Elimina Lavorazione</AlertDialogTitle>
                                        <AlertDialogDescription className="text-sm font-medium text-slate-600">Sei sicuro di voler eliminare definitivamente il protocollo <strong className="text-slate-900">{contract.id}</strong>?</AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2">
                                        <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => deleteJob(contract.id)} className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8">Elimina</AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                )}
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

        {/* Wizard Nuovo Contratto */}
        <Dialog open={isNewJobOpen} onOpenChange={(open) => { setIsNewJobOpen(open); if(!open) resetWizard(); }}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50"><div className="flex items-center justify-between"><div className="flex items-center gap-4"><div className="p-4 bg-primary text-white rounded-2xl shadow-lg"><PlusCircle className="h-8 w-8" /></div><div><DialogTitle className="text-3xl font-black">{editingContractId ? "Modifica Contratto" : "Nuovo Contratto"}</DialogTitle><DialogDescription className="font-bold text-[10px] uppercase text-primary">Step {step} di 6</DialogDescription></div></div><div className="flex gap-1.5">{[1,2,3,4,5,6].map(s => (<div key={s} className={cn("h-2 w-10 rounded-full transition-all duration-500", s <= step ? "bg-primary" : "bg-slate-200")} />))}</div></div></DialogHeader>
            <div className="flex-1 p-10 overflow-y-auto bg-slate-50/30">
              
              {/* STEP 1: CLIENTE */}
              {step === 1 && (
                <div className="space-y-8 animate-in fade-in duration-500">
                  <div className="flex flex-col md:flex-row gap-4 items-center">
                    <div className="relative flex-1 w-full">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                      <Input placeholder="Cerca cliente per ragione sociale..." className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" value={clientSearch} onChange={e => setClientSearch(e.target.value)} />
                    </div>
                    <Button onClick={() => setIsNewClientModalOpen(true)} className="h-14 px-8 rounded-2xl shadow-xl gap-2 font-black w-full md:w-auto">
                      <UserPlus className="h-5 w-5" /> Nuovo Cliente
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {accessibleClients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (
                      <div key={c.id} className={cn("p-6 rounded-3xl border-2 transition-all flex items-center justify-between bg-white cursor-pointer group hover:shadow-md", selectedClientId === c.id ? "border-primary shadow-xl ring-2 ring-primary/10" : "border-transparent shadow-sm")} onClick={() => setSelectedClientId(c.id)}>
                        <div className="flex items-center gap-4">
                          <div className={cn("p-3 rounded-2xl transition-colors", selectedClientId === c.id ? "bg-primary text-white" : "bg-slate-100 text-slate-400")}>
                            <Building2 className="h-6 w-6" />
                          </div>
                          <div>
                            <p className="font-black text-slate-800 uppercase">{c.name}</p>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">{c.address}, {c.city}</p>
                          </div>
                        </div>
                        {selectedClientId === c.id && <CheckCircle2 className="h-6 w-6 text-primary animate-in zoom-in" />}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 2: SERVIZI */}
              {step === 2 && (
                <div className="space-y-8 animate-in fade-in duration-500">
                  <div className="flex flex-col md:flex-row gap-10">
                    <div className="w-full md:w-1/3 space-y-6">
                      <Label className="text-[10px] font-black uppercase text-primary tracking-widest">Seleziona Categoria</Label>
                      <div className="space-y-2">
                        {catalogCategories.map(cat => (
                          <div key={cat.id} className={cn("p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-center justify-between font-bold text-sm", activeCategory === cat.name ? "bg-primary text-white border-primary shadow-lg" : "bg-white border-transparent shadow-sm hover:border-slate-200")} onClick={() => { setActiveCategory(cat.name); setActiveSubcategory(null); }}>
                            {cat.name}
                            <ChevronRight className="h-4 w-4 opacity-50" />
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="flex-1 space-y-6">
                      {activeCategory ? (
                        <>
                          <Label className="text-[10px] font-black uppercase text-primary tracking-widest">Sottocategorie e Servizi</Label>
                          <Tabs value={activeSubcategory || 'all'} onValueChange={setActiveSubcategory} className="space-y-6">
                            <TabsList className="bg-white border p-1 rounded-xl h-auto w-full flex-wrap justify-start gap-1">
                              <TabsTrigger value="all" className="rounded-lg text-[10px] font-black uppercase">Tutti</TabsTrigger>
                              {catalogCategories.find(c => c.name === activeCategory)?.subcategories.map(sub => (
                                <TabsTrigger key={sub} value={sub} className="rounded-lg text-[10px] font-black uppercase">{sub}</TabsTrigger>
                              ))}
                            </TabsList>
                            <div className="grid grid-cols-1 gap-3">
                              {catalogServices.filter(s => s.category === activeCategory && (activeSubcategory === 'all' || !activeSubcategory || s.subcategory === activeSubcategory)).map(s => {
                                const isAdded = newContractItems.some(it => it.serviceId === s.id);
                                return (
                                  <div key={s.id} className={cn("p-5 rounded-2xl border-2 transition-all flex items-center justify-between cursor-pointer group", isAdded ? "bg-blue-50 border-blue-500 shadow-md" : "bg-white border-transparent shadow-sm hover:border-slate-200")} onClick={() => handleAddService(s)}>
                                    <div className="flex items-center gap-4">
                                      <div className={cn("p-2 rounded-xl", isAdded ? "bg-blue-500 text-white" : "bg-slate-100 text-slate-400 group-hover:bg-primary group-hover:text-white transition-colors")}>
                                        {s.type === 'formazione' ? <GraduationCap className="h-5 w-5" /> : <Layers className="h-5 w-5" />}
                                      </div>
                                      <div>
                                        <p className="font-bold text-slate-800">{s.name}</p>
                                        <p className="text-[10px] font-black text-primary uppercase">€{s.price.toLocaleString('it-IT')}</p>
                                      </div>
                                    </div>
                                    {isAdded ? <CheckCircle2 className="h-5 w-5 text-blue-500" /> : <PlusCircle className="h-5 w-5 text-slate-300 group-hover:text-primary" />}
                                  </div>
                                );
                              })}
                            </div>
                          </Tabs>
                        </>
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center text-center p-10 text-muted-foreground italic border-2 border-dashed rounded-[2.5rem]">
                          <LayoutGrid className="h-16 w-16 opacity-10 mb-4" />
                          <p className="text-lg font-bold">Seleziona una categoria a sinistra</p>
                          <p className="text-sm">Sfoglia il catalogo per aggiungere le prestazioni al contratto.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: CONFIGURAZIONE SERVIZI E CORSISTI */}
              {step === 3 && (
                <div className="space-y-10 animate-in fade-in duration-500">
                  {newContractItems.map((item, idx) => {
                    const isTraining = item.trainees !== undefined;
                    return (
                      <div key={item.serviceId} className="space-y-6">
                        <div className="flex flex-col md:flex-row md:items-center justify-between border-b-2 border-primary/10 pb-4 gap-4">
                          <div className="flex items-center gap-3">
                            <div className={cn("p-2 rounded-xl", isTraining ? "bg-primary text-white" : "bg-slate-100 text-slate-500")}>
                              {isTraining ? <GraduationCap className="h-5 w-5" /> : <Layers className="h-5 w-5" />}
                            </div>
                            <div>
                              <h3 className="font-black text-xl uppercase tracking-tighter">{item.name}</h3>
                              <p className="text-[10px] font-bold text-muted-foreground uppercase">
                                {isTraining ? "Calcolo quantità basato su partecipanti paganti" : "Configurazione parametri economici"}
                              </p>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-4 bg-white p-3 rounded-2xl border shadow-sm self-start md:self-auto">
                            <div className="space-y-1">
                              <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Prezzo Unitario</Label>
                              <div className="relative">
                                <Euro className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
                                <input 
                                  type="number" 
                                  className="h-8 w-28 pl-6 text-xs font-black bg-slate-50 border-none shadow-inner rounded-lg focus:ring-1 ring-primary outline-none" 
                                  value={item.price} 
                                  onChange={e => handleUpdateItem(idx, { price: Number(e.target.value) })}
                                />
                              </div>
                            </div>
                            <div className="space-y-1">
                              <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Quantità</Label>
                              <input 
                                type="number" 
                                className={cn(
                                  "h-8 w-16 text-center text-xs font-black bg-slate-50 border-none shadow-inner rounded-lg focus:ring-1 ring-primary outline-none",
                                  isTraining && "opacity-50 cursor-not-allowed bg-slate-100"
                                )}
                                value={item.qty} 
                                onChange={e => !isTraining && handleUpdateItem(idx, { qty: Number(e.target.value) })}
                                min={0}
                                readOnly={isTraining}
                              />
                            </div>
                            <div className="pl-4 border-l ml-2 flex flex-col justify-center">
                              <span className="text-[8px] font-black text-slate-400 uppercase">Totale Riga</span>
                              <p className="text-sm font-black text-primary">€{(item.price * item.qty).toLocaleString('it-IT')}</p>
                            </div>
                          </div>
                        </div>
                        
                        {isTraining && (
                          <div className="space-y-6 bg-slate-50/50 p-6 rounded-[2rem] border-2 border-dashed border-slate-200">
                            <div className="flex items-center justify-between">
                              <h4 className="text-xs font-black uppercase text-slate-500 flex items-center gap-2">
                                <Users className="h-4 w-4" /> Registro Partecipanti ({item.trainees?.length || 0})
                              </h4>
                              <div className="flex gap-2">
                                <Button variant="outline" size="sm" className="rounded-xl font-black text-[10px] uppercase gap-2 h-8 border-primary/20 text-primary bg-white" onClick={() => { setImportTargetItemIdx(idx); setIsImportTraineesOpen(true); }}>
                                  <Download className="h-3 w-3" /> Importa
                                </Button>
                                <Button variant="outline" size="sm" className="rounded-xl font-black text-[10px] uppercase gap-2 h-8 border-primary/20 text-primary bg-white" onClick={() => { setActiveItemForExtraction(idx); fileInputRef.current?.click(); }}>
                                  <Scan className="h-3 w-3" /> Scansiona AI
                                </Button>
                                <Button size="sm" className="rounded-xl font-black text-[10px] uppercase h-8" onClick={() => handleUpdateItem(idx, { trainees: [...(item.trainees || []), { id: `T-${Date.now()}`, name: "", isFree: false }] })}>
                                  <Plus className="h-3 w-3 mr-1.5" /> Aggiungi
                                </Button>
                              </div>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                              {item.trainees?.map((t, tIdx) => (
                                <Card key={t.id || tIdx} className={cn(
                                  "p-5 border-none shadow-lg relative group overflow-hidden transition-all",
                                  t.isFree ? "bg-slate-50 opacity-80" : "bg-white"
                                )}>
                                  <div className={cn("absolute top-0 left-0 w-1 h-full", t.isFree ? "bg-amber-400" : "bg-primary/20")} />
                                  <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                      <Label className="text-[9px] font-black uppercase text-slate-400">Corsista #{tIdx+1}</Label>
                                      <div className="flex items-center gap-2">
                                        <div className="flex items-center space-x-2 h-8 bg-white px-3 rounded-lg border border-slate-200">
                                          <Checkbox 
                                            id={`free-${idx}-${tIdx}`} 
                                            checked={t.isFree || false} 
                                            onCheckedChange={(checked) => {
                                              const next = [...(item.trainees || [])];
                                              next[tIdx].isFree = !!checked;
                                              handleUpdateItem(idx, { trainees: next });
                                            }}
                                          />
                                          <Label htmlFor={`free-${idx}-${tIdx}`} className="text-[9px] font-black uppercase text-slate-500 cursor-pointer">Omaggio</Label>
                                        </div>
                                        <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => {
                                          const next = [...(item.trainees || [])]; next.splice(tIdx, 1);
                                          handleUpdateItem(idx, { trainees: next });
                                        }}><Trash2 className="h-3.5 w-3.5" /></Button>
                                      </div>
                                    </div>
                                    <div className="space-y-2">
                                      <Input placeholder="Nominativo Completo" className="h-9 text-xs font-bold bg-slate-50 border-none shadow-inner" value={t.name} onChange={e => {
                                        const next = [...(item.trainees || [])]; next[tIdx].name = e.target.value;
                                        handleUpdateItem(idx, { trainees: next });
                                      }} />
                                      <Input placeholder="Mansione / Ruolo Aziendale" className="h-9 text-xs font-medium bg-slate-50 border-none shadow-inner" value={t.jobRole || ""} onChange={e => {
                                        const next = [...(item.trainees || [])]; next[tIdx].jobRole = e.target.value;
                                        handleUpdateItem(idx, { trainees: next });
                                      }} />
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                      <Input placeholder="Luogo di Nascita" className="h-8 text-[10px] bg-slate-50 border-none" value={t.birthPlace || ""} onChange={e => {
                                        const next = [...(item.trainees || [])]; next[tIdx].birthPlace = e.target.value;
                                        handleUpdateItem(idx, { trainees: next });
                                      }} />
                                      <Input type="date" className="h-8 text-[10px] bg-slate-50 border-none" value={t.birthDate || ""} onChange={e => {
                                        const next = [...(item.trainees || [])]; next[tIdx].birthDate = e.target.value;
                                        handleUpdateItem(idx, { trainees: next });
                                      }} />
                                    </div>
                                    <div className="grid grid-cols-1 gap-2">
                                      <Input placeholder="Email" type="email" className="h-8 text-[10px] bg-slate-50 border-none" value={t.email || ""} onChange={e => {
                                        const next = [...(item.trainees || [])]; next[tIdx].email = e.target.value;
                                        handleUpdateItem(idx, { trainees: next });
                                      }} />
                                      <Input placeholder="Telefono" className="h-8 text-[10px] bg-slate-50 border-none" value={t.phone || ""} onChange={e => {
                                        const next = [...(item.trainees || [])]; next[tIdx].phone = e.target.value;
                                        handleUpdateItem(idx, { trainees: next });
                                      }} />
                                    </div>
                                  </div>
                                </Card>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleExtractTrainees} />
                </div>
              )}

              {/* STEP 4: ECONOMICO */}
              {step === 4 && (
                <div className="max-w-5xl mx-auto space-y-10 animate-in fade-in duration-500">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="space-y-8">
                      <section className="space-y-4">
                        <h3 className="text-sm font-black uppercase text-primary tracking-widest flex items-center gap-2"><Percent className="h-4 w-4" /> Regolazioni Commerciali</h3>
                        <div className="bg-white p-8 rounded-[2rem] shadow-xl space-y-6">
                          <RadioGroup value={adjustmentType} onValueChange={(v: any) => setAdjustmentType(v)} className="flex gap-4">
                            <div className={cn("flex-1 p-4 rounded-2xl border-2 flex items-center gap-3 cursor-pointer transition-all", adjustmentType === 'discount' ? "bg-green-50 border-green-500" : "bg-white border-slate-100")} onClick={() => setAdjustmentType('discount')}>
                              <RadioGroupItem value="discount" id="discount" />
                              <Label htmlFor="discount" className="font-black text-xs uppercase cursor-pointer">Sconto</Label>
                            </div>
                            <div className={cn("flex-1 p-4 rounded-2xl border-2 flex items-center gap-3 cursor-pointer transition-all", adjustmentType === 'surcharge' ? "bg-red-50 border-red-500" : "bg-white border-slate-100")} onClick={() => setAdjustmentType('surcharge')}>
                              <RadioGroupItem value="surcharge" id="surcharge" />
                              <Label htmlFor="surcharge" className="font-black text-xs uppercase cursor-pointer">Maggiorazione</Label>
                            </div>
                          </RadioGroup>
                          <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-slate-400">Percentuale applicata (%)</Label>
                            <Input type="number" value={adjustmentPercentage} onChange={e => setAdjustmentPercentage(Number(e.target.value))} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner text-lg font-black" />
                          </div>
                        </div>
                      </section>

                      <section className="space-y-4">
                        <h3 className="text-sm font-black uppercase text-primary tracking-widest flex items-center gap-2"><Calculator className="h-4 w-4" /> Gestione Pagamenti</h3>
                        <div className="bg-white p-8 rounded-[2rem] shadow-xl space-y-6">
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label className="text-[10px] font-black uppercase text-slate-400">Acconto alla stipula</Label>
                              <Input type="number" value={initialPayment} onChange={e => setInitialPayment(Number(e.target.value))} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-black" />
                            </div>
                            <div className="space-y-2">
                              <Label className="text-[10px] font-black uppercase text-slate-400">Metodo Pagamento</Label>
                              <Select value={paymentMethod} onValueChange={(v: any) => setPaymentMethod(v)}>
                                <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="bonifico">Bonifico</SelectItem>
                                  <SelectItem value="assegno">Assegno</SelectItem>
                                  <SelectItem value="contanti">Contanti</SelectItem>
                                  <SelectItem value="carta">Carta di Credito</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>

                          {paymentMethod === 'bonifico' && (
                            <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl animate-in fade-in slide-in-from-top-1">
                              <p className="text-[10px] font-black uppercase text-blue-600 mb-1 flex items-center gap-2">
                                <Banknote className="h-3 w-3" /> IBAN per il versamento:
                              </p>
                              <p className="text-xs font-mono font-black text-primary select-all">
                                {IBAN_CHEMICHAL}
                              </p>
                            </div>
                          )}

                          {paymentMethod !== 'carta' && (
                            <div className="space-y-2 animate-in fade-in slide-in-from-top-1">
                              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Estremi del Pagamento (CRO, N. Assegno, etc.)</Label>
                              <Input 
                                placeholder="Inserisci riferimenti operativi..." 
                                className="h-11 rounded-xl bg-slate-50 border-none shadow-inner text-xs" 
                                value={paymentJustification}
                                onChange={e => setPaymentJustification(e.target.value)}
                              />
                            </div>
                          )}

                          <div className="space-y-4 pt-4 border-t">
                            <div className="flex items-center justify-between">
                              <div className="space-y-1">
                                <Label className="text-sm font-black uppercase">Dilazione di Pagamento</Label>
                                <p className="text-[10px] text-muted-foreground font-bold">Genera un piano rateale per il saldo residuo.</p>
                              </div>
                              <div className="flex items-center gap-2">
                                <Input type="number" className="w-16 h-10 rounded-lg text-center font-black" value={installmentCount} onChange={e => setInstallmentCount(Number(e.target.value))} min={1} max={24} />
                                <Button size="sm" className="rounded-lg h-10 px-4 font-black text-[10px] uppercase gap-2" onClick={handleGenerateInstallments} disabled={remainingBalance <= 0}>
                                  <Zap className="h-3.5 w-3.5" /> Genera
                                </Button>
                              </div>
                            </div>
                            
                            {installments.length > 0 && (
                              <div className="bg-slate-50 p-4 rounded-2xl space-y-2 max-h-[200px] overflow-y-auto shadow-inner border">
                                {installments.map((inst, i) => (
                                  <div key={i} className="flex items-center justify-between text-xs p-2 bg-white rounded-xl border shadow-sm">
                                    <span className="font-bold text-slate-500">Rata #{i+1} - {formatDisplayDate(inst.date)}</span>
                                    <span className="font-black text-primary">€{inst.amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </section>
                    </div>

                    <div className="space-y-8">
                      <h3 className="text-sm font-black uppercase text-primary tracking-widest">Riepilogo Fiscale</h3>
                      <Card className="bg-slate-900 text-white p-10 rounded-[3rem] shadow-2xl border-none space-y-8 relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-8 opacity-10"><Banknote className="h-32 w-32" /></div>
                        <div className="space-y-4 relative z-10">
                          <div className="flex justify-between items-center text-slate-400 font-bold uppercase text-xs tracking-widest">
                            <span>Imponibile Netto</span>
                            <span>€{totalNet.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                          </div>
                          <div className="flex justify-between items-center text-slate-400 font-bold uppercase text-xs tracking-widest">
                            <span>IVA (22%)</span>
                            <span>€{totalVat.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                          </div>
                          <Separator className="bg-white/10 my-6" />
                          <div className="flex justify-between items-end">
                            <div className="space-y-1">
                              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">Totale Contratto</p>
                              <p className="text-5xl font-black tracking-tighter italic">€{totalValue.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</p>
                            </div>
                          </div>
                        </div>
                        <div className="pt-6 border-t border-white/5 space-y-3 relative z-10">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-slate-400 uppercase">Acconto Stipula</span>
                            <span className="font-black text-green-400">€{initialPayment.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                          </div>
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-slate-400 uppercase">Residuo da Incassare</span>
                            <span className="font-black text-red-400">€{remainingBalance.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                          </div>
                        </div>
                      </Card>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 5: NOTE E ALLEGATI */}
              {step === 5 && (
                <div className="max-w-4xl mx-auto space-y-10 animate-in fade-in duration-500">
                  <div className="flex items-center gap-4">
                    <div className="p-4 bg-primary/10 text-primary rounded-2xl shadow-sm">
                      <Paperclip className="h-8 w-8" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-black">Note e Allegati Tecnici</h3>
                      <p className="text-slate-500 font-medium text-sm">Inserisci istruzioni per l'ufficio e carica i documenti necessari.</p>
                    </div>
                  </div>

                  <div className="grid gap-8">
                    <div className="space-y-3">
                      <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest ml-1">Istruzioni Operative per l'Ufficio</Label>
                      <Textarea 
                        placeholder="Inserisci qui eventuali note logistiche, scadenze specifiche o istruzioni per il personale che gestirà la commessa..." 
                        className="min-h-[200px] rounded-[2rem] border-none shadow-xl bg-white p-8 text-lg focus-visible:ring-primary/20 leading-relaxed"
                        value={officeNotes}
                        onChange={(e) => setOfficeNotes(e.target.value)}
                      />
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest ml-1">Documentazione Allegata (PDF / Immagini)</Label>
                        <div className="flex items-center gap-3">
                          {isUploadingAttachments && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
                          <Button variant="outline" size="sm" className="rounded-xl h-9 gap-2 font-bold bg-white" onClick={() => attachmentInputRef.current?.click()} disabled={isUploadingAttachments}>
                            <Upload className="h-4 w-4" /> {isUploadingAttachments ? "Elaborazione..." : "Sfoglia File"}
                          </Button>
                        </div>
                        <input type="file" multiple className="hidden" ref={attachmentInputRef} accept=".pdf,image/*" onChange={handleUploadAttachment} />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {contractAttachments.map((file, idx) => (
                          <div key={idx} className="flex items-center justify-between p-4 bg-white border border-slate-100 rounded-2xl shadow-sm group">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-slate-50 rounded-lg"><FileText className="h-5 w-5" /></div>
                              <div className="flex flex-col min-w-0">
                                <span className="text-xs font-black text-slate-700 truncate pr-2">{file.name}</span>
                                <span className="text-[9px] text-muted-foreground font-bold">{file.size}</span>
                              </div>
                            </div>
                            <div className="flex gap-1">
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => handleFileView(file.url!)}>
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => handleFileDownload(file.url!, file.name)}>
                                <FileDown className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleRemoveAttachment(idx)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                        {contractAttachments.length === 0 && (
                          <div className="col-span-2 border-2 border-dashed rounded-[2rem] p-12 flex flex-col items-center justify-center text-muted-foreground bg-slate-50/50">
                            <Paperclip className="h-10 w-10 opacity-10 mb-2" />
                            <p className="text-sm font-bold opacity-40 italic">Nessun file allegato a questa commessa.</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 6: FIRMA */}
              {step === 6 && (
                <div className="max-w-2xl mx-auto space-y-10 animate-in fade-in duration-500">
                  <div className="text-center space-y-2">
                    <div className="inline-flex p-4 bg-green-100 text-green-600 rounded-3xl mb-2">
                      <CheckCircle2 className="h-12 w-12" />
                    </div>
                    <h3 className="text-3xl font-black">Finalizzazione Contratto</h3>
                    <p className="text-slate-500 font-medium">Scegli la modalità di validazione del contratto.</p>
                  </div>

                  <Card className="bg-white p-10 rounded-[3rem] shadow-2xl space-y-8 border-none">
                    <div className="flex items-center justify-between">
                      <Label className="text-lg font-black flex items-center gap-3"><FileText className="h-6 w-6 text-primary" /> Firma del Committente</Label>
                      <Tabs value={signatureMethod} onValueChange={(v: any) => setSignatureMethod(v)} className="w-auto">
                        <TabsList className="bg-slate-100 p-1 rounded-xl">
                          <TabsTrigger value="grafica" className="text-[10px] font-black uppercase">Grafica</TabsTrigger>
                          <TabsTrigger value="otp" className="text-[10px] font-black uppercase">WhatsApp</TabsTrigger>
                          <TabsTrigger value="email_otp" className="text-[10px] font-black uppercase">Email</TabsTrigger>
                        </TabsList>
                      </Tabs>
                    </div>

                    {signatureMethod === 'grafica' && (
                      <div className="space-y-6 flex flex-col items-center">
                        <div className="relative bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem] w-full h-[250px] overflow-hidden shadow-inner">
                          <canvas ref={canvasRef} width={500} height={250} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={()=>setIsDrawing(false)} onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={()=>setIsDrawing(false)} className="w-full h-full cursor-crosshair touch-none" />
                        </div>
                        <Button variant="ghost" size="sm" className="text-destructive font-black uppercase text-[10px]" onClick={()=>{const ctx=canvasRef.current?.getContext('2d');ctx?.clearRect(0,0,500,250);setHasSignature(false);}}>Pulisci Firma</Button>
                      </div>
                    )}

                    {signatureMethod === 'otp' && (
                      <div className="space-y-6">
                        <div className="p-6 bg-green-50/50 border-2 border-dashed border-green-100 rounded-3xl text-center space-y-3">
                          <div className="h-10 w-10 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                            <Smartphone className="h-6 w-6 text-green-600" />
                          </div>
                          <div className="space-y-1">
                            <p className="text-sm font-black text-slate-700">Validazione tramite WhatsApp</p>
                            <p className="text-[10px] font-bold text-slate-500 uppercase">Destinatario: {allClients.find(c => c.id === selectedClientId)?.phone || "N/D"}</p>
                          </div>
                        </div>
                        {!isOtpSent ? (
                          <Button className="w-full h-14 bg-green-600 hover:bg-green-700 text-white font-black rounded-2xl shadow-lg shadow-green-100" onClick={handleSendOtpViaWhatsApp} disabled={!selectedClientId}>
                            Genera e Invia Codice WhatsApp
                          </Button>
                        ) : (
                          <div className="space-y-4 animate-in zoom-in-95">
                            <Label className="text-[10px] uppercase font-black text-center block text-muted-foreground">Codice inviato! Inseriscilo qui sotto</Label>
                            <Input placeholder="••••••" className="h-16 text-center text-3xl font-black rounded-2xl tracking-[0.5em] border-green-200 shadow-xl" value={enteredOtpCode} onChange={e=>setEnteredOtpCode(e.target.value)} maxLength={6} />
                            {enteredOtpCode === randomOtpCode && (
                              <div className="text-green-600 font-bold text-center flex items-center justify-center gap-2 animate-in fade-in slide-in-from-bottom-2">
                                <CheckCircle2 className="h-4 w-4" /> Firma Validata via WhatsApp
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {signatureMethod === 'email_otp' && (
                      <div className="space-y-6">
                        <div className="p-6 bg-blue-50/50 border-2 border-dashed border-blue-100 rounded-3xl text-center space-y-3">
                          <div className="h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                            <Mail className="h-6 w-6 text-blue-600" />
                          </div>
                          <div className="space-y-1">
                            <p className="text-sm font-black text-slate-700">Validazione tramite Email</p>
                            <p className="text-[10px] font-bold text-slate-500 uppercase">Email: {allClients.find(c => c.id === selectedClientId)?.email || "N/D"}</p>
                          </div>
                        </div>
                        {!isEmailOtpSent ? (
                          <Button className="w-full h-14 bg-primary text-white font-black rounded-2xl shadow-lg shadow-primary/20" onClick={handleSendOtpViaEmail} disabled={!selectedClientId}>
                            Genera e Invia Codice Email
                          </Button>
                        ) : (
                          <div className="space-y-4 animate-in zoom-in-95">
                            <Label className="text-[10px] uppercase font-black text-center block text-muted-foreground">Inserisci il codice ricevuto dal cliente</Label>
                            <Input placeholder="••••••" className="h-16 text-center text-3xl font-black rounded-2xl tracking-[0.5em] border-primary/20 shadow-xl" value={enteredEmailOtpCode} onChange={e=>setEnteredEmailOtpCode(e.target.value)} maxLength={6} />
                            {enteredEmailOtpCode === randomEmailOtpCode && (
                              <div className="text-green-600 font-bold text-center flex items-center justify-center gap-2 animate-in fade-in slide-in-from-bottom-2">
                                <CheckCircle2 className="h-4 w-4" /> Firma Elettronica Validata
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </Card>
                </div>
              )}
            </div>
            
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => step > 1 ? setStep(step - 1) : setIsNewJobOpen(false)} disabled={isUploadingAttachments}>
                {step === 1 ? "Annulla" : "Indietro"}
              </Button>
              {step < 6 ? (
                <Button className="font-black px-10 rounded-2xl h-12 shadow-lg gap-2" onClick={() => { if(step === 1 && !selectedClientId) return; setStep(step + 1); }} disabled={step === 5 && isUploadingAttachments}>
                  Prosegui <ChevronRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button onClick={handleSaveJob} disabled={isUploadingAttachments || (signatureMethod === 'grafica' && !hasSignature) || (signatureMethod === 'email_otp' && enteredEmailOtpCode !== randomEmailOtpCode) || (signatureMethod === 'otp' && enteredOtpCode !== randomOtpCode)} className="bg-primary text-white font-black px-12 rounded-2xl shadow-xl h-14 transition-all hover:scale-105 active:scale-95">
                  {isUploadingAttachments ? "Elaborazione File..." : "Finalizza e Salva"} <Send className="h-5 w-5 ml-2" />
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Assegnazione Commessa */}
        <Dialog open={isAssignmentModalOpen} onOpenChange={setIsAssignmentModalOpen}>
          <DialogContent className="sm:max-w-[800px] h-[85vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><UserCog className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black">Pianificazione Commessa</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary">Protocollo: {allJobs.find(j=>j.id===assigningContractId)?.id}</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-10 bg-slate-50/30">
              <div className="space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Data Scadenza Operativa</Label>
                    <Input type="date" value={assignDeadline} onChange={e=>setAssignDeadline(e.target.value)} className="h-12 rounded-xl bg-white border-none shadow-xl font-bold" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Responsabili Assegnati</Label>
                    <div className="bg-white p-4 rounded-xl shadow-xl space-y-2 max-h-[150px] overflow-y-auto">
                      {users.filter(u=>u.role==='ufficio' || u.role==='superadmin').map(u=>(
                        <div key={u.id} className="flex items-center space-x-3 p-2 rounded-lg hover:bg-slate-50 transition-colors">
                          <Checkbox id={`user-${u.id}`} checked={assignUsers.includes(u.id)} onCheckedChange={(checked)=>{
                            if(checked) setAssignUsers([...assignUsers, u.id]);
                            else setAssignUsers(assignUsers.filter(id=>id!==u.id));
                          }} />
                          <Label htmlFor={`user-${u.id}`} className="flex-1 cursor-pointer font-bold text-sm">{u.name}</Label>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Checklist Operativa Globale</Label>
                  <div className="flex gap-2">
                    <Input placeholder="Nuova voce di controllo..." value={newChecklistItemLabel} onChange={e=>setNewChecklistItemLabel(e.target.value)} onKeyDown={e=>e.key==='Enter' && handleAddChecklistItem()} className="h-12 rounded-xl bg-white border-none shadow-xl" />
                    <Button onClick={handleAddChecklistItem} className="h-12 px-6 rounded-xl shadow-lg"><Plus className="h-4 w-4" /></Button>
                  </div>
                  <div className="space-y-2">
                    {assignChecklist.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-4 bg-white rounded-2xl shadow-sm border border-transparent hover:border-primary/20 transition-all group">
                        <div className="flex items-center gap-3">
                          <Checkbox checked={item.completed} onCheckedChange={() => handleToggleChecklistItem(item.id)} />
                          <span className={cn("text-sm font-bold", item.completed && "line-through text-muted-foreground")}>{item.label}</span>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemoveChecklistItem(item.id)}><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4 pt-6 border-t">
                  <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Stato dei singoli servizi e checklist dedicate</Label>
                  <div className="grid gap-6">
                    {localContractItems.map((item, idx) => (
                      <Card key={idx} className="border-none shadow-sm overflow-hidden">
                        <div className="p-4 bg-slate-50/50 flex items-center justify-between border-b">
                          <span className="font-black text-xs uppercase text-slate-700">{item.name}</span>
                          <Select value={item.status} onValueChange={(v)=>handleUpdateItemStatus(idx, v)}>
                            <SelectTrigger className="h-8 w-32 bg-white text-[10px] font-black uppercase rounded-lg">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">In attesa</SelectItem>
                              <SelectItem value="in_progress">In corso</SelectItem>
                              <SelectItem value="completed">Eseguito</SelectItem>
                              <SelectItem value="suspended">Sospeso</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="p-4 bg-white space-y-3">
                          <div className="flex gap-2">
                            <Input 
                              placeholder="Aggiungi procedura specifica per questo servizio..." 
                              className="h-9 text-[10px] rounded-lg" 
                              value={newSubChecklistLabel[idx] || ""} 
                              onChange={e => setNewSubChecklistLabel({...newSubChecklistLabel, [idx]: e.target.value})}
                              onKeyDown={e => e.key === 'Enter' && handleAddItemChecklist(idx)}
                            />
                            <Button size="icon" variant="outline" className="h-9 w-9 rounded-lg" onClick={() => handleAddItemChecklist(idx)}>
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                          <div className="space-y-1.5">
                            {(item.operationalChecklist || []).map((chk) => (
                              <div key={chk.id} className="flex items-center justify-between p-2 bg-slate-50/50 rounded-lg group/sub">
                                <div className="flex items-center gap-2">
                                  <Checkbox checked={chk.completed} onCheckedChange={() => handleToggleItemChecklist(idx, chk.id)} />
                                  <span className={cn("text-[10px] font-medium", chk.completed && "line-through text-muted-foreground")}>{chk.label}</span>
                                </div>
                                <Button variant="ghost" size="icon" className="h-5 w-5 text-destructive opacity-0 group-hover/sub:opacity-100" onClick={() => handleRemoveItemChecklist(idx, chk.id)}>
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={()=>setIsAssignmentModalOpen(false)} className="font-bold">Annulla</Button>
              <Button onClick={handleSaveAssignment} className="font-black px-10 rounded-2xl h-12 shadow-lg shadow-primary/20">Salva Pianificazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Importazione Partecipanti */}
        <Dialog open={isImportTraineesOpen} onOpenChange={setIsImportTraineesOpen}>
          <DialogContent className="sm:max-w-[500px] h-[60vh] flex flex-col p-0">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <DialogTitle className="font-black uppercase text-primary text-lg flex items-center gap-2">
                <Download className="h-5 w-5" /> Importa Corsisti
              </DialogTitle>
              <DialogDescription className="text-[10px] font-bold uppercase">Seleziona dai partecipanti inseriti negli altri servizi</DialogDescription>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-3">
                {currentSessionTrainees.length > 0 ? currentSessionTrainees.map((t, idx) => (
                  <div key={t.id || idx} className="p-4 rounded-xl border bg-white shadow-sm flex items-center justify-between group hover:ring-2 ring-primary/10 transition-all cursor-pointer" onClick={() => handleImportParticipant(t)}>
                    <div>
                      <p className="font-black text-sm uppercase">{t.name}</p>
                      <p className="text-[10px] text-muted-foreground font-bold">{formatDisplayDate(t.birthDate)} - {t.birthPlace}</p>
                    </div>
                    <Button size="sm" variant="ghost" className="text-primary font-black text-[10px] uppercase opacity-0 group-hover:opacity-100">
                      Importa <Plus className="h-3.5 w-3.5 ml-1" />
                    </Button>
                  </div>
                )) : (
                  <div className="text-center py-10 italic text-muted-foreground text-sm">Nessun altro partecipante registrato nella sessione.</div>
                )}
              </div>
            </div>
            <DialogFooter className="p-4 border-t bg-slate-50/50">
              <Button variant="outline" className="w-full font-bold" onClick={() => setIsImportTraineesOpen(false)}>Chiudi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Nuova Anagrafica Rapida */}
        <Dialog open={isNewClientModalOpen} onOpenChange={setIsNewClientModalOpen}>
          <DialogContent className="sm:max-w-[800px] h-[80vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary text-white rounded-xl shadow-lg"><UserPlus className="h-6 w-6" /></div>
                <div>
                  <DialogTitle className="text-xl font-black">Nuova Anagrafica Rapida</DialogTitle>
                  <DialogDescription className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest">Inserimento cliente e associazione team</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-8">
              <ClientForm formData={newClientFormData} setFormData={setNewClientFormData} />
            </div>
            <DialogFooter className="p-6 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={() => setIsNewClientModalOpen(false)} className="font-bold">Annulla</Button>
              <Button onClick={handleSaveQuickClient} className="font-black px-10 rounded-xl h-12 shadow-lg shadow-primary/20 gap-2">
                Registra e Seleziona <Check className="h-4 w-4" />
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Visualizzazione Contratto */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">Protocollo {allJobs.find(j => j.id === viewingContractId)?.id}</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-sidebar-foreground tracking-wide">Dettaglio Commessa Contrattuale</DialogDescription>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" className="gap-2 font-black text-[10px] uppercase rounded-xl h-10 px-5 shadow-sm bg-white" onClick={() => downloadPdf('contract-export-hidden-unified', `Contratto_${viewingContractId}.pdf`)} disabled={isExporting}>
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} PDF
                  </Button>
                </div>
              </div>
            </DialogHeader>
            {allJobs.find(j => j.id === viewingContractId) && (
              <Tabs defaultValue="anteprima" className="flex-1 flex flex-col overflow-hidden">
                <div className="px-8 bg-white border-b shadow-sm">
                  <TabsList className="bg-transparent h-14 p-0 gap-8">
                    <TabsTrigger value="anteprima" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><Eye className="h-4 w-4" /> Documento</TabsTrigger>
                    <TabsTrigger value="formazione" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><GraduationCap className="h-4 w-4" /> Corsisti</TabsTrigger>
                    <TabsTrigger value="pagamenti" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><Wallet className="h-4 w-4" /> Pagamenti</TabsTrigger>
                    <TabsTrigger value="note" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><Paperclip className="h-4 w-4" /> Note & Allegati</TabsTrigger>
                    <TabsTrigger value="chat" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><MessageSquare className="h-4 w-4" /> Chat Interna</TabsTrigger>
                  </TabsList>
                </div>
                <div className="flex-1 overflow-hidden bg-slate-100/50">
                  <TabsContent value="anteprima" className="h-full m-0 p-8 overflow-y-auto">
                    {(() => {
                      const contract = allJobs.find(j => j.id === viewingContractId)!;
                      const client = allClients.find(c => c.id === contract.clientId);
                      const subtotalValue = contract.items?.reduce((acc, item) => acc + (item.price * item.qty), 0) || 0;
                      const adjValue = (subtotalValue * ((contract.adjustmentPercentage || 0) / 100));
                      const totalNetValue = contract.adjustmentType === 'discount' ? Math.max(0, subtotalValue - adjValue) : subtotalValue + adjValue;
                      const totalVatValue = totalNetValue * 0.22;
                      
                      return (
                        <div className="max-w-4xl mx-auto py-10 bg-white shadow-xl p-16 min-h-[1100px] border border-slate-200 relative rounded-lg text-slate-800 flex flex-col">
                          <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
                          <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
                            <div className="space-y-2">{logo && <img src={logo.imageUrl} alt="Logo" width="140" className="mb-4 object-contain" />}<h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2><p className="text-[10px] leading-relaxed text-slate-500 font-bold max-w-[250px]">Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />P.IVA 01787260767 - Numero Verde 800980404</p></div>
                            <div className="text-right space-y-1"><h1 className="text-4xl font-black tracking-tighter uppercase text-slate-900">Contratto</h1><p className="text-sm font-black text-primary">RIF: {contract.id}</p><p className="text-[10px] font-bold text-slate-400">Emesso il {formatDisplayDate(contract.startDate)}</p></div>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-12 mb-12">
                            <div className="space-y-3">
                              <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Committente</h3>
                              <div className="space-y-0.5">
                                <p className="text-lg font-black text-slate-800">{client?.name}</p>
                                <p className="text-xs text-slate-500 font-medium">{client?.address}</p>
                                <p className="text-xs text-slate-500 font-medium">{client?.city} ({client?.province})</p>
                              </div>
                            </div>
                            <div className="space-y-3 text-right">
                              <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Referente Chemichal</h3>
                              <p className="text-sm font-black text-slate-800">{users.find(u => u.id === contract.createdBy)?.name}</p>
                            </div>
                          </div>

                          <div className="border rounded-xl overflow-hidden mb-8">
                            <Table>
                              <TableHeader className="bg-slate-50">
                                <TableRow>
                                  <TableHead className="text-[10px] font-black uppercase py-4 pl-6">Servizio</TableHead>
                                  <TableHead className="text-[10px] font-black text-right uppercase">Costo Unit.</TableHead>
                                  <TableHead className="text-[10px] font-black text-center uppercase">Qtà</TableHead>
                                  <TableHead className="text-[10px] font-black text-right uppercase pr-6">Totale</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {contract.items?.map((item, idx) => (
                                  <TableRow key={idx} className="border-b border-slate-100 last:border-0">
                                    <TableCell className="text-xs font-black py-5 pl-6">{item.name}</TableCell>
                                    <TableCell className="text-xs text-right font-medium text-slate-600">€{item.price.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>
                                    <TableCell className="text-xs text-center font-bold">{item.qty}</TableCell>
                                    <TableCell className="text-xs text-right font-black pr-6">€{(item.price * item.qty).toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>

                          <div className="grid grid-cols-2 gap-8 mb-8">
                            <div className="space-y-4">
                              <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 space-y-3">
                                <h4 className="text-[10px] font-black uppercase text-primary tracking-widest">Metodiche di Pagamento</h4>
                                <div className="space-y-2">
                                  <p className="text-xs font-bold text-slate-700 flex items-center gap-2">
                                    <CreditCard className="h-3 w-3 text-slate-400" /> Metodo: <span className="uppercase text-primary">{contract.paymentMethod}</span>
                                  </p>
                                  {(contract.initialPayment !== undefined && contract.initialPayment > 0) ? (
                                    <p className="text-xs font-bold text-slate-700 flex items-center gap-2">
                                      <CheckCircle2 className="h-3 w-3 text-green-500" /> Acconto versato: <span className="text-green-600">€{contract.initialPayment.toLocaleString('it-IT')}</span>
                                    </p>
                                  ) : (
                                    <p className="text-xs font-medium text-slate-400 italic">Nessun acconto versato alla stipula</p>
                                  )}
                                  {contract.installments && contract.installments.length > 0 ? (
                                    <p className="text-xs font-bold text-slate-700 flex items-center gap-2">
                                      <Calendar className="h-3 w-3 text-blue-500" /> Piano Rateale: <span>{contract.installments.length} rate mensili</span>
                                    </p>
                                  ) : (
                                    <p className="text-xs font-medium text-slate-400 italic">Pagamento in soluzione unica</p>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="space-y-2 bg-slate-50 p-8 rounded-2xl border-2 border-dashed">
                              <div className="flex justify-between items-center text-xs font-bold text-slate-500">
                                <span className="uppercase tracking-widest">Imponibile Netto</span>
                                <span>€{totalNetValue.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                              </div>
                              <div className="flex justify-between items-center text-xs font-bold text-slate-500">
                                <span className="uppercase tracking-widest">IVA (22%)</span>
                                <span>€{totalVatValue.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                              </div>
                              <Separator className="my-4 bg-slate-200" />
                              <div className="flex justify-between items-center">
                                <span className="text-lg font-black uppercase tracking-tighter text-slate-900">Totale Contratto</span>
                                <span className="text-3xl font-black text-primary tracking-tighter">€{contract.value.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
                              </div>
                            </div>
                          </div>

                          {contract.paymentMethod === 'bonifico' && (
                            <div className="mb-12 p-6 bg-blue-50/50 border-2 border-dashed border-blue-100 rounded-2xl">
                              <p className="text-[10px] font-black uppercase text-blue-600 mb-2 flex items-center gap-2">
                                <Banknote className="h-3 w-3" /> Coordinate per il pagamento (Bonifico Bancario)
                              </p>
                              <p className="text-xs font-bold text-slate-700">Intestatario: <span className="font-black">Chemichal S.p.A.</span></p>
                              <p className="text-sm font-mono font-black text-primary mt-1">IBAN: {IBAN_CHEMICHAL}</p>
                            </div>
                          )}

                          <div className="mt-16 pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200">
                            <div className="flex-1">
                              <p className="text-[9px] font-black uppercase text-slate-400 mb-12">Firma del Committente</p>
                              {contract.signature?.data && <img src={contract.signature.data} alt="Firma" className="h-16 object-contain" />}
                              {contract.signature?.method === 'email_otp' && (
                                <div className="text-[10px] font-black text-green-600 italic p-4 bg-green-50 rounded-2xl border border-green-100">Validato tramite OTP Email</div>
                              )}
                              {contract.signature?.method === 'otp' && (
                                <div className="text-[10px] font-black text-green-600 italic p-4 bg-green-50 rounded-2xl border border-green-100">Validato tramite OTP WhatsApp</div>
                              )}
                            </div>
                            <div className="flex-1 text-right">
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </TabsContent>
                  <TabsContent value="formazione" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-5xl mx-auto space-y-8">
                      <div className="flex justify-end mb-4">
                        <Button variant="outline" size="sm" className="gap-2 font-black text-[10px] uppercase rounded-xl h-10 px-5 shadow-sm bg-white" onClick={() => downloadPdf('trainees-export-hidden-unified', `Partecipanti_${viewingContractId}.pdf`)} disabled={isExportingTrainees}>
                          {isExportingTrainees ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Scarica Elenco
                        </Button>
                      </div>
                      {allJobs.find(j => j.id === viewingContractId)?.items?.filter(it => (it.trainees?.length || 0) > 0).map((item, sIdx) => (
                        <div key={sIdx} className="space-y-4">
                          <h4 className="font-black text-primary uppercase text-sm border-b pb-2">{item.name}</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {item.trainees?.map((t, tIdx) => (
                              <Card key={t.id || tIdx} className="p-4 bg-white shadow-sm border-none">
                                <p className="font-black text-sm uppercase">{t.name}</p>
                                <div className="text-[10px] text-muted-foreground mt-2 space-y-1">
                                  {t.jobRole && <p className="font-black text-primary uppercase">{t.jobRole}</p>}
                                  <p className="flex items-center gap-1.5"><Calendar className="h-3 w-3" /> {formatDisplayDate(t.birthDate)} - {t.birthPlace}</p>
                                  {t.email && <p className="flex items-center gap-1.5"><Mail className="h-3 w-3" /> {t.email}</p>}
                                  {t.phone && <p className="flex items-center gap-1.5"><Phone className="h-3 w-3" /> {t.phone}</p>}
                                  {t.isFree && <Badge variant="secondary" className="bg-amber-100 text-amber-700 border-none font-black text-[8px] uppercase px-1.5 h-4 mt-1">Omaggio</Badge>}
                                </div>
                              </Card>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </TabsContent>
                  <TabsContent value="pagamenti" className="h-full m-0 p-8 overflow-y-auto">
                    {(() => {
                      const contract = allJobs.find(j => j.id === viewingContractId);
                      if (!contract) return null;
                      
                      const totalPaid = (contract.initialPayment || 0) + 
                                       (contract.payments?.reduce((acc, p) => acc + p.amount, 0) || 0) + 
                                       (contract.installments?.reduce((acc, i) => i.paid ? acc + i.amount : acc, 0) || 0);
                      const balance = Math.max(0, contract.value - totalPaid);

                      return (
                        <div className="max-w-5xl mx-auto space-y-10">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <Card className="p-6 border-none shadow-sm bg-white">
                              <p className="text-[10px] font-black uppercase text-slate-500 mb-2 tracking-widest">Valore Totale</p>
                              <p className="text-3xl font-black text-slate-800">€{contract.value.toLocaleString('it-IT')}</p>
                            </Card>
                            <Card className="p-6 border-none shadow-sm bg-white">
                              <p className="text-[10px] font-black uppercase text-green-600 mb-2 tracking-widest">Somma Incassata</p>
                              <p className="text-3xl font-black text-green-600">€{totalPaid.toLocaleString('it-IT')}</p>
                            </Card>
                            <Card className="p-6 border-none shadow-sm bg-white">
                              <p className="text-[10px] font-black uppercase text-red-600 mb-2 tracking-widest">Residuo a Saldo</p>
                              <p className="text-3xl font-black text-red-600">€{balance.toLocaleString('it-IT')}</p>
                            </Card>
                          </div>

                          {isAdminOrOffice && (
                            <div className="flex gap-3">
                              <Button className="rounded-xl font-bold gap-2" onClick={() => setIsAddPaymentOpen(true)}>
                                <Plus className="h-4 w-4" /> Registra Incasso
                              </Button>
                              {(!contract.installments || contract.installments.length === 0) && balance > 0 && (
                                <Button variant="outline" className="rounded-xl font-bold gap-2 border-primary/20 text-primary" onClick={() => setIsCreateInstallmentsOpen(true)}>
                                  <Calculator className="h-4 w-4" /> Genera Piano Rateale
                                </Button>
                              )}
                            </div>
                          )}

                          <div className="space-y-4">
                            <h3 className="text-sm font-black uppercase text-slate-500 flex items-center gap-2">
                              <History className="h-4 w-4" /> Storico Incassi Registrati
                            </h3>
                            <div className="border rounded-2xl overflow-hidden bg-white shadow-sm">
                              <Table>
                                <TableHeader className="bg-slate-50/50">
                                  <TableRow>
                                    <TableHead className="font-bold text-[10px] uppercase">Data</TableHead>
                                    <TableHead className="font-bold text-[10px] uppercase">Metodo</TableHead>
                                    <TableHead className="font-bold text-[10px] uppercase">Note</TableHead>
                                    <TableHead className="text-right font-bold text-[10px] uppercase">Importo</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {(contract.initialPayment !== undefined && contract.initialPayment > 0) ? (
                                    <TableRow>
                                      <TableCell className="text-xs font-bold">{formatDisplayDate(contract.startDate)}</TableCell>
                                      <TableCell className="text-xs uppercase font-black text-primary">Acconto</TableCell>
                                      <TableCell className="text-xs text-muted-foreground italic">Versato alla stipula ({contract.paymentMethod})</TableCell>
                                      <TableCell className="text-right font-black text-green-600">€{contract.initialPayment.toLocaleString('it-IT')}</TableCell>
                                    </TableRow>
                                  ) : null}
                                  {(contract.payments || []).map((p) => (
                                    <TableRow key={p.id}>
                                      <TableCell className="text-xs font-medium">{formatDisplayDate(p.date)}</TableCell>
                                      <TableCell className="text-xs uppercase font-bold text-slate-500">{p.method}</TableCell>
                                      <TableCell className="text-xs text-slate-600">{p.note || '—'}</TableCell>
                                      <TableCell className="text-right font-black text-green-600">€{p.amount.toLocaleString('it-IT')}</TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </div>
                          </div>

                          {contract.installments && contract.installments.length > 0 && (
                            <div className="space-y-4">
                              <h3 className="text-sm font-black uppercase text-slate-500 flex items-center gap-2">
                                <Calendar className="h-4 w-4" /> Piano Scadenze Rateali
                              </h3>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {contract.installments.map((inst, i) => (
                                  <Card key={i} className={cn(
                                    "border shadow-sm transition-all",
                                    inst.paid ? "bg-green-50/50 border-green-100" : "bg-white border-slate-100"
                                  )}>
                                    <CardContent className="p-4">
                                      <div className="flex justify-between items-start mb-4">
                                        <div className="space-y-1">
                                          <p className="text-[10px] font-black uppercase text-muted-foreground">Rata #{i+1}</p>
                                          <p className="text-sm font-bold text-slate-700">{formatDisplayDate(inst.date)}</p>
                                        </div>
                                        <Badge variant={inst.paid ? 'default' : 'outline'} className={cn(
                                          "uppercase text-[8px] font-black",
                                          inst.paid ? "bg-green-600" : "text-slate-400"
                                        )}>
                                          {inst.paid ? 'Incassata' : 'In attesa'}
                                        </Badge>
                                      </div>
                                      <div className="flex justify-between items-center">
                                        <p className="text-lg font-black text-primary">€{inst.amount.toLocaleString('it-IT')}</p>
                                        {isAdminOrOffice && !inst.paid && (
                                          <div className="flex items-center space-x-2">
                                            <Checkbox 
                                              id={`paid-${i}`} 
                                              onCheckedChange={(checked) => {
                                                if (checked) {
                                                  setSelectedInstallmentIdx(i);
                                                  setIsConfirmInstallmentOpen(true);
                                                }
                                              }}
                                            />
                                            <Label htmlFor={`paid-${i}`} className="text-[9px] font-black uppercase cursor-pointer">Segna Pagata</Label>
                                          </div>
                                        )}
                                        {inst.paid && inst.paidDate && (
                                          <span className="text-[9px] font-bold text-green-600 uppercase italic">Saldato il {formatDisplayDate(inst.paidDate)}</span>
                                        )}
                                      </div>
                                    </CardContent>
                                  </Card>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </TabsContent>
                  <TabsContent value="note" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-4xl mx-auto space-y-10">
                      <div className="space-y-4">
                        <h3 className="text-sm font-black uppercase text-primary tracking-widest flex items-center gap-2">
                          <Info className="h-4 w-4" /> Note Operative per l'Ufficio
                        </h3>
                        <Card className="p-8 border-none shadow-sm bg-white rounded-[2rem]">
                          <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">
                            {allJobs.find(j => j.id === viewingContractId)?.officeNotes || "Nessuna nota aggiuntiva inserita dal consulente."}
                          </p>
                        </Card>
                      </div>

                      <div className="space-y-4">
                        <h3 className="text-sm font-black uppercase text-primary tracking-widest flex items-center gap-2">
                          <Paperclip className="h-4 w-4" /> Fascicolo Digitale Allegati
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {allJobs.find(j => j.id === viewingContractId)?.attachments?.map((file, i) => (
                            <div key={i} className="flex items-center justify-between p-5 bg-white border border-slate-100 rounded-3xl shadow-sm group hover:ring-2 ring-primary/10 transition-all">
                              <div className="flex items-center gap-4">
                                <div className="p-3 bg-slate-50 rounded-xl"><FileText className="h-6 w-6 text-slate-400" /></div>
                                <div className="flex flex-col">
                                  <span className="text-sm font-black text-slate-700 truncate max-w-[180px]">{file.name}</span>
                                  <span className="text-[10px] text-muted-foreground uppercase font-black">{file.size}</span>
                                </div>
                              </div>
                              <div className="flex gap-1">
                                <Button variant="ghost" size="icon" className="h-10 w-10 text-primary" onClick={() => handleFileView(file.url!)}>
                                  <Eye className="h-5 w-5" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-10 w-10 text-primary" onClick={() => handleFileDownload(file.url!, file.name)}>
                                  <FileDown className="h-5 w-5" />
                                </Button>
                              </div>
                            </div>
                          ))}
                          {(!allJobs.find(j => j.id === viewingContractId)?.attachments || allJobs.find(j => j.id === viewingContractId)?.attachments?.length === 0) && (
                            <div className="col-span-2 py-12 text-center text-muted-foreground italic bg-slate-50/50 rounded-3xl border-2 border-dashed">
                              Nessun allegato presente in questa commessa.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </TabsContent>
                  <TabsContent value="chat" className="h-full m-0 p-8 flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto mb-6 space-y-6">
                      {(allJobs.find(j => j.id === viewingContractId)?.internalMessages || []).map((msg, i) => (
                        <div key={i} className={cn("flex flex-col max-w-[85%]", msg.authorId === currentUserProfile?.id ? "ml-auto items-end" : "mr-auto items-start")}>
                          <div className={cn("px-5 py-4 rounded-3xl shadow-sm text-sm font-medium", msg.authorId === currentUserProfile?.id ? "bg-primary text-white rounded-tr-none" : "bg-white text-slate-700 rounded-tl-none")}>{msg.text}</div>
                          <div className="flex items-center gap-2 mt-1 px-2">
                            <span className="text-[9px] text-slate-400 font-black uppercase">{users.find(u => u.id === msg.authorId)?.name}</span>
                            <span className="text-[9px] text-slate-300 font-bold uppercase">• {msg.date}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="max-w-4xl mx-auto w-full flex gap-3 items-center bg-white p-2 rounded-3xl border-2 shadow-lg">
                      <Input placeholder="Digita un messaggio interno..." className="border-none h-12 px-4 shadow-none" value={chatMessage} onChange={e => setChatMessage(e.target.value)} />
                      <Button size="icon" className="rounded-2xl h-12 w-12" onClick={() => {
                        if (!viewingContractId || !chatMessage.trim() || !currentUserProfile) return;
                        const contract = allJobs.find(j => j.id === viewingContractId)!;
                        const messages = [...(contract.internalMessages || []), { id: Date.now().toString(), text: chatMessage, date: format(new Date(), 'dd/MM HH:mm'), authorId: currentUserProfile.id }];
                        updateJob(viewingContractId, JSON.parse(JSON.stringify({ internalMessages: messages })));
                        setChatMessage("");
                      }} disabled={!chatMessage.trim()}><Send className="h-5 w-5" /></Button>
                    </div>
                  </TabsContent>
                </div>
              </Tabs>
            )}

            {/* HIDDEN EXPORT CONTAINERS INSIDE DIALOG FOR DATA STABILITY */}
            <div className="fixed -left-[9999px] top-0 pointer-events-none opacity-0">
              {allJobs.find(j => j.id === viewingContractId) && (
                <div id="contract-export-hidden-unified" className="bg-white p-16 w-[800px] text-slate-800 flex flex-col min-h-[1100px]">
                  {(() => {
                    const contract = allJobs.find(j => j.id === viewingContractId)!;
                    const client = allClients.find(c => c.id === contract.clientId);
                    const subt = contract.items?.reduce((acc, item) => acc + (item.price * item.qty), 0) || 0;
                    const adj = (subt * ((contract.adjustmentPercentage || 0) / 100));
                    const totalNet = contract.adjustmentType === 'discount' ? Math.max(0, subt - adj) : subt + adj;
                    const totalVat = totalNet * 0.22;
                    return (
                      <>
                        <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
                          <div className="space-y-2">{logo && <img src={logo.imageUrl} alt="Logo" width="140" />}<h2 className="text-2xl font-black text-primary uppercase">Chemichal S.p.A.</h2><p className="text-[10px] font-bold">Vico III° Santa Sofia, snc 85032 Teana (PZ)</p></div>
                          <div className="text-right"><h1 className="text-4xl font-black uppercase">Contratto</h1><p className="text-sm font-black text-primary">RIF: {contract.id}</p></div>
                        </div>
                        <div className="grid grid-cols-2 gap-12 mb-12">
                          <div><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1">Committente</h3><p className="text-lg font-black">{client?.name}</p><p className="text-xs">{client?.address}, {client?.city}</p></div>
                          <div className="text-right"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1">Referente</h3><p className="text-sm font-black">{users.find(u => u.id === contract.createdBy)?.name}</p></div>
                        </div>
                        <Table className="border mb-12">
                          <TableHeader className="bg-slate-50"><TableRow><TableHead className="text-[10px] font-black py-4 pl-6">Servizio</TableHead><TableHead className="text-[10px] font-black text-right pr-6">Totale</TableHead></TableRow></TableHeader>
                          <TableBody>{contract.items?.map((item, i) => (<TableRow key={i}><TableCell className="text-xs font-black py-5 pl-6">{item.name}</TableCell><TableCell className="text-xs text-right pr-6">€{(item.price * item.qty).toLocaleString('it-IT')}</TableCell></TableRow>))}</TableBody>
                        </Table>
                        <div className="mt-auto space-y-3 bg-slate-50 p-8 rounded-2xl border-2 border-dashed">
                          <div className="flex justify-between text-xs font-bold uppercase"><span>Imponibile</span><span>€{totalNet.toLocaleString('it-IT')}</span></div>
                          <div className="flex justify-between text-xs font-bold uppercase"><span>IVA 22%</span><span>€{totalVat.toLocaleString('it-IT')}</span></div>
                          <Separator className="my-4" />
                          <div className="flex justify-between items-center text-2xl font-black"><span>TOTALE</span><span>€{contract.value.toLocaleString('it-IT')}</span></div>
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}
              {allJobs.find(j => j.id === viewingContractId) && (
                <div id="trainees-export-hidden-unified" className="bg-white p-16 w-[800px] text-slate-800 flex flex-col min-h-[1100px]">
                  <h1 className="text-2xl font-black uppercase border-b-2 pb-4 mb-8">Elenco Partecipanti Formazione</h1>
                  {allJobs.find(j => j.id === viewingContractId)?.items?.filter(it => (it.trainees?.length || 0) > 0).map((item, i) => (
                    <div key={i} className="mb-10">
                      <h3 className="font-black text-primary uppercase text-sm mb-4">{item.name}</h3>
                      <Table className="border">
                        <TableHeader className="bg-slate-50"><TableRow><TableHead className="font-black text-[10px]">Nominativo</TableHead><TableHead className="font-black text-[10px]">Nascita</TableHead><TableHead className="font-black text-[10px]">Mansione</TableHead></TableRow></TableHeader>
                        <TableBody>{item.trainees?.map((t, ti) => (<TableRow key={t.id || ti}><TableCell className="text-xs font-bold">{t.name}</TableCell><TableCell className="text-xs">{t.birthDate} - {t.birthPlace}</TableCell><TableCell className="text-xs">{t.jobRole}</TableCell></TableRow>))}</TableBody>
                      </Table>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="outline" className="font-black text-xs uppercase tracking-widest rounded-2xl h-12 px-10" onClick={() => setViewingContractId(null)}>Chiudi Dettaglio</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Registra Incasso */}
        <Dialog open={isAddPaymentOpen} onOpenChange={setIsAddPaymentOpen}>
          <DialogContent className="sm:max-w-[450px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 font-black"><Banknote className="h-6 w-6 text-primary" /> Registra Incasso</DialogTitle>
              <DialogDescription>Inserisci i dettagli del pagamento ricevuto.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-6 py-4">
              <div className="space-y-2">
                <Label>Importo (€)</Label>
                <Input type="number" value={paymentFormData.amount} onChange={e => setPaymentFormData({...paymentFormData, amount: Number(e.target.value)})} />
              </div>
              <div className="space-y-2">
                <Label>Data Incasso</Label>
                <Input type="date" value={paymentFormData.date} onChange={e => setPaymentFormData({...paymentFormData, date: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label>Metodo</Label>
                <Select value={paymentFormData.method} onValueChange={v => setPaymentFormData({...paymentFormData, method: v})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bonifico">Bonifico</SelectItem>
                    <SelectItem value="contanti">Contanti</SelectItem>
                    <SelectItem value="assegno">Assegno</SelectItem>
                    <SelectItem value="carta">Carta di Credito</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Note / Riferimenti</Label>
                <Input value={paymentFormData.note} onChange={e => setPaymentFormData({...paymentFormData, note: e.target.value})} placeholder="es. CRO, N. Assegno..." />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsAddPaymentOpen(false)}>Annulla</Button>
              <Button onClick={handleRegisterDetailPayment}>Conferma Incasso</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Crea Piano Rateale Post-Firma */}
        <Dialog open={isCreateInstallmentsOpen} onOpenChange={setIsCreateInstallmentsOpen}>
          <DialogContent className="sm:max-w-[450px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 font-black"><Calculator className="h-6 w-6 text-primary" /> Genera Piano Rateale</DialogTitle>
              <DialogDescription>Definisci il numero di rate per il saldo del residuo.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-6 py-4">
              <div className="space-y-2">
                <Label>Numero di Rate</Label>
                <Input type="number" value={installmentPlanConfig.count} onChange={e => setInstallmentPlanConfig({...installmentPlanConfig, count: Number(e.target.value)})} min={2} max={24} />
              </div>
              <div className="space-y-2">
                <Label>Data Prima Rata</Label>
                <Input type="date" value={installmentPlanConfig.startDate} onChange={e => setInstallmentPlanConfig({...installmentPlanConfig, startDate: e.target.value})} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsCreateInstallmentsOpen(false)}>Annulla</Button>
              <Button onClick={handleGeneratePostInstallments}>Genera Piano</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Conferma Data Incasso Rata */}
        <Dialog open={isConfirmInstallmentOpen} onOpenChange={(open) => { setIsConfirmInstallmentOpen(open); if(!open) setSelectedInstallmentIdx(null); }}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle className="font-black">Conferma Data Incasso</DialogTitle>
              <DialogDescription>Specifica la data in cui la rata è stata effettivamente incassata.</DialogDescription>
            </DialogHeader>
            <div className="py-4 space-y-4">
              <div className="space-y-2">
                <Label>Data Valuta / Incasso</Label>
                <Input type="date" value={confirmInstallmentDate} onChange={e => setConfirmInstallmentDate(e.target.value)} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsConfirmInstallmentOpen(false)}>Annulla</Button>
              <Button onClick={handleConfirmInstallmentPaid}>Conferma Pagamento</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
