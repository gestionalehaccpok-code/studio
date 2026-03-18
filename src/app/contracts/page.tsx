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
  const [chatMessage, setChatMessage] = useState("");

  const [isNewClientModalOpen, setIsNewClientModalOpen] = useState(false);
  const [newClientFormData, setNewClientFormData] = useState<Partial<Client>>({
    name: "", vatNumber: "", email: "", isLegalSameAsOperating: true, assignedUserIds: []
  });

  const [newContractItems, setNewContractItems] = useState<ContractLineItem[]>([]);
  const [clientSearch, setClientSearch] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeItemForExtraction, setActiveItemForExtraction] = useState<number | null>(null);

  const [adjustmentType, setAdjustmentType] = useState<'discount' | 'surcharge'>('discount');
  const [adjustmentPercentage, setAdjustmentPercentage] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'contanti' | 'assegno' | 'bonifico' | 'carta'>('bonifico');
  const [paymentJustification, setPaymentJustification] = useState("");
  const [initialPayment, setInitialPayment] = useState(0);
  const [installmentCount, setInstallmentCount] = useState(1);
  const [installments, setInstallments] = useState<Installment[]>([]);

  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeSubcategory, setActiveSubcategory] = useState<string | null>(null);

  const [randomEmailOtpCode, setRandomEmailOtpCode] = useState("");
  const [enteredEmailOtpCode, setEnteredEmailOtpCode] = useState("");
  const [isEmailOtpSent, setIsEmailOtpSent] = useState(false);
  const [signatureMethod, setSignatureMethod] = useState<"grafica" | "email_otp">("grafica");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hasSignature, setHasSignature] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);

  const [isAssignmentModalOpen, setIsAssignmentModalOpen] = useState(false);
  const [isGlobalPlanningOpen, setIsGlobalPlanningOpen] = useState(false);
  const [assignmentTargetIdx, setAssignmentTargetIdx] = useState<number | null>(null);
  const [assignDeadline, setAssignDeadline] = useState("");
  const [assignNotes, setAssignNotes] = useState("");
  const [assignUsers, setAssignUsers] = useState<string[]>([]);
  const [assignChecklist, setAssignChecklist] = useState<OperationalChecklistItem[]>([]);
  const [newChecklistItemLabel, setNewChecklistItemLabel] = useState("");

  const [isAddPaymentOpen, setIsAddPaymentOpen] = useState(false);
  const [isCreateInstallmentsOpen, setIsCreateInstallmentsOpen] = useState(false);
  const [isConfirmInstallmentPaidOpen, setIsConfirmInstallmentPaidOpen] = useState(false);
  const [activeInstallmentIdx, setActiveInstallmentIdx] = useState<number | null>(null);
  const [installmentPaymentDate, setInstallmentPaymentDate] = useState("");

  const [isImportTraineesModalOpen, setIsImportTraineesModalOpen] = useState(false);
  const [importTargetIdx, setImportTargetIdx] = useState<number | null>(null);

  const [newPaymentData, setNewPaymentData] = useState({
    amount: 0, method: "bonifico", date: "", note: ""
  });
  const [postInstallmentPlan, setPostInstallmentPlan] = useState({
    count: 3, startDate: ""
  });

  useEffect(() => {
    setIsMounted(true);
    setDateFrom(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
    setDateTo(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
    setNewPaymentData(prev => ({ ...prev, date: format(new Date(), 'yyyy-MM-dd') }));
    setInstallmentPaymentDate(format(new Date(), 'yyyy-MM-dd'));
    setPostInstallmentPlan(prev => ({ ...prev, startDate: format(addMonths(new Date(), 1), 'yyyy-MM-dd') }));
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio', [currentUserProfile]);
  const isSuperadmin = currentUserProfile?.role === 'superadmin';

  const viewingContract = useMemo(() => allJobs.find(j => j.id === viewingContractId) || null, [allJobs, viewingContractId]);

  const calculateProgress = (items?: ContractLineItem[]) => {
    if (!items || items.length === 0) return 0;
    const completed = items.filter(i => i.status === 'completed').length;
    return Math.round((completed / items.length) * 100);
  };

  const subtotal = useMemo(() => newContractItems.reduce((acc, item) => acc + (item.price * item.qty), 0), [newContractItems]);
  const adjustmentValue = useMemo(() => (subtotal * (adjustmentPercentage / 100)), [subtotal, adjustmentPercentage]);
  const totalNet = useMemo(() => adjustmentType === 'discount' ? Math.max(0, subtotal - adjustmentValue) : subtotal + adjustmentValue, [subtotal, adjustmentType, adjustmentValue]);
  const totalVat = useMemo(() => totalNet * 0.22, [totalNet]);
  const totalValue = useMemo(() => totalNet + totalVat, [totalNet, totalVat]);
  const remainingBalance = useMemo(() => Math.max(0, totalValue - initialPayment), [totalValue, initialPayment]);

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
    setStep(1); setSelectedClientId(null); setEditingContractId(null); setNewContractItems([]);
    setRandomEmailOtpCode(""); setEnteredEmailOtpCode(""); setIsEmailOtpSent(false);
    setSignatureMethod("grafica"); setHasSignature(false); setClientSearch("");
    setActiveCategory(null); setActiveSubcategory(null); setAdjustmentType('discount');
    setAdjustmentPercentage(0); setPaymentMethod('bonifico'); setPaymentJustification("");
    setInitialPayment(0); setInstallmentCount(1); setInstallments([]);
  };

  const handleEditContract = (contract: Contract) => {
    setEditingContractId(contract.id); setSelectedClientId(contract.clientId);
    setNewContractItems(contract.items || []); setAdjustmentType(contract.adjustmentType || 'discount');
    setAdjustmentPercentage(contract.adjustmentPercentage || 0); setPaymentMethod((contract.paymentMethod as any) || 'bonifico');
    setPaymentJustification(contract.paymentProofName || ""); setInitialPayment(contract.initialPayment || 0);
    setInstallments(contract.installments || []); setInstallmentCount(contract.installments?.length || 1);
    if (contract.signature) {
      setHasSignature(true);
      if (contract.signature.method === 'email_otp') {
        setSignatureMethod('email_otp'); setEnteredEmailOtpCode(contract.signature.otpDetails?.code || "");
        setRandomEmailOtpCode(contract.signature.otpDetails?.code || "");
      } else { setSignatureMethod('grafica'); }
    }
    setStep(1); setIsNewJobOpen(true);
  };

  const handleSaveQuickClient = () => {
    if (!newClientFormData.name || !newClientFormData.vatNumber || !newClientFormData.email || !currentUserProfile) return;
    const superadminIds = users.filter(u => u.role === 'superadmin').map(u => u.id);
    const assignedIds = Array.from(new Set([...superadminIds, currentUserProfile.id]));
    const clientId = `CLI-${Date.now()}`;
    const clientData: Client = { ...newClientFormData, id: clientId, assignedUserIds: assignedIds, createdAt: new Date().toISOString(), contractIds: [], orgChart: [], documents: [], isArchived: false } as Client;
    addClient(clientData); setSelectedClientId(clientId); setIsNewClientModalOpen(false);
    setNewClientFormData({ name: "", vatNumber: "", email: "", isLegalSameAsOperating: true, assignedUserIds: [] });
  };

  const handleGenerateInstallments = () => {
    if (installmentCount <= 1) { setInstallments([]); return; }
    const amountPerInstallment = remainingBalance / installmentCount;
    const newInst: Installment[] = [];
    const baseDate = new Date();
    for (let i = 0; i < installmentCount; i++) {
      newInst.push({ date: format(addMonths(baseDate, i), 'yyyy-MM-dd'), amount: parseFloat(amountPerInstallment.toFixed(2)), paid: false });
    }
    setInstallments(newInst);
  };

  const handleSendOtpViaEmail = () => {
    const client = allClients.find(c => c.id === (selectedClientId || viewingContract?.clientId));
    if (!client || !client.email) return;
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setRandomEmailOtpCode(code); setIsEmailOtpSent(true);
    const subject = "Codice Validazione Firma - Chemichal S.p.A.";
    const body = `Gentile cliente,\nil tuo codice di validazione per la firma digitale è: ${code}.\n\nCordiali saluti,\nChemichal S.p.A.`;
    window.location.href = `mailto:${client.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleAddService = (service: Service) => {
    const isAlreadyAdded = newContractItems.some(it => it.serviceId === service.id);
    if (isAlreadyAdded) { setNewContractItems(newContractItems.filter(it => it.serviceId !== service.id)); return; }
    const newItem: ContractLineItem = { serviceId: service.id, name: service.name, price: service.price, qty: 1, taxRate: service.taxRate, trainees: service.type === 'formazione' ? [] : undefined, status: 'pending' };
    setNewContractItems([...newContractItems, newItem]);
  };

  const handleRemoveItem = (index: number) => setNewContractItems(newContractItems.filter((_, i) => i !== index));
  const handleUpdateItem = (index: number, updates: Partial<ContractLineItem>) => {
    const next = [...newContractItems]; next[index] = { ...next[index], ...updates }; setNewContractItems(next);
  };

  const handleExtractTrainees = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file || activeItemForExtraction === null) return;
    setIsExtracting(true); const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      try {
        const { trainees } = await extractTraineeData({ imageDataUri: base64 });
        const current = [...newContractItems];
        current[activeItemForExtraction].trainees = [...(current[activeItemForExtraction].trainees || []), ...trainees.map(t => ({ ...t, id: Math.random().toString(36).substr(2, 9) }))];
        setNewContractItems(current);
      } catch (err) { toast({ title: "Errore Scansione", variant: "destructive" }); }
      finally { setIsExtracting(false); setActiveItemForExtraction(null); }
    };
    reader.readAsDataURL(file);
  };

  const startDrawing = (e: any) => { setIsDrawing(true); draw(e); };
  const draw = (e: any) => {
    if (!isDrawing || !canvasRef.current) return;
    const canvas = canvasRef.current; const ctx = canvas.getContext('2d'); if (!ctx) return;
    const rect = canvas.getBoundingClientRect(); const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left; const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = '#000'; ctx.lineTo(x, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y); setHasSignature(true);
  };

  const handleSaveJob = () => {
    if (!selectedClientId || newContractItems.length === 0 || !currentUserProfile) return;
    let finalSignature: any = null;
    if (signatureMethod === 'grafica' && hasSignature) finalSignature = { method: 'grafica', data: canvasRef.current?.toDataURL() };
    else if (signatureMethod === 'email_otp' && enteredEmailOtpCode === randomEmailOtpCode) finalSignature = { method: 'email_otp', otpDetails: { code: randomEmailOtpCode, email: allClients.find(c => c.id === selectedClientId)?.email || "N/D", timestamp: new Date().toISOString() } };
    
    const jobData: any = {
      clientId: selectedClientId, title: `Contratto ${allClients.find(c => c.id === selectedClientId)?.name}`, value: totalValue, originalValue: subtotal,
      adjustmentType, adjustmentPercentage, adjustmentAmount: adjustmentValue, discount: adjustmentType === 'discount' ? adjustmentValue : 0, initialPayment,
      paymentMethod, paymentProofName: paymentJustification, installments: installments.length > 0 ? installments : [], items: newContractItems,
      paymentStatus: initialPayment >= totalValue ? 'saldato' : installments.length > 0 ? 'pagamento_rateale' : initialPayment > 0 ? 'parziale' : 'da_incassare'
    };
    if (finalSignature) jobData.signature = finalSignature;
    if (editingContractId) updateJob(editingContractId, jobData);
    else addJob({ ...jobData, id: `PRT-${Date.now()}`, status: 'active', type: 'Nuova Commessa', startDate: format(new Date(), 'yyyy-MM-dd'), endDate: format(addMonths(new Date(), 12), 'yyyy-MM-dd'), clauses: [], createdBy: currentUserProfile.id } as Contract);
    setIsNewJobOpen(false); resetWizard();
  };

  const handleSendMessage = () => {
    if (!viewingContractId || !chatMessage.trim() || !currentUserProfile || !viewingContract) return;
    const messages = [...(viewingContract.internalMessages || []), { id: Date.now().toString(), text: chatMessage, date: format(new Date(), 'dd/MM HH:mm'), authorId: currentUserProfile.id }];
    updateJob(viewingContract.id, { internalMessages: messages });
    setChatMessage("");
  };

  const openAssignmentModal = (idx: number) => {
    if (!viewingContract) return; const item = viewingContract.items?.[idx]; if (!item) return;
    setAssignmentTargetIdx(idx); setAssignDeadline(item.plannedDeadline || viewingContract.endDate || ""); setAssignNotes(item.assignmentNotes || "");
    setAssignUsers(item.assignedToIds || []); setAssignChecklist(item.operationalChecklist || []); setNewChecklistItemLabel(""); setIsAssignmentModalOpen(true);
  };

  const handleSaveAssignment = () => {
    if (!viewingContractId || assignmentTargetIdx === null || !viewingContract) return;
    const newItems = [...(viewingContract.items || [])];
    newItems[assignmentTargetIdx] = { ...newItems[assignmentTargetIdx], assignedToIds: assignUsers, plannedDeadline: assignDeadline, assignmentNotes: assignNotes, operationalChecklist: assignChecklist };
    updateJob(viewingContractId, { items: newItems }); setIsAssignmentModalOpen(false);
  };

  const handleSaveGlobalPlanning = () => {
    if(!viewingContractId || !viewingContract) return;
    const updatedItems = (viewingContract.items || []).map(item => ({ ...item, plannedDeadline: assignDeadline }));
    updateJob(viewingContractId, { globalAssignedToIds: assignUsers, globalChecklist: assignChecklist, items: updatedItems });
    setIsGlobalPlanningOpen(false);
  };

  const handleRegisterPayment = () => {
    if (!viewingContractId || !newPaymentData.amount || !viewingContract) return;
    const payment: PaymentEntry = { id: `PAY-${Date.now()}`, date: newPaymentData.date || format(new Date(), 'yyyy-MM-dd'), amount: newPaymentData.amount, method: newPaymentData.method || "bonifico", note: newPaymentData.note };
    const updatedPayments = [...(viewingContract.payments || []), payment];
    const totalPaid = (viewingContract.initialPayment || 0) + updatedPayments.reduce((acc, p) => acc + p.amount, 0) + (viewingContract.installments?.reduce((acc, i) => i.paid ? acc + i.amount : acc, 0) || 0);
    let newStatus: PaymentStatus = totalPaid >= viewingContract.value ? 'saldato' : 'parziale';
    updateJob(viewingContractId, { payments: updatedPayments, paymentStatus: viewingContract.installments?.length ? 'pagamento_rateale' : newStatus });
    setIsAddPaymentOpen(false); setNewPaymentData(prev => ({ ...prev, amount: 0, note: "" }));
  };

  const handleGeneratePostInstallments = () => {
    if (!viewingContractId || !viewingContract) return;
    const alreadyPaid = (viewingContract.payments?.reduce((acc, p) => acc + p.amount, 0) || 0) + (viewingContract.initialPayment || 0);
    const residuo = Math.max(0, viewingContract.value - alreadyPaid);
    const amountPerInstallment = residuo / postInstallmentPlan.count;
    const newInst: Installment[] = []; const baseDate = parseISO(postInstallmentPlan.startDate);
    for (let i = 0; i < postInstallmentPlan.count; i++) newInst.push({ date: format(addMonths(baseDate, i), 'yyyy-MM-dd'), amount: parseFloat(amountPerInstallment.toFixed(2)), paid: false });
    updateJob(viewingContractId, { installments: newInst, paymentStatus: 'pagamento_rateale' }); setIsCreateInstallmentsOpen(false);
  };

  const handleToggleInstallmentPaid = (idx: number) => {
    if (!viewingContractId || !viewingContract) return;
    if (viewingContract.installments?.[idx]?.paid) {
      const newInst = [...(viewingContract.installments || [])]; newInst[idx] = { ...newInst[idx], paid: false, paidDate: undefined };
      updateJob(viewingContract.id, { installments: newInst });
    } else { setActiveInstallmentIdx(idx); setIsConfirmInstallmentPaidOpen(true); }
  };

  const handleConfirmInstallmentPayment = () => {
    if (!viewingContractId || activeInstallmentIdx === null || !viewingContract) return;
    const newInst = [...(viewingContract.installments || [])];
    newInst[activeInstallmentIdx] = { ...newInst[activeInstallmentIdx], paid: true, paidDate: installmentPaymentDate };
    updateJob(viewingContractId, { installments: newInst }); setIsConfirmInstallmentPaidOpen(false); setActiveInstallmentIdx(null);
  };

  const handleToggleArchive = (contractId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'archived' ? 'active' : 'archived';
    updateJob(contractId, { status: nextStatus });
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

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  const availableSessionTrainees = useMemo(() => {
    const trainees: TraineeInfo[] = [];
    newContractItems.forEach(item => { (item.trainees || []).forEach(t => { if (!trainees.find(existing => existing.name === t.name)) trainees.push(t); }); });
    return trainees;
  }, [newContractItems]);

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
                <TableHeader><TableRow className="bg-slate-50/50 h-12"><TableHead className="font-bold uppercase text-[10px] pl-6">Data Inizio</TableHead><TableHead className="font-bold uppercase text-[10px]">Protocollo</TableHead><TableHead className="font-bold uppercase text-[10px]">Cliente</TableHead><TableHead className="font-bold uppercase text-[10px]">Andamento</TableHead><TableHead className="font-bold uppercase text-[10px]">Stato Pagamento</TableHead><TableHead className="text-right font-bold uppercase text-[10px]">Valore</TableHead><TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead></TableRow></TableHeader>
                <TableBody>
                  {filteredContracts.map((contract) => {
                    const progress = calculateProgress(contract.items); const canArchive = progress === 100 && isAdminOrOffice;
                    const isOverdue = contract.startDate && contract.paymentStatus !== 'saldato' && differenceInDays(new Date(), parseISO(contract.startDate)) > 60;
                    return (
                      <TableRow key={contract.id} className="hover:bg-slate-50/50 transition-colors group">
                        <TableCell className="text-xs font-medium text-slate-500 pl-6">{contract.startDate}</TableCell>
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
                          <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(contract.id)}><Eye className="h-4 w-4" /></Button>
                            {isSuperadmin && <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => handleEditContract(contract)}><Edit2 className="h-4 w-4" /></Button>}
                            {canArchive && <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400" onClick={() => handleToggleArchive(contract.id, contract.status)}>{contract.status === 'archived' ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}</Button>}
                            {isSuperadmin && (<AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4" /></Button></AlertDialogTrigger><AlertDialogContent className="rounded-3xl border-none shadow-2xl"><AlertDialogHeader><div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div><AlertDialogTitle className="text-2xl font-black">Elimina Lavorazione</AlertDialogTitle><AlertDialogDescription className="text-sm font-medium text-slate-600">Sei sicuro di voler eliminare definitivamente il protocollo <strong className="text-slate-900">{contract.id}</strong>?</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2"><AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel><AlertDialogAction onClick={() => deleteJob(contract.id)} className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8">Elimina</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>)}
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
            <DialogHeader className="p-8 border-b bg-slate-50/50"><div className="flex items-center justify-between"><div className="flex items-center gap-4"><div className="p-4 bg-primary text-white rounded-2xl shadow-lg"><PlusCircle className="h-8 w-8" /></div><div><DialogTitle className="text-3xl font-black">{editingContractId ? "Modifica Commessa" : "Nuova Commessa"}</DialogTitle><DialogDescription className="font-bold text-[10px] uppercase text-primary">Step {step} di 5</DialogDescription></div></div><div className="flex gap-1.5">{[1,2,3,4,5].map(s => (<div key={s} className={cn("h-2 w-10 rounded-full transition-all duration-500", s <= step ? "bg-primary" : "bg-slate-200")} />))}</div></div></DialogHeader>
            <div className="flex-1 p-10 overflow-y-auto bg-slate-50/30">
              {step === 1 && (<div className="space-y-8"><div className="flex items-center gap-4"><div className="relative flex-1"><Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" /><Input placeholder="Cerca cliente..." className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" value={clientSearch} onChange={e => setClientSearch(e.target.value)} /></div><Button onClick={() => setIsNewClientModalOpen(true)} className="h-14 px-8 rounded-2xl shadow-xl gap-2 font-black"><UserPlus className="h-5 w-5" /> Nuovo Cliente</Button></div><div className="grid grid-cols-1 md:grid-cols-2 gap-4">{allClients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (<div key={c.id} className={cn("p-6 rounded-3xl border-2 transition-all flex items-center justify-between bg-white cursor-pointer", selectedClientId === c.id ? "border-primary shadow-xl" : "border-transparent shadow-sm")} onClick={() => setSelectedClientId(c.id)}><div className="flex items-center gap-4"><Building2 className="h-6 w-6 text-slate-400" /><div><p className="font-black text-sm">{c.name}</p><p className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">{c.address}, {c.city}</p></div></div>{selectedClientId === c.id && <Check className="h-5 w-5 text-primary" />}</div>))}</div></div>)}
              {step === 2 && (<div className="space-y-8 h-full flex flex-col"><div className="grid grid-cols-1 md:grid-cols-4 gap-8 flex-1 min-h-0"><div className="space-y-3 overflow-y-auto pr-2"><Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Aree Tematiche</Label><button onClick={() => { setActiveCategory(null); setActiveSubcategory(null); }} className={cn("w-full p-4 rounded-2xl text-left font-black text-xs uppercase transition-all flex items-center justify-between", !activeCategory ? "bg-primary text-white shadow-lg" : "bg-white text-slate-600 hover:bg-slate-50 border")}>Tutte le prestazioni{!activeCategory && <ChevronRight className="h-4 w-4" />}</button>{catalogCategories.map(cat => (<button key={cat.id} onClick={() => { setActiveCategory(cat.name); setActiveSubcategory(null); }} className={cn("w-full p-4 rounded-2xl text-left font-black text-xs uppercase transition-all flex items-center justify-between", activeCategory === cat.name ? "bg-primary text-white shadow-lg" : "bg-white text-slate-600 hover:bg-slate-50 border")}>{cat.name}{activeCategory === cat.name && <ChevronRight className="h-4 w-4" />}</button>))}</div><div className="md:col-span-3 flex flex-col space-y-6 min-h-0">{activeCategory && catalogCategories.find(c => c.name === activeCategory)?.subcategories.length ? (<div className="flex flex-wrap gap-2 pb-2"><Button variant="outline" size="sm" onClick={() => setActiveSubcategory(null)} className={cn("rounded-full text-[10px] font-black uppercase px-4", !activeSubcategory ? "bg-primary text-white" : "")}>Tutte le Sottocategorie</Button>{catalogCategories.find(c => c.name === activeCategory)?.subcategories.map((sub, idx) => (<Button key={idx} variant="outline" size="sm" onClick={() => setActiveSubcategory(sub)} className={cn("rounded-full text-[10px] font-black uppercase px-4", activeSubcategory === sub ? "bg-primary text-white" : "")}>{sub}</Button>))}</div>) : null}<ScrollArea className="flex-1"><div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pb-4">{catalogServices.filter(s => (!activeCategory || s.category === activeCategory) && (!activeSubcategory || s.subcategory === activeSubcategory)).map(s => (<div key={s.id} onClick={() => handleAddService(s)} className={cn("p-5 bg-white rounded-[2rem] border-2 transition-all cursor-pointer flex items-center justify-between group hover:shadow-xl hover:scale-[1.02]", newContractItems.some(it=>it.serviceId===s.id) ? "border-primary bg-primary/5" : "border-transparent shadow-sm")}><div className="flex items-center gap-4"><div className={cn("p-3 rounded-2xl shadow-sm transition-colors", newContractItems.some(it=>it.serviceId===s.id) ? "bg-primary text-white" : "bg-slate-50 text-slate-400 group-hover:bg-primary/10 group-hover:text-primary")}>{s.type === 'formazione' ? <GraduationCap className="h-6 w-6" /> : <ShieldCheck className="h-6 w-6" />}</div><div className="space-y-0.5"><p className="font-black text-sm text-slate-800 leading-tight">{s.name}</p><div className="flex items-center gap-2"><span className="text-xs font-black text-primary">€{s.price.toLocaleString('it-IT')}</span>{s.subcategory && <span className="text-[8px] font-black uppercase text-slate-400">• {s.subcategory}</span>}</div></div></div>{newContractItems.some(it=>it.serviceId===s.id) ? (<div className="bg-primary text-white p-1.5 rounded-full shadow-lg"><Check className="h-4 w-4" /></div>) : (<PlusCircle className="h-6 w-6 text-slate-200 group-hover:text-primary/40 transition-colors" />)}</div>))}</div></ScrollArea></div></div></div>)}
              {step === 3 && (<div className="space-y-8">{newContractItems.map((item, idx) => (<Card key={idx} className="overflow-hidden border-none shadow-xl bg-white rounded-[2.5rem] p-8"><div className="flex items-center justify-between mb-8"><div className="flex items-center gap-4"><div className="p-4 bg-primary text-white rounded-2xl">{item.trainees ? <GraduationCap className="h-7 w-7" /> : <ShieldCheck className="h-7 w-7" />}</div><h4 className="text-xl font-black">{item.name}</h4></div><Button variant="ghost" size="icon" className="text-destructive h-10 w-10" onClick={() => handleRemoveItem(idx)}><Trash2 className="h-5 w-5" /></Button></div><div className="grid grid-cols-1 md:grid-cols-3 gap-8"><div className="space-y-2"><Label className="text-[10px] uppercase font-black">Prezzo (€)</Label><Input type="number" value={item.price} onChange={e => handleUpdateItem(idx, { price: parseFloat(e.target.value) })} className="h-12 bg-slate-50 border-none rounded-xl font-black" /></div><div className="space-y-2"><Label className="text-[10px] uppercase font-black">Quantità</Label><Input type="number" value={item.qty} onChange={e => handleUpdateItem(idx, { qty: parseInt(e.target.value) })} className="h-12 bg-slate-50 border-none rounded-xl font-black" /></div><div className="text-right flex flex-col justify-end"><p className="text-3xl font-black text-primary">€{(item.price * item.qty).toLocaleString('it-IT')}</p></div></div>{item.trainees && (<div className="mt-10 pt-8 border-t-2 border-dashed border-slate-100"><div className="flex items-center justify-between mb-6"><Label className="text-sm font-black uppercase text-slate-800">Partecipanti ({item.trainees.length})</Label><div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => { setActiveItemForExtraction(idx); fileInputRef.current?.click(); }} disabled={isExtracting} className="rounded-xl font-bold"><Scan className="h-4 w-4 mr-2" /> AI Scan</Button><Button variant="outline" size="sm" onClick={() => { setImportTargetIdx(idx); setIsImportTraineesModalOpen(true); }} className="rounded-xl font-bold border-primary/20 text-primary"><RefreshCw className="h-4 w-4 mr-2" /> Importa</Button><Button size="sm" onClick={() => { const next = [...newContractItems]; next[idx].trainees = [...(next[idx].trainees || []), { name: "", birthPlace: "", birthDate: "", jobRole: "", email: "", phone: "" }]; setNewContractItems(next); }} className="rounded-xl font-bold"><Plus className="h-4 w-4 mr-2" /> Aggiungi</Button></div></div><div className="grid grid-cols-1 lg:grid-cols-2 gap-4">{item.trainees.map((t, tIdx) => (<div key={tIdx} className="p-5 bg-slate-50/50 rounded-3xl border relative group"><div className="space-y-4"><Input placeholder="Nome e Cognome..." value={t.name} onChange={e => { const next = [...newContractItems]; const trs = [...(next[idx].trainees || [])]; trs[tIdx].name = e.target.value; next[idx].trainees = trs; setNewContractItems(next); }} className="h-10 text-xs font-black uppercase border-none bg-white shadow-sm" /><div className="grid grid-cols-2 gap-3"><Input placeholder="Luogo nascita..." value={t.birthPlace} onChange={e => { const next = [...newContractItems]; const trs = [...(next[idx].trainees || [])]; trs[tIdx].birthPlace = e.target.value; next[idx].trainees = trs; setNewContractItems(next); }} className="h-9 text-[10px] border-none bg-white" /><Input type="date" value={t.birthDate} onChange={e => { const next = [...newContractItems]; const trs = [...(next[idx].trainees || [])]; trs[tIdx].birthDate = e.target.value; next[idx].trainees = trs; setNewContractItems(next); }} className="h-9 text-[10px] border-none bg-white" /></div><Input placeholder="Mansione..." value={t.jobRole} onChange={e => { const next = [...newContractItems]; const trs = [...(next[idx].trainees || [])]; trs[tIdx].jobRole = e.target.value; next[idx].trainees = trs; setNewContractItems(next); }} className="h-9 text-[10px] border-none bg-white" /><div className="grid grid-cols-2 gap-3"><Input placeholder="Email..." value={t.email} onChange={e => { const next = [...newContractItems]; const trs = [...(next[idx].trainees || [])]; trs[tIdx].email = e.target.value; next[idx].trainees = trs; setNewContractItems(next); }} className="h-9 text-[10px] border-none bg-white" /><Input placeholder="Telefono..." value={t.phone} onChange={e => { const next = [...newContractItems]; const trs = [...(next[idx].trainees || [])]; trs[tIdx].phone = e.target.value; next[idx].trainees = trs; setNewContractItems(next); }} className="h-9 text-[10px] border-none bg-white" /></div></div><Button variant="ghost" size="icon" className="absolute -top-2 -right-2 h-7 w-7 bg-red-100 text-red-600 rounded-full opacity-0 group-hover:opacity-100" onClick={() => { const next = [...newContractItems]; next[idx].trainees = next[idx].trainees?.filter((_, i) => i !== tIdx); setNewContractItems(next); }}><X className="h-3.5 w-3.5" /></Button></div>))}</div></div>)}</Card>))}</div>)}
              {step === 4 && (<div className="max-w-5xl mx-auto space-y-10"><div className="grid grid-cols-1 md:grid-cols-2 gap-8"><Card className="rounded-[2.5rem] bg-white p-8 space-y-8"><div className="space-y-4"><Label className="text-[10px] font-black uppercase text-slate-400">Regolazione Imponibile</Label><div className="grid grid-cols-2 gap-4"><div className={cn("p-4 rounded-2xl border-2 flex items-center gap-3 cursor-pointer", adjustmentType === 'discount' ? "border-primary bg-primary/5" : "")} onClick={() => setAdjustmentType('discount')}><Percent className="h-4 w-4" /> <span className="font-black text-xs uppercase">Sconto</span></div><div className={cn("p-4 rounded-2xl border-2 flex items-center gap-3 cursor-pointer", adjustmentType === 'surcharge' ? "border-primary bg-primary/5" : "")} onClick={() => setAdjustmentType('surcharge')}><TrendingUp className="h-4 w-4" /> <span className="font-black text-xs uppercase">Incremento</span></div></div><Input type="number" value={adjustmentPercentage} onChange={e => setAdjustmentPercentage(parseFloat(e.target.value) || 0)} className="h-12 text-lg font-black bg-slate-50 border-none rounded-xl" placeholder="Percentuale %" /></div><div className="space-y-4"><Label className="text-[10px] font-black uppercase text-slate-400">Pagamento e Acconto</Label><div className="grid grid-cols-2 gap-2">{['bonifico', 'contanti', 'assegno', 'carta'].map(m => (<div key={m} className={cn("p-3 rounded-xl border-2 flex items-center gap-2 cursor-pointer transition-all", paymentMethod === m ? "border-primary bg-primary/5" : "border-slate-100")} onClick={() => setPaymentMethod(m as any)}><span className="text-[10px] font-black uppercase">{m}</span></div>))}</div><div className="grid grid-cols-2 gap-4 pt-4"><Input type="number" value={initialPayment} onChange={e => setInitialPayment(parseFloat(e.target.value) || 0)} className="h-10 font-black bg-slate-50 border-none" placeholder="Versato (€)" /><Input placeholder="Giustificativo..." value={paymentJustification} onChange={e => setPaymentJustification(e.target.value)} className="h-10 bg-slate-50 border-none text-[10px]" /></div></div></Card><Card className="rounded-[2.5rem] bg-slate-900 text-white p-8 space-y-8 flex flex-col"><div className="space-y-6"><div className="flex justify-between items-center text-slate-400 uppercase text-[10px] font-black border-b border-white/10 pb-4"><span>Totale Imponibile Lordo</span><span className="text-white">€{subtotal.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div><div className="flex justify-between items-center text-slate-400 uppercase text-[10px] font-black border-b border-white/10 pb-4"><span>{adjustmentType === 'discount' ? 'Sconto' : 'Maggiorazione'} {adjustmentPercentage}%</span><span className={cn(adjustmentType === 'discount' ? "text-red-400" : "text-green-400")}>{adjustmentType === 'discount' ? '-' : '+'} €{adjustmentValue.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div><div className="flex justify-between items-center text-slate-400 uppercase text-[10px] font-black border-b border-white/10 pb-4"><span>IVA (22%)</span><span className="text-white">€{totalVat.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div><div className="flex justify-between items-center bg-white/5 p-6 rounded-[2rem] border border-white/10 mt-4"><span className="uppercase text-[10px] font-black text-primary">Totale Contratto</span><span className="text-4xl font-black">€{totalValue.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div></div><div className="mt-auto space-y-6 pt-8 border-t border-white/10"><div className="flex justify-between items-center"><div className="flex flex-col"><span className="text-[10px] font-black uppercase text-slate-400">Residuo da versare</span><span className="text-2xl font-black text-primary">€{remainingBalance.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>{remainingBalance > 0 && (<div className="flex items-center gap-2"><Input type="number" min={1} value={installmentCount} onChange={e => setInstallmentCount(parseInt(e.target.value) || 1)} className="w-16 h-10 bg-white/10 border-none text-center font-black" /><Button variant="outline" size="sm" onClick={handleGenerateInstallments} className="h-10 bg-white text-slate-900 border-none font-black text-[10px] uppercase">Genera Rate</Button></div>)}</div>{installments.length > 0 && (<div className="space-y-3 animate-in fade-in slide-in-from-bottom-2"><p className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><Calculator className="h-3 w-3" /> Prospetto Piano Rateale</p><div className="grid gap-2 max-h-[150px] overflow-y-auto pr-2 custom-scrollbar">{installments.map((inst, i) => (<div key={i} className="flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/5"><span className="text-[9px] font-black uppercase text-slate-400">Rata #{i+1} - {format(parseISO(inst.date), 'dd/MM/yyyy')}</span><span className="text-xs font-black text-primary">€{inst.amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>))}</div></div>)}</div></Card></div></div>)}
              {step === 5 && (<div className="max-w-2xl mx-auto space-y-10"><div className="text-center space-y-4"><div className="inline-flex p-4 bg-green-100 text-green-600 rounded-3xl"><CheckCircle2 className="h-12 w-12" /></div><h3 className="text-3xl font-black tracking-tighter">Finalizzazione Proposta</h3></div><div className="bg-white p-10 rounded-[3rem] shadow-2xl border-none space-y-8"><Tabs value={signatureMethod} onValueChange={(v: any) => setSignatureMethod(v)}><TabsList className="bg-slate-100 p-1 rounded-xl h-10 w-full mb-8"><TabsTrigger value="grafica" className="flex-1 text-[10px] font-black uppercase">Firma Grafica</TabsTrigger><TabsTrigger value="email_otp" className="flex-1 text-[10px] font-black uppercase">Email OTP</TabsTrigger></TabsList><TabsContent value="grafica" className="space-y-6 flex flex-col items-center"><div className="relative bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem] w-full h-[250px] overflow-hidden"><canvas ref={canvasRef} width={600} height={250} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={()=>setIsDrawing(false)} className="w-full cursor-crosshair touch-none" /></div><Button variant="ghost" size="sm" className="text-destructive font-black uppercase text-[10px]" onClick={()=>{const ctx=canvasRef.current?.getContext('2d');ctx?.clearRect(0,0,600,250);setHasSignature(false);}}><Trash2 className="h-3 w-3 mr-2" /> Cancella</Button></TabsContent><TabsContent value="email_otp" className="space-y-8"><div className="p-6 bg-slate-50 border rounded-3xl text-center space-y-4"><Mail className="h-8 w-8 mx-auto text-primary" /><p className="text-xs font-bold">Invia un codice di validazione alla mail del cliente.</p></div>{!isEmailOtpSent ? (<Button className="w-full h-14 bg-primary text-white font-black rounded-2xl" onClick={handleSendOtpViaEmail}><Send className="h-5 w-5 mr-3" /> Invia Codice</Button>) : (<div className="space-y-4"><Input placeholder="Inserisci codice..." className="h-16 text-center text-3xl font-black rounded-2xl border-none bg-slate-50" value={enteredEmailOtpCode} onChange={e=>setEnteredEmailOtpCode(e.target.value)} maxLength={6} />{enteredEmailOtpCode === randomEmailOtpCode && <div className="text-green-600 font-bold text-center">Codice Validato</div>}</div>)}</TabsContent></Tabs></div></div>)}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between"><Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => step > 1 ? setStep(step - 1) : setIsNewJobOpen(false)}>{step === 1 ? "Annulla" : "Indietro"}</Button>{step < 5 ? (<Button className="font-black px-10 rounded-2xl h-12 shadow-lg gap-2" onClick={() => { if(step === 1 && !selectedClientId) return; if(step === 2 && newContractItems.length === 0) return; setStep(step + 1); }}>Prosegui <ChevronRight className="h-4 w-4" /></Button>) : (<Button onClick={handleSaveJob} disabled={(signatureMethod === 'grafica' && !hasSignature) || (signatureMethod === 'email_otp' && enteredEmailOtpCode !== randomEmailOtpCode)} className="bg-primary text-white font-black px-12 rounded-2xl shadow-xl h-14">Finalizza e Salva <Send className="h-5 w-5 ml-2" /></Button>)}</DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Creazione Rapida Cliente */}
        <Dialog open={isNewClientModalOpen} onOpenChange={setIsNewClientModalOpen}>
          <DialogContent className="sm:max-w-[800px] h-[80vh] flex flex-col p-0"><DialogHeader className="p-6 border-b bg-slate-50/50"><div className="flex items-center gap-3"><div className="p-2 bg-primary text-white rounded-xl"><UserPlus className="h-6 w-6" /></div><div><DialogTitle className="text-xl font-black">Nuova Anagrafica Rapida</DialogTitle><DialogDescription className="text-[10px] font-bold uppercase text-muted-foreground">Inserisci il cliente e associalo al tuo team</DialogDescription></div></div></DialogHeader><div className="flex-1 overflow-y-auto p-6"><ClientForm formData={newClientFormData} setFormData={setNewClientFormData} /></div><DialogFooter className="p-6 border-t bg-slate-50/50"><Button variant="ghost" onClick={() => setIsNewClientModalOpen(false)}>Annulla</Button><Button onClick={handleSaveQuickClient} className="font-black px-8">Registra e Seleziona</Button></DialogFooter></DialogContent>
        </Dialog>

        {/* Altre modali... */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            {/* Contenuto dettaglio contratto... */}
          </DialogContent>
        </Dialog>

        <input type="file" className="hidden" ref={fileInputRef} accept="image/*" onChange={handleExtractTrainees} />
      </div>
    </DashboardLayout>
  );
}
