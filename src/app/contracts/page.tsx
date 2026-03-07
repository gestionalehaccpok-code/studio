"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Plus, 
  Search, 
  Wand2, 
  Check, 
  Trash2,
  Euro,
  PenTool,
  Wallet,
  Receipt,
  Eye,
  Upload,
  PlusCircle,
  FileCheck,
  Printer,
  MessageSquare,
  Send,
  Building2,
  History,
  Briefcase,
  UserCheck,
  Filter,
  X,
  Archive,
  ArchiveRestore,
  Loader2,
  FileDown,
  FileText,
  AlertCircle,
  Info,
  Paperclip,
  GraduationCap,
  MapPin,
  Calendar,
  Mail,
  Phone,
  UserPlus,
  Users,
  ChevronRight,
  ArrowLeft,
  LayoutGrid,
  ShieldCheck,
  ClipboardList,
  Camera,
  Scan,
  Sparkles,
  AlertTriangle,
  ChevronDown,
  Fingerprint
} from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter,
  DialogDescription
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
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
  const { addNotification } = useNotifications();
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [aiContext, setAiContext] = useState("");
  const [isMounted, setIsMounted] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  const currentUser = { id: "1", name: "Marco Rossi", role: "superadmin" as const };
  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');
  const maxSteps = 6;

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

  // Trainee Database (deduced from existing jobs)
  const knownTrainees = useMemo(() => {
    const list: TraineeInfo[] = [];
    const seen = new Set();
    allJobs.forEach(j => {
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
  }, [allJobs]);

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

  // Cancellation state for Step 2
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

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Update phone number when client is selected
  useEffect(() => {
    if (selectedClientId) {
      const client = allClients.find(c => c.id === selectedClientId);
      if (client?.phone) setPhoneNumber(client.phone);
    } else if (isAddingNewClient && newClientData.phone) {
      setPhoneNumber(newClientData.phone);
    }
  }, [selectedClientId, isAddingNewClient, newClientData.phone, allClients]);

  const selectedJob = useMemo(() => {
    return allJobs.find(j => j.id === selectedJobId) || null;
  }, [selectedJobId, allJobs]);

  // Deadlines from schedule for the current selected client
  const clientDeadlines = useMemo(() => {
    if (!selectedClientId) return [];
    return allJobs.filter(j => 
      j.clientId === selectedClientId && 
      j.status === 'active' && 
      (j.id.startsWith('SCH-') || j.type.toLowerCase().includes('manutenzione') || j.type.toLowerCase().includes('scadenza'))
    ).flatMap(job => (job.items || []).map(item => ({
      ...item,
      jobId: job.id,
      deadlineDate: job.endDate,
      clientName: allClients.find(c => c.id === job.clientId)?.name || "Cliente"
    })));
  }, [selectedClientId, allJobs, allClients]);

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
    return allClients.find(c => c.id === selectedJob?.clientId) || null;
  }, [selectedJob, allClients]);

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

  const handleAiSuggest = async () => {
    if (!aiContext) return;
    setIsSuggesting(true);
    try {
      await suggestContractClauses({
        contractType: "Service Agreement",
        context: aiContext,
      });
      toast({ title: "Suggerimenti generati", description: "L'AI ha prodotto nuove clausole." });
    } catch (err) {
      toast({ title: "Errore", description: "Impossibile generare clausole.", variant: "destructive" });
    } finally {
      setIsSuggesting(false);
    }
  };

  const filteredClients = useMemo(() => {
    return allClients.filter(c => 
      c.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
      c.vatNumber.includes(clientSearch)
    );
  }, [allClients, clientSearch]);

  const filteredServices = useMemo(() => {
    let list = catalogServices.filter(s => s.type !== 'visita ispettiva');
    
    // Global Search overrides Category Filter
    if (serviceSearch) {
      return list.filter(s => s.name.toLowerCase().includes(serviceSearch.toLowerCase()));
    }
    
    // Category Filter
    if (browsingCategoryId) {
      const cat = catalogCategories.find(c => c.id === browsingCategoryId);
      if (cat) {
        return list.filter(s => s.category === cat.name);
      }
    }
    
    return list;
  }, [catalogServices, serviceSearch, browsingCategoryId, catalogCategories]);

  const subtotalValue = useMemo(() => {
    return selectedServiceIds.reduce((acc, id) => {
      const config = serviceConfigs[id];
      if (!config) return acc;
      return acc + (config.price * config.qty);
    }, 0);
  }, [selectedServiceIds, serviceConfigs]);

  const totalTaxValue = useMemo(() => {
    return selectedServiceIds.reduce((acc, id) => {
      const config = serviceConfigs[id];
      if (!config) return acc;
      return acc + ((config.price * config.qty) * (config.taxRate / 100));
    }, 0);
  }, [selectedServiceIds, serviceConfigs]);

  const baseTotalValue = subtotalValue + totalTaxValue;
  const finalTotalValue = Math.max(0, baseTotalValue - discount);

  const resetJobModal = () => {
    setStep(1);
    setClientSearch("");
    setSelectedClientId(null);
    setIsAddingNewClient(false);
    setSelectedJobTypes([]);
    setSelectedDeadlinesToRenew([]);
    setSelectedServiceIds([]);
    setServiceConfigs({});
    setOfficeNotes("");
    setAttachments([]);
    setSignatureMethod("grafica");
    setHasSignature(false);
    setOtpSent(false);
    setIsVerified(false);
    setGeneratedOtp("");
    setOtpCode("");
    setDiscount(0);
    setPaymentMethod("bonifico");
    setInitialPayment(0);
    setPaymentProofName(null);
    setIsInstallmentPlan(false);
    setInstallments([]);
    setBrowsingCategoryId(null);
    setServiceSearch("");
  };

  const handleCreateJob = () => {
    let finalClientId = selectedClientId;
    let clientName = "";

    if (isAddingNewClient) {
      const newClientId = `CLI-${Date.now()}`;
      const assignedIds = (currentUser.role === 'consulente' || currentUser.role === 'capo area') ? [currentUser.id] : [];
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
      clientName = allClients.find(c => c.id === selectedClientId)?.name || "Cliente";
    }

    let pStatus: PaymentStatus = 'non_saldato';
    if (isInstallmentPlan) {
      pStatus = 'pagamento_rateale';
    } else {
      if (initialPayment === 0) pStatus = 'non_saldato';
      else if (initialPayment < finalTotalValue) pStatus = 'parziale';
      else if (initialPayment >= finalTotalValue) pStatus = 'saldato';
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
        trainees: c.trainees
      };
    });

    let signatureData = undefined;
    if (signatureMethod === 'grafica' && canvasRef.current) {
      signatureData = {
        method: 'grafica' as const,
        data: canvasRef.current.toDataURL()
      };
    } else if (signatureMethod === 'otp') {
      signatureData = {
        method: 'otp' as const,
        otpDetails: {
          code: otpCode,
          phone: phoneNumber,
          timestamp: format(new Date(), 'dd/MM/yyyy HH:mm:ss')
        }
      };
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
      paymentProofName: paymentProofName || undefined,
      paymentMethod: paymentMethod,
      installments: isInstallmentPlan ? installments : [],
      payments: [],
      items: items,
      clauses: [],
      paymentStatus: pStatus,
      createdBy: currentUser.id,
      signature: signatureData,
      officeNotes: officeNotes,
      attachments: attachments
    };

    addJob(newJob);
    toast({ title: "Contratto Creato", description: `Il contratto per ${clientName} è stato attivato.` });
    setIsNewJobOpen(false);
    resetJobModal();
  };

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
        [id]: { 
          qty: 1, 
          price: service?.price || 0, 
          taxRate: service?.taxRate || 22,
          trainees: []
        }
      }));
    }
  };

  const updateServiceConfig = (id: string, field: keyof ServiceConfig, value: any) => {
    setServiceConfigs(prev => ({
      ...prev,
      [id]: { ...prev[id], [field]: value }
    }));
  };

  const handleOpenTraineeModal = (serviceId: string) => {
    setActiveTraineeServiceId(serviceId);
    setCurrentTraineeList([...(serviceConfigs[serviceId]?.trainees || [])]);
    setIsTraineeModalOpen(true);
  };

  const addTraineeToCurrentList = () => {
    const newTrainee: TraineeInfo = { name: "", email: "", phone: "", birthPlace: "", birthDate: "", hireDate: "", jobRole: "", trainingType: 'nuova' };
    setCurrentTraineeList([...currentTraineeList, newTrainee]);
  };

  const updateTraineeInList = (index: number, field: keyof TraineeInfo, value: string) => {
    const newList = [...currentTraineeList];
    newList[index] = { ...newList[index], [field]: value };
    setCurrentTraineeList(newList);
  };

  const removeTraineeFromList = (index: number) => {
    setCurrentTraineeList(currentTraineeList.filter((_, i) => i !== index));
  };

  const saveTraineeList = () => {
    if (!activeTraineeServiceId) return;
    
    setServiceConfigs(prev => ({
      ...prev,
      [activeTraineeServiceId]: {
        ...prev[activeTraineeServiceId],
        trainees: currentTraineeList,
        qty: Math.max(1, currentTraineeList.length)
      }
    }));
    
    setIsTraineeModalOpen(false);
    toast({ title: "Partecipanti salvati", description: `Aggiornato elenco corsisti per il servizio.` });
  };

  const handleScanDocument = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsExtracting(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      try {
        const result = await extractTraineeData({ imageDataUri: base64 });
        if (result.trainees && result.trainees.length > 0) {
          const newTrainees = result.trainees.map(t => ({
            name: t.name,
            birthPlace: t.birthPlace || "",
            birthDate: t.birthDate || "",
            email: t.email || "",
            phone: t.phone || "",
            hireDate: "",
            jobRole: "",
            trainingType: 'nuova' as const
          }));
          setCurrentTraineeList([...currentTraineeList, ...newTrainees]);
          toast({ title: "Dati Estratti", description: `Acquisiti ${newTrainees.length} nuovi partecipanti tramite AI.` });
        } else {
          toast({ title: "Nessun dato", description: "L'AI non ha rilevato informazioni leggibili nell'immagine.", variant: "destructive" });
        }
      } catch (err) {
        toast({ title: "Errore Scansione", description: "Impossibile elaborare l'immagine con l'AI.", variant: "destructive" });
      } finally {
        setIsExtracting(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const importTrainee = (serviceId: string, trainee: TraineeInfo) => {
    const newTrainee = { ...trainee };
    setCurrentTraineeList([...currentTraineeList, newTrainee]);
    setIsImportTraineeOpen(false);
    toast({ title: "Corsista Importato", description: `${trainee.name} aggiunto all'elenco.` });
  };

  const toggleJobType = (type: string) => {
    setSelectedJobTypes(prev => {
      if (prev.includes(type)) return prev.filter(t => t !== type);
      let newTypes = [...prev, type];
      if (type === 'nuovo') newTypes = newTypes.filter(t => t !== 'rinnovo');
      else if (type === 'rinnovo') newTypes = newTypes.filter(t => t !== 'nuovo');
      return newTypes;
    });
  };

  const toggleDeadlineSelection = (deadlineId: string, serviceId: string) => {
    const compositeKey = `${deadlineId}|${serviceId}`;
    setSelectedDeadlinesToRenew(prev => 
      prev.includes(compositeKey) ? prev.filter(k => k !== compositeKey) : [...prev, compositeKey]
    );
  };

  const handleOpenCancelDeadline = (deadline: any) => {
    setDeadlineToCancel({ jobId: deadline.jobId, name: deadline.name });
    setCancelReason("");
    setIsCancelDeadlineOpen(true);
  };

  const handleConfirmCancelDeadline = () => {
    if (!deadlineToCancel || !cancelReason) return;
    
    // In a real app we might store the reason, here we just delete as requested
    deleteJob(deadlineToCancel.jobId);
    toast({ 
      title: "Scadenza Annullata", 
      description: `L'attività "${deadlineToCancel.name}" è stata rimossa con successo.` 
    });
    
    setIsCancelDeadlineOpen(false);
    setDeadlineToCancel(null);
    setCancelReason("");
  };

  const handleProceedToStep3 = () => {
    // If renewal is selected and there are selected deadlines, import them into Step 3
    if (selectedJobTypes.includes('rinnovo') && selectedDeadlinesToRenew.length > 0) {
      const newServiceIds = [...selectedServiceIds];
      const newConfigs = { ...serviceConfigs };

      selectedDeadlinesToRenew.forEach(key => {
        const [deadlineId, serviceId] = key.split('|');
        const deadlineItem = clientDeadlines.find(d => d.jobId === deadlineId && d.serviceId === serviceId);
        
        if (deadlineItem) {
          if (!newServiceIds.includes(serviceId)) {
            newServiceIds.push(serviceId);
          }
          
          // Import existing trainees or quantity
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
      toast({ title: "Scadenze Importate", description: `${selectedDeadlinesToRenew.length} servizi sono stati preparati per il rinnovo.` });
    }
    setStep(3);
  };

  const handleRegisterPayment = () => {
    if (!selectedJob || newPaymentAmount <= 0) return;

    const newPayment: PaymentEntry = {
      id: `PAY-${Date.now()}`,
      date: format(new Date(), 'yyyy-MM-dd'),
      amount: newPaymentAmount,
      method: newPaymentMethod,
      note: newPaymentNote
    };

    const updatedPayments = [...(selectedJob.payments || []), newPayment];
    const newTotalPaid = (selectedJob.initialPayment || 0) + updatedPayments.reduce((acc, p) => acc + p.amount, 0);

    let newStatus: PaymentStatus = 'parziale';
    if (newTotalPaid >= selectedJob.value) {
      newStatus = 'saldato';
      setIsInvoicePromptOpen(true); // Trigger invoice prompt when fully paid
    }

    updateJob(selectedJob.id, {
      payments: updatedPayments,
      paymentStatus: newStatus
    });

    toast({ title: "Pagamento Registrato", description: `Incassati €${newPaymentAmount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}.` });
    setIsRegisterPaymentOpen(false);
    setNewPaymentAmount(0);
    setNewPaymentNote("");
  };

  const handleFinalizeInvoice = () => {
    if (!selectedJob || !invoiceNumber) return;

    updateJob(selectedJob.id, {
      invoiceInfo: {
        number: invoiceNumber,
        date: invoiceDate
      }
    });

    toast({ title: "Fattura Registrata", description: `Fattura n. ${invoiceNumber} associata al contratto.` });
    setIsInvoicePromptOpen(false);
    setInvoiceNumber("");
  };

  const handleUpdateItemAssignment = (serviceId: string, userId: string) => {
    if (!selectedJob) return;
    const updatedItems = selectedJob.items?.map(item => 
      item.serviceId === serviceId ? { ...item, assignedTo: userId, status: item.status || 'in_progress' } : item
    );
    updateJob(selectedJob.id, { items: updatedItems });
    toast({ title: "Assegnazione Aggiornata", description: "Lavorazione assegnata correttamente." });
  };

  const handleUpdateItemStatus = (serviceId: string, status: ContractLineItem['status']) => {
    if (!selectedJob) return;

    if (status === 'suspended') {
      setPendingSuspensionItemId(serviceId);
      setIsSuspensionModalOpen(true);
      return;
    }

    const item = selectedJob.items?.find(i => i.serviceId === serviceId);
    const updatedItems = selectedJob.items?.map(item => 
      item.serviceId === serviceId ? { ...item, status, suspensionInfo: undefined } : item
    );
    
    updateJob(selectedJob.id, { items: updatedItems });

    // Notifica automatica al creatore del contratto
    if (selectedJob.createdBy && item) {
      addNotification({
        userId: selectedJob.createdBy,
        title: "Avanzamento Lavorazione",
        message: `La lavorazione "${item.name}" per il cliente ${selectedClient?.name} è passata allo stato: ${status?.replace('_', ' ').toUpperCase()}`,
        type: 'status_change',
        link: `/contracts?id=${selectedJob.id}`
      });
    }

    toast({ title: "Stato Aggiornato", description: "Lo stato della lavorazione è stato modificato." });
  };

  const finalizeSuspension = () => {
    if (!selectedJob || !pendingSuspensionItemId || !suspensionReason) return;

    const suspensionInfo: SuspensionInfo = {
      reason: suspensionReason,
      date: format(new Date(), 'dd/MM/yyyy HH:mm'),
      authorId: currentUser.id
    };

    const item = selectedJob.items?.find(i => i.serviceId === pendingSuspensionItemId);
    const updatedItems = selectedJob.items?.map(item => 
      item.serviceId === pendingSuspensionItemId ? { ...item, status: 'suspended' as const, suspensionInfo } : item
    );

    // Notification to author
    const notificationMessage = {
      id: `MSG-${Date.now()}`,
      text: `SOSPENSIONE: La lavorazione "${item?.name}" è stata sospesa. Motivazione: ${suspensionReason}`,
      date: format(new Date(), 'dd/MM/yyyy HH:mm'),
      authorId: currentUser.id
    };

    const updatedMessages = [...(selectedJob.internalMessages || []), notificationMessage];

    updateJob(selectedJob.id, { 
      items: updatedItems,
      internalMessages: updatedMessages
    });

    // Notifica push/centro notifiche
    if (selectedJob.createdBy) {
      addNotification({
        userId: selectedJob.createdBy,
        title: "LAVORAZIONE SOSPESA",
        message: `ATTENZIONE: Il servizio "${item?.name}" del cliente ${selectedClient?.name} è stato sospeso. Motivo: ${suspensionReason}`,
        type: 'suspension',
        link: `/contracts?id=${selectedJob.id}`
      });
    }

    toast({ 
      title: "Lavorazione Sospesa", 
      description: "Notifica inviata al referente del contratto.",
      variant: "destructive"
    });

    setIsSuspensionModalOpen(false);
    setPendingSuspensionItemId(null);
    setSuspensionReason("");
  };

  const handleArchiveJob = () => {
    if (!jobToArchive) return;
    updateJob(jobToArchive, { status: 'terminated' });
    toast({ title: "Lavorazione Archiviata", description: "Il contratto è stato spostato nell'archivio storico." });
    setIsArchiveConfirmOpen(false);
    setJobToArchive(null);
  };

  const handleRestoreJob = (id: string) => {
    updateJob(id, { status: 'active' });
    toast({ title: "Ripristino Completato", description: "Il contratto è tornato tra le lavorazioni attive." });
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ('touches' in e) ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = ('touches' in e) ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    ctx.beginPath(); ctx.moveTo(x, y); setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ('touches' in e) ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = ('touches' in e) ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    ctx.lineTo(x, y); ctx.stroke(); setHasSignature(true);
  };

  const stopDrawing = () => setIsDrawing(false);
  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
  };

  const handleSendOtpWhatsApp = () => {
    if (!phoneNumber) {
      toast({ title: "Attenzione", description: "Inserisci un numero di cellulare valido.", variant: "destructive" });
      return;
    }
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(code);
    const text = `Il tuo codice OTP Vinsystem 2.0 per la sottoscrizione del contratto è: ${code}`;
    const url = `https://wa.me/${phoneNumber.replace(/\s+/g, '')}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
    setOtpSent(true);
    toast({ title: "WhatsApp Aperto", description: "Codice generato e inviato tramite WhatsApp." });
  };

  const handleVerifyOtp = () => {
    if (otpCode === generatedOtp && generatedOtp !== "") {
      setIsVerified(true);
      toast({ title: "Verificato", description: "La firma OTP è stata validata." });
    } else {
      toast({ title: "Codice Errato", description: "Il codice inserito non corrisponde.", variant: "destructive" });
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).map(f => ({
        name: f.name,
        size: (f.size / 1024).toFixed(1) + ' KB'
      }));
      setAttachments([...attachments, ...newFiles]);
    }
  };

  const handleProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setPaymentProofName(e.target.files[0].name);
      toast({ title: "Documento Caricato", description: `File ${e.target.files[0].name} pronto.` });
    }
  };

  const addInstallment = () => {
    setInstallments([...installments, { date: format(new Date(), 'yyyy-MM-dd'), amount: 0 }]);
  };

  const updateInstallment = (index: number, field: keyof Installment, value: any) => {
    const newList = [...installments];
    newList[index] = { ...newList[index], [field]: value };
    setInstallments(newList);
  };

  const removeInstallment = (index: number) => {
    setInstallments(installments.filter((_, idx) => idx !== index));
  };

  const handleShareWhatsApp = async () => {
    if (!selectedClient || !selectedJob) return;
    
    setIsExporting(true);
    // 1. Genera e scarica il PDF
    await downloadPdf('contract-preview-content', `Contratto_${selectedJob.id}.pdf`);
    setIsExporting(false);

    // 2. Apre WhatsApp con il messaggio
    const text = `Gentile cliente, le inviamo in allegato il contratto ${selectedJob.id} per i servizi richiesti. Restiamo a disposizione per ogni chiarimento. Saluti Chemichal SpA`;
    const url = `https://wa.me/${selectedClient.phone.replace(/\s+/g, '')}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
    
    toast({ 
      title: "Invio avviato", 
      description: "Il PDF è stato scaricato. Ora puoi allegarlo nella finestra di WhatsApp appena aperta." 
    });
  };

  const handleDownloadPdfAction = async () => {
    if (!selectedJob) return;
    setIsExporting(true);
    await downloadPdf('contract-preview-content', `Contratto_${selectedJob.id}.pdf`);
    setIsExporting(false);
  };

  const handleDownloadTraineesPdf = async () => {
    if (!selectedJob) return;
    setIsExporting(true);
    await downloadPdf('trainees-list-preview', `Elenco_Corsisti_${selectedJob.id}.pdf`);
    setIsExporting(false);
  };

  const formatEuro = (val: number) => {
    return val.toLocaleString('it-IT', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 });
  };

  const officeUsers = users.filter(u => u.role === 'ufficio' || u.role === 'superadmin');

  const filteredAcquisitiJobs = useMemo(() => {
    return allJobs.filter(job => {
      if (job.status !== 'active') return false;
      const client = allClients.find(c => c.id === job.clientId);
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
  }, [allJobs, allClients, protocolFilter, clientFilter, paymentFilter, workFilter, userFilter]);

  const archivedJobs = useMemo(() => {
    return allJobs.filter(job => job.status === 'terminated');
  }, [allJobs]);

  const resetFilters = () => {
    setProtocolFilter("");
    setClientFilter("");
    setPaymentFilter("all");
    setWorkFilter("all");
    setUserFilter("all");
  };

  const hasFormationServices = useMemo(() => {
    if (!selectedJob?.items) return false;
    return selectedJob.items.some(item => {
      const service = catalogServices.find(s => s.id === item.serviceId);
      return service?.type === 'formazione' || (item.trainees && item.trainees.length > 0);
    });
  }, [selectedJob, catalogServices]);

  return (
    <DashboardLayout>
      <div className="space-y-8 print:hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Contratti</h1>
            <p className="text-muted-foreground">Gestione centralizzata di tutti i contratti e le commesse.</p>
          </div>
          <div className="flex items-center gap-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2 bg-accent/10 border-accent/20 text-primary hover:bg-accent/20">
                  <Wand2 className="h-4 w-4" /> Assistente Clausole AI
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Wand2 className="h-5 w-5 text-accent" /> Assistente AI per Clausole
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Descrivi il contesto del contratto</label>
                    <label className="text-[10px] text-muted-foreground block">L'IA suggerirà clausole legali personalizzate.</label>
                    <Textarea 
                      placeholder="Esempio: Accordo per fornitura servizi IT con clausole di riservatezza e penali per ritardo..."
                      value={aiContext}
                      onChange={(e) => setAiContext(e.target.value)}
                      className="min-h-[120px]"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={handleAiSuggest} disabled={isSuggesting || !aiContext} className="w-full">
                    {isSuggesting ? "Generando..." : "Genera Suggerimenti"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog open={isNewJobOpen} onOpenChange={(open) => { setIsNewJobOpen(open); if (!open) resetJobModal(); }}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="h-4 w-4" /> Nuovo Contratto
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[850px] max-h-[90vh] flex flex-col p-0 overflow-hidden">
                <DialogHeader className="p-6 border-b">
                  <DialogTitle>Nuovo Contratto - Step {step} di {maxSteps}</DialogTitle>
                </DialogHeader>
                
                <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
                  {step === 1 && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <Label className="text-base font-bold">Selezione Cliente</Label>
                        <Button variant="outline" size="sm" onClick={() => setIsAddingNewClient(!isAddingNewClient)}>
                          {isAddingNewClient ? "Cerca tra Esistenti" : "Crea Nuova Anagrafica"}
                        </Button>
                      </div>
                      {!isAddingNewClient ? (
                        <div className="space-y-3 bg-white p-4 rounded-xl border shadow-sm">
                          <Input placeholder="Cerca per nome o P.IVA..." value={clientSearch} onChange={(e) => setClientSearch(e.target.value)} />
                          <ScrollArea className="h-[300px] border rounded-md p-2">
                            <div className="space-y-1">
                              {filteredClients.map(client => (
                                <button key={client.id} className={`w-full flex items-center justify-between p-3 text-sm rounded-lg transition-colors ${selectedClientId === client.id ? 'bg-primary/10 text-primary border-primary' : 'hover:bg-muted border border-transparent'}`} onClick={() => setSelectedClientId(client.id)}>
                                  <div className="flex flex-col items-start">
                                    <span className="font-bold">{client.name}</span>
                                    <span className="text-[10px] text-muted-foreground">{client.vatNumber}</span>
                                  </div>
                                  {selectedClientId === client.id && <Check className="h-4 w-4" />}
                                </button>
                              ))}
                            </div>
                          </ScrollArea>
                        </div>
                      ) : (
                        <div className="bg-white p-6 rounded-xl border shadow-sm">
                          <ClientForm formData={newClientData} setFormData={setNewClientData} />
                        </div>
                      )}
                    </div>
                  )}

                  {step === 2 && (
                    <div className="space-y-8">
                      <div className="space-y-4">
                        <Label className="text-base font-bold">Tipo di Rapporto</Label>
                        <div className="grid grid-cols-2 gap-4">
                          <div 
                            className={`p-6 border-2 rounded-xl cursor-pointer transition-all flex flex-col items-center gap-3 ${selectedJobTypes.includes('nuovo') ? 'border-primary bg-primary/5 shadow-md' : 'bg-white hover:border-muted-foreground/30'}`}
                            onClick={() => toggleJobType('nuovo')}
                          >
                            <div className={`p-3 rounded-full ${selectedJobTypes.includes('nuovo') ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'}`}>
                              <Plus className="h-6 w-6" />
                            </div>
                            <span className="font-bold">Nuovo Contratto</span>
                          </div>
                          <div 
                            className={`p-6 border-2 rounded-xl cursor-pointer transition-all flex flex-col items-center gap-3 ${selectedJobTypes.includes('rinnovo') ? 'border-primary bg-primary/5 shadow-md' : 'bg-white hover:border-muted-foreground/30'}`}
                            onClick={() => toggleJobType('rinnovo')}
                          >
                            <div className={`p-3 rounded-full ${selectedJobTypes.includes('rinnovo') ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'}`}>
                              <History className="h-6 w-6" />
                            </div>
                            <span className="font-bold">Rinnovo</span>
                          </div>
                        </div>
                      </div>

                      {selectedJobTypes.includes('rinnovo') && (
                        <div className="space-y-4 animate-in fade-in slide-in-from-top-4">
                          <div className="flex items-center justify-between">
                            <Label className="text-base font-bold flex items-center gap-2">
                              <AlertTriangle className="h-5 w-5 text-orange-500" /> Scadenze Clienti Attive
                            </Label>
                            <Badge variant="secondary" className="bg-orange-100 text-orange-700">
                              {clientDeadlines.length} Trovate
                            </Badge>
                          </div>
                          
                          <Card className="border-orange-200 bg-orange-50/20 overflow-hidden">
                            <ScrollArea className="h-[300px]">
                              {clientDeadlines.length > 0 ? (
                                <div className="divide-y divide-orange-100">
                                  {clientDeadlines.map((deadline, idx) => {
                                    const compositeKey = `${deadline.jobId}|${deadline.serviceId}`;
                                    const isSelected = selectedDeadlinesToRenew.includes(compositeKey);
                                    const isExpired = isBefore(parseISO(deadline.deadlineDate), new Date());
                                    
                                    return (
                                      <div 
                                        key={compositeKey} 
                                        className={cn(
                                          "p-4 flex items-center gap-4 hover:bg-white cursor-pointer transition-colors",
                                          isSelected && "bg-white"
                                        )}
                                        onClick={() => toggleDeadlineSelection(deadline.jobId, deadline.serviceId)}
                                      >
                                        <Checkbox 
                                          checked={isSelected}
                                          onCheckedChange={() => toggleDeadlineSelection(deadline.jobId, deadline.serviceId)}
                                        />
                                        <div className="flex-1 space-y-1">
                                          <div className="flex items-center justify-between">
                                            <span className="font-bold text-sm text-slate-800">{deadline.name}</span>
                                            <div className="flex items-center gap-2">
                                              <Badge variant={isExpired ? "destructive" : "outline"} className="text-[9px] uppercase font-black">
                                                {isExpired ? "Scaduto" : "In Arrivo"}
                                              </Badge>
                                              <Button 
                                                variant="ghost" 
                                                size="icon" 
                                                className="h-7 w-7 text-destructive hover:bg-destructive/10"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  handleOpenCancelDeadline(deadline);
                                                }}
                                              >
                                                <Trash2 className="h-3.5 w-3.5" />
                                              </Button>
                                            </div>
                                          </div>
                                          <div className="flex items-center gap-4 text-[10px] text-muted-foreground uppercase font-black tracking-widest">
                                            <span className="flex items-center gap-1">
                                              <Calendar className="h-3 w-3" /> Scadenza: {format(parseISO(deadline.deadlineDate), 'dd/MM/yyyy')}
                                            </span>
                                            <span className="flex items-center gap-1">
                                              <Fingerprint className="h-3 w-3" /> Protocollo: {deadline.jobId}
                                            </span>
                                          </div>
                                          {deadline.trainees && deadline.trainees.length > 0 && (
                                            <div className="flex flex-wrap gap-1 mt-2">
                                              {deadline.trainees.map((t, i) => (
                                                <Badge key={i} variant="secondary" className="text-[8px] bg-slate-100 text-slate-600 border-none px-1.5 h-4">
                                                  {t.name}
                                                </Badge>
                                              ))}
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <div className="p-12 text-center text-muted-foreground italic text-sm">
                                  Nessuna scadenza specifica trovata per questo cliente.
                                </div>
                              )}
                            </ScrollArea>
                          </Card>
                          {clientDeadlines.length > 0 && (
                            <p className="text-[10px] text-muted-foreground italic">
                              * Seleziona le scadenze che desideri rinnovare in questo contratto. I servizi e i corsisti verranno importati automaticamente nello step successivo.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {step === 3 && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <Label className="text-base font-black uppercase tracking-tight">Catalogo Servizi</Label>
                          <p className="text-xs text-muted-foreground">Seleziona i servizi da includere nel contratto.</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="h-7 px-3 bg-primary/10 text-primary border-primary/20">
                            {selectedServiceIds.length} Selezionati
                          </Badge>
                        </div>
                      </div>

                      <div className="relative group">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                        <Input 
                          placeholder="Cerca globalmente nel catalogo..." 
                          className="pl-10 h-11 bg-white border-2 focus-visible:ring-primary shadow-sm"
                          value={serviceSearch} 
                          onChange={(e) => {
                            setServiceSearch(e.target.value);
                            if (e.target.value && browsingCategoryId) setBrowsingCategoryId(null);
                          }} 
                        />
                      </div>

                      {!serviceSearch && !browsingCategoryId ? (
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 animate-in zoom-in-95">
                          {catalogCategories.map((cat) => (
                            <button
                              key={cat.id}
                              onClick={() => setBrowsingCategoryId(cat.id)}
                              className="group p-6 bg-white border-2 rounded-3xl flex flex-col items-center gap-4 hover:border-primary hover:shadow-xl transition-all relative overflow-hidden"
                            >
                              <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
                                <LayoutGrid className="h-12 w-12" />
                              </div>
                              <div className="p-4 bg-primary/10 rounded-2xl group-hover:bg-primary group-hover:text-white transition-all duration-300">
                                {cat.name.toLowerCase().includes('sicurezza') ? <ShieldCheck className="h-8 w-8" /> : 
                                 cat.name.toLowerCase().includes('igiene') ? <ClipboardList className="h-8 w-8" /> :
                                 cat.name.toLowerCase().includes('formazione') ? <GraduationCap className="h-8 w-8" /> :
                                 <Briefcase className="h-8 w-8" />}
                              </div>
                              <div className="text-center">
                                <span className="font-black text-sm block leading-tight">{cat.name}</span>
                                <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest mt-1">
                                  {catalogServices.filter(s => s.category === cat.name).length} Servizi
                                </span>
                              </div>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="space-y-4 animate-in fade-in slide-in-from-left-4">
                          <div className="flex items-center justify-between bg-white/50 p-2 rounded-xl">
                            <button 
                              className="text-xs font-bold flex items-center gap-2 text-primary hover:bg-primary/10 px-3 py-1.5 rounded-lg transition-colors"
                              onClick={() => {
                                setBrowsingCategoryId(null);
                                setServiceSearch("");
                              }}
                            >
                              <ArrowLeft className="h-4 w-4" /> 
                              {serviceSearch ? "Torna alle categorie" : "Tutte le categorie"}
                            </button>
                            {browsingCategoryId && (
                              <Badge className="bg-primary/5 text-primary border-primary/20 uppercase font-black tracking-widest text-[9px]">
                                {catalogCategories.find(c => c.id === browsingCategoryId)?.name}
                              </Badge>
                            )}
                          </div>

                          <ScrollArea className="h-[450px] bg-white border-2 rounded-3xl p-4 shadow-inner">
                            <div className="grid grid-cols-1 gap-3 pr-2">
                              {filteredServices.map(service => {
                                const isSelected = selectedServiceIds.includes(service.id);
                                const config = serviceConfigs[service.id];
                                return (
                                  <div 
                                    key={service.id} 
                                    className={cn(
                                      "p-4 rounded-2xl border-2 transition-all group",
                                      isSelected ? "border-primary bg-primary/5 ring-1 ring-primary/20" : "bg-white border-slate-100 hover:border-slate-200"
                                    )}
                                  >
                                    <div className="flex items-center justify-between mb-2">
                                      <div className="flex items-center gap-3">
                                        <Checkbox 
                                          id={`srv-${service.id}`}
                                          checked={isSelected} 
                                          onCheckedChange={() => toggleService(service.id)} 
                                          className="h-5 w-5 data-[state=checked]:bg-primary"
                                        />
                                        <div className="flex flex-col cursor-pointer" onClick={() => toggleService(service.id)}>
                                          <Label className="text-sm font-black text-slate-800 leading-tight group-hover:text-primary transition-colors">
                                            {service.name}
                                          </Label>
                                          <div className="flex items-center gap-2 mt-0.5">
                                            <span className="text-[10px] text-muted-foreground uppercase font-black">{service.category}</span>
                                            <Separator orientation="vertical" className="h-2" />
                                            <span className="text-[10px] text-primary font-bold">€{service.price.toLocaleString()}</span>
                                          </div>
                                        </div>
                                      </div>
                                      {isSelected && <Badge className="bg-primary animate-in zoom-in-95">AGGIUNTO</Badge>}
                                    </div>

                                    {isSelected && (
                                      <div className="mt-4 pt-4 border-t-2 border-primary/10 space-y-4 animate-in slide-in-from-top-2">
                                        <div className="grid grid-cols-2 gap-4">
                                          <div className="space-y-1.5">
                                            <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Quantità Operativa</Label>
                                            <Input 
                                              type="number" 
                                              min="1" 
                                              value={config?.qty} 
                                              onChange={(e) => updateServiceConfig(service.id, 'qty', parseInt(e.target.value) || 1)} 
                                              disabled={service.type === 'formazione'}
                                              className="h-9 font-bold bg-white"
                                            />
                                            {service.type === 'formazione' && (
                                              <p className="text-[9px] text-primary font-bold flex items-center gap-1 italic">
                                                <Info className="h-3 w-3" /> Basata sul numero di corsisti
                                              </p>
                                            )}
                                          </div>
                                          <div className="space-y-1.5">
                                            <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Prezzo Concordato (€)</Label>
                                            <div className="relative">
                                              <Euro className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
                                              <Input 
                                                type="number" 
                                                value={config?.price} 
                                                onChange={(e) => updateServiceConfig(service.id, 'price', parseFloat(e.target.value) || 0)} 
                                                className="h-9 pl-8 font-bold bg-white"
                                              />
                                            </div>
                                          </div>
                                        </div>

                                        {service.type === 'formazione' && (
                                          <div className="space-y-4 bg-white/50 p-4 rounded-2xl border border-primary/5 shadow-sm">
                                            <div className="flex items-center justify-between">
                                              <div className="flex items-center gap-2 text-primary font-black text-[11px] uppercase tracking-widest">
                                                <Users className="h-4 w-4" /> Elenco Corsisti
                                              </div>
                                              <Button 
                                                variant="default" 
                                                size="sm" 
                                                className="h-8 text-[10px] font-black uppercase tracking-widest shadow-md gap-2" 
                                                onClick={() => handleOpenTraineeModal(service.id)}
                                              >
                                                <UserPlus className="h-4 w-4" /> Gestisci Partecipanti
                                              </Button>
                                            </div>

                                            <div className="space-y-2">
                                              {config.trainees.map((trainee, idx) => (
                                                <div key={idx} className="flex items-center justify-between px-3 py-2 bg-white rounded-lg border text-xs shadow-sm">
                                                  <div className="flex flex-col">
                                                    <span className="font-bold">{trainee.name}</span>
                                                    <span className="text-[9px] text-muted-foreground uppercase font-black italic">{trainee.jobRole || 'N/D'}</span>
                                                  </div>
                                                  <Badge variant="secondary" className="h-5 text-[9px] uppercase font-black">{trainee.trainingType || 'Nuova'}</Badge>
                                                </div>
                                              ))}
                                              {config.trainees.length === 0 && (
                                                <div className="py-6 text-center text-muted-foreground italic text-[10px] border-2 border-dashed rounded-xl bg-white/50 border-primary/10">
                                                  Nessun corsista inserito.
                                                </div>
                                              )}
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                              {filteredServices.length === 0 && (
                                <div className="h-48 flex flex-col items-center justify-center text-muted-foreground italic">
                                  <Search className="h-8 w-8 mb-2 opacity-20" />
                                  <p className="text-sm">Nessun servizio corrisponde ai criteri di ricerca.</p>
                                </div>
                              )}
                            </div>
                          </ScrollArea>
                        </div>
                      )}
                    </div>
                  )}

                  {step === 4 && (
                    <div className="space-y-8">
                      <section className="space-y-4">
                        <Label className="text-base font-bold">Documentazione e Allegati</Label>
                        <div 
                          className="border-2 border-dashed rounded-2xl p-10 bg-white flex flex-col items-center justify-center cursor-pointer hover:bg-muted/30 transition-colors border-muted-foreground/20"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <input type="file" multiple className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
                          <div className="p-4 bg-primary/10 rounded-full mb-4">
                            <Upload className="h-8 w-8 text-primary" />
                          </div>
                          <p className="font-bold">Clicca o trascina i file qui</p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {attachments.map((f, i) => (
                            <div key={i} className="flex items-center justify-between p-3 bg-white rounded-lg border shadow-sm">
                              <div className="flex items-center gap-3">
                                <FileCheck className="h-5 w-5 text-green-600" />
                                <div className="flex flex-col">
                                  <span className="text-xs font-bold truncate max-w-[150px]">{f.name}</span>
                                  <span className="text-[10px] text-muted-foreground">{f.size}</span>
                                </div>
                              </div>
                              <Button variant="ghost" size="icon" onClick={() => setAttachments(attachments.filter((_, idx) => idx !== i))}>
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </section>
                      <section className="space-y-4">
                        <Label className="text-base font-bold">Note Amministrative (Interne)</Label>
                        <Textarea 
                          placeholder="Note interne..." 
                          className="min-h-[150px] bg-white"
                          value={officeNotes} 
                          onChange={(e) => setOfficeNotes(e.target.value)} 
                        />
                      </section>
                    </div>
                  )}

                  {step === 5 && (
                    <div className="space-y-8">
                      <section className="space-y-4">
                        <h3 className="font-bold text-xl flex items-center gap-2 text-primary">
                          <PenTool className="h-6 w-6" /> Sottoscrizione Digitale
                        </h3>
                        <div className="flex items-center justify-between p-4 bg-primary/5 border border-primary/20 rounded-xl">
                          <Label className="font-bold text-primary">Modalità di Firma</Label>
                          <RadioGroup value={signatureMethod} onValueChange={setSignatureMethod} className="flex gap-4">
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="grafica" id="sig-grafica" />
                              <Label htmlFor="sig-grafica">Grafica</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="otp" id="sig-otp" />
                              <Label htmlFor="sig-otp">OTP WhatsApp</Label>
                            </div>
                          </RadioGroup>
                        </div>

                        <div className="mt-6 p-8 bg-white border-2 border-slate-200 rounded-3xl shadow-inner min-h-[300px] flex flex-col items-center justify-center">
                          {signatureMethod === 'grafica' ? (
                            <div className="flex flex-col items-center w-full max-w-lg">
                              <canvas 
                                ref={canvasRef} 
                                width={600} 
                                height={200} 
                                className="bg-slate-50 border-2 border-slate-200 rounded-xl cursor-crosshair shadow-inner" 
                                onMouseDown={startDrawing} 
                                onMouseMove={draw} 
                                onMouseUp={stopDrawing}
                                onTouchStart={startDrawing}
                                onTouchMove={draw}
                                onTouchEnd={stopDrawing}
                              />
                              <div className="flex gap-4 mt-4 w-full">
                                <Button variant="outline" className="flex-1" onClick={clearSignature}>Cancella</Button>
                                {hasSignature && <div className="flex-1 flex items-center justify-center text-green-600 font-bold gap-2"><Check className="h-5 w-5" /> Firma Acquisita</div>}
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-6 w-full max-w-sm">
                              <div className="space-y-2">
                                <Label>Numero di Cellulare Cliente</Label>
                                <div className="flex gap-2">
                                  <Input placeholder="+39 34..." value={phoneNumber} onChange={e => setPhoneNumber(e.target.value)} disabled={otpSent || isVerified} />
                                  {!otpSent && <Button onClick={handleSendOtpWhatsApp} disabled={!phoneNumber} className="gap-2">
                                    <MessageSquare className="h-4 w-4" /> Invia OTP
                                  </Button>}
                                </div>
                              </div>
                              {otpSent && !isVerified && (
                                <div className="space-y-2 animate-in fade-in">
                                  <Label>Codice di Verifica ricevuto</Label>
                                  <div className="flex gap-2">
                                    <Input placeholder="Codice 6 cifre" value={otpCode} onChange={e => setOtpCode(e.target.value)} />
                                    <Button onClick={handleVerifyOtp} className="bg-primary px-6">Verifica</Button>
                                  </div>
                                  <p className="text-[10px] text-muted-foreground">Inserisci il codice ricevuto su WhatsApp per convalidare la firma.</p>
                                </div>
                              )}
                              {isVerified && (
                                <div className="bg-green-50 text-green-700 p-4 rounded-xl border border-green-200 flex items-center justify-center gap-2 font-bold animate-in zoom-in-95">
                                  <Check className="h-5 w-5" /> Sottoscrizione Verificata via OTP
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </section>
                    </div>
                  )}

                  {step === 6 && (
                    <div className="space-y-8">
                      <section className="space-y-4">
                        <h3 className="font-bold text-xl flex items-center gap-2 text-primary">
                          <Receipt className="h-6 w-6" /> Riepilogo e Pagamento
                        </h3>
                        <div className="border rounded-2xl bg-white overflow-hidden shadow-sm">
                          <Table>
                            <TableHeader>
                              <TableRow className="bg-muted/30">
                                <TableHead className="text-[10px] font-bold">SERVIZIO</TableHead>
                                <TableHead className="text-[10px] font-bold text-center">QTÀ</TableHead>
                                <TableHead className="text-[10px] font-bold text-right">TOTALE</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {selectedServiceIds.map(id => {
                                const s = catalogServices.find(x => x.id === id);
                                const c = serviceConfigs[id];
                                if (!s || !c) return null;
                                return (
                                  <TableRow key={id}>
                                    <TableCell className="text-xs font-bold">{s.name}</TableCell>
                                    <TableCell className="text-xs text-center">{c.qty}</TableCell>
                                    <TableCell className="text-xs text-right font-black">{formatEuro(c.price * c.qty)}</TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                          <div className="bg-slate-50 p-6 space-y-4 border-t">
                            <div className="flex items-center justify-between gap-4">
                              <Label className="text-sm font-bold">Applica Sconto (€)</Label>
                              <div className="relative w-32">
                                <Euro className="absolute left-2.5 top-2.5 h-3 w-3 text-muted-foreground" />
                                <Input type="number" value={discount} onChange={e => setDiscount(parseFloat(e.target.value) || 0)} className="pl-8 h-8 font-bold" />
                              </div>
                            </div>
                            <Separator />
                            <div className="flex justify-between items-center py-2">
                              <span className="text-lg font-black text-primary uppercase">TOTALE NETTO</span>
                              <span className="text-3xl font-black text-primary">{isMounted ? formatEuro(finalTotalValue) : "..."}</span>
                            </div>
                          </div>
                        </div>
                      </section>

                      <section className="space-y-4">
                        <h3 className="font-bold text-xl flex items-center gap-2 text-primary">
                          <Wallet className="h-6 w-6" /> Modalità di Incasso
                        </h3>
                        <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod} className="grid grid-cols-4 gap-4">
                          {['contanti', 'bonifico', 'assegno', 'stripe'].map(m => (
                            <Label key={m} htmlFor={`pay-${m}`} className={`flex flex-col items-center p-4 border-2 rounded-2xl cursor-pointer transition-all ${paymentMethod === m ? 'border-primary bg-primary/5' : 'bg-white'}`}>
                              <RadioGroupItem value={m} id={`pay-${m}`} className="sr-only" />
                              <span className="text-xs font-bold capitalize">{m}</span>
                            </Label>
                          ))}
                        </RadioGroup>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Somma Versata alla Stipula (€)</Label>
                            <Input type="number" value={initialPayment} onChange={e => setInitialPayment(parseFloat(e.target.value) || 0)} />
                          </div>
                          <div className="space-y-2">
                            <Label>Giustificativo</Label>
                            <div className="border p-2 rounded-lg bg-white text-xs cursor-pointer truncate" onClick={() => proofInputRef.current?.click()}>
                              {paymentProofName || "Scegli file..."}
                              <input type="file" className="hidden" ref={proofInputRef} onChange={handleProofUpload} />
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between p-4 bg-primary/5 border border-primary/20 rounded-xl">
                          <Label className="font-bold text-primary">Piano Rateale</Label>
                          <Switch checked={isInstallmentPlan} onCheckedChange={setIsInstallmentPlan} />
                        </div>

                        {isInstallmentPlan && (
                          <div className="space-y-4 p-4 border rounded-xl bg-white">
                            <div className="flex items-center justify-between">
                              <Label className="font-bold">Scadenzario</Label>
                              <Button variant="outline" size="sm" onClick={addInstallment}><PlusCircle className="h-4 w-4 mr-2" /> Aggiungi Rata</Button>
                            </div>
                            <div className="space-y-2">
                              {installments.map((inst, idx) => (
                                <div key={idx} className="flex gap-2 items-center">
                                  <Input type="date" value={inst.date} onChange={e => updateInstallment(idx, 'date', e.target.value)} className="h-8" />
                                  <Input type="number" placeholder="Somma" value={inst.amount} onChange={e => updateInstallment(idx, 'amount', parseFloat(e.target.value) || 0)} className="h-8" />
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeInstallment(idx)}><Trash2 className="h-4 w-4" /></Button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </section>
                    </div>
                  )}
                </div>

                <DialogFooter className="p-6 border-t bg-white">
                  <div className="flex items-center justify-between w-full">
                    <div className="flex gap-2">
                      {step > 1 && <Button variant="outline" onClick={() => setStep(step - 1)}>Indietro</Button>}
                      <Button variant="ghost" onClick={() => setIsNewJobOpen(false)}>Annulla</Button>
                    </div>
                    <Button 
                      className="px-10" 
                      onClick={step === 2 ? handleProceedToStep3 : (step < maxSteps ? () => setStep(step + 1) : handleCreateJob)} 
                      disabled={
                        (step === 1 && !selectedClientId && !newClientData.name) ||
                        (step === 3 && selectedServiceIds.length === 0) ||
                        (step === 5 && !isSignatureValid)
                      }
                    >
                      {step < maxSteps ? "Avanti" : "Finalizza Contratto"}
                    </Button>
                  </div>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Modal Cancellazione Scadenza Step 2 */}
        <Dialog open={isCancelDeadlineOpen} onOpenChange={setIsCancelDeadlineOpen}>
          <DialogContent className="sm:max-w-[450px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-destructive">
                <AlertTriangle className="h-5 w-5" /> Eliminazione Scadenza
              </DialogTitle>
              <DialogDescription>
                Stai per eliminare definitivamente l'attività: <span className="font-bold text-slate-900">{deadlineToCancel?.name}</span>. Questa operazione non è reversibile.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label className="text-xs uppercase font-black">Motivazione della Cancellazione</Label>
                <Textarea 
                  placeholder="Inserisci il motivo per cui l'attività non è più necessaria..."
                  className="min-h-[100px]"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsCancelDeadlineOpen(false)}>Annulla</Button>
              <Button variant="destructive" onClick={handleConfirmCancelDeadline} disabled={!cancelReason}>Conferma Eliminazione</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Gestione Corsisti Formazione */}
        <Dialog open={isTraineeModalOpen} onOpenChange={setIsTraineeModalOpen}>
          <DialogContent className="sm:max-w-[800px] h-[85vh] flex flex-col p-0">
            <DialogHeader className="p-6 border-b bg-slate-50">
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-xl font-black flex items-center gap-2">
                    <GraduationCap className="h-6 w-6 text-primary" /> Elenco Partecipanti Formazione
                  </DialogTitle>
                  <DialogDescription>Inserisci manualmente o scansiona un documento/elenco.</DialogDescription>
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="h-9 gap-2 border-primary/20 text-primary bg-primary/5 hover:bg-primary/10"
                    onClick={() => setIsImportTraineeOpen(true)}
                  >
                    <PlusCircle className="h-4 w-4" /> Importa da Database
                  </Button>
                  <Button 
                    variant="default" 
                    size="sm" 
                    className="h-9 gap-2 bg-accent hover:bg-accent/90 text-white font-bold"
                    onClick={() => scanInputRef.current?.click()}
                    disabled={isExtracting}
                  >
                    {isExtracting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Scan className="h-4 w-4" />}
                    Scansione AI (Foto/PDF)
                  </Button>
                  <input type="file" ref={scanInputRef} className="hidden" accept="image/*,application/pdf" onChange={handleScanDocument} />
                </div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto p-6 bg-slate-50/30">
              <div className="grid grid-cols-1 gap-4">
                {currentTraineeList.map((trainee, idx) => (
                  <Card key={idx} className="relative group overflow-hidden border-primary/5 hover:border-primary/20 transition-all shadow-sm">
                    <div className="absolute top-0 left-0 w-1 h-full bg-primary/20 group-hover:bg-primary transition-colors" />
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="absolute top-2 right-2 h-7 w-7 text-destructive hover:bg-destructive/10"
                      onClick={() => removeTraineeFromList(idx)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                    <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
                      <div className="space-y-1.5">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground">Nome e Cognome</Label>
                        <Input 
                          placeholder="Mario Rossi" 
                          className="h-9 bg-white font-bold" 
                          value={trainee.name} 
                          onChange={e => updateTraineeInList(idx, 'name', e.target.value)} 
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground">Mansione</Label>
                        <Input 
                          placeholder="es. Magazziniere" 
                          className="h-9 bg-white" 
                          value={trainee.jobRole} 
                          onChange={e => updateTraineeInList(idx, 'jobRole', e.target.value)} 
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground">Tipologia Formazione</Label>
                        <Select value={trainee.trainingType} onValueChange={v => updateTraineeInList(idx, 'trainingType', v)}>
                          <SelectTrigger className="h-9 bg-white font-bold">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="nuova">Nuova Formazione</SelectItem>
                            <SelectItem value="rinnovo">Rinnovo Formazione</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground">Luogo Nascita</Label>
                        <Input 
                          placeholder="Citta..." 
                          className="h-9 bg-white" 
                          value={trainee.birthPlace} 
                          onChange={e => updateTraineeInList(idx, 'birthPlace', e.target.value)} 
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground">Data Nascita</Label>
                        <Input 
                          type="date" 
                          className="h-9 bg-white" 
                          value={trainee.birthDate} 
                          onChange={e => updateTraineeInList(idx, 'birthDate', e.target.value)} 
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground">Data Assunzione</Label>
                        <Input 
                          type="date" 
                          className="h-9 bg-white" 
                          value={trainee.hireDate} 
                          onChange={e => updateTraineeInList(idx, 'hireDate', e.target.value)} 
                        />
                      </div>
                      <div className="space-y-1.5 lg:col-span-3">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground">Contatti</Label>
                        <div className="flex gap-2">
                          <Input placeholder="Email" className="h-9 bg-white" value={trainee.email} onChange={e => updateTraineeInList(idx, 'email', e.target.value)} />
                          <Input placeholder="Tel" className="h-9 bg-white" value={trainee.phone} onChange={e => updateTraineeInList(idx, 'phone', e.target.value)} />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                
                <Button 
                  variant="outline" 
                  className="h-20 border-2 border-dashed border-primary/20 bg-white hover:bg-primary/5 hover:border-primary transition-all flex flex-col gap-1 rounded-xl"
                  onClick={addTraineeToCurrentList}
                >
                  <PlusCircle className="h-6 w-6 text-primary" />
                  <span className="text-xs font-black uppercase text-primary">Aggiungi Corsista Manualmente</span>
                </Button>
              </div>
            </div>

            <DialogFooter className="p-6 border-t bg-white">
              <div className="flex items-center justify-between w-full">
                <Badge variant="outline" className="h-8 px-4 font-black bg-slate-50 border-primary/10">
                  {currentTraineeList.length} Partecipanti Totali
                </Badge>
                <div className="flex gap-2">
                  <Button variant="ghost" onClick={() => setIsTraineeModalOpen(false)}>Annulla</Button>
                  <Button className="px-10 font-black shadow-lg" onClick={saveTraineeList}>Conferma ed Esci</Button>
                </div>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Importa Corsista */}
        <Dialog open={isImportTraineeOpen} onOpenChange={setIsImportTraineeOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Importa Anagrafica Corsista</DialogTitle>
              <DialogDescription>Seleziona un corsista già presente nel database aziendale.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <ScrollArea className="h-[300px] border rounded-lg p-2">
                <div className="space-y-1">
                  {knownTrainees.map((trainee, idx) => (
                    <button 
                      key={idx} 
                      className="w-full text-left p-3 hover:bg-muted rounded-lg transition-colors border border-transparent hover:border-border"
                      onClick={() => activeTraineeServiceId && importTrainee(activeTraineeServiceId, trainee)}
                    >
                      <div className="flex flex-col">
                        <span className="font-bold">{trainee.name}</span>
                        <span className="text-[10px] text-muted-foreground uppercase font-black italic">{trainee.jobRole || 'N/D'}</span>
                      </div>
                    </button>
                  ))}
                  {knownTrainees.length === 0 && (
                    <p className="text-center py-12 text-muted-foreground italic text-sm">Nessun corsista in anagrafica.</p>
                  )}
                </div>
              </ScrollArea>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsImportTraineeOpen(false)}>Annulla</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Filters */}
        <Card className="shadow-sm border-none bg-white">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <Filter className="h-4 w-4" /> Filtri di Ricerca
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="space-y-1">
                <Label className="text-[10px] uppercase font-bold text-muted-foreground">Protocollo</Label>
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="PRT..." className="pl-8" value={protocolFilter} onChange={e => setProtocolFilter(e.target.value)} />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] uppercase font-bold text-muted-foreground">Cliente</Label>
                <div className="relative">
                  <Building2 className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Ragione Sociale..." className="pl-8" value={clientFilter} onChange={e => setClientFilter(e.target.value)} />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] uppercase font-bold text-muted-foreground">Utente</Label>
                <Select value={userFilter} onValueChange={setUserFilter}>
                  <SelectTrigger><SelectValue placeholder="Tutti" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti</SelectItem>
                    {users.map(user => (
                      <SelectItem key={user.id} value={user.id}>{user.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] uppercase font-bold text-muted-foreground">Stato Pagamento</Label>
                <Select value={paymentFilter} onValueChange={setPaymentFilter}>
                  <SelectTrigger><SelectValue placeholder="Tutti" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti</SelectItem>
                    <SelectItem value="saldato">Saldato</SelectItem>
                    <SelectItem value="parziale">Parziale</SelectItem>
                    <SelectItem value="non_saldato">Non Saldato</SelectItem>
                    <SelectItem value="pagamento_rateale">Rateale</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] uppercase font-bold text-muted-foreground">Lavorazione</Label>
                <Select value={workFilter} onValueChange={setWorkFilter}>
                  <SelectTrigger><SelectValue placeholder="Tutti" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti</SelectItem>
                    <SelectItem value="completed">Completata</SelectItem>
                    <SelectItem value="in_progress">In Corso</SelectItem>
                    <SelectItem value="pending">Pendente</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end mt-4">
              <Button variant="ghost" size="sm" className="text-xs gap-2" onClick={resetFilters}>
                <X className="h-3 w-3" /> Resetta Filtri
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Contratti Acquisiti (Attivi) */}
        <Card className="shadow-sm border-none bg-white">
          <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b">
            <div>
              <CardTitle className="text-xl font-black">Lavorazioni in Corso</CardTitle>
              <CardDescription>Gestisci i contratti attivi e le relative commesse operative.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[120px] font-bold">Protocollo</TableHead>
                  <TableHead className="font-bold">Cliente</TableHead>
                  <TableHead className="font-bold">Referente</TableHead>
                  <TableHead className="font-bold">Pagamento</TableHead>
                  <TableHead className="font-bold min-w-[150px]">Avanzamento</TableHead>
                  <TableHead className="text-right font-bold">Importo</TableHead>
                  <TableHead className="text-right font-bold">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAcquisitiJobs.map((contract) => {
                  const client = allClients.find(c => c.id === contract.clientId);
                  const submitter = users.find(u => u.id === contract.createdBy);
                  const progressValue = calculateJobProgress(contract.items);

                  return (
                    <TableRow key={contract.id} className="hover:bg-slate-50/50">
                      <TableCell className="font-mono text-xs font-black text-primary">{contract.id}</TableCell>
                      <TableCell className="font-bold text-sm">{client?.name || 'Cliente'}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="h-6 w-6">
                            <AvatarImage src={`https://picsum.photos/seed/${submitter?.name}/50/50`} />
                            <AvatarFallback>{submitter?.name?.[0] || 'U'}</AvatarFallback>
                          </Avatar>
                          <span className="text-xs font-medium">{submitter?.name || 'Sistema'}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={
                          contract.paymentStatus === 'saldato' ? 'default' :
                          contract.paymentStatus === 'parziale' ? 'secondary' : 'destructive'
                        } className="uppercase text-[9px]">
                          {contract.paymentStatus?.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[9px] font-bold uppercase text-muted-foreground">
                            <span>{progressValue}%</span>
                          </div>
                          <Progress value={progressValue} className="h-1.5" />
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-black text-sm">
                        {isMounted ? formatEuro(contract.value) : "..."}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" className="h-8 gap-2" onClick={() => { setSelectedJobId(contract.id); setIsDetailsOpen(true); }}>
                            <Eye className="h-4 w-4" /> Dettagli
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-8 gap-2 text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                            onClick={() => { setJobToArchive(contract.id); setIsArchiveConfirmOpen(true); }}
                          >
                            <Archive className="h-4 w-4" /> Archivia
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

        {/* Archivio Lavorazioni */}
        <Card className="shadow-sm border-none bg-slate-50 border-t-2 border-slate-200">
          <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b bg-slate-100/50">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-slate-200 rounded-lg">
                <Archive className="h-5 w-5 text-slate-600" />
              </div>
              <div>
                <CardTitle className="text-xl font-black text-slate-700">Archivio Storico Lavorazioni</CardTitle>
                <CardDescription>Registro dei contratti completati o terminati.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[120px] font-bold">Protocollo</TableHead>
                  <TableHead className="font-bold">Cliente</TableHead>
                  <TableHead className="font-bold">Data Fine</TableHead>
                  <TableHead className="font-bold">Stato Pagamento</TableHead>
                  <TableHead className="text-right font-bold">Importo</TableHead>
                  <TableHead className="text-right font-bold">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {archivedJobs.map((contract) => {
                  const client = allClients.find(c => c.id === contract.clientId);
                  return (
                    <TableRow key={contract.id} className="opacity-75 grayscale-[0.5]">
                      <TableCell className="font-mono text-xs font-bold">{contract.id}</TableCell>
                      <TableCell className="font-medium text-sm">{client?.name || 'Cliente'}</TableCell>
                      <TableCell className="text-xs">{contract.endDate}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="uppercase text-[9px] border-slate-300 text-slate-500">
                          {contract.paymentStatus?.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-bold text-sm">
                        {isMounted ? formatEuro(contract.value) : "..."}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" className="h-8" onClick={() => { setSelectedJobId(contract.id); setIsDetailsOpen(true); }}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-8 text-blue-600 hover:bg-blue-50"
                            onClick={() => handleRestoreJob(contract.id)}
                          >
                            <ArchiveRestore className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {archivedJobs.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground italic text-xs">
                      L'archivio è vuoto.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* MODALE DETTAGLIO */}
        <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b bg-card">
              <div className="flex items-center justify-between">
                <DialogTitle className="text-2xl font-black">Dettaglio Contratto {selectedJob?.id}</DialogTitle>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="gap-2" 
                    onClick={handleDownloadPdfAction}
                    disabled={isExporting}
                  >
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
                    Scarica PDF
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="gap-2 text-green-600 border-green-200 hover:bg-green-50" 
                    onClick={handleShareWhatsApp}
                    disabled={isExporting}
                  >
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageSquare className="h-4 w-4" />}
                    WhatsApp
                  </Button>
                </div>
              </div>
            </DialogHeader>

            <Tabs defaultValue="preview" className="flex-1 flex flex-col min-h-0">
              <div className="px-6 border-b bg-muted/20">
                <TabsList className="bg-transparent border-none p-0 h-12 gap-6">
                  <TabsTrigger value="preview" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2 font-bold">
                    <Receipt className="h-4 w-4" /> Anteprima A4
                  </TabsTrigger>
                  {hasFormationServices && (
                    <TabsTrigger value="corsisti" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2 font-bold">
                      <GraduationCap className="h-4 w-4" /> Elenco Corsisti
                    </TabsTrigger>
                  )}
                  <TabsTrigger value="allegati" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2 font-bold">
                    <Paperclip className="h-4 w-4" /> Allegati
                  </TabsTrigger>
                  <TabsTrigger value="comunicazioni" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2 font-bold">
                    <FileText className="h-4 w-4" /> Comunicazioni Ufficio
                  </TabsTrigger>
                  <TabsTrigger value="pagamenti" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2 font-bold">
                    <Wallet className="h-4 w-4" /> Pagamenti & Incassi
                  </TabsTrigger>
                  <TabsTrigger value="lavorazioni" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2 font-bold">
                    <Briefcase className="h-4 w-4" /> Lavorazioni
                  </TabsTrigger>
                  <TabsTrigger value="chat" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2 font-bold">
                    <History className="h-4 w-4" /> Chat Referente
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="flex-1 overflow-hidden bg-slate-100/50">
                <ScrollArea className="h-full">
                  <div className="p-8 flex justify-center">
                    <TabsContent value="preview" className="m-0 w-full max-w-[800px]">
                      <Card id="contract-preview-content" className="bg-white shadow-xl border rounded-none p-12 min-h-[1100px] flex flex-col text-slate-800">
                        <div className="flex justify-between items-start border-b-2 border-primary pb-6 mb-8">
                          <div className="space-y-1">
                            {logo && (
                              <Image 
                                src={logo.imageUrl} 
                                alt={logo.description} 
                                width={180} 
                                height={60} 
                                className="mb-2 object-contain" 
                                data-ai-hint={logo.imageHint}
                              />
                            )}
                            <h2 className="text-2xl font-black text-primary uppercase">Chemichal S.p.A.</h2>
                            <p className="text-[10px] leading-relaxed">
                              Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                              Numero Verde 800980404 - chemichal.net - info@chemical.net<br />
                              P.IVA 01787260767
                            </p>
                          </div>
                          <div className="text-right">
                            <h1 className="text-3xl font-black tracking-tighter uppercase">Contratto</h1>
                            <p className="text-sm font-bold text-muted-foreground">ID: {selectedJob?.id}</p>
                            <p className="text-xs">Data: {selectedJob?.startDate}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-12 mb-12">
                          <div className="space-y-3">
                            <h3 className="text-[10px] font-black uppercase tracking-widest text-primary border-b">Dati Committente</h3>
                            <div className="space-y-1">
                              <p className="text-sm font-black">{selectedClient?.name}</p>
                              <p className="text-xs">{selectedClient?.address}</p>
                              <p className="text-xs">{selectedClient?.city} ({selectedClient?.province})</p>
                              <p className="text-xs">P.IVA / CF: {selectedClient?.vatNumber}</p>
                            </div>
                          </div>
                        </div>

                        <div className="flex-1">
                          <h3 className="text-[10px] font-black uppercase tracking-widest text-primary mb-4">Servizi Inclusi</h3>
                          <Table>
                            <TableHeader>
                              <TableRow className="border-b-2">
                                <TableHead className="h-8 text-[10px] font-black">DESCRIZIONE</TableHead>
                                <TableHead className="h-8 text-[10px] font-black text-center">QTÀ</TableHead>
                                <TableHead className="h-8 text-[10px] font-black text-right">COSTO</TableHead>
                                <TableHead className="h-8 text-[10px] font-black text-center">IVA</TableHead>
                                <TableHead className="h-8 text-[10px] font-black text-right">TOTALE</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {selectedJob?.items?.map((item, idx) => (
                                <TableRow key={idx} className="border-b">
                                  <TableCell className="text-xs font-bold py-4">
                                    <div className="flex flex-col gap-1">
                                      <span>{item.name}</span>
                                      {item.trainees && item.trainees.length > 0 && (
                                        <div className="flex flex-col gap-1 mt-1">
                                          {item.trainees.map((t, i) => (
                                            <div key={i} className="flex items-center gap-1 text-[9px] text-muted-foreground font-medium bg-accent/5 p-1 rounded border border-accent/10 w-fit">
                                              <GraduationCap className="h-3 w-3" />
                                              <span>{t.name}</span>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-xs text-center">{item.qty}</TableCell>
                                  <TableCell className="text-xs text-right">{formatEuro(item.price)}</TableCell>
                                  <TableCell className="text-xs text-center">{item.taxRate}%</TableCell>
                                  <TableCell className="text-xs text-right font-black">{formatEuro(item.price * item.qty * (1 + item.taxRate / 100))}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>

                        <div className="mt-12 space-y-4 bg-slate-50 p-6 border-t-2">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold">Totale Imponibile</span>
                            <span>{isMounted ? formatEuro(previewSubtotal) : "..."}</span>
                          </div>
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold">Totale IVA</span>
                            <span>{isMounted ? formatEuro(previewTax) : "..."}</span>
                          </div>
                          <Separator />
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-black uppercase">Totale Contratto</span>
                            <span className="text-2xl font-black text-primary">{isMounted ? formatEuro(selectedJob?.value || 0) : "..."}</span>
                          </div>
                          {selectedJob?.initialPayment && selectedJob.initialPayment > 0 ? (
                            <div className="flex justify-between items-center text-xs pt-2 border-t border-dashed">
                              <span className="italic uppercase">Acconto ({selectedJob.paymentMethod})</span>
                              <span className="font-bold">{formatEuro(selectedJob.initialPayment)}</span>
                            </div>
                          ) : null}
                        </div>

                        <div className="mt-12 grid grid-cols-2 gap-12 pt-12 border-t">
                          <div></div>
                          <div className="space-y-4">
                            <p className="text-[8px] uppercase font-bold text-muted-foreground">Firma Committente</p>
                            <div className="min-h-24 border-b border-dashed flex flex-col items-center justify-center text-primary">
                              {selectedJob?.signature?.method === 'grafica' && selectedJob.signature.data ? (
                                <img src={selectedJob.signature.data} alt="Firma" className="max-h-20 object-contain" />
                              ) : selectedJob?.signature?.method === 'otp' ? (
                                <div className="text-[10px] text-center space-y-1">
                                  <p className="font-black uppercase">Firmato Digitalmente (OTP)</p>
                                  <p>Data: {selectedJob.signature.otpDetails?.timestamp}</p>
                                  <p>Tel: {selectedJob.signature.otpDetails?.phone}</p>
                                  <p className="font-mono text-[9px]">{selectedJob.signature.otpDetails?.code}</p>
                                </div>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      </Card>
                    </TabsContent>

                    {hasFormationServices && (
                      <TabsContent value="corsisti" className="m-0 w-full max-w-[850px] space-y-4">
                        <div className="flex justify-end">
                          <Button variant="outline" size="sm" className="gap-2" onClick={handleDownloadTraineesPdf} disabled={isExporting}>
                            {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Scarica Elenco PDF
                          </Button>
                        </div>
                        <Card id="trainees-list-preview" className="bg-white shadow-xl border rounded-none p-12 min-h-[1100px] flex flex-col text-slate-800">
                          <div className="flex justify-between items-start border-b-2 border-primary pb-6 mb-8">
                            <div className="space-y-1">
                              {logo && <Image src={logo.imageUrl} alt="Logo" width={150} height={50} className="mb-2 object-contain" />}
                              <h2 className="text-xl font-black text-primary uppercase">Chemichal S.p.A.</h2>
                              <p className="text-[9px] leading-relaxed">
                                Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                                Numero Verde 800980404 - info@chemical.net
                              </p>
                            </div>
                            <div className="text-right">
                              <h1 className="text-2xl font-black tracking-tighter uppercase">Elenco Partecipanti</h1>
                              <p className="text-xs font-bold text-muted-foreground">Protocollo: {selectedJob?.id}</p>
                              <p className="text-[10px]">Data Contratto: {selectedJob?.startDate}</p>
                            </div>
                          </div>

                          <div className="mb-8">
                            <h3 className="text-[10px] font-black uppercase tracking-widest text-primary border-b mb-2">Dati Azienda Committente</h3>
                            <p className="text-sm font-black">{selectedClient?.name}</p>
                            <p className="text-xs">{selectedClient?.address}, {selectedClient?.city} ({selectedClient?.province})</p>
                          </div>

                          <div className="space-y-10 flex-1">
                            {selectedJob?.items?.filter(item => {
                              const service = catalogServices.find(s => s.id === item.serviceId);
                              return service?.type === 'formazione' || (item.trainees && item.trainees.length > 0);
                            }).map((item, i) => (
                              <div key={i} className="space-y-4">
                                <div className="bg-slate-50 p-3 rounded-lg border-l-4 border-primary">
                                  <h4 className="text-sm font-black uppercase flex items-center gap-2">
                                    <GraduationCap className="h-4 w-4 text-primary" /> {item.name}
                                  </h4>
                                  <p className="text-[10px] text-muted-foreground font-bold">N. Partecipanti: {item.trainees?.length || 0}</p>
                                </div>
                                <Table>
                                  <TableHeader>
                                    <TableRow className="bg-slate-100/50">
                                      <TableHead className="text-[9px] font-black h-8">NOMINATIVO</TableHead>
                                      <TableHead className="text-[9px] font-black h-8">MANSIONE</TableHead>
                                      <TableHead className="text-[9px] font-black h-8">TIPO</TableHead>
                                      <TableHead className="text-[9px] font-black h-8">NASCITA</TableHead>
                                      <TableHead className="text-[9px] font-black h-8 text-right">CONTATTI</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {item.trainees?.map((t, idx) => (
                                      <TableRow key={idx} className="border-b">
                                        <TableCell className="py-3">
                                          <div className="text-xs font-bold">{t.name}</div>
                                        </TableCell>
                                        <TableCell className="py-3">
                                          <div className="text-[10px] font-black uppercase italic">{t.jobRole || '-'}</div>
                                        </TableCell>
                                        <TableCell className="py-3">
                                          <Badge variant="outline" className="text-[8px] h-4 font-black uppercase px-1">{t.trainingType || 'Nuova'}</Badge>
                                        </TableCell>
                                        <TableCell className="py-3">
                                          <div className="text-[9px]">
                                            {t.birthPlace && <span>{t.birthPlace}</span>}
                                            {t.birthDate && <span className="block text-muted-foreground">{t.birthDate}</span>}
                                          </div>
                                        </TableCell>
                                        <TableCell className="py-3 text-right">
                                          <div className="text-[9px] font-medium">{t.email}</div>
                                          <div className="text-[9px] text-muted-foreground">{t.phone}</div>
                                        </TableCell>
                                      </TableRow>
                                    ))}
                                    {(!item.trainees || item.trainees.length === 0) && (
                                      <TableRow>
                                        <TableCell colSpan={5} className="py-8 text-center text-xs italic text-muted-foreground">
                                          Nessun corsista inserito per questo servizio.
                                        </TableCell>
                                      </TableRow>
                                    )}
                                  </TableBody>
                                </Table>
                              </div>
                            ))}
                          </div>

                          <div className="mt-12 pt-8 border-t grid grid-cols-2 gap-12">
                            <div className="text-center">
                              <p className="text-[8px] uppercase font-bold text-muted-foreground mb-12">Timbro e Firma Azienda</p>
                              <div className="border-b border-dashed border-slate-300 h-1"></div>
                            </div>
                            <div className="text-center">
                              <p className="text-[8px] uppercase font-bold text-muted-foreground mb-12">Il Formatore Incaricato</p>
                              <div className="border-b border-dashed border-slate-300 h-1"></div>
                            </div>
                          </div>
                        </Card>
                      </TabsContent>
                    )}

                    <TabsContent value="allegati" className="m-0 w-full max-w-[850px]">
                      <Card className="bg-white shadow-sm border-none">
                        <CardHeader>
                          <CardTitle className="text-lg flex items-center gap-2">
                            <Paperclip className="h-5 w-5 text-primary" /> Documentazione Allegata
                          </CardTitle>
                          <CardDescription>File inviati insieme al contratto in fase di stipula.</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {selectedJob?.attachments && selectedJob.attachments.length > 0 ? (
                              selectedJob.attachments.map((file, i) => (
                                <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200 hover:border-primary/30 transition-all cursor-pointer group">
                                  <div className="flex items-center gap-3">
                                    <div className="p-2 bg-white rounded-lg shadow-sm">
                                      <FileCheck className="h-6 w-6 text-green-600" />
                                    </div>
                                    <div className="flex flex-col">
                                      <span className="text-sm font-bold text-slate-700 group-hover:text-primary transition-colors">{file.name}</span>
                                      <span className="text-[10px] text-muted-foreground uppercase font-black">{file.size}</span>
                                    </div>
                                  </div>
                                  <Button variant="ghost" size="icon" className="h-8 w-8">
                                    <FileDown className="h-4 w-4" />
                                  </Button>
                                </div>
                              ))
                            ) : (
                              <div className="col-span-2 py-12 flex flex-col items-center justify-center text-muted-foreground gap-2 italic">
                                <Paperclip className="h-10 w-10 opacity-20" />
                                <p>Nessun allegato presente per questo contratto.</p>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </TabsContent>

                    <TabsContent value="comunicazioni" className="m-0 w-full max-w-[850px]">
                      <Card className="bg-white shadow-sm border-none">
                        <CardHeader>
                          <CardTitle className="text-lg flex items-center gap-2">
                            <FileText className="h-5 w-5 text-primary" /> Note per l'Ufficio
                          </CardTitle>
                          <CardDescription>Indicazioni amministrative inserite durante l'acquisizione.</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="p-6 bg-slate-50 rounded-2xl border border-dashed border-slate-300 min-h-[200px]">
                            {selectedJob?.officeNotes ? (
                              <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-wrap font-medium">
                                {selectedJob.officeNotes}
                              </p>
                            ) : (
                              <p className="text-sm italic text-muted-foreground text-center py-12">
                                Nessuna comunicazione inserita per l'ufficio.
                              </p>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </TabsContent>

                    <TabsContent value="pagamenti" className="m-0 w-full max-w-[850px] space-y-6">
                      <div className="grid grid-cols-3 gap-4">
                        <Card className="p-4 bg-white border-none shadow-sm flex flex-col items-center justify-center text-center">
                          <span className="text-[10px] uppercase font-black text-muted-foreground mb-1">Valore Totale</span>
                          <span className="text-xl font-black">{isMounted ? formatEuro(selectedJob?.value || 0) : "..."}</span>
                        </Card>
                        <Card className="p-4 bg-white border-none shadow-sm flex flex-col items-center justify-center text-center">
                          <span className="text-[10px] uppercase font-black text-muted-foreground mb-1">Incassato</span>
                          <span className="text-xl font-black text-green-600">{isMounted ? formatEuro(totalPaid) : "..."}</span>
                        </Card>
                        <Card className="p-4 bg-white border-none shadow-sm flex flex-col items-center justify-center text-center">
                          <span className="text-[10px] uppercase font-black text-muted-foreground mb-1">Residuo</span>
                          <span className="text-xl font-black text-red-600">{isMounted ? formatEuro(balanceDue) : "..."}</span>
                        </Card>
                      </div>

                      {selectedJob?.invoiceInfo && (
                        <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-green-100 rounded-lg">
                              <FileText className="h-5 w-5 text-green-600" />
                            </div>
                            <div>
                              <p className="text-[10px] uppercase font-black text-green-700 tracking-widest">Fattura Emessa</p>
                              <p className="text-sm font-bold">N. {selectedJob.invoiceInfo.number} del {selectedJob.invoiceInfo.date}</p>
                            </div>
                          </div>
                          <Badge className="bg-green-600">SALDATO</Badge>
                        </div>
                      )}

                      <Card className="bg-white shadow-sm border-none overflow-hidden">
                        <CardHeader className="flex flex-row items-center justify-between">
                          <div>
                            <CardTitle className="text-lg">Registro Incassi</CardTitle>
                          </div>
                          {(currentUser.role === 'superadmin' || currentUser.role === 'ufficio') && balanceDue > 0 && (
                            <Button size="sm" onClick={() => setIsRegisterPaymentOpen(true)}>
                              <Plus className="h-4 w-4 mr-2" /> Registra Incasso
                            </Button>
                          )}
                        </CardHeader>
                        <CardContent className="p-0">
                          <Table>
                            <TableHeader className="bg-muted/30">
                              <TableRow>
                                <TableHead className="text-[10px] font-bold">DATA</TableHead>
                                <TableHead className="text-[10px] font-bold">METODO</TableHead>
                                <TableHead className="text-[10px] font-bold text-right">IMPORTO</TableHead>
                                <TableHead className="text-[10px] font-bold">NOTE</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {Boolean((selectedJob?.initialPayment ?? 0) > 0) && (
                                <TableRow>
                                  <TableCell className="text-xs font-bold">{selectedJob?.startDate}</TableCell>
                                  <TableCell className="text-xs uppercase">{selectedJob?.paymentMethod}</TableCell>
                                  <TableCell className="text-xs text-right font-black">{formatEuro(selectedJob?.initialPayment || 0)}</TableCell>
                                  <TableCell className="text-xs italic text-muted-foreground">Acconto stipula</TableCell>
                                </TableRow>
                              )}
                              {(selectedJob?.payments || []).map((p) => (
                                <TableRow key={p.id}>
                                  <TableCell className="text-xs font-bold">{p.date}</TableCell>
                                  <TableCell className="text-xs uppercase">{p.method}</TableCell>
                                  <TableCell className="text-xs text-right font-black">{formatEuro(p.amount)}</TableCell>
                                  <TableCell className="text-xs text-muted-foreground">{p.note || '-'}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </CardContent>
                      </Card>

                      <Dialog open={isRegisterPaymentOpen} onOpenChange={setIsRegisterPaymentOpen}>
                        <DialogContent className="sm:max-w-[400px]">
                          <DialogHeader>
                            <DialogTitle>Registra Incasso</DialogTitle>
                            <DialogDescription>Inserisci i dettagli del versamento ricevuto dal cliente.</DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4 py-4">
                            <div className="space-y-2">
                              <Label>Somma (€)</Label>
                              <Input type="number" value={newPaymentAmount} onChange={e => setNewPaymentAmount(parseFloat(e.target.value) || 0)} max={balanceDue} />
                            </div>
                            <div className="space-y-2">
                              <Label>Metodo</Label>
                              <Select value={newPaymentMethod} onValueChange={setNewPaymentMethod}>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="bonifico">Bonifico</SelectItem>
                                  <SelectItem value="contanti">Contanti</SelectItem>
                                  <SelectItem value="assegno">Assegno</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2">
                              <Label>Note</Label>
                              <Input placeholder="es. Saldo rate..." value={newPaymentNote} onChange={e => setNewPaymentNote(e.target.value)} />
                            </div>
                          </div>
                          <DialogFooter>
                            <Button variant="ghost" onClick={() => setIsRegisterPaymentOpen(false)}>Annulla</Button>
                            <Button onClick={handleRegisterPayment} disabled={newPaymentAmount <= 0}>Conferma</Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>

                      {/* Invoice Prompt Modal */}
                      <Dialog open={isInvoicePromptOpen} onOpenChange={setIsInvoicePromptOpen}>
                        <DialogContent className="sm:max-w-[450px]">
                          <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                              <Receipt className="h-5 w-5 text-primary" /> Contratto Saldato
                            </DialogTitle>
                            <DialogDescription>
                              Il cliente ha saldato l'intero importo. Desideri emettere la fattura adesso?
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4 py-4">
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label>N. Fattura</Label>
                                <Input placeholder="es. 2025/001" value={invoiceNumber} onChange={e => setInvoiceNumber(e.target.value)} />
                              </div>
                              <div className="space-y-2">
                                <Label>Data Fattura</Label>
                                <Input type="date" value={invoiceDate} onChange={e => setInvoiceDate(e.target.value)} />
                              </div>
                            </div>
                          </div>
                          <DialogFooter className="flex flex-col sm:flex-row gap-2">
                            <Button variant="ghost" className="sm:flex-1" onClick={() => setIsInvoicePromptOpen(false)}>Emetti in seguito</Button>
                            <Button className="sm:flex-1" onClick={handleFinalizeInvoice} disabled={!invoiceNumber}>Finalizza Fattura</Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </TabsContent>

                    <TabsContent value="lavorazioni" className="m-0 w-full max-w-[850px]">
                      <Card className="bg-white shadow-sm border-none overflow-hidden">
                        <CardHeader>
                          <CardTitle className="text-lg">Gestione Operativa</CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                          <Table>
                            <TableHeader className="bg-muted/30">
                              <TableRow>
                                <TableHead className="text-[10px] font-bold">SERVIZIO</TableHead>
                                <TableHead className="text-[10px] font-bold">ASSEGNATO A</TableHead>
                                <TableHead className="text-[10px] font-bold">STATO</TableHead>
                                <TableHead className="text-right text-[10px] font-bold">AZIONI</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {selectedJob?.items?.map((item, idx) => {
                                const assignedUser = users.find(u => u.id === item.assignedTo);
                                const isSuspended = item.status === 'suspended';
                                
                                return (
                                  <TableRow key={idx} className={isSuspended ? "bg-red-50/30" : ""}>
                                    <TableCell className="text-sm font-bold">
                                      <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-2">
                                          {item.name}
                                          {isSuspended && item.suspensionInfo && (
                                            <TooltipProvider>
                                              <Tooltip>
                                                <TooltipTrigger asChild>
                                                  <Info className="h-3.5 w-3.5 text-red-500 cursor-help" />
                                                </TooltipTrigger>
                                                <TooltipContent className="p-3 max-w-xs space-y-1">
                                                  <p className="text-[10px] font-black uppercase text-red-600">Motivazione Sospensione</p>
                                                  <p className="text-xs italic">"{item.suspensionInfo.reason}"</p>
                                                  <Separator className="my-1" />
                                                  <p className="text-[9px] text-muted-foreground">Sospeso il {item.suspensionInfo.date}</p>
                                                </TooltipContent>
                                              </Tooltip>
                                            </TooltipProvider>
                                          )}
                                        </div>
                                        {item.trainees && item.trainees.length > 0 && (
                                          <div className="flex flex-wrap gap-1 mt-1">
                                            {item.trainees.map((t, i) => (
                                              <Badge key={i} variant="outline" className="text-[9px] font-bold uppercase bg-accent/5 border-accent/20 text-accent-foreground px-1.5 py-0">
                                                <GraduationCap className="h-2.5 w-2.5 mr-1" />
                                                {t.name}
                                              </Badge>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    </TableCell>
                                    <TableCell>
                                      <Select value={item.assignedTo || ""} onValueChange={(val) => handleUpdateItemAssignment(item.serviceId, val)}>
                                        <SelectTrigger className="w-[160px] h-8 text-xs">
                                          <SelectValue placeholder="Assegna..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {officeUsers.map(user => (
                                            <SelectItem key={user.id} value={user.id}>{user.name}</SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    </TableCell>
                                    <TableCell>
                                      <Badge variant={
                                        item.status === 'completed' ? 'default' :
                                        item.status === 'in_progress' ? 'secondary' : 
                                        item.status === 'suspended' ? 'destructive' : 'outline'
                                      } className="text-[9px] uppercase">
                                        {item.status === 'suspended' ? 'SOSPESO' : item.status?.replace('_', ' ')}
                                      </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                      <Select value={item.status || "pending"} onValueChange={(val) => handleUpdateItemStatus(item.serviceId, val as any)}>
                                        <SelectTrigger className="w-[120px] h-8 text-xs">
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="pending">Pendente</SelectItem>
                                          <SelectItem value="in_progress">In Corso</SelectItem>
                                          <SelectItem value="completed">Completato</SelectItem>
                                          {(currentUser.role === 'superadmin' || currentUser.role === 'ufficio') && (
                                            <SelectItem value="suspended" className="text-red-600 font-bold">SOSPENDI</SelectItem>
                                          )}
                                        </SelectContent>
                                      </Select>
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        </CardContent>
                      </Card>

                      {/* Suspension Modal */}
                      <Dialog open={isSuspensionModalOpen} onOpenChange={setIsSuspensionModalOpen}>
                        <DialogContent className="sm:max-w-[450px]">
                          <DialogHeader>
                            <DialogTitle className="flex items-center gap-2 text-red-600">
                              <AlertCircle className="h-5 w-5" /> Sospensione Lavorazione
                            </DialogTitle>
                            <DialogDescription>
                              Stai sospendendo questa attività. Il referente riceverà una notifica automatica. Inserisci la motivazione.
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4 py-4">
                            <div className="space-y-2">
                              <Label className="text-xs uppercase font-black">Motivazione della Sospensione</Label>
                              <Textarea 
                                placeholder="es. Mancanza documentazione obbligatoria, sede inaccessibile..."
                                value={suspensionReason}
                                onChange={e => setSuspensionReason(e.target.value)}
                                className="min-h-[100px]"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-1">
                                <span className="text-[10px] uppercase text-muted-foreground font-bold">Data/Ora Sistema</span>
                                <p className="text-xs font-bold">{format(new Date(), 'dd/MM/yyyy HH:mm')}</p>
                              </div>
                              <div className="space-y-1">
                                <span className="text-[10px] uppercase text-muted-foreground font-bold">Autore</span>
                                <p className="text-xs font-bold">{currentUser.name}</p>
                              </div>
                            </div>
                          </div>
                          <DialogFooter>
                            <Button variant="ghost" onClick={() => { setIsSuspensionModalOpen(false); setPendingSuspensionItemId(null); }}>Annulla</Button>
                            <Button variant="destructive" onClick={finalizeSuspension} disabled={!suspensionReason}>Conferma Sospensione</Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </TabsContent>

                    <TabsContent value="chat" className="m-0 w-full max-w-[850px]">
                      <Card className="bg-white shadow-sm border-none flex flex-col h-[500px]">
                        <CardHeader className="border-b">
                          <CardTitle className="text-sm">Comunicazioni Interne e Notifiche</CardTitle>
                        </CardHeader>
                        <CardContent className="flex-1 overflow-y-auto p-6 space-y-4">
                          <div className="flex flex-col items-start">
                            <div className="bg-muted p-3 rounded-2xl rounded-tl-none max-w-[80%] text-sm">
                              Contratto {selectedJob?.id} registrato con successo.
                            </div>
                            <span className="text-[9px] text-muted-foreground mt-1 ml-1">{selectedJob?.startDate}</span>
                          </div>
                          
                          {(selectedJob?.internalMessages || []).map((msg) => {
                            const author = users.find(u => u.id === msg.authorId);
                            const isSuspension = msg.text.startsWith('SOSPENSIONE:');
                            return (
                              <div key={msg.id} className="flex flex-col items-start">
                                <div className={cn(
                                  "p-3 rounded-2xl rounded-tl-none max-w-[80%] text-sm",
                                  isSuspension ? "bg-red-50 text-red-700 border border-red-100 font-medium" : "bg-muted"
                                )}>
                                  {msg.text}
                                </div>
                                <div className="flex items-center gap-2 mt-1 ml-1">
                                  <span className="text-[9px] font-bold">{author?.name || 'Sistema'}</span>
                                  <span className="text-[9px] text-muted-foreground">{msg.date}</span>
                                </div>
                              </div>
                            );
                          })}
                        </CardContent>
                        <div className="p-4 border-t flex gap-2">
                          <Input placeholder="Invia un messaggio..." className="h-9" />
                          <Button size="icon" className="h-9 w-9"><Send className="h-4 w-4" /></Button>
                        </div>
                      </Card>
                    </TabsContent>
                  </div>
                </ScrollArea>
              </div>
            </Tabs>

            <DialogFooter className="p-6 border-t bg-card">
              <Button variant="ghost" onClick={() => setIsDetailsOpen(false)}>Chiudi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Archiving Confirm Dialog */}
        <AlertDialog open={isArchiveConfirmOpen} onOpenChange={setIsArchiveConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Conferma Archiviazione</AlertDialogTitle>
              <AlertDialogDescription>
                Sei sicuro di voler archiviare questa lavorazione? Il contratto verrà spostato nell'archivio storico e non sarà più visibile nell'elenco operativo.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setJobToArchive(null)}>Annulla</AlertDialogCancel>
              <AlertDialogAction onClick={handleArchiveJob} className="bg-orange-600 hover:bg-orange-700">
                Conferma Archiviazione
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      {/* PRINT VERSION (Legacy, useful for standard browser printing) */}
      <div className="hidden print:block bg-white text-black p-0 m-0">
        <div className="p-12 min-h-screen flex flex-col">
          <div className="flex justify-between items-start border-b-4 border-slate-900 pb-8 mb-12">
            <div className="space-y-2">
              {logo && <Image src={logo.imageUrl} alt="Logo" width={200} height={70} className="mb-4 object-contain" />}
              <h2 className="text-4xl font-black uppercase">Chemichal S.p.A.</h2>
              <div className="text-sm">
                Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                Numero Verde 800980404 - chemichal.net - P.IVA 01787260767
              </div>
            </div>
            <div className="text-right">
              <h1 className="text-5xl font-black uppercase mb-2">Contratto</h1>
              <p className="text-xl font-bold">Protocollo: {selectedJob?.id}</p>
              <p className="text-sm">Data: {selectedJob?.startDate}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-16 mb-16">
            <div className="space-y-4">
              <h3 className="text-sm font-black uppercase border-b-2">Committente</h3>
              <p className="text-xl font-black">{selectedClient?.name}</p>
              <p className="text-sm">{selectedClient?.address}, {selectedClient?.city} ({selectedClient?.province})</p>
              <p className="text-sm">P.IVA: {selectedClient?.vatNumber}</p>
            </div>
          </div>

          <div className="flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-4 border-slate-900">
                  <th className="py-4 text-xs font-black">SERVIZIO</th>
                  <th className="py-4 text-xs font-black text-center">QTÀ</th>
                  <th className="py-4 text-xs font-black text-right">IVA %</th>
                  <th className="py-4 text-xs font-black text-right">TOTALE</th>
                </tr>
              </thead>
              <tbody>
                {selectedJob?.items?.map((item, idx) => (
                  <tr key={idx} className="border-b">
                    <td className="py-6 text-sm font-bold">
                      <div className="flex flex-col gap-1">
                        <span>{item.name}</span>
                        {item.trainees && item.trainees.length > 0 && (
                          <div className="flex flex-col gap-0.5 mt-1">
                            {item.trainees.map((t, i) => (
                              <span key={i} className="text-[10px] text-slate-600 italic">Corsista: {t.name} ({t.jobRole})</span>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-6 text-sm text-center">{item.qty}</td>
                    <td className="py-6 text-sm text-right">{item.taxRate}%</td>
                    <td className="py-6 text-sm text-right font-black">{formatEuro(item.price * item.qty * (1 + item.taxRate / 100))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-16 bg-slate-100 p-8 rounded-2xl space-y-4">
            <div className="flex justify-between items-center text-sm">
              <span className="font-bold uppercase">Totale Imponibile</span>
              <span>{formatEuro(previewSubtotal)}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="font-bold uppercase">Totale IVA</span>
              <span>{formatEuro(previewTax) || "..."}</span>
            </div>
            <Separator className="bg-slate-300" />
            <div className="flex justify-between items-center">
              <span className="text-lg font-black uppercase">Totale Contratto</span>
              <span className="text-4xl font-black">{formatEuro(selectedJob?.value || 0)}</span>
            </div>
            {selectedJob?.initialPayment && (
              <div className="flex justify-between items-center text-sm pt-4 border-t border-dashed border-slate-400">
                <span className="italic uppercase">Acconto Versato ({selectedJob.paymentMethod})</span>
                <span className="font-bold">{formatEuro(selectedJob.initialPayment)}</span>
              </div>
            )}
          </div>

          <div className="mt-24 grid grid-cols-2 gap-24">
            <div></div>
            <div className="text-center">
              <p className="text-[10px] font-black uppercase mb-12">Firma Committente</p>
              <div className="border-b-2 border-black h-24 flex items-center justify-center">
                {selectedJob?.signature?.method === 'grafica' && selectedJob.signature.data ? (
                  <img src={selectedJob.signature.data} alt="Firma" className="max-h-20" />
                ) : selectedJob?.signature?.method === 'otp' ? (
                  <div className="text-[8px] space-y-0.5">
                    <p className="font-black">FIRMATA DIGITALMENTE (OTP)</p>
                    <p>Data: {selectedJob.signature.otpDetails?.timestamp}</p>
                    <p>Codice: {selectedJob.signature.otpDetails?.code}</p>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
