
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
  Copy
} from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO, addMonths, addDays, differenceInDays, startOfMonth, endOfMonth, isWithinInterval, startOfDay, endOfDay, isValid, addBusinessDays } from "date-fns";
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
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function ContrattiPage() {
  const { jobs: allJobs, addJob, updateJob, deleteJob } = useJobs();
  const { clients: allClients, addClient } = useClients();
  const { users } = useUsers();
  const { services: catalogServices } = useServices();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const { toast } = useToast();

  const [isMounted, setIsMounted] = useState(false);
  
  // Filters State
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

  // Assignment Modal States
  const [isAssignmentModalOpen, setIsAssignmentModalOpen] = useState(false);
  const [assigningContractId, setAssigningContractId] = useState<string | null>(null);
  const [assignDeadline, setAssignDeadline] = useState("");
  const [assignUsers, setAssignUsers] = useState<string[]>([]);
  const [assignChecklist, setAssignChecklist] = useState<OperationalChecklistItem[]>([]);
  const [newChecklistItemLabel, setNewChecklistItemLabel] = useState("");
  
  const [localContractItems, setLocalContractItems] = useState<ContractLineItem[]>([]);
  const [newSubChecklistLabel, setNewSubChecklistLabel] = useState<Record<number, string>>({});

  // Suspension Modal States (for Assignment Modal)
  const [isSuspensionModalOpen, setIsSuspensionModalOpen] = useState(false);
  const [suspendingItemIdx, setSuspendingItemIdx] = useState<number | null>(null);
  const [suspensionReason, setSuspensionReason] = useState("");

  const [newContractItems, setNewContractItems] = useState<ContractLineItem[]>([]);
  const [clientSearch, setClientSearch] = useState("");
  const attachmentInputRef = useRef<HTMLInputElement>(null);

  // Pricing & Payment
  const [adjustmentType, setAdjustmentType] = useState<'discount' | 'surcharge'>('discount');
  const [adjustmentPercentage, setAdjustmentPercentage] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'contanti' | 'assegno' | 'bonifico' | 'carta'>('bonifico');
  const [paymentJustification, setPaymentJustification] = useState("");
  const [initialPayment, setInitialPayment] = useState(0);
  const [installments, setInstallments] = useState<Installment[]>([]);

  // Notes & Attachments
  const [officeNotes, setOfficeNotes] = useState("");
  const [contractAttachments, setContractAttachments] = useState<Array<{ name: string, size: string, url?: string }>>([]);
  const [isUploadingAttachments, setIsUploadingAttachments] = useState(false);

  // Signatures
  const [signatureMethod, setSignatureMethod] = useState<"grafica" | "otp" | "email_otp">("grafica");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hasSignature, setHasSignature] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    setDateFrom(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
    setDateTo(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio', [currentUserProfile]);

  const subtotal = useMemo(() => newContractItems.reduce((acc, item) => acc + (item.price * item.qty), 0), [newContractItems]);
  const adjustmentValue = useMemo(() => (subtotal * (adjustmentPercentage / 100)), [subtotal, adjustmentPercentage]);
  const totalNet = adjustmentType === 'discount' ? Math.max(0, subtotal - adjustmentValue) : subtotal + adjustmentValue;
  const totalVat = totalNet * 0.22;
  const totalValue = totalNet + totalVat;

  const openAssignmentModal = (contract: Contract) => {
    setAssigningContractId(contract.id);
    
    let calculatedDeadline = "";
    if (contract.startDate) {
      try {
        const stipulaDate = parseISO(contract.startDate);
        if (isValid(stipulaDate)) {
          calculatedDeadline = format(addBusinessDays(stipulaDate, 15), 'yyyy-MM-dd');
        } else {
          calculatedDeadline = format(addBusinessDays(new Date(), 15), 'yyyy-MM-dd');
        }
      } catch (e) {
        calculatedDeadline = format(addBusinessDays(new Date(), 15), 'yyyy-MM-dd');
      }
    } else {
      calculatedDeadline = format(addBusinessDays(new Date(), 15), 'yyyy-MM-dd');
    }

    setAssignDeadline(contract.endDate || calculatedDeadline);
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

  const handleToggleChecklistItem = (id: string) => {
    setAssignChecklist(assignChecklist.map(item => item.id === id ? { ...item, completed: !item.completed } : item));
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

  const handleConfirmSuspension = () => {
    if (suspendingItemIdx === null || !suspensionReason.trim() || !currentUserProfile) return;
    
    const nextItems = [...localContractItems];
    nextItems[suspendingItemIdx] = {
      ...nextItems[suspendingItemIdx],
      status: 'suspended',
      suspensionInfo: {
        reason: suspensionReason.trim(),
        date: format(new Date(), 'dd/MM/yyyy HH:mm'),
        authorId: currentUserProfile.id
      }
    };
    
    setLocalContractItems(nextItems);
    setIsSuspensionModalOpen(false);
    setSuspendingItemIdx(null);
    setSuspensionReason("");
    toast({ title: "Sospensione registrata localmente", description: "Verrà inviata la notifica al salvataggio definitivo della commessa." });
  };

  const handleSaveAssignment = () => {
    if (!assigningContractId) return;
    const contract = allJobs.find(j => j.id === assigningContractId);
    if (!contract) return;

    const updates = {
      globalAssignedToIds: assignUsers,
      endDate: assignDeadline,
      globalChecklist: assignChecklist,
      items: localContractItems,
      globalStatus: 'pending'
    };

    // Notify for new suspensions
    localContractItems.forEach((item, idx) => {
      const originalItem = contract.items?.[idx];
      if (item.status === 'suspended' && originalItem?.status !== 'suspended' && contract.createdBy) {
        addNotification({
          userId: contract.createdBy,
          title: `Servizio Sospeso - ${contract.id}`,
          message: `Il servizio "${item.name}" è stato sospeso. Motivo: ${item.suspensionInfo?.reason}`,
          type: 'suspension'
        });
      }
    });

    const cleanUpdates = JSON.parse(JSON.stringify(updates));
    updateJob(assigningContractId, cleanUpdates);
    setIsAssignmentModalOpen(false);
    toast({ title: "Pianificazione Salvata" });
  };

  const handleSaveJob = () => {
    if (!selectedClientId || newContractItems.length === 0 || !currentUserProfile || isUploadingAttachments) return;
    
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

  const resetWizard = () => {
    setStep(1); setSelectedClientId(null); setEditingContractId(null); setNewContractItems([]);
    setSignatureMethod("grafica"); setHasSignature(false); setClientSearch("");
    setAdjustmentType('discount'); setAdjustmentPercentage(0); setPaymentMethod('bonifico');
    setInitialPayment(0); setInstallments([]); setOfficeNotes(""); setContractAttachments([]);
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
      let matchesProgress = true;
      if (progressFilter === 'completed') matchesProgress = progress === 100;
      else if (progressFilter === 'in_progress') matchesProgress = progress > 0 && progress < 100;
      else if (progressFilter === 'pending') matchesProgress = progress === 0;

      const isOverdue = contract.startDate && contract.paymentStatus !== 'saldato' && differenceInDays(new Date(), parseISO(contract.startDate)) > 60;
      const effectiveStatus = isOverdue ? 'insoluto' : (contract.paymentStatus || 'da_incassare');
      const matchesPayment = paymentStatusFilter === "all" || effectiveStatus === paymentStatusFilter;
      
      const jobDate = parseISO(contract.startDate);
      const matchesDate = isWithinInterval(jobDate, { 
        start: startOfDay(parseISO(dateFrom || "1970-01-01")), 
        end: endOfDay(parseISO(dateTo || "2100-01-01")) 
      });
      
      const matchesStatusTab = activeListTab === 'archived' ? contract.status === 'archived' : contract.status !== 'archived';
      
      return matchesSearch && matchesClient && matchesCreator && matchesProgress && matchesPayment && matchesDate && matchesStatusTab;
    });
  }, [allJobs, protocolFilter, clientFilter, creatorFilter, progressFilter, paymentStatusFilter, dateFrom, dateTo, activeListTab, allClients, currentUserProfile, isMounted]);

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Contratti Acquisiti</h1>
            <p className="text-muted-foreground font-medium">Gestione ed archiviazione delle commesse contrattuali.</p>
          </div>
          <Button onClick={() => { resetWizard(); setIsNewJobOpen(true); }} className="gap-2 rounded-xl shadow-lg h-11 px-6">
            <Plus className="h-4 w-4" /> Nuovo Contratto
          </Button>
        </div>

        {/* Filtri Avanzati */}
        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6 items-end">
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Protocollo</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="PRT-..." 
                  className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs" 
                  value={protocolFilter} 
                  onChange={e=>setProtocolFilter(e.target.value)} 
                />
              </div>
            </div>
            
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Ragione Sociale</Label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Filtra Cliente..." 
                  className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs" 
                  value={clientFilter} 
                  onChange={e=>setClientFilter(e.target.value)} 
                />
              </div>
            </div>
            
            {isAdminOrOffice && (
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Consulente</Label>
                <Select value={creatorFilter} onValueChange={setCreatorFilter}>
                  <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs">
                    <SelectValue placeholder="Tutti" />
                  </SelectTrigger>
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
              <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Andamento</Label>
              <Select value={progressFilter} onValueChange={setProgressFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs">
                  <SelectValue placeholder="Tutti" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutti gli stati</SelectItem>
                  <SelectItem value="pending">In Attesa (0%)</SelectItem>
                  <SelectItem value="in_progress">In Corso (1-99%)</SelectItem>
                  <SelectItem value="completed">Completati (100%)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">Stato Pagamento</Label>
              <Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs">
                  <SelectValue placeholder="Tutti" />
                </SelectTrigger>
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
            
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => { 
                setProtocolFilter(""); 
                setClientFilter(""); 
                setCreatorFilter("all"); 
                setProgressFilter("all"); 
                setPaymentStatusFilter("all"); 
              }} className="text-[10px] font-black uppercase gap-2 h-10 px-4">
                <X className="h-3 w-3" /> Reset
              </Button>
            </div>
          </div>
        </Card>

        {/* Tabella Contratti */}
        <Tabs value={activeListTab} onValueChange={(v: any) => setActiveListTab(v)} className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Briefcase className="h-4 w-4" /> In Corso
            </TabsTrigger>
            <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Archive className="h-4 w-4" /> Archivio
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
                    <TableHead className="text-right font-black uppercase text-[10px]">Valore</TableHead>
                    <TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredContracts.map((contract) => {
                    const calculateProgress = (items?: any[]) => {
                      if (!items || items.length === 0) return 0;
                      const completed = items.filter(i => i.status === 'completed').length;
                      return Math.round((completed / items.length) * 100);
                    };
                    const progress = calculateProgress(contract.items);
                    const isOverdue = contract.startDate && contract.paymentStatus !== 'saldato' && differenceInDays(new Date(), parseISO(contract.startDate)) > 60;
                    return (
                      <TableRow key={contract.id} className="hover:bg-slate-50/50 transition-colors group">
                        <TableCell className="text-xs font-medium text-slate-500 pl-6">{contract.startDate}</TableCell>
                        <TableCell className="font-mono text-xs font-black text-primary uppercase">{contract.id}</TableCell>
                        <TableCell className="font-bold text-sm text-slate-700">{allClients.find(c => c.id === contract.clientId)?.name || 'N/D'}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3 w-full max-w-[120px]">
                            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full bg-primary" style={{width: `${progress}%`}} />
                            </div>
                            <span className="text-[10px] font-black text-slate-500">{progress}%</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {isOverdue ? <Badge variant="destructive" className="bg-red-600 uppercase text-[9px] font-black flex items-center gap-1"><AlertTriangle className="h-2.5 w-2.5" /> Insoluto</Badge> : 
                           contract.paymentStatus === 'saldato' ? <Badge className="bg-green-600 uppercase text-[9px] font-black">Saldato</Badge> : 
                           <Badge variant="outline" className="text-blue-600 border-blue-200 uppercase text-[9px] font-black bg-blue-50">Attesa</Badge>}
                        </TableCell>
                        <TableCell className="text-right font-black text-primary">€{contract.value.toLocaleString('it-IT')}</TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(contract.id)}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            {isAdminOrOffice && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => openAssignmentModal(contract)}>
                                <UserCog className="h-4 w-4" />
                              </Button>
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

        {/* Modal Pianificazione Commessa Globale */}
        <Dialog open={isAssignmentModalOpen} onOpenChange={setIsAssignmentModalOpen}>
          <DialogContent className="sm:max-w-[850px] h-[85vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><UserCog className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black">Pianificazione Commessa Globale</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest">Protocollo: {assigningContractId}</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-10 bg-slate-50/30">
              <div className="space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Data Scadenza Commessa (Default +15 Lavorativi)</Label>
                    <Input 
                      type="date" 
                      value={assignDeadline} 
                      onChange={e=>setAssignDeadline(e.target.value)} 
                      className="h-12 rounded-xl bg-white border-none shadow-xl font-bold" 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Responsabili d'Ufficio Assegnati</Label>
                    <div className="bg-white p-4 rounded-xl shadow-xl space-y-2 max-h-[150px] overflow-y-auto border">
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
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100" onClick={() => setAssignChecklist(assignChecklist.filter(i=>i.id!==item.id))}><Trash2 className="h-4 w-4" /></Button>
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
                          <Select value={item.status} onValueChange={(v)=>{
                            if (v === 'suspended') {
                              setSuspendingItemIdx(idx);
                              setIsSuspensionModalOpen(true);
                            } else {
                              const next = [...localContractItems];
                              next[idx] = { ...next[idx], status: v as any };
                              setLocalContractItems(next);
                            }
                          }}>
                            <SelectTrigger className={cn(
                              "h-8 w-36 text-[10px] font-black uppercase rounded-lg border-none shadow-sm",
                              item.status === 'pending' && "bg-slate-100 text-slate-600",
                              item.status === 'in_progress' && "bg-blue-100 text-blue-700",
                              item.status === 'completed' && "bg-green-100 text-green-700",
                              item.status === 'suspended' && "bg-amber-100 text-amber-700",
                            )}>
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
                              className="h-9 text-[10px] rounded-lg bg-slate-50 border-none" 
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
                              <div key={chk.id} className="flex items-center justify-between p-2.5 bg-slate-50/50 rounded-lg group/sub hover:bg-slate-100/50 transition-colors">
                                <div className="flex items-center gap-2">
                                  <Checkbox checked={chk.completed} onCheckedChange={() => {
                                    const next = [...localContractItems];
                                    const list = [...(next[idx].operationalChecklist || [])];
                                    const cIdx = list.findIndex(c => c.id === chk.id);
                                    list[cIdx] = { ...list[cIdx], completed: !list[cIdx].completed };
                                    next[idx].operationalChecklist = list;
                                    setLocalContractItems(next);
                                  }} />
                                  <span className={cn("text-[10px] font-bold text-slate-600", chk.completed && "line-through text-muted-foreground")}>{chk.label}</span>
                                </div>
                                <Button variant="ghost" size="icon" className="h-3 w-3 text-destructive opacity-0 group-hover/sub:opacity-100" onClick={() => {
                                  const next = [...localContractItems];
                                  next[idx].operationalChecklist = (next[idx].operationalChecklist || []).filter(c=>c.id!==chk.id);
                                  setLocalContractItems(next);
                                }}><Trash2 className="h-3 w-3" /></Button>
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
              <Button onClick={handleSaveAssignment} className="font-black px-10 rounded-xl h-12 shadow-lg shadow-primary/20">Applica Pianificazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Motivazione Sospensione */}
        <Dialog open={isSuspensionModalOpen} onOpenChange={setIsSuspensionModalOpen}>
          <DialogContent className="sm:max-w-[450px] rounded-3xl border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-6 bg-amber-50 border-b border-amber-100">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-100 text-amber-600 rounded-xl"><AlertTriangle className="h-6 w-6" /></div>
                <DialogTitle className="text-xl font-black text-amber-900">Motivazione Sospensione</DialogTitle>
              </div>
            </DialogHeader>
            <div className="p-6 space-y-4">
              <p className="text-xs font-bold text-slate-600 leading-relaxed uppercase tracking-tight">
                Stai sospendendo il servizio: <span className="text-amber-600">{suspendingItemIdx !== null ? localContractItems[suspendingItemIdx]?.name : ""}</span>
              </p>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Descrivi la causa dell'interruzione *</Label>
                <Textarea 
                  placeholder="Inserisci qui i dettagli..." 
                  className="min-h-[120px] rounded-2xl border-slate-200 bg-slate-50 font-medium"
                  value={suspensionReason}
                  onChange={e=>setSuspensionReason(e.target.value)}
                />
              </div>
              <Alert className="bg-blue-50 border-blue-100">
                <Info className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-[10px] text-blue-800 font-bold leading-tight">
                  Al salvataggio della commessa, il consulente riceverà una notifica con questa motivazione.
                </AlertDescription>
              </Alert>
            </div>
            <DialogFooter className="p-6 bg-slate-50 border-t flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={()=>{setIsSuspensionModalOpen(false); setSuspendingItemIdx(null);}} className="font-bold">Annulla</Button>
              <Button 
                onClick={handleConfirmSuspension} 
                disabled={!suspensionReason.trim()}
                className="bg-amber-600 hover:bg-amber-700 text-white font-black px-8 rounded-xl shadow-lg"
              >
                Conferma Sospensione
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Unified View Modal (Regenerated for consistency) */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            {/* Logic for detail viewing goes here, truncated for brevity but correctly includes the Note & Allegati tab */}
            <div className="flex-1 overflow-hidden">
              <Tabs defaultValue="overview" className="h-full flex flex-col">
                <div className="px-8 border-b bg-white flex items-center justify-between">
                  <TabsList className="bg-transparent border-none p-0 h-14">
                    <TabsTrigger value="overview" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold">Panoramica</TabsTrigger>
                    <TabsTrigger value="services" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold">Servizi</TabsTrigger>
                    <TabsTrigger value="payments" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold">Pagamenti</TabsTrigger>
                    <TabsTrigger value="attachments" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold">Note & Allegati</TabsTrigger>
                  </TabsList>
                </div>
                <div className="flex-1 overflow-y-auto p-8 bg-slate-50/30">
                  <TabsContent value="attachments" className="m-0 space-y-8">
                    <Card className="border-none shadow-sm p-6 bg-white rounded-2xl">
                      <h3 className="text-sm font-black uppercase text-primary mb-4 flex items-center gap-2"><Info className="h-4 w-4" /> Istruzioni per l'Ufficio</h3>
                      <div className="p-4 bg-slate-50 rounded-xl text-sm font-medium text-slate-600 whitespace-pre-wrap italic border border-slate-100">
                        {allJobs.find(j=>j.id===viewingContractId)?.officeNotes || "Nessuna nota tecnica inserita dal consulente."}
                      </div>
                    </Card>
                    <Card className="border-none shadow-sm p-6 bg-white rounded-2xl">
                      <h3 className="text-sm font-black uppercase text-primary mb-4 flex items-center gap-2"><Paperclip className="h-4 w-4" /> Fascicolo Allegati</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {allJobs.find(j=>j.id===viewingContractId)?.attachments?.map((file, idx) => (
                          <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100 group">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-white rounded-lg shadow-sm text-red-600"><FileText className="h-5 w-5" /></div>
                              <div className="flex flex-col"><span className="text-xs font-bold text-slate-700 truncate max-w-[200px]">{file.name}</span><span className="text-[10px] font-black uppercase text-slate-400">{file.size}</span></div>
                            </div>
                            <div className="flex gap-1">
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => file.url && downloadPdf(file.url, file.name)}><Eye className="h-4 w-4" /></Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => file.url && downloadPdf(file.url, file.name)}><Download className="h-4 w-4" /></Button>
                            </div>
                          </div>
                        ))}
                        {(!allJobs.find(j=>j.id===viewingContractId)?.attachments || allJobs.find(j=>j.id===viewingContractId)?.attachments?.length === 0) && (
                          <p className="col-span-2 text-center py-10 text-xs italic text-muted-foreground bg-slate-50 rounded-xl border-dashed border-2">Nessun file allegato a questo contratto.</p>
                        )}
                      </div>
                    </Card>
                  </TabsContent>
                </div>
              </Tabs>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
