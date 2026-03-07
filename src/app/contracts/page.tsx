"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Plus, Search, Wand2, Check, Trash2, Euro, PenTool, Wallet, Receipt, Eye, Upload, PlusCircle, FileCheck, MessageSquare, Send, Building2, History, Briefcase, Filter, X, Archive, ArchiveRestore, Loader2, FileDown, FileText, AlertCircle, Info, Paperclip, GraduationCap, Calendar, Fingerprint, UserPlus, Users, ArrowLeft, LayoutGrid, ShieldCheck, ClipboardList, Scan, AlertTriangle } from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { suggestContractClauses } from "@/ai/flows/ai-contract-clause-suggester";
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { addMonths, format, parseISO, isBefore } from "date-fns";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Contract, Client, PaymentStatus, Installment, PaymentEntry, ContractLineItem, SuspensionInfo, TraineeInfo } from "@/lib/types";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients as useClientsV2 } from "@/lib/contexts/ClientsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser } from "@/firebase";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import ClientForm from "@/components/clients/ClientForm";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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

export default function ContrattiPage() {
  const { jobs: allJobs, addJob, updateJob, deleteJob } = useJobs();
  const { clients: allClients, addClient } = useClientsV2();
  const { services: catalogServices, categories: catalogCategories } = useServices();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const { addNotification } = useNotifications();
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [aiContext, setAiContext] = useState("");
  const [isMounted, setIsMounted] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const accessibleJobs = useMemo(() => {
    if (!currentUserProfile) return [];
    const role = currentUserProfile.role;
    const myId = currentUserProfile.id;
    const managedIds = currentUserProfile.managedConsultantIds || [];

    if (role === 'superadmin' || role === 'ufficio') {
      return allJobs;
    }

    if (role === 'capo area') {
      const myTeamIds = [myId, ...managedIds];
      return allJobs.filter(j => myTeamIds.includes(j.createdBy || ""));
    }

    return allJobs.filter(j => j.createdBy === myId);
  }, [allJobs, currentUserProfile]);

  const accessibleClients = useMemo(() => {
    if (!currentUserProfile) return [];
    const role = currentUserProfile.role;
    const myId = currentUserProfile.id;
    const managedIds = currentUserProfile.managedConsultantIds || [];

    if (role === 'superadmin' || role === 'ufficio') {
      return allClients;
    }

    if (role === 'capo area') {
      const myTeamIds = [myId, ...managedIds];
      return allClients.filter(c => (c.assignedUserIds || []).some(id => myTeamIds.includes(id)));
    }

    return allClients.filter(c => (c.assignedUserIds || []).includes(myId));
  }, [allClients, currentUserProfile]);

  // Filters state
  const [protocolFilter, setProtocolFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [workFilter, setWorkFilter] = useState<string>("all");
  const [userFilter, setUserFilter] = useState<string>("all");

  const [isNewJobOpen, setIsNewJobOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [clientSearch, setClientSearch] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [isAddingNewClient, setIsAddingNewClient] = useState(false);
  
  const [newClientData, setNewClientData] = useState<Partial<Client>>({
    name: "",
    legalRepresentative: "",
    vatNumber: "",
    address: "",
    city: "",
    province: "",
    isLegalSameAsOperating: true,
    legalAddress: "",
    legalCity: "",
    legalProvince: "",
    pec: "",
    sdi: "",
    email: "",
    phone: "",
    assignedUserIds: [],
  });

  const [selectedJobTypes, setSelectedJobTypes] = useState<string[]>([]);
  const [selectedDeadlinesToRenew, setSelectedDeadlinesToRenew] = useState<string[]>([]);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  // Archiving state
  const [isArchiveConfirmOpen, setIsArchiveConfirmOpen] = useState(false);
  const [jobToArchive, setJobToArchive] = useState<string | null>(null);
  
  // Step 3 Service Browser States
  const [serviceSearch, setServiceSearch] = useState("");
  const [browsingCategoryId, setBrowsingCategoryId] = useState<string | null>(null);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [serviceConfigs, setServiceConfigs] = useState<Record<string, ServiceConfig>>({});

  const [officeNotes, setOfficeNotes] = useState("");
  const [attachments, setAttachments] = useState<Array<{ name: string, size: string }>>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const proofInputRef = useRef<HTMLInputElement>(null);

  // Form economic states
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("bonifico");
  const [initialPayment, setInitialPayment] = useState(0);
  const [paymentProofName, setPaymentProofName] = useState<string | null>(null);
  const [isInstallmentPlan, setIsInstallmentPlan] = useState(false);
  const [installments, setInstallments] = useState<Installment[]>([]);

  // Trainee Addition States
  const [isTraineeModalOpen, setIsTraineeModalOpen] = useState(false);
  const [activeTraineeServiceId, setActiveTraineeServiceId] = useState<string | null>(null);
  const [currentTraineeList, setCurrentTraineeList] = useState<TraineeInfo[]>([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const scanInputRef = useRef<HTMLInputElement>(null);

  // Trainee Database
  const knownTrainees = useMemo(() => {
    const list: TraineeInfo[] = [];
    const seen = new Set();
    accessibleJobs.forEach(j => {
      j.items?.forEach(item => {
        item.trainees?.forEach(t => {
          if (t.name && !seen.has(t.name)) {
            seen.add(t.name);
            list.push(t);
          }
        });
      });
    });
    return list;
  }, [accessibleJobs]);

  const [isImportTraineeOpen, setIsImportTraineeOpen] = useState(false);
  const [activeImportServiceId, setActiveImportServiceId] = useState<string | null>(null);

  // Payment registration states
  const [isRegisterPaymentOpen, setIsRegisterPaymentOpen] = useState(false);
  const [newPaymentAmount, setNewPaymentAmount] = useState(0);
  const [newPaymentMethod, setNewPaymentMethod] = useState("bonifico");
  const [newPaymentNote, setNewPaymentNote] = useState("");

  // Invoice states
  const [isInvoicePromptOpen, setIsInvoicePromptOpen] = useState(false);
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  // Suspension states
  const [isSuspensionModalOpen, setIsSuspensionModalOpen] = useState(false);
  const [pendingSuspensionItemId, setPendingSuspensionItemId] = useState<string | null>(null);
  const [suspensionReason, setSuspensionReason] = useState("");

  // Cancellation state
  const [isCancelDeadlineOpen, setIsCancelDeadlineOpen] = useState(false);
  const [deadlineToCancel, setDeadlineToCancel] = useState<{jobId: string, name: string} | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  const [signatureMethod, setSignatureMethod] = useState("grafica");
  const [hasSignature, setHasSignature] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  
  // OTP Logic
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isVerified, setIsVerified] = useState(false);

  const isSignatureValid = signatureMethod === 'grafica' ? hasSignature : isVerified;

  const selectedJob = useMemo(() => {
    return accessibleJobs.find(j => j.id === selectedJobId) || null;
  }, [selectedJobId, accessibleJobs]);

  const clientDeadlines = useMemo(() => {
    if (!selectedClientId) return [];
    return accessibleJobs.filter(j => 
      j.clientId === selectedClientId && 
      j.status === 'active' && 
      (j.id.startsWith('SCH-') || j.type.toLowerCase().includes('manutenzione'))
    ).flatMap(job => (job.items || []).map(item => ({
      ...item,
      jobId: job.id,
      deadlineDate: job.endDate,
      clientName: accessibleClients.find(c => c.id === job.clientId)?.name || "Cliente"
    })));
  }, [selectedClientId, accessibleJobs, accessibleClients]);

  const { previewSubtotal, previewTax } = useMemo(() => {
    if (!selectedJob || !selectedJob.items) return { previewSubtotal: 0, previewTax: 0 };
    return selectedJob.items.reduce((acc, item) => {
      const lineSubtotal = item.price * item.qty;
      acc.previewSubtotal += lineSubtotal;
      acc.previewTax += (lineSubtotal * (item.taxRate / 100));
      return acc;
    }, { previewSubtotal: 0, previewTax: 0 });
  }, [selectedJob]);

  const selectedClient = useMemo(() => {
    return accessibleClients.find(c => c.id === selectedJob?.clientId) || null;
  }, [selectedJob, accessibleClients]);

  const totalPaid = useMemo(() => {
    if (!selectedJob) return 0;
    const initial = selectedJob.initialPayment || 0;
    const history = (selectedJob.payments || []).reduce((acc, p) => acc + p.amount, 0);
    return initial + history;
  }, [selectedJob]);

  const balanceDue = useMemo(() => {
    if (!selectedJob) return 0;
    return Math.max(0, selectedJob.value - totalPaid);
  }, [selectedJob, totalPaid]);

  const calculateJobProgress = (items?: ContractLineItem[]) => {
    if (!items || items.length === 0) return 0;
    const points = items.reduce((acc, item) => {
      if (item.status === 'completed') return acc + 1;
      if (item.status === 'in_progress') return acc + 0.5;
      return acc;
    }, 0);
    return Math.round((points / items.length) * 100);
  };

  const filteredNewClients = useMemo(() => {
    return accessibleClients.filter(c => 
      c.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
      c.vatNumber.includes(clientSearch)
    );
  }, [accessibleClients, clientSearch]);

  const handleCreateJob = () => {
    if (!currentUserProfile) return;
    let finalClientId = selectedClientId;
    let clientName = "";

    if (isAddingNewClient) {
      const newClientId = `CLI-${Date.now()}`;
      const assignedIds = (currentUserProfile.role === 'consulente' || currentUserProfile.role === 'capo area') ? [currentUserProfile.id] : [];
      const clientToRegister: Client = {
        id: newClientId,
        name: newClientData.name!,
        legalRepresentative: newClientData.legalRepresentative || "",
        vatNumber: newClientData.vatNumber!,
        address: newClientData.address || "",
        city: newClientData.city || "",
        province: newClientData.province || "",
        isLegalSameAsOperating: newClientData.isLegalSameAsOperating || false,
        legalAddress: newClientData.isLegalSameAsOperating ? newClientData.address : newClientData.legalAddress,
        legalCity: newClientData.isLegalSameAsOperating ? newClientData.city : newClientData.legalCity,
        legalProvince: newClientData.isLegalSameAsOperating ? newClientData.province : newClientData.legalProvince,
        pec: newClientData.pec || "",
        sdi: newClientData.sdi || "",
        email: newClientData.email!,
        phone: newClientData.phone || "",
        contractIds: [],
        assignedUserIds: assignedIds,
        createdAt: format(new Date(), 'yyyy-MM-dd'),
      };
      addClient(clientToRegister);
      finalClientId = newClientId;
      clientName = clientToRegister.name;
    } else {
      clientName = accessibleClients.find(c => c.id === selectedClientId)?.name || "Cliente";
    }

    let pStatus: PaymentStatus = isInstallmentPlan ? 'pagamento_rateale' : (initialPayment === 0 ? 'non_saldato' : (initialPayment < finalTotalValue ? 'parziale' : 'saldato'));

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
        trainees: c.trainees
      };
    });

    let signatureData = undefined;
    if (signatureMethod === 'grafica' && canvasRef.current) {
      signatureData = { method: 'grafica' as const, data: canvasRef.current.toDataURL() };
    } else if (signatureMethod === 'otp') {
      signatureData = { method: 'otp' as const, otpDetails: { code: otpCode, phone: phoneNumber, timestamp: format(new Date(), 'dd/MM/yyyy HH:mm:ss') } };
    }
    
    const newJob: Contract = {
      id: `PRT-${format(new Date(), 'yyyy')}-${(allJobs.length + 1).toString().padStart(3, '0')}`,
      clientId: finalClientId || 'new-client',
      title: `Contratto per ${clientName}`,
      status: 'active',
      type: selectedJobTypes.join(' + '),
      startDate: format(new Date(), 'yyyy-MM-dd'),
      endDate: format(addMonths(new Date(), 12), 'yyyy-MM-dd'),
      value: finalTotalValue,
      originalValue: baseTotalValue,
      discount: discount,
      initialPayment: initialPayment,
      paymentMethod: paymentMethod,
      installments: isInstallmentPlan ? installments : [],
      payments: [],
      items: items,
      clauses: [],
      paymentStatus: pStatus,
      createdBy: currentUserProfile.id,
      signature: signatureData,
      officeNotes: officeNotes,
      attachments: attachments
    };

    addJob(newJob);
    toast({ title: "Contratto Creato", description: `Il contratto per ${clientName} è stato attivato.` });
    setIsNewJobOpen(false);
    resetJobModal();
  };

  const filteredAcquisitiJobs = useMemo(() => {
    return accessibleJobs.filter(job => {
      if (job.status !== 'active') return false;
      const client = accessibleClients.find(c => c.id === job.clientId);
      const matchesProtocol = job.id.toLowerCase().includes(protocolFilter.toLowerCase());
      const matchesClient = client?.name.toLowerCase().includes(clientFilter.toLowerCase());
      const matchesPayment = paymentFilter === "all" || job.paymentStatus === paymentFilter;
      const matchesUser = userFilter === "all" || job.createdBy === userFilter;
      const progress = calculateJobProgress(job.items);
      let matchesWork = true;
      if (workFilter === "completed") matchesWork = progress === 100;
      else if (workFilter === "in_progress") matchesWork = progress > 0 && progress < 100;
      else if (workFilter === "pending") matchesWork = progress === 0;
      return matchesProtocol && matchesClient && matchesPayment && matchesWork && matchesUser;
    });
  }, [accessibleJobs, accessibleClients, protocolFilter, clientFilter, paymentFilter, workFilter, userFilter]);

  const archivedJobs = useMemo(() => {
    return accessibleJobs.filter(job => job.status === 'terminated');
  }, [accessibleJobs]);

  const toggleService = (id: string) => {
    const isSelected = selectedServiceIds.includes(id);
    if (isSelected) {
      setSelectedServiceIds(prev => prev.filter(sId => sId !== id));
      const newConfigs = { ...serviceConfigs };
      delete newConfigs[id];
      setServiceConfigs(newConfigs);
    } else {
      const service = catalogServices.find(s => s.id === id);
      setSelectedServiceIds(prev => [...prev, id]);
      setServiceConfigs(prev => ({
        ...prev,
        [id]: { qty: 1, price: service?.price || 0, taxRate: service?.taxRate || 22, trainees: [] }
      }));
    }
  };

  const updateServiceConfig = (id: string, field: keyof ServiceConfig, value: any) => {
    setServiceConfigs(prev => ({ ...prev, [id]: { ...prev[id], [field]: value } }));
  };

  const handleProceedToStep3 = () => {
    if (selectedJobTypes.includes('rinnovo') && selectedDeadlinesToRenew.length > 0) {
      const newServiceIds = [...selectedServiceIds];
      const newConfigs = { ...serviceConfigs };
      selectedDeadlinesToRenew.forEach(key => {
        const [deadlineId, serviceId] = key.split('|');
        const deadlineItem = clientDeadlines.find(d => d.jobId === deadlineId && d.serviceId === serviceId);
        if (deadlineItem) {
          if (!newServiceIds.includes(serviceId)) newServiceIds.push(serviceId);
          newConfigs[serviceId] = {
            qty: deadlineItem.qty || 1,
            price: deadlineItem.price || catalogServices.find(s => s.id === serviceId)?.price || 0,
            taxRate: deadlineItem.taxRate || 22,
            trainees: deadlineItem.trainees || []
          };
        }
      });
      setSelectedServiceIds(newServiceIds);
      setServiceConfigs(newConfigs);
    }
    setStep(3);
  };

  const subtotalValue = useMemo(() => {
    return selectedServiceIds.reduce((acc, id) => {
      const config = serviceConfigs[id];
      return config ? acc + (config.price * config.qty) : acc;
    }, 0);
  }, [selectedServiceIds, serviceConfigs]);

  const totalTaxValue = useMemo(() => {
    return selectedServiceIds.reduce((acc, id) => {
      const config = serviceConfigs[id];
      return config ? acc + ((config.price * config.qty) * (config.taxRate / 100)) : acc;
    }, 0);
  }, [selectedServiceIds, serviceConfigs]);

  const baseTotalValue = subtotalValue + totalTaxValue;
  const finalTotalValue = Math.max(0, baseTotalValue - discount);

  const resetJobModal = () => {
    setStep(1); setClientSearch(""); setSelectedClientId(null); setIsAddingNewClient(false);
    setSelectedJobTypes([]); setSelectedDeadlinesToRenew([]); setSelectedServiceIds([]); setServiceConfigs({});
    setOfficeNotes(""); setAttachments([]); setSignatureMethod("grafica"); setHasSignature(false);
    setOtpSent(false); setIsVerified(false); setGeneratedOtp(""); setOtpCode("");
    setDiscount(0); setPaymentMethod("bonifico"); setInitialPayment(0); setPaymentProofName(null);
    setIsInstallmentPlan(false); setInstallments([]); setBrowsingCategoryId(null); setServiceSearch("");
  };

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Contratti</h1>
            <p className="text-muted-foreground">Gestione dei contratti di tua competenza.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button className="gap-2" onClick={() => setIsNewJobOpen(true)}>
              <Plus className="h-4 w-4" /> Nuovo Contratto
            </Button>
          </div>
        </div>

        {/* Elenco Contratti */}
        <Card className="shadow-sm border-none bg-white">
          <CardHeader className="border-b">
            <CardTitle>Lavorazioni in Corso</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Protocollo</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Stato Pagamento</TableHead>
                  <TableHead>Avanzamento</TableHead>
                  <TableHead className="text-right">Importo</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAcquisitiJobs.map((contract) => {
                  const client = accessibleClients.find(c => c.id === contract.clientId);
                  const progressValue = calculateJobProgress(contract.items);
                  return (
                    <TableRow key={contract.id}>
                      <TableCell className="font-mono text-xs font-black text-primary">{contract.id}</TableCell>
                      <TableCell className="font-bold text-sm">{client?.name || 'Cliente'}</TableCell>
                      <TableCell>
                        <Badge variant={contract.paymentStatus === 'saldato' ? 'default' : 'secondary'} className="uppercase text-[9px]">
                          {contract.paymentStatus?.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <Progress value={progressValue} className="h-1.5 w-32" />
                          <span className="text-[9px] font-bold text-muted-foreground">{progressValue}%</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-black text-sm">
                        €{contract.value.toLocaleString('it-IT')}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => { setSelectedJobId(contract.id); setIsDetailsOpen(true); }}>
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

        {/* Modale Nuovo Contratto (Step 1) */}
        <Dialog open={isNewJobOpen} onOpenChange={setIsNewJobOpen}>
          <DialogContent className="sm:max-w-[850px] max-h-[90vh] flex flex-col p-0">
            <DialogHeader className="p-6 border-b">
              <DialogTitle>Nuovo Contratto - Step {step} di 6</DialogTitle>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-6">
              {step === 1 && (
                <div className="space-y-4">
                  <Input placeholder="Cerca cliente..." value={clientSearch} onChange={e => setClientSearch(e.target.value)} />
                  <ScrollArea className="h-[300px] border rounded-lg p-2">
                    {filteredNewClients.map(c => (
                      <button key={c.id} className={cn("w-full text-left p-3 rounded-lg hover:bg-muted mb-1", selectedClientId === c.id && "bg-primary/10")} onClick={() => setSelectedClientId(c.id)}>
                        <span className="font-bold">{c.name}</span>
                      </button>
                    ))}
                  </ScrollArea>
                </div>
              )}
              {/* Gli altri step rimangono invariati ma filtrati per competenza */}
              {step === 2 && (
                <div className="grid grid-cols-2 gap-4">
                  <button className={cn("p-8 border-2 rounded-xl", selectedJobTypes.includes('nuovo') && "border-primary bg-primary/5")} onClick={() => setSelectedJobTypes(['nuovo'])}>Nuovo</button>
                  <button className={cn("p-8 border-2 rounded-xl", selectedJobTypes.includes('rinnovo') && "border-primary bg-primary/5")} onClick={() => setSelectedJobTypes(['rinnovo'])}>Rinnovo</button>
                </div>
              )}
              {step === 3 && (
                <div className="space-y-4">
                  <Input placeholder="Cerca servizi..." value={serviceSearch} onChange={e => setServiceSearch(e.target.value)} />
                  <ScrollArea className="h-[400px] border rounded-lg p-4">
                    {catalogServices.map(s => (
                      <div key={s.id} className="flex items-center gap-2 p-2 border-b">
                        <Checkbox checked={selectedServiceIds.includes(s.id)} onCheckedChange={() => toggleService(s.id)} />
                        <span>{s.name}</span>
                      </div>
                    ))}
                  </ScrollArea>
                </div>
              )}
              {step === 6 && (
                <div className="space-y-4">
                  <Card className="p-6 text-center">
                    <span className="text-3xl font-black text-primary">€{finalTotalValue.toLocaleString('it-IT')}</span>
                  </Card>
                </div>
              )}
            </div>
            <DialogFooter className="p-6 border-t">
              <Button variant="ghost" onClick={() => step > 1 ? setStep(step - 1) : setIsNewJobOpen(false)}>Indietro</Button>
              <Button onClick={() => step < 6 ? (step === 2 ? handleProceedToStep3() : setStep(step + 1)) : handleCreateJob()}>
                {step < 6 ? "Avanti" : "Salva Contratto"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modale Dettagli */}
        <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] p-0">
            <DialogHeader className="p-6 border-b">
              <DialogTitle>Contratto {selectedJob?.id}</DialogTitle>
            </DialogHeader>
            <div className="p-6 overflow-y-auto h-full">
              <pre className="text-xs bg-muted p-4 rounded">{JSON.stringify(selectedJob, null, 2)}</pre>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
