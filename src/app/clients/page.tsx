
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  Search, 
  Plus, 
  Mail, 
  Phone, 
  Building2, 
  Eye, 
  Upload, 
  Trash2, 
  UserPlus, 
  FileText, 
  ChevronLeft, 
  ChevronRight, 
  ChevronsLeft, 
  ChevronsRight, 
  X,
  Loader2,
  Archive,
  ArchiveRestore,
  Filter,
  Info,
  Briefcase,
  ClipboardCheck,
  FlaskConical,
  Droplets,
  Pizza,
  Calendar,
  Link2,
  Printer,
  Download,
  History,
  Layers,
  Smartphone,
  PenTool,
  CheckCircle,
  CheckCircle2,
  ShieldCheck,
  FileDown,
  MessageSquare,
  Paperclip,
  Users,
  Check,
  MapPin,
  Copy,
  AlertTriangle,
  Clock,
  Zap,
  CalendarClock,
  User,
  Euro,
  Percent,
  RefreshCw,
  FileSpreadsheet,
  Scan,
  Edit2,
  BookOpen
} from "lucide-react";
import { useState, useMemo, useEffect, useRef } from "react";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useInspections } from "@/lib/contexts/InspectionsContext";
import { useUser, useStorage } from "@/firebase";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Client, ClientDocument, InspectionReport, ContractLineItem, Contract, PaymentStatus, Installment, TraineeInfo, Service } from "@/lib/types";
import ClientForm from "@/components/clients/ClientForm";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { format, parseISO, isWithinInterval, startOfDay, endOfDay, addMonths, startOfMonth, endOfMonth, isValid } from "date-fns";
import { cn } from "@/lib/utils";
import { uploadFileToStorage, deleteFileFromStorage } from "@/lib/storage-utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { downloadPdf } from "@/lib/pdf-export";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { sendOtpEmail } from "@/app/lib/mail-actions";
import * as XLSX from 'xlsx';
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";

const HACCP_CATEGORIES = ["Documenti", "Formazione", "Tamponi/Prelievi"];
const SAFETY_CATEGORIES = ["Documenti", "Formazione", "Altro"];

const PROVINCE_TO_REGION: Record<string, string> = {
  'CH': 'Abruzzo', 'AQ': 'Abruzzo', 'PE': 'Abruzzo', 'TE': 'Abruzzo',
  'MT': 'Basilicata', 'PZ': 'Basilicata',
  'CZ': 'Calabria', 'CS': 'Calabria', 'KR': 'Calabria', 'RC': 'Calabria', 'VV': 'Calabria',
  'AV': 'Campania', 'BN': 'Campania', 'CE': 'Campania', 'NA': 'Campania', 'SA': 'Campania',
  'BO': 'Emilia-Romagna', 'FE': 'Emilia-Romagna', 'FC': 'Emilia-Romagna', 'MO': 'Emilia-Romagna', 'PR': 'Emilia-Romagna', 'PC': 'Emilia-Romagna', 'RA': 'Emilia-Romagna', 'RE': 'Emilia-Romagna', 'RN': 'Emilia-Romagna',
  'GO': 'Friuli-Venezia Giulia', 'PN': 'Friuli-Venezia Giulia', 'TS': 'Friuli-Venezia Giulia', 'UD': 'Friuli-Venezia Giulia',
  'FR': 'Lazio', 'LT': 'Lazio', 'RI': 'Lazio', 'RM': 'Lazio', 'VT': 'Lazio',
  'GE': 'Liguria', 'IM': 'Liguria', 'SP': 'Liguria', 'SV': 'Liguria',
  'BG': 'Lombardia', 'BS': 'Lombardia', 'CO': 'Lombardia', 'CR': 'Lombardia', 'LC': 'Lombardia', 'LO': 'Lombardia', 'MN': 'Lombardia', 'MI': 'Lombardia', 'MB': 'Lombardia', 'PV': 'Lombardia', 'SO': 'Lombardia', 'VA': 'Lombardia',
  'AN': 'Marche', 'AP': 'Marche', 'FM': 'Marche', 'MC': 'Marche', 'PU': 'Marche',
  'CB': 'Molise', 'IS': 'Molise',
  'AL': 'Piemonte', 'AT': 'Piemonte', 'BI': 'Piemonte', 'CN': 'Piemonte', 'NO': 'Piemonte', 'TO': 'Piemonte', 'VB': 'Piemonte', 'VC': 'Piemonte',
  'BA': 'Puglia', 'BT': 'Puglia', 'BR': 'Puglia', 'FG': 'Puglia', 'LE': 'Puglia', 'TA': 'Puglia',
  'CA': 'Sardegna', 'NU': 'Sardegna', 'OR': 'Sardegna', 'SS': 'Sardegna', 'SU': 'Sardegna',
  'AG': 'Sicilia', 'CL': 'Sicilia', 'CT': 'Sicilia', 'EN': 'Sicilia', 'ME': 'Sicilia', 'PA': 'Sicilia', 'RG': 'Sicilia', 'SR': 'Sicilia', 'TP': 'Sicilia',
  'AR': 'Toscana', 'FI': 'Toscana', 'GR': 'Toscana', 'LI': 'Toscana', 'LU': 'Toscana', 'MS': 'Toscana', 'PI': 'Toscana', 'PT': 'Toscana', 'PO': 'Toscana', 'SI': 'Toscana',
  'BZ': 'Trentino-Alto Adige', 'TN': 'Trentino-Alto Adige',
  'PG': 'Umbria', 'TR': 'Umbria',
  'AO': 'Valle d\'Aosta',
  'BL': 'Veneto', 'PD': 'Veneto', 'RO': 'Veneto', 'TV': 'Veneto', 'VE': 'Veneto', 'VR': 'Veneto', 'VI': 'Veneto',
};

const REGIONS = Object.values(PROVINCE_TO_REGION).filter((v, i, a) => a.indexOf(v) === i).sort();

export default function ClientsPage() {
  const { clients, isLoading: isClientsLoading, addClient, updateClient, deleteClient } = useClients();
  const { jobs, addJob, updateJob, deleteJobs } = useJobs();
  const { users, isLoading: isUsersLoading } = useUsers();
  const { reports, deleteReports } = useInspections();
  const { services: catalogServices, categories, companySettings, mailSettings, checklistTemplates } = useServices();
  const { user: authUser } = useUser();
  const storage = useStorage();
  const { toast } = useToast();
  
  const haccpDocInputRef = useRef<HTMLInputElement>(null);
  const safetyDocInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const traineeFileInputRef = useRef<HTMLInputElement>(null);
  const traineeExcelInputRef = useRef<HTMLInputElement>(null);
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<"active" | "archived">("active");
  const [isUploading, setIsUploading] = useState(false);

  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [viewingReport, setViewingReport] = useState<InspectionReport | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const [newHaccpCategory, setNewHaccpCategory] = useState(HACCP_CATEGORIES[0]);
  const [newSafetyCategory, setNewSafetyCategory] = useState(SAFETY_CATEGORIES[0]);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Scadenzario Tab Filters
  const [upcomingFrom, setUpcomingFrom] = useState("");
  const [upcomingTo, setUpcomingTo] = useState("");
  const [historyFrom, setHistoryFrom] = useState("");
  const [historyTo, setHistoryTo] = useState("");

  // Selection for Contract Creation from Schedule
  const [selectedScheduleItems, setSelectedScheduleItems] = useState<string[]>([]);
  const [scheduleItemDetail, setScheduleItemDetail] = useState<any | null>(null);

  // Wizard Finalizzazione Contratto
  const [isFinalizeModalOpen, setIsFinalizeModalOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [wizardContractData, setWizardContractData] = useState<Partial<Contract>>({});
  const [signatureMethod, setSignatureMethod] = useState<'grafica' | 'otp' | 'email_otp'>('grafica');
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [randomOtp, setRandomOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState("");
  const [isSendingMail, setIsSendingMail] = useState(false);

  // Catalog Filtering in Wizard
  const [selectedWizardCategory, setSelectedWizardCategory] = useState<string>("all");
  const [selectedWizardSubcategory, setSelectedWizardSubcategory] = useState<string>("all");
  const [serviceSearch, setServiceSearch] = useState("");

  // Trainee Management for Wizard
  const [traineeForm, setTraineeForm] = useState<TraineeInfo>({ name: "", jobRole: "", birthPlace: "", birthDate: "", email: "", phone: "", isFree: false, trainingType: 'nuova' });
  const [editingTraineeId, setEditingTraineeId] = useState<{ itemIdx: number, traineeId: string } | null>(null);
  const [isScanningTrainees, setIsScanningTrainees] = useState(false);
  const [targetTraineeItemIdx, setTargetTraineeItemIdx] = useState<number | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [cityFilter, setCityFilter] = useState("");
  const [userFilter, setUserFilter] = useState("all");
  const [regionFilter, setRegionFilter] = useState("all");
  const [provinceFilter, setProvinceFilter] = useState("all");
  const [serviceFilter, setServiceFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [formData, setFormData] = useState<Partial<Client>>({
    name: "", vatNumber: "", email: "", assignedUserIds: [], orgChart: [], documents: [],
  });

  const getPaymentBadge = (status?: string) => {
    switch (status) {
      case 'saldato': return <Badge className="bg-green-600 text-[8px] h-4 uppercase font-black">Saldato</Badge>;
      case 'parziale': return <Badge className="bg-blue-500 text-[8px] h-4 uppercase font-black">Parziale</Badge>;
      case 'pagamento_rateale': return <Badge className="bg-purple-600 text-[8px] h-4 uppercase font-black">Rateale</Badge>;
      case 'da_incassare': return <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50 text-[8px] h-4 uppercase font-black">Da Incassare</Badge>;
      case 'insoluto': return <Badge variant="destructive" className="text-[8px] h-4 uppercase font-black">Insoluto</Badge>;
      default: return <Badge variant="secondary" className="text-[8px] h-4 uppercase font-black">Non Saldato</Badge>;
    }
  };

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Inizializza i filtri dello scadenzario all'apertura della modale
  useEffect(() => {
    if (isManageModalOpen) {
      const now = new Date();
      setUpcomingFrom(format(startOfMonth(now), 'yyyy-MM-dd'));
      setUpcomingTo(format(endOfMonth(addMonths(now, 3)), 'yyyy-MM-dd'));
      setHistoryFrom(format(startOfMonth(addMonths(now, -3)), 'yyyy-MM-dd'));
      setHistoryTo(format(endOfMonth(now), 'yyyy-MM-dd'));
    }
  }, [isManageModalOpen]);

  const currentUserProfile = useMemo(() => {
    if (!authUser || !users.length) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const myIdentityAliases = useMemo(() => {
    if (!authUser || !users.length) return [];
    const email = authUser.email?.toLowerCase();
    return users
      .filter(u => u.email.toLowerCase() === email || u.id === authUser.uid)
      .map(u => u.id);
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => {
    if (!currentUserProfile) return false;
    return currentUserProfile.role === 'superadmin' || currentUserProfile.role === 'ufficio' || currentUserProfile.email === 'vinsystem@chemichal.net';
  }, [currentUserProfile]);

  const baseAccessibleClients = useMemo(() => {
    if (!currentUserProfile || isClientsLoading || isUsersLoading) return [];
    
    if (isAdminOrOffice) {
      return clients;
    }

    const role = currentUserProfile.role;
    const myIds = myIdentityAliases;
    const managedIds = currentUserProfile.managedConsultantIds || [];
    const teamEmails = users.filter(u => managedIds.includes(u.id)).map(u => u.email.toLowerCase());
    const teamAliases = users.filter(u => teamEmails.includes(u.email.toLowerCase()) || managedIds.includes(u.id)).map(u => u.id);
    const fullTeamIds = Array.from(new Set([...myIds, ...teamAliases]));

    if (role === 'capo area') {
      return clients.filter(c => (c.assignedUserIds || []).some(id => fullTeamIds.includes(id)));
    } else {
      return clients.filter(c => (c.assignedUserIds || []).some(id => myIds.includes(id)));
    }
  }, [clients, currentUserProfile, isAdminOrOffice, myIdentityAliases, users, isClientsLoading, isUsersLoading]);

  const clientStats = useMemo(() => {
    return {
      active: baseAccessibleClients.filter(c => !c.isArchived).length,
      archived: baseAccessibleClients.filter(c => c.isArchived).length
    };
  }, [baseAccessibleClients]);

  const filteredClientsList = useMemo(() => {
    const listByTab = activeTab === 'active' 
      ? baseAccessibleClients.filter(c => !c.isArchived)
      : baseAccessibleClients.filter(c => c.isArchived);

    const term = searchQuery.toLowerCase().trim();

    return listByTab.filter(c => {
      const matchesSearch = !term || c.name.toLowerCase().includes(term) || (c.vatNumber || "").includes(term);
      const matchesGroup = !groupFilter || (c.groupName || "").toLowerCase().includes(groupFilter.toLowerCase());
      const matchesCity = !cityFilter || (c.city || "").toLowerCase().includes(cityFilter.toLowerCase());
      const clientRegion = PROVINCE_TO_REGION[c.province?.toUpperCase()] || "";
      const matchesRegion = regionFilter === "all" || clientRegion === regionFilter;
      
      const matchesUser = userFilter === "all" 
        ? true 
        : userFilter === "unassigned"
          ? (c.assignedUserIds || []).filter(uid => {
              const u = users.find(x => x.id === uid);
              return u && (u.role === 'consulente' || u.role === 'capo area');
            }).length === 0
          : (c.assignedUserIds || []).includes(userFilter);

      const matchesProvince = provinceFilter === "all" || c.province?.toUpperCase() === provinceFilter;
      
      let matchesService = true;
      if (serviceFilter !== "all") {
        const clientJobs = jobs.filter(j => j.clientId === c.id);
        const clientCategories = clientJobs.flatMap(j => (j.items || []).map(item => catalogServices.find(s => s.id === item.serviceId)?.category)).filter(Boolean);
        matchesService = clientCategories.includes(serviceFilter);
      }

      let matchesDate = true;
      if (dateFrom || dateTo) {
        const clientDate = c.createdAt ? parseISO(c.createdAt) : null;
        if (clientDate) {
          const start = dateFrom ? startOfDay(parseISO(dateFrom)) : new Date(0);
          const end = dateTo ? endOfDay(parseISO(dateTo)) : new Date(8640000000000000);
          matchesDate = isWithinInterval(clientDate, { start, end });
        } else {
          matchesDate = false;
        }
      }
      
      return matchesSearch && matchesGroup && matchesCity && matchesRegion && matchesUser && matchesProvince && matchesService && matchesDate;
    }).sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }, [baseAccessibleClients, activeTab, searchQuery, groupFilter, cityFilter, regionFilter, userFilter, provinceFilter, serviceFilter, dateFrom, dateTo, jobs, catalogServices, users]);

  const paginatedClients = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredClientsList.slice(startIndex, startIndex + pageSize);
  }, [filteredClientsList, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredClientsList.length / pageSize);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, groupFilter, cityFilter, userFilter, regionFilter, provinceFilter, serviceFilter, activeTab, pageSize]);

  const calculateTotalLordoForJob = (job: Partial<Contract>) => {
    const items = job.items || [];
    const adjType = job.adjustmentType || 'none';
    const adjPerc = job.adjustmentPercentage || 0;
    const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);

    let totalVat = 0;
    let totalTaxable = 0;
    items.forEach((item: any) => {
      const billableCount = (item.trainees && item.trainees.length > 0) 
        ? item.trainees.filter((t: any) => !t.isFree).length 
        : item.qty;
      const itemAdjustedTaxable = (item.price * billableCount) * adjFactor;
      totalTaxable += itemAdjustedTaxable;
      totalVat += itemAdjustedTaxable * ((item.taxRate ?? 22) / 100);
    });

    return { taxable: totalTaxable, vat: totalVat, total: totalTaxable + totalVat };
  };

  const wizardSummary = useMemo(() => calculateTotalLordoForJob(wizardContractData), [wizardContractData]);

  const wizardInstallments = useMemo(() => {
    const count = wizardContractData.installmentsCount || 1;
    if (count <= 1) return [];
    const grandTotal = wizardSummary.total;
    const initial = wizardContractData.initialPayment || 0;
    const residual = Math.max(0, grandTotal - initial);
    const amountPerInst = parseFloat((residual / count).toFixed(2));
    const list: Installment[] = [];
    let currentStartDate = parseISO(wizardContractData.firstInstallmentDate || wizardContractData.startDate || format(new Date(), 'yyyy-MM-dd'));
    for (let i = 0; i < count; i++) {
      list.push({ 
        date: format(currentStartDate, 'dd-MM-yyyy'), 
        amount: i === count - 1 ? parseFloat((residual - (amountPerInst * (count - 1))).toFixed(2)) : amountPerInst, 
        paid: false 
      });
      currentStartDate = addMonths(currentStartDate, 1);
    }
    return list;
  }, [wizardContractData, wizardSummary.total]);

  const handleSaveClient = () => {
    if (!formData.name || !formData.vatNumber || !formData.email) {
      toast({ title: "Attenzione", description: "Compila i campi obbligatori (Nome, P.IVA, Email).", variant: "destructive" });
      return;
    }

    let finalAssignedIds = [...(formData.assignedUserIds || [])];
    if (!selectedClient && currentUserProfile && (currentUserProfile.role === 'consulente' || currentUserProfile.role === 'capo area')) {
      if (!finalAssignedIds.includes(currentUserProfile.id)) {
        finalAssignedIds.push(currentUserProfile.id);
      }
    }

    const clientData: Client = {
      ...formData,
      assignedUserIds: finalAssignedIds,
      id: selectedClient?.id || `CLI-${Date.now()}`,
      orgChart: formData.orgChart || [],
      documents: formData.documents || [],
      isArchived: selectedClient?.isArchived || false,
      createdAt: formData.createdAt || selectedClient?.createdAt || new Date().toISOString()
    } as Client;

    const cleanData = JSON.parse(JSON.stringify(clientData));

    if (selectedClient) {
      updateClient(selectedClient.id, cleanData);
      toast({ title: "Anagrafica Aggiornata", description: `I dati di ${formData.name} sono stati salvati.` });
      setIsManageModalOpen(false);
    } else {
      addClient(cleanData);
      toast({ title: "Cliente Registrato", description: "Nuova anagrafica inserita correttamente." });
      setIsAddModalOpen(false);
    }
    setSelectedClient(null);
  };

  const handleDuplicateClient = (client: Client) => {
    const newId = `CLI-${Date.now()}`;
    const duplicatedClient: Client = {
      ...client,
      id: newId,
      name: `${client.name} (COPIA)`,
      createdAt: new Date().toISOString(),
      contractIds: [], 
      documents: [], 
      isArchived: false,
    };

    addClient(JSON.parse(JSON.stringify(duplicatedClient)));
    toast({ 
      title: "Cliente Duplicato", 
      description: `Creata una copia anagrafica di ${client.name}.` 
    });
  };

  const handleArchiveClient = (id: string, archive: boolean) => {
    updateClient(id, { isArchived: archive });
    toast({ 
      title: archive ? "Cliente Archiviato" : "Cliente Ripristinato", 
      description: archive ? "Spostato nell'archivio storico." : "Riportato tra i clienti attivi."
    });
  };

  const handleDeleteClientDeep = async (id: string) => {
    const clientJobs = jobs.filter(j => j.clientId === id);
    const clientReports = reports.filter(r => r.clientId === id);

    if (clientJobs.length > 0) {
      deleteJobs(clientJobs.map(j => j.id));
    }

    if (clientReports.length > 0) {
      await deleteReports(clientReports.map(r => r.id));
    }

    deleteClient(id);
    
    toast({ 
      title: "Eliminazione Definitiva Completata", 
      description: `Rimosso cliente e ${clientJobs.length} contratti associati.`,
      variant: "destructive"
    });
  };

  const handleUploadClientDoc = async (e: React.ChangeEvent<HTMLInputElement>, section: 'haccp' | 'sicurezza') => {
    const file = e.target.files?.[0];
    if (!file || !selectedClient) return;
    
    setIsUploading(true);
    try {
      const category = section === 'haccp' ? newHaccpCategory : newSafetyCategory;
      const fileName = `${Date.now()}_${file.name}`;
      const storagePath = `clients/${selectedClient.id}/${section}/${fileName}`;
      
      const downloadUrl = await uploadFileToStorage(storage, file, storagePath);
      
      const newDoc: ClientDocument = {
        id: `DOC-${Date.now()}`,
        name: file.name,
        size: (file.size / 1024).toFixed(1) + " KB",
        url: downloadUrl,
        uploadedAt: format(new Date(), 'dd-MM-yyyy HH:mm'),
        category: category,
        section: section
      };
      
      const updatedDocs = [...(formData.documents || []), newDoc];
      setFormData({ ...formData, documents: updatedDocs });
      updateClient(selectedClient.id, { documents: updatedDocs });
      
      toast({ title: "Documento Caricato", description: `Archiviato in ${category}` });
    } catch (error) {
      toast({ title: "Errore Caricamento", description: "Impossibile caricare il file su Storage.", variant: "destructive" });
    } finally {
      setIsUploading(false);
      if (haccpDocInputRef.current) haccpDocInputRef.current.value = "";
      if (safetyDocInputRef.current) safetyDocInputRef.current.value = "";
    }
  };

  const handleRemoveClientDoc = async (docId: string) => {
    const docToDelete = formData.documents?.find(d => d.id === docId);
    if (!docToDelete || !selectedClient) return;

    try {
      if (docToDelete.url.includes('firebasestorage')) {
        await deleteFileFromStorage(storage, docToDelete.url);
      }
      
      const updatedDocs = (formData.documents || []).filter(d => d.id !== docId);
      setFormData({ ...formData, documents: updatedDocs });
      updateClient(selectedClient.id, { documents: updatedDocs });
      
      toast({ title: "Documento Rimosso" });
    } catch (error) {
      toast({ title: "Errore", description: "Impossibile rimuovere il file.", variant: "destructive" });
    }
  };

  const handleFileView = (url: string) => {
    if (!url) return;
    window.open(url, '_blank');
  };

  const handlePrintContract = () => {
    const content = document.getElementById('contract-graphical-view');
    if (!content) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]')).map(style => style.outerHTML).join('');
    printWindow.document.write(`<html><head><title>Stampa Contratto</title>${styles}<style>body { background: white !important; padding: 0 !important; margin: 0 !important; font-family: serif; } #contract-graphical-view { box-shadow: none !important; border: none !important; margin: 0 auto !important; width: 210mm !important; padding: 10mm !important; box-sizing: border-box !important; min-height: 297mm !important; } @page { size: A4; margin: 0; } @media print { .no-print { display: none !important; } body { -webkit-print-color-adjust: exact; } tr { page-break-inside: avoid; } .card-no-break { page-break-inside: avoid; } }</style></head><body>${content.outerHTML}<script>window.onload = () => { setTimeout(() => { window.print(); window.close(); }, 500); };</script></body></html>`);
    printWindow.document.close();
  };

  const handlePrintReport = () => {
    const content = document.getElementById('inspection-report-pdf');
    if (!content) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]')).map(style => style.outerHTML).join('');
    printWindow.document.write(`<html><head><title>Stampa Verbale</title>${styles}<style>body { background: white !important; padding: 0 !important; margin: 0 !important; width: 210mm !important; padding: 10mm !important; box-sizing: border-box !important; min-height: 297mm !important; } @page { size: A4; margin: 0; } @media print { .no-print { display: none !important; } body { -webkit-print-color-adjust: exact; } tr { page-break-inside: avoid; } .card-no-break { page-break-inside: avoid; } }</style></head><body>${content.outerHTML}<script>window.onload = () => { setTimeout(() => { window.print(); window.close(); }, 500); };</script></body></html>`);
    printWindow.document.close();
  };

  const selectedViewContract = useMemo(() => jobs.find(j => j.id === viewingContractId), [jobs, viewingContractId]);

  const handleSaveFinalizedContract = () => {
    if (!selectedClient || !currentUserProfile) return;

    let finalSignature: any = null;
    if (signatureMethod === 'grafica' && hasSignature) {
      finalSignature = { method: 'grafica', data: canvasRef.current?.toDataURL('image/png') };
    } else if ((signatureMethod === 'otp' || signatureMethod === 'email_otp') && enteredOtp === randomOtp) {
      finalSignature = { method: signatureMethod, otpDetails: { code: randomOtp, timestamp: new Date().toISOString() } };
    }

    const finalContract: Contract = {
      ...wizardContractData,
      id: `PRT-ACQ-${Date.now()}`,
      status: 'active',
      value: wizardSummary.taxable,
      installments: wizardInstallments,
      paymentStatus: (wizardContractData.initialPayment || 0) >= wizardSummary.total - 0.01 ? 'saldato' : (wizardInstallments.length > 0 ? 'pagamento_rateale' : 'da_incassare'),
      signature: finalSignature,
      createdBy: currentUserProfile.id
    } as Contract;

    addJob(JSON.parse(JSON.stringify(finalContract)));
    setIsFinalizeModalOpen(false);
    setSelectedScheduleItems([]);
    setWizardStep(1);
    setWizardContractData({});
    toast({ title: "Contratto Finalizzato", description: `Pratica ${finalContract.id} emessa correttamente.` });
  };

  const handleAddServiceToWizard = (service: Service) => {
    const items = wizardContractData.items || [];
    if (items.some(i => i.serviceId === service.id)) return;

    const newItem: ContractLineItem = {
      serviceId: service.id,
      name: service.name,
      qty: 1,
      price: service.price,
      taxRate: service.taxRate ?? 22,
      status: 'pending',
      trainees: [],
      operationalChecklist: service.defaultChecklistId ? (checklistTemplates.find(t=>t.id===service.defaultChecklistId)?.items.map(l=>({id:`CHK-${Date.now()}-${Math.random()}`, label:l, completed:false})) || []) : []
    };

    setWizardContractData({ ...wizardContractData, items: [...items, newItem] });
    toast({ title: "Servizio Aggiunto", description: `${service.name} aggiunto alla pratica.` });
  };

  // Trainee Handlers for Wizard
  const handleTraineeAiScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || targetTraineeItemIdx === null) return;

    setIsScanningTrainees(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      try {
        const result = await extractTraineeData({ imageDataUri: base64 });
        if (result.trainees && result.trainees.length > 0) {
          const extracted = result.trainees[0];
          setTraineeForm({
            ...traineeForm,
            name: extracted.name || "",
            birthPlace: extracted.birthPlace || "",
            birthDate: extracted.birthDate || "",
            email: extracted.email || traineeForm.email,
            phone: extracted.phone || traineeForm.phone,
          });
          toast({ title: "Dati Estratti con AI", description: "Verifica e aggiungi il corsista." });
        }
      } catch (err) {
        toast({ title: "Errore Scansione", variant: "destructive" });
      } finally {
        setIsScanningTrainees(false);
        if (traineeFileInputRef.current) traineeFileInputRef.current.value = "";
      }
    };
    reader.readAsDataURL(file);
  };

  const handleTraineeExcelImport = (e: React.ChangeEvent<HTMLInputElement>, itemIdx: number) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: 'binary', cellDates: true });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws);
      
      const importedTrainees = data.map((row: any) => {
        const findKey = (search: string) => 
          Object.keys(row).find(k => k.toLowerCase().replace(/\s/g, '') === search.toLowerCase().replace(/\s/g, ''));
        
        const getName = () => row[findKey('nominativo')] || row[findKey('nome')] || "";
        const getJob = () => row[findKey('mansione')] || "";
        const getBirthPlace = () => row[findKey('luogodinascita')] || row[findKey('luogo')] || "";
        const getBirthDate = () => {
          const val = row[findKey('datadinascita')] || row[findKey('data')] || "";
          if (val instanceof Date) return format(val, 'yyyy-MM-dd');
          return val;
        };
        const getEmail = () => row[findKey('email')] || "";
        const getPhone = () => row[findKey('telefono')] || row[findKey('cellulare')] || "";

        return {
          id: `TRN-XLS-${Date.now()}-${Math.random()}`,
          name: String(getName()),
          jobRole: String(getJob()),
          birthPlace: String(getBirthPlace()),
          birthDate: String(getBirthDate()),
          email: String(getEmail()),
          phone: String(getPhone()),
          isFree: false,
          trainingType: 'nuova'
        };
      }).filter(t => t.name);

      if (importedTrainees.length > 0) {
        const nextItems = [...(wizardContractData.items || [])];
        const nextTrainees = [...(nextItems[itemIdx].trainees || []), ...importedTrainees];
        nextItems[itemIdx].trainees = nextTrainees;
        nextItems[itemIdx].qty = nextTrainees.length;
        setWizardContractData({ ...wizardContractData, items: nextItems });
        toast({ title: "Importazione Completata", description: `Caricati ${importedTrainees.length} corsisti.` });
      }
    };
    reader.readAsBinaryString(file);
    if (traineeExcelInputRef.current) traineeExcelInputRef.current.value = "";
  };

  const handleAddOrUpdateTrainee = (itemIdx: number) => {
    if (!traineeForm.name) return;
    const nextItems = [...(wizardContractData.items || [])];
    const currentItem = nextItems[itemIdx];
    let nextTrainees = currentItem.trainees || [];

    if (editingTraineeId && editingTraineeId.itemIdx === itemIdx) {
      nextTrainees = nextTrainees.map(t => t.id === editingTraineeId.traineeId ? { ...traineeForm, id: t.id } : t);
      setEditingTraineeId(null);
    } else {
      nextTrainees = [...nextTrainees, { ...traineeForm, id: `T-${Date.now()}` }];
    }

    nextItems[itemIdx].trainees = nextTrainees;
    nextItems[itemIdx].qty = nextTrainees.length;
    setWizardContractData({ ...wizardContractData, items: nextItems });
    setTraineeForm({ name: "", birthPlace: "", birthDate: "", jobRole: "", email: "", phone: "", isFree: false, trainingType: 'nuova' });
  };

  const startDrawing = (e: any) => { setIsDrawing(true); draw(e); };
  const stopDrawing = () => { setIsDrawing(false); };
  const draw = (e: any) => {
    if (!isDrawing || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX || (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
    const clientY = e.clientY || (e.touches && e.touches[0] ? e.touches[0].clientY : 0);
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = '#000';
    ctx.lineTo(x, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y); setHasSignature(true);
  };

  const DocumentSection = ({ section }: { section: 'haccp' | 'sicurezza' }) => {
    const isHaccp = section === 'haccp';
    const categories = isHaccp ? HACCP_CATEGORIES : SAFETY_CATEGORIES;
    const currentCategory = isHaccp ? newHaccpCategory : newSafetyCategory;
    const setCategory = isHaccp ? setNewHaccpCategory : setNewSafetyCategory;
    const inputRef = isHaccp ? haccpDocInputRef : safetyDocInputRef;

    return (
      <div className="h-full flex flex-col min-h-0">
        <div className="space-y-6 flex flex-col h-full">
          <Card className="border-none shadow-sm bg-slate-50/50 p-6 rounded-2xl">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Tipologia Documento</Label>
                <Select value={currentCategory} onValueChange={setCategory}>
                  <SelectTrigger className="h-11 rounded-xl bg-white border-none shadow-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Seleziona PDF</Label>
                <Button 
                  variant="outline" 
                  className="w-full h-11 border-dashed border-2 rounded-xl gap-2 text-primary font-bold bg-white" 
                  onClick={() => inputRef.current?.click()}
                  disabled={isUploading}
                >
                  {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} 
                  {isUploading ? "Caricamento..." : "Sfoglia File..."}
                </Button>
                <input type="file" className="hidden" ref={inputRef} accept=".pdf" onChange={(e) => handleUploadClientDoc(e, section)} />
              </div>
            </div>
          </Card>
          <div className="space-y-8 pb-8">
            {categories.map(category => {
              const categoryDocs = (formData.documents || []).filter(d => d.section === section && d.category === category);
              if (categoryDocs.length === 0) return null;
              return (
                <div key={category} className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className={cn("h-1.5 w-1.5 rounded-full", isHaccp ? "bg-primary" : "bg-orange-50")} />
                    <h4 className="text-xs font-black uppercase text-slate-500 tracking-widest">{category}</h4>
                    <Badge variant="secondary" className="text-[9px] font-black bg-slate-100 text-slate-400 border-none">{categoryDocs.length}</Badge>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {categoryDocs.map(doc => (
                      <Card key={doc.id} className="border-none shadow-sm bg-white p-4 group hover:ring-2 ring-primary/10 transition-all">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={cn("p-2 rounded-lg", isHaccp ? "bg-blue-50 text-primary" : "bg-orange-50 text-orange-600")}>
                              <FileText className="h-5 w-5" />
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="text-xs font-bold text-slate-700 truncate pr-2">{doc.name}</span>
                              <span className="text-[9px] text-muted-foreground font-black uppercase">{doc.size} • {doc.uploadedAt}</span>
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-primary hover:bg-primary/5" onClick={() => handleFileView(doc.url)} title="Visualizza"><Eye className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-destructive hover:bg-red-50" onClick={() => handleRemoveClientDoc(doc.id)} title="Rimuovi"><Trash2 className="h-4 w-4" /></Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const ServicesTab = () => {
    if (!selectedClient) return null;
    const clientJobs = jobs.filter(j => j.clientId === selectedClient.id && j.status !== 'scheduled' && j.status !== 'draft');
    const clientReports = reports.filter(r => r.clientId === selectedClient.id);

    return (
      <div className="space-y-10 pb-10">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2">
            <div className="p-2 bg-primary/10 text-primary rounded-lg"><Briefcase className="h-5 w-5" /></div>
            <h3 className="text-xl font-black uppercase tracking-tight">Contratti e Commesse</h3>
          </div>
          <div className="grid gap-4">
            {clientJobs.map(job => {
              const totalLordo = calculateTotalLordoForJob(job).total;
              return (
                <Card key={job.id} className="p-5 border-none shadow-sm bg-white hover:ring-2 ring-primary/10 transition-all group">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <span className="font-black text-sm text-primary uppercase">{job.id}</span>
                        <Badge variant="outline" className="text-[8px] font-black uppercase">{job.status}</Badge>
                      </div>
                      <p className="text-xs font-bold text-slate-700">{job.title || "Contratto Servizi"}</p>
                      <p className="text-[10px] text-muted-foreground flex items-center gap-1.5 font-medium"><Calendar className="h-3 w-3" /> Stipula: {format(parseISO(job.startDate), 'dd-MM-yyyy')}</p>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <p className="text-[10px] font-black text-muted-foreground uppercase mb-1">Valore Totale</p>
                        <p className="text-lg font-black text-slate-800">€{totalLordo.toLocaleString('it-IT')}</p>
                        <div className="mt-1">{getPaymentBadge(job.paymentStatus)}</div>
                      </div>
                      <Button variant="ghost" size="icon" className="h-10 w-10 text-primary opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setViewingContractId(job.id)} title="Dettaglio Pratica"><Eye className="h-5 w-5" /></Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
        <Separator className="bg-slate-200" />
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2">
            <div className="p-2 bg-green-50 text-green-600 rounded-lg"><ClipboardCheck className="h-5 w-5" /></div>
            <h3 className="text-xl font-black uppercase tracking-tight">Rapporti d'Ispezione Emessi</h3>
          </div>
          <div className="grid gap-4">
            {clientReports.map(report => (
              <Card key={report.id} className="p-5 border-none shadow-sm bg-white hover:ring-2 ring-green-100 transition-all group">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="font-mono text-xs font-black text-green-600 uppercase">{report.id}</span>
                    <p className="text-[10px] text-muted-foreground font-bold flex items-center gap-1.5"><Calendar className="h-3 w-3" /> Data Sopralluogo: {report.date}</p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {report.inspectionData?.tamponi?.length ? <Badge variant="outline" className="bg-blue-50 text-blue-700 border-none text-[8px] font-black gap-1"><FlaskConical className="h-2.5 w-2.5" /> TAMPONI</Badge> : null}
                      {report.inspectionData?.prelieviAcqua?.length ? <Badge variant="outline" className="bg-cyan-50 text-cyan-700 border-none text-[8px] font-black gap-1"><Droplets className="h-2.5 w-2.5" /> ACQUA</Badge> : null}
                      {report.inspectionData?.prelieviAlimenti?.length ? <Badge variant="outline" className="bg-orange-50 text-orange-700 border-none text-[8px] font-black gap-1"><Pizza className="h-2.5 w-2.5" /> ALIMENTI</Badge> : null}
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="h-10 w-10 text-green-600 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setViewingReport(report)} title="Vedi Verbale"><Eye className="h-5 w-5" /></Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const ScadenzarioTab = () => {
    if (!selectedClient) return null;
    const clientScheduledJobs = jobs.filter(j => j.clientId === selectedClient.id && j.status === 'scheduled');
    const allMovements = clientScheduledJobs.flatMap(j => (j.items || []).map((it, idx) => ({ 
      ...it, 
      jobId: j.id, 
      uniqueId: `${j.id}-${idx}`, 
      clientId: j.clientId,
      serviceName: it.name,
      traineeDetails: it.trainees && it.trainees.length > 0 ? it.trainees[0] : null
    })));

    const pending = allMovements.filter(m => {
      if (m.status !== 'pending' && m.status !== 'in_progress') return false;
      if (!m.plannedDeadline) return false;
      const d = parseISO(m.plannedDeadline);
      const start = upcomingFrom ? startOfDay(parseISO(upcomingFrom)) : new Date(0);
      const end = upcomingTo ? endOfDay(parseISO(upcomingTo)) : new Date(8640000000000000);
      return isWithinInterval(d, { start, end });
    }).sort((a, b) => a.plannedDeadline!.localeCompare(b.plannedDeadline!));

    const completed = allMovements.filter(m => {
      if (m.status !== 'completed') return false;
      if (!m.plannedDeadline) return false;
      const d = parseISO(m.plannedDeadline);
      const start = historyFrom ? startOfDay(parseISO(historyFrom)) : new Date(0);
      const end = historyTo ? endOfDay(parseISO(historyTo)) : new Date(8640000000000000);
      return isWithinInterval(d, { start, end });
    }).sort((a, b) => b.plannedDeadline!.localeCompare(a.plannedDeadline!));

    const handleOpenWizardForSelected = () => {
      if (selectedScheduleItems.length === 0 || !currentUserProfile) return;
      const itemsToAcquire = pending.filter(p => selectedScheduleItems.includes(p.uniqueId));
      
      const newContractItems: ContractLineItem[] = itemsToAcquire.map(m => ({
        serviceId: m.serviceId,
        name: m.name,
        qty: m.qty || 1,
        price: m.price || 0,
        taxRate: m.taxRate || 22,
        status: 'pending',
        trainees: m.trainees || [],
        plannedDeadline: m.plannedDeadline,
        suggestedPoint: m.suggestedPoint,
        operationalChecklist: m.operationalChecklist || []
      }));

      const totalValue = newContractItems.reduce((acc, it) => acc + (it.price * it.qty), 0);

      const contract: Partial<Contract> = {
        clientId: selectedClient.id,
        title: `Acquisizione Scadenze - ${format(new Date(), 'dd/MM/yy')}`,
        type: 'consulenza',
        startDate: format(new Date(), 'yyyy-MM-dd'),
        value: totalValue,
        items: newContractItems,
        adjustmentType: 'none',
        adjustmentPercentage: 0,
        initialPayment: 0,
        installmentsCount: 1,
        firstInstallmentDate: format(new Date(), 'yyyy-MM-dd')
      };

      setWizardContractData(contract);
      setWizardStep(1);
      setSignatureMethod('grafica');
      setHasSignature(false);
      setOtpSent(false);
      setIsFinalizeModalOpen(true);
    };

    return (
      <div className="space-y-10 pb-10">
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-2">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-50 text-orange-600 rounded-lg"><Clock className="h-5 w-5" /></div>
              <h3 className="text-xl font-black uppercase tracking-tight">Scadenze In Attesa</h3>
            </div>
            {selectedScheduleItems.length > 0 && (
              <Button onClick={handleOpenWizardForSelected} className="gap-2 rounded-xl h-10 px-6 font-black bg-primary shadow-lg animate-in fade-in zoom-in-95">
                <Briefcase className="h-4 w-4" /> Crea Contratto da Selezionati ({selectedScheduleItems.length})
              </Button>
            )}
          </div>
          
          <Card className="p-4 border-none bg-slate-100/50 rounded-2xl">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Periodo Da</Label>
                <Input type="date" value={upcomingFrom} onChange={e=>setUpcomingFrom(e.target.value)} className="h-9 rounded-lg border-none bg-white font-bold" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Al</Label>
                <Input type="date" value={upcomingTo} onChange={e=>setUpcomingTo(e.target.value)} className="h-9 rounded-lg border-none bg-white font-bold" />
              </div>
            </div>
          </Card>

          <div className="grid gap-4">
            {pending.map(m => (
              <Card key={m.uniqueId} className={cn("p-5 border-none shadow-sm transition-all group", selectedScheduleItems.includes(m.uniqueId) ? "bg-primary/5 ring-2 ring-primary/20" : "bg-white hover:ring-2 ring-primary/5")}>
                <div className="flex items-center gap-4">
                  <Checkbox checked={selectedScheduleItems.includes(m.uniqueId)} onCheckedChange={(v) => setSelectedScheduleItems(v ? [...selectedScheduleItems, m.uniqueId] : selectedScheduleItems.filter(id => id !== m.uniqueId))} />
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-black text-sm text-slate-800 uppercase leading-tight">{m.name}</span>
                      <Badge variant="outline" className="text-[8px] font-black uppercase bg-orange-50 text-orange-700 border-none">{m.status}</Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                      <p className="text-[10px] text-primary font-black flex items-center gap-1.5 uppercase"><CalendarClock className="h-3 w-3" /> Scadenza: {format(parseISO(m.plannedDeadline!), 'dd-MM-yyyy')}</p>
                      {m.suggestedPoint && <p className="text-[10px] text-muted-foreground font-bold flex items-center gap-1.5 uppercase"><MapPin className="h-3 w-3" /> Punto: {m.suggestedPoint}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-lg font-black text-slate-800">€{m.price?.toLocaleString('it-IT')}</p>
                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Prezzo Unitario</p>
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setScheduleItemDetail(m)} title="Dettaglio Scadenza"><Eye className="h-4 w-4" /></Button>
                  </div>
                </div>
              </Card>
            ))}
            {pending.length === 0 && (
              <div className="p-12 text-center bg-slate-50 rounded-3xl border border-dashed text-slate-400 italic text-xs">Nessuna scadenza trovata nel periodo selezionato.</div>
            )}
          </div>
        </div>

        <Separator className="bg-slate-200" />

        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2">
            <div className="p-2 bg-green-50 text-green-600 rounded-lg"><CheckCircle2 className="h-5 w-5" /></div>
            <h3 className="text-xl font-black uppercase tracking-tight">Storico Servizi Eseguiti</h3>
          </div>

          <Card className="p-4 border-none bg-slate-100/50 rounded-2xl">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Periodo Da</Label>
                <Input type="date" value={historyFrom} onChange={e=>setHistoryFrom(e.target.value)} className="h-9 rounded-lg border-none bg-white font-bold" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Al</Label>
                <Input type="date" value={historyTo} onChange={e=>setHistoryTo(e.target.value)} className="h-9 rounded-lg border-none bg-white font-bold" />
              </div>
            </div>
          </Card>

          <div className="grid gap-3">
            {completed.map(m => (
              <div key={m.uniqueId} className="p-4 bg-white rounded-2xl border border-slate-100 flex items-center justify-between group shadow-sm opacity-80 hover:opacity-100 transition-all">
                <div className="space-y-1">
                  <p className="font-bold text-xs text-slate-700 uppercase">{m.name}</p>
                  <p className="text-[10px] text-slate-400 font-medium uppercase">Completato il {format(parseISO(m.plannedDeadline!), 'dd-MM-yyyy')}</p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-black text-xs text-slate-500">€{m.price?.toLocaleString('it-IT')}</span>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setScheduleItemDetail(m)} title="Dettaglio Scadenza"><Eye className="h-4 w-4" /></Button>
                  </div>
                </div>
              </div>
            ))}
            {completed.length === 0 && (
              <div className="p-8 text-center text-slate-400 italic text-xs">Nessun servizio completato nel periodo selezionato.</div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const currentLogo = companySettings.logoUrl || PlaceHolderImages.find(img => img.id === 'chemichal-logo')?.imageUrl;

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Anagrafica Clienti</h1>
            <p className="text-muted-foreground font-medium">Gestione centrale del database clienti e documentazione tecnica.</p>
          </div>
          <Button onClick={() => { setFormData({ name: "", vatNumber: "", email: "", assignedUserIds: [], orgChart: [], documents: [] }); setIsAddModalOpen(true); }} className="gap-2 rounded-xl shadow-lg h-11 px-6">
            <Plus className="h-4 w-4" /> Nuovo Cliente
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="bg-white border-none shadow-sm overflow-hidden group">
            <div className="p-6 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase text-blue-600 tracking-widest">Clienti Attivi</p>
                <p className="text-3xl font-black text-slate-800">{clientStats.active}</p>
              </div>
              <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl shadow-sm"><Building2 className="h-8 w-8" /></div>
            </div>
          </Card>
          <Card className="bg-white border-none shadow-sm overflow-hidden group">
            <div className="p-6 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Archivio Storico</p>
                <p className="text-3xl font-black text-slate-800">{clientStats.archived}</p>
              </div>
              <div className="p-4 bg-slate-50 text-slate-500 rounded-2xl shadow-sm"><Archive className="h-8 w-8" /></div>
            </div>
          </Card>
        </div>

        {isClientsLoading || isUsersLoading ? (
          <div className="flex items-center justify-center h-64 bg-white rounded-3xl shadow-sm">
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-xs font-black uppercase text-slate-400 tracking-widest">Sincronizzazione dati in corso...</p>
            </div>
          </div>
        ) : (
          <>
            <Card className="shadow-sm border-none bg-white p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-end">
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Cerca Cliente</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="Ragione sociale o P.IVA..." className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs font-bold" value={searchQuery} onChange={e=>setSearchQuery(e.target.value)} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Gruppo / Holding</Label>
                  <div className="relative">
                    <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="Filtra gruppo..." className="pl-9 h-10 border-none bg-slate-100/50 shadow-inner rounded-xl text-xs" value={groupFilter} onChange={e=>setGroupFilter(e.target.value)} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Città</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="Filtra città..." className="pl-9 h-10 border-none bg-slate-100/50 shadow-inner rounded-xl text-xs" value={cityFilter} onChange={e=>setCityFilter(e.target.value)} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Regione</Label>
                  <Select value={regionFilter} onValueChange={(v) => { setRegionFilter(v); setProvinceFilter("all"); setCityFilter("all"); }}>
                    <SelectTrigger className="h-10 rounded-xl bg-slate-100/50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutte" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tutte le regioni</SelectItem>
                      {REGIONS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Provincia</Label>
                  <Select value={provinceFilter} onValueChange={setProvinceFilter} disabled={regionFilter === "all"}>
                    <SelectTrigger className="h-10 rounded-xl bg-slate-100/50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutte" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tutte le province</SelectItem>
                      {Array.from(new Set(baseAccessibleClients.filter(c => regionFilter === "all" || PROVINCE_TO_REGION[c.province?.toUpperCase()] === regionFilter).map(c => c.province?.toUpperCase()).filter(Boolean))).sort().map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                {isAdminOrOffice ? (
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Consulente</Label>
                    <Select value={userFilter} onValueChange={setUserFilter}>
                      <SelectTrigger className="h-10 rounded-xl bg-slate-100/50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutti" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tutti i consulenti</SelectItem>
                        <SelectItem value="unassigned" className="text-destructive font-bold italic">Non assegnato</SelectItem>
                        {users.filter(u => u.role === 'consulente' || u.role === 'capo area').map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                ) : <div className="hidden lg:block"></div>}
              </div>
            </Card>

            <Tabs value={activeTab} onValueChange={(v: any) => setActiveTab(v)} className="space-y-6">
              <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
                <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
                  <Building2 className="h-4 w-4" /> Clienti Attivi ({clientStats.active})
                </TabsTrigger>
                <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
                  <Archive className="h-4 w-4" /> Archivio Storico ({clientStats.archived})
                </TabsTrigger>
              </TabsList>

              <Card className="shadow-sm border-none bg-white overflow-hidden">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50/50 h-12">
                        <TableHead className="font-bold uppercase text-[10px] pl-6">Data Ins.</TableHead>
                        <TableHead className="font-bold uppercase text-[10px]">Ragione Sociale / Sede</TableHead>
                        <TableHead className="font-bold uppercase text-[10px]">Regione</TableHead>
                        <TableHead className="font-bold uppercase text-[10px]">Gestito Da</TableHead>
                        <TableHead className="font-bold uppercase text-[10px] w-[280px]">Copertura Servizi</TableHead>
                        <TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedClients.map((client) => {
                        const clientJobs = jobs.filter(j => j.clientId === client.id);
                        const servicesByCategory: Record<string, string[]> = {};
                        clientJobs.forEach(job => {
                          job.items?.forEach(item => {
                            const s = catalogServices.find(cs => cs.id === item.serviceId);
                            const cat = s?.category || "Altro";
                            if (!servicesByCategory[cat]) servicesByCategory[cat] = [];
                            if (!servicesByCategory[cat].includes(item.name)) servicesByCategory[cat].push(item.name);
                          });
                        });
                        const categoryNames = Object.keys(servicesByCategory).sort();
                        return (
                          <TableRow key={client.id} className="hover:bg-slate-50/50 transition-colors h-16 group">
                            <TableCell className="pl-6"><span className="text-xs font-bold text-slate-600">{client.createdAt ? format(parseISO(client.createdAt), 'dd-MM-yyyy') : '—'}</span></TableCell>
                            <TableCell>
                              <div className="flex flex-col py-2">
                                <span className="font-black text-sm text-slate-800 uppercase tracking-tight">{client.name}</span>
                                <div className="flex items-center gap-1.5 mt-1"><MapPin className="h-3 w-3 text-slate-400" /><span className="text-[10px] font-bold text-slate-500 uppercase">{client.address}, {client.city} ({client.province})</span></div>
                              </div>
                            </TableCell>
                            <TableCell><span className="text-[10px] text-muted-foreground uppercase font-black">{PROVINCE_TO_REGION[client.province?.toUpperCase()] || client.province}</span></TableCell>
                            <TableCell>
                              <div className="flex flex-col gap-0.5">
                                {(client.assignedUserIds || []).map(uid => {
                                  const u = users.find(x => x.id === uid);
                                  if (u && (u.role === 'consulente' || u.role === 'capo area')) return <span key={uid} className="text-[10px] font-black text-slate-600 uppercase tracking-tight truncate max-w-[120px]">{u.name}</span>;
                                  return null;
                                })}
                              </div>
                            </TableCell>
                            <TableCell className="py-4">
                              <div className="flex flex-wrap gap-1.5 max-w-[280px]">
                                {categoryNames.map((cat) => (
                                  <Badge key={cat} variant="secondary" className="text-[9px] font-black uppercase px-2 py-0.5 border-none shadow-sm">{cat}</Badge>
                                ))}
                              </div>
                            </TableCell>
                            <TableCell className="text-right pr-6">
                              <div className="flex justify-end gap-1">
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => { setSelectedClient(client); setFormData({ ...client }); setIsManageModalOpen(true); }} title="Vedi Dettagli"><Eye className="h-4 w-4" /></Button>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" title="Duplica Anagrafica"><Copy className="h-4 w-4" /></Button></AlertDialogTrigger>
                                  <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                    <AlertDialogHeader><AlertDialogTitle className="text-2xl font-black">Duplica Cliente</AlertDialogTitle><AlertDialogDescription>Copia anagrafica di {client.name}. Confermi?</AlertDialogDescription></AlertDialogHeader>
                                    <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2"><AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel><AlertDialogAction onClick={() => handleDuplicateClient(client)} className="bg-blue-600 hover:bg-blue-700 rounded-xl font-black px-8">Duplica Ora</AlertDialogAction></AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                                {isAdminOrOffice && (
                                  activeTab === 'active' ? (
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500" onClick={() => handleArchiveClient(client.id, true)} title="Archivia Cliente"><Archive className="h-4 w-4" /></Button>
                                  ) : (
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600" onClick={() => handleArchiveClient(client.id, false)} title="Ripristina Cliente"><ArchiveRestore className="h-4 w-4" /></Button>
                                  )
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                  <div className="p-6 border-t bg-slate-50/30 flex items-center justify-between">
                    <div className="text-xs font-bold text-slate-500">Mostrati {paginatedClients.length} di {filteredClientsList.length} clienti</div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}><ChevronsLeft className="h-4 w-4" /></Button>
                      <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} disabled={currentPage === 1}><ChevronLeft className="h-4 w-4" /></Button>
                      <div className="flex items-center gap-1 mx-2"><span className="text-xs font-black text-primary">{currentPage}</span><span className="text-xs font-bold text-slate-400">/</span><span className="text-xs font-bold text-slate-400">{totalPages || 1}</span></div>
                      <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} disabled={currentPage === totalPages || totalPages === 0}><ChevronRight className="h-4 w-4" /></Button>
                      <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || totalPages === 0}><ChevronsRight className="h-4 w-4" /></Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Tabs>
          </>
        )}

        <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
          <DialogContent className="sm:max-w-[900px] h-[85vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4"><div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><UserPlus className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black tracking-tight">Nuova Anagrafica Cliente</DialogTitle></div></div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-10 bg-slate-50/30"><ClientForm formData={formData} setFormData={setFormData} /></div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between"><Button variant="ghost" className="font-bold rounded-xl px-8" onClick={() => setIsAddModalOpen(false)}>Annulla</Button><Button onClick={handleSaveClient} className="font-black px-12 rounded-xl h-12 shadow-lg shadow-primary/20 bg-primary text-white hover:bg-primary/90">Salva Cliente</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isManageModalOpen} onOpenChange={setIsManageModalOpen}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4"><div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Building2 className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black tracking-tight uppercase">{selectedClient?.name}</DialogTitle></div></div>
                <div className="flex gap-2"><Button onClick={handleSaveClient} className="gap-2 rounded-xl h-10 font-black shadow-md"><Check className="h-4 w-4" /> Salva Modifiche</Button></div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col">
              <Tabs defaultValue="info" className="flex-1 flex flex-col min-h-0">
                <div className="px-8 border-b bg-white">
                  <TabsList className="bg-transparent border-none p-0 h-14">
                    <TabsTrigger value="info" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold">Anagrafica</TabsTrigger>
                    <TabsTrigger value="servizi" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold">Servizi e Verbali</TabsTrigger>
                    <TabsTrigger value="scadenzario" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold">Scadenzario</TabsTrigger>
                    <TabsTrigger value="haccp" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold flex gap-2">HACCP <Badge variant="secondary" className="text-[9px] font-black">{(formData.documents || []).filter(d => d.section === 'haccp').length}</Badge></TabsTrigger>
                    <TabsTrigger value="sicurezza" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold flex gap-2">SICUREZZA <Badge variant="secondary" className="text-[9px] font-black">{(formData.documents || []).filter(d => d.section === 'sicurezza').length}</Badge></TabsTrigger>
                  </TabsList>
                </div>
                <div className="flex-1 overflow-hidden">
                  <TabsContent value="info" className="m-0 h-full"><ScrollArea className="h-full p-8 bg-slate-50/30"><div className="max-w-4xl mx-auto"><ClientForm formData={formData} setFormData={setFormData} isEdit /></div></ScrollArea></TabsContent>
                  <TabsContent value="servizi" className="m-0 h-full"><ScrollArea className="h-full p-8 bg-slate-50/30"><div className="max-w-5xl auto"><ServicesTab /></div></ScrollArea></TabsContent>
                  <TabsContent value="scadenzario" className="m-0 h-full"><ScrollArea className="h-full p-8 bg-slate-50/30"><div className="max-w-5xl auto"><ScadenzarioTab /></div></ScrollArea></TabsContent>
                  <TabsContent value="haccp" className="m-0 h-full"><ScrollArea className="h-full p-8 bg-slate-50/30"><DocumentSection section="haccp" /></ScrollArea></TabsContent>
                  <TabsContent value="sicurezza" className="m-0 h-full"><ScrollArea className="h-full p-8 bg-slate-50/30"><DocumentSection section="sicurezza" /></ScrollArea></TabsContent>
                </div>
              </Tabs>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="outline" onClick={() => setIsManageModalOpen(false)} className="font-bold rounded-xl px-10 h-12">Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Finalizzazione Contratto da Scadenzario */}
        <Dialog open={isFinalizeModalOpen} onOpenChange={(open) => { setIsFinalizeModalOpen(open); if(!open) { setWizardStep(1); setWizardContractData({}); } }}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><Briefcase className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">Finalizzazione Contratto</DialogTitle>
                    <p className="text-xs text-primary font-bold uppercase">Step {wizardStep} di 4</p>
                  </div>
                </div>
                <div className="flex gap-1.5">{[1,2,3,4].map(s => (<div key={s} className={cn("h-2 w-10 rounded-full transition-all duration-500", s <= wizardStep ? "bg-primary" : "bg-slate-200")} />))}</div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-hidden bg-slate-50/30">
              {wizardStep === 1 && (
                <ScrollArea className="h-full p-10">
                  <div className="max-w-4xl mx-auto space-y-6 pb-12">
                    <h3 className="text-xl font-black uppercase tracking-tight px-2 flex items-center gap-2"><Layers className="h-4 w-4 text-primary" /> Riepilogo Servizi Acquisiti</h3>
                    {wizardContractData.items?.map((item, idx) => {
                      const serviceInfo = catalogServices.find(s => s.id === item.serviceId);
                      const isFormazione = item.name.toLowerCase().includes('corso') || serviceInfo?.type === 'formazione';
                      const isEditingCurrent = editingTraineeId?.itemIdx === idx;

                      return (
                        <Card key={idx} className="p-8 bg-white border-none shadow-lg rounded-[2rem] flex flex-col gap-6 relative overflow-hidden">
                          <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
                          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
                            <div className="flex-1 min-w-0 pr-4">
                              <p className="font-black uppercase text-base text-slate-800 leading-tight mb-1">{item.name}</p>
                              <div className="flex items-center gap-4">
                                <Badge variant="outline" className="text-[8px] font-black uppercase bg-primary/5 text-primary border-primary/10">Incluso da Scadenzario</Badge>
                                <p className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1.5"><Calendar className="h-3 w-3" /> Data Prevista: {safeFormatDate(item.plannedDeadline || "")}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-6 shrink-0">
                              <div className="space-y-1 text-center">
                                <Label className="text-[10px] font-black uppercase text-slate-400">Quantità</Label>
                                <input 
                                  type="number" 
                                  min={1} 
                                  className="w-20 h-11 text-center font-black rounded-xl bg-slate-50 border-none shadow-inner" 
                                  value={item.qty} 
                                  onChange={e => {
                                    const next = [...(wizardContractData.items || [])];
                                    next[idx].qty = parseInt(e.target.value) || 1;
                                    setWizardContractData({ ...wizardContractData, items: next });
                                  }}
                                />
                              </div>
                              <div className="space-y-1 text-right">
                                <Label className="text-[10px] font-black uppercase text-slate-400">Prezzo Un. (€)</Label>
                                <div className="relative">
                                  <Euro className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                  <input 
                                    type="number" 
                                    step="0.01" 
                                    className="w-32 h-11 text-right font-black text-primary rounded-xl bg-slate-50 border-none shadow-inner pl-9" 
                                    value={item.price} 
                                    onChange={e => {
                                      const next = [...(wizardContractData.items || [])];
                                      next[idx].price = parseFloat(e.target.value) || 0;
                                      setWizardContractData({ ...wizardContractData, items: next });
                                    }}
                                  />
                                </div>
                              </div>
                              <Button variant="ghost" size="icon" className="h-11 w-11 text-destructive hover:bg-red-50 rounded-xl" onClick={() => setWizardContractData({...wizardContractData, items: wizardContractData.items?.filter((_, i)=>i!==idx)})}>
                                <Trash2 className="h-5 w-5" />
                              </Button>
                            </div>
                          </div>

                          {isFormazione && (
                            <div className="pt-6 border-t border-dashed space-y-6">
                              <div className="flex items-center justify-between">
                                <h5 className="text-[10px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><Users className="h-4 w-4" /> Gestione Partecipanti ({item.trainees?.length || 0})</h5>
                                <div className="flex gap-2">
                                  <Button variant="outline" size="sm" className="h-8 rounded-lg font-bold text-[10px] uppercase gap-2 border-green-600 text-green-600" onClick={() => { setTargetTraineeItemIdx(idx); traineeExcelInputRef.current?.click(); }}>
                                    <FileSpreadsheet className="h-3 w-3" /> Importa Excel
                                  </Button>
                                  <Button variant="outline" size="sm" className="h-8 rounded-lg font-bold text-[10px] uppercase gap-2 border-primary text-primary" onClick={() => { setTargetTraineeItemIdx(idx); traineeFileInputRef.current?.click(); }} disabled={isScanningTrainees}>
                                    {isScanningTrainees && targetTraineeItemIdx === idx ? <Loader2 className="h-3 w-3 animate-spin" /> : <Scan className="h-3 w-3" />} AI Scan
                                  </Button>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[300px] overflow-y-auto pr-2">
                                {item.trainees?.map((t, tIdx) => (
                                  <div key={t.id || tIdx} className="p-3 bg-slate-50 rounded-2xl border flex items-center justify-between group/t hover:bg-white hover:border-primary/20 transition-all">
                                    <div className="min-w-0 pr-2">
                                      <div className="flex items-center gap-2">
                                        <p className="text-xs font-black uppercase truncate">{t.name}</p>
                                        <Badge variant="outline" className="text-[7px] h-3.5 px-1 uppercase bg-white">{t.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}</Badge>
                                        {t.isFree && <Badge className="bg-green-600 text-[7px] h-3.5 px-1">OMAGGIO</Badge>}
                                      </div>
                                      <p className="text-[9px] font-bold text-muted-foreground uppercase">{t.jobRole} • {t.birthPlace} ({t.birthDate || '—'})</p>
                                    </div>
                                    <div className="flex gap-1 opacity-0 group-hover/t:opacity-100 transition-opacity">
                                      <Button variant="ghost" size="icon" className="h-7 w-7 text-primary" onClick={() => { setTraineeForm({...t}); setEditingTraineeId({ itemIdx: idx, traineeId: t.id! }); }}><Edit2 className="h-3 w-3" /></Button>
                                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => {
                                        const next = [...(wizardContractData.items || [])];
                                        next[idx].trainees = next[idx].trainees?.filter((_, ti) => ti !== tIdx);
                                        next[idx].qty = next[idx].trainees?.length || 0;
                                        setWizardContractData({...wizardContractData, items: next});
                                      }}><X className="h-3 w-3" /></Button>
                                    </div>
                                  </div>
                                ))}
                              </div>

                              <div className={cn(
                                "p-5 rounded-3xl border border-dashed transition-all",
                                isEditingCurrent ? "bg-primary/5 border-primary/30 ring-1 ring-primary/10" : "bg-slate-50/50 border-slate-200"
                              )}>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase">Nominativo</Label><Input className="h-9 text-xs" value={traineeForm.name || ""} onChange={e=>setTraineeForm({...traineeForm, name:e.target.value})} /></div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase">Mansione</Label><Input className="h-9 text-xs" value={traineeForm.jobRole || ""} onChange={e=>setTraineeForm({...traineeForm, jobRole:e.target.value})} /></div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase">Tipo Corso</Label>
                                    <RadioGroup value={traineeForm.trainingType || 'nuova'} onValueChange={(v: any) => setTraineeForm({...traineeForm, trainingType: v})} className="flex gap-3 h-9 items-center">
                                      <div className="flex items-center space-x-1.5"><RadioGroupItem value="nuova" id="tr-new" /><Label htmlFor="tr-new" className="text-[9px] font-black uppercase">Nuovo</Label></div>
                                      <div className="flex items-center space-x-1.5"><RadioGroupItem value="rinnovo" id="tr-renew" /><Label htmlFor="tr-renew" className="text-[9px] font-black uppercase">Aggiornamento</Label></div>
                                    </RadioGroup>
                                  </div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase">Luogo Nascita</Label><Input className="h-9 text-xs" value={traineeForm.birthPlace || ""} onChange={e=>setTraineeForm({...traineeForm, birthPlace:e.target.value})} /></div>
                                  <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Data Nascita</Label><Input type="date" className="h-9 text-xs" value={traineeForm.birthDate || ""} onChange={e=>setTraineeForm({...traineeForm, birthDate:e.target.value})} /></div>
                                  <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Email</Label><Input type="email" className="h-9 text-xs" value={traineeForm.email || ""} onChange={e=>setTraineeForm({...traineeForm, email:e.target.value})} /></div>
                                </div>
                                <div className="flex items-center justify-between mt-4">
                                  <div className="flex items-center space-x-2">
                                    <Checkbox id={`free-${idx}`} checked={traineeForm.isFree} onCheckedChange={(v)=>setTraineeForm({...traineeForm, isFree:!!v})} />
                                    <Label htmlFor={`free-${idx}`} className="text-[10px] font-black uppercase cursor-pointer">Partecipazione Gratuita</Label>
                                  </div>
                                  <Button size="sm" className="font-black uppercase text-[10px] px-6 h-9 gap-2" onClick={() => handleAddOrUpdateTrainee(idx)}>
                                    {isEditingCurrent ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                                    {isEditingCurrent ? "Salva Modifica" : "Aggiungi Partecipante"}
                                  </Button>
                                </div>
                              </div>
                            </div>
                          )}
                        </Card>
                      );
                    })}
                  </div>
                </ScrollArea>
              )}

              {wizardStep === 2 && (
                <div className="flex h-full overflow-hidden">
                  <div className="w-72 border-r bg-white p-6 space-y-4">
                    <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Categorie Catalogo</Label>
                    <ScrollArea className="h-full">
                      <div className="space-y-1 pr-4">
                        <Button variant={selectedWizardCategory === 'all' ? 'default' : 'ghost'} className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left leading-tight whitespace-normal" onClick={() => { setSelectedWizardCategory('all'); setSelectedWizardSubcategory('all'); }}>Tutte le categorie</Button>
                        {categories.map(cat => (<Button key={cat.id} variant={selectedWizardCategory === cat.name ? 'default' : 'ghost'} className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left leading-tight whitespace-normal" onClick={() => { setSelectedWizardCategory(cat.name); setSelectedWizardSubcategory('all'); }}>{cat.name}</Button>))}
                      </div>
                    </ScrollArea>
                  </div>
                  <div className="flex-1 flex flex-col min-h-0 bg-white">
                    <div className="p-6 border-b space-y-4">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Cerca prestazione o servizio..." className="pl-9 h-11 rounded-xl border-none bg-slate-50 shadow-inner font-medium" value={serviceSearch} onChange={e=>setServiceSearch(e.target.value)} />
                      </div>
                      
                      {selectedWizardCategory !== 'all' && (
                        <div className="flex flex-wrap gap-2 pt-2">
                          <Button variant={selectedWizardSubcategory === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setSelectedWizardSubcategory('all')} className="h-7 text-[9px] font-black uppercase rounded-full">Tutte</Button>
                          {categories.find(c => c.name === selectedWizardCategory)?.subcategories.map((sub, idx) => (
                            <Button key={idx} variant={selectedWizardSubcategory === sub ? 'default' : 'outline'} size="sm" onClick={() => setSelectedWizardSubcategory(sub)} className="h-7 text-[9px] font-black uppercase rounded-full">{sub}</Button>
                          ))}
                        </div>
                      )}
                    </div>
                    <ScrollArea className="flex-1 p-8 bg-slate-50/30">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {catalogServices.filter(s => 
                          (selectedWizardCategory === 'all' || s.category === selectedWizardCategory) && 
                          (selectedWizardSubcategory === 'all' || s.subcategory === selectedWizardSubcategory) &&
                          s.name.toLowerCase().includes(serviceSearch.toLowerCase())
                        ).map(service => (
                          <Card key={service.id} className={cn("p-5 cursor-pointer border-2 transition-all hover:shadow-md rounded-3xl", (wizardContractData.items || []).some(i=>i.serviceId===service.id) ? "border-primary bg-primary/5" : "border-transparent bg-white shadow-sm")} onClick={() => handleAddServiceToWizard(service)}>
                            <div className="flex justify-between items-center">
                              <div className="space-y-1"><p className="font-black uppercase text-xs text-slate-800 leading-tight">{service.name}</p><p className="text-[10px] font-bold text-muted-foreground uppercase">{service.category} • €{service.price.toLocaleString('it-IT')}</p></div>
                              {(wizardContractData.items || []).some(i=>i.serviceId===service.id) ? <CheckCircle2 className="h-5 w-5 text-primary" /> : <ChevronRight className="h-4 w-4 text-slate-300" />}
                            </div>
                          </Card>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                </div>
              )}

              {wizardStep === 3 && (
                <ScrollArea className="h-full p-10">
                  <div className="max-w-4xl mx-auto space-y-10 pb-20">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                      <Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-8">
                        <div className="space-y-2">
                          <h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest border-b pb-2"><Percent className="h-4 w-4" /> Rettifiche ed Incasso</h4>
                          <p className="text-[10px] text-muted-foreground font-medium uppercase px-1">Applica sconti e registra l'acconto iniziale</p>
                        </div>
                        <div className="space-y-6">
                          <RadioGroup value={wizardContractData.adjustmentType} onValueChange={(v:any)=>setWizardContractData({...wizardContractData, adjustmentType: v})} className="grid grid-cols-3 gap-4">
                            <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center transition-all", wizardContractData.adjustmentType === 'none' ? "bg-primary text-white border-primary shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setWizardContractData({...wizardContractData, adjustmentType:'none', adjustmentPercentage:0})}><Label className="text-[9px] font-black uppercase cursor-pointer">Nessuna</Label></div>
                            <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center transition-all", wizardContractData.adjustmentType === 'discount' ? "bg-green-600 text-white border-green-600 shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setWizardContractData({...wizardContractData, adjustmentType:'discount'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Sconto %</Label></div>
                            <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center transition-all", wizardContractData.adjustmentType === 'surcharge' ? "bg-orange-600 text-white border-orange-600 shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setWizardContractData({...wizardContractData, adjustmentType:'surcharge'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Maggior. %</Label></div>
                          </RadioGroup>
                          
                          {wizardContractData.adjustmentType !== 'none' && (
                            <div className="space-y-3 animate-in slide-in-from-top-2">
                              <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Percentuale Rettifica (%)</Label>
                              <Input type="number" value={wizardContractData.adjustmentPercentage || 0} onChange={e=>setWizardContractData({...wizardContractData, adjustmentPercentage: parseFloat(e.target.value)||0})} className="h-12 rounded-2xl text-xl font-black text-center border-none bg-slate-50 shadow-inner" />
                            </div>
                          )}

                          <Separator className="bg-slate-100" />

                          <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-primary">Acconto Iniziale (€)</Label><Input type="number" step="0.01" value={wizardContractData.initialPayment || 0} onChange={e=>setWizardContractData({...wizardContractData, initialPayment: parseFloat(e.target.value)||0})} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-black text-primary" /></div>
                              <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">N. Rate Residue</Label>
                                <Select value={wizardContractData.installmentsCount?.toString()} onValueChange={v=>setWizardContractData({...wizardContractData, installmentsCount: parseInt(v)||1})}>
                                  <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold"><SelectValue /></SelectTrigger>
                                  <SelectContent>
                                    {[1,2,3,4,5,6,7,8,9,10,11,12].map(n => (
                                      <SelectItem key={n} value={n.toString()}>{n === 1 ? 'Saldo Unico' : `${n} Rate Mensili`}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>
                            <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Data Inizio Rate</Label><Input type="date" value={wizardContractData.firstInstallmentDate || ""} onChange={e=>setWizardContractData({...wizardContractData, firstInstallmentDate: e.target.value})} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" /></div>
                          </div>
                        </div>
                      </Card>

                      <div className="p-10 rounded-[2.5rem] bg-primary text-white shadow-2xl space-y-10 flex flex-col justify-center animate-in slide-in-from-right-4 duration-500">
                        <p className="text-[10px] font-black uppercase opacity-70 tracking-widest text-center">Riepilogo Proposta Economica</p>
                        <div className="space-y-8">
                          <div className="flex justify-between items-end border-b border-white/20 pb-4">
                            <div><p className="text-[9px] font-bold uppercase opacity-60">Imponibile Rettificato</p><p className="text-3xl font-bold">€{wizardSummary.taxable.toLocaleString('it-IT')}</p></div>
                            <div className="text-right"><p className="text-[9px] font-bold uppercase opacity-60">IVA Totale</p><p className="text-3xl font-bold">€{wizardSummary.vat.toLocaleString('it-IT')}</p></div>
                          </div>
                          <div className="flex justify-between items-center py-4 border-b border-white/20">
                            <p className="text-xs font-black uppercase tracking-widest">Totale Lordo</p>
                            <p className="text-5xl font-black tracking-tighter">€{wizardSummary.total.toLocaleString('it-IT')}</p>
                          </div>
                          <div className="grid grid-cols-2 gap-6 pt-2">
                            <div><p className="text-[9px] font-bold uppercase opacity-60">Pagato alla stipula</p><p className="text-xl font-black text-green-300">€{wizardContractData.initialPayment?.toLocaleString('it-IT')}</p></div>
                            <div className="text-right"><p className="text-[9px] font-bold uppercase opacity-60">Residuo da Rateizzare</p><p className="text-xl font-black text-orange-300">€{Math.max(0, wizardSummary.total - (wizardContractData.initialPayment || 0)).toLocaleString('it-IT')}</p></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </ScrollArea>
              )}

              {wizardStep === 4 && (
                <ScrollArea className="h-full p-10 animate-in fade-in">
                  <div className="max-w-2xl mx-auto space-y-10 text-center pb-12">
                    <div className="inline-flex p-4 bg-primary/10 text-primary rounded-3xl mb-4"><PenTool className="h-12 w-12" /></div>
                    <h3 className="text-3xl font-black">Sottoscrizione Digitale</h3>
                    <p className="text-muted-foreground font-medium">Acquisisci la firma del committente per validare la proposta.</p>
                    
                    <Card className="p-8 rounded-[3rem] bg-white shadow-xl space-y-8 border-none">
                      <Tabs value={signatureMethod} onValueChange={(v:any)=>setSignatureMethod(v)}>
                        <TabsList className="bg-slate-100 p-1 rounded-xl w-full">
                          <TabsTrigger value="grafica" className="flex-1 font-black text-[10px] uppercase">Grafica</TabsTrigger>
                          <TabsTrigger value="otp" className="flex-1 font-black text-[10px] uppercase">WhatsApp</TabsTrigger>
                          <TabsTrigger value="email_otp" className="flex-1 font-black text-[10px] uppercase">Email</TabsTrigger>
                        </TabsList>
                      </Tabs>

                      {signatureMethod === 'grafica' ? (
                        <div className="space-y-4 flex flex-col items-center">
                          <div className="bg-slate-50 border-2 border-dashed rounded-3xl w-full h-[250px] overflow-hidden shadow-inner">
                            <canvas 
                              ref={canvasRef} 
                              width={500} 
                              height={250} 
                              onMouseDown={startDrawing} 
                              onMouseMove={draw} 
                              onMouseUp={stopDrawing}
                              onMouseLeave={stopDrawing}
                              onTouchStart={startDrawing}
                              onTouchMove={draw}
                              onTouchEnd={stopDrawing}
                              className="w-full cursor-crosshair touch-none" 
                            />
                          </div>
                          <Button variant="ghost" onClick={()=>{const ctx=canvasRef.current?.getContext('2d');ctx?.clearRect(0,0,500,250);setHasSignature(false);}} className="text-[10px] font-black uppercase text-destructive">Pulisci Area Firma</Button>
                        </div>
                      ) : (
                        <div className="space-y-6">
                          {!otpSent ? (
                            <Button className="w-full h-14 bg-primary text-white font-black rounded-2xl shadow-lg" onClick={async () => {
                              const code = Math.floor(100000 + Math.random() * 900000).toString();
                              setRandomOtp(code); setOtpSent(true);
                              const msg = `gentile cliente il codice per la validazione della lavorazione contratto é: ${code} . lo comunichi al proprio consulente per validare l'accettazione.`;
                              if (signatureMethod === 'otp') {
                                if (!selectedClient?.phone) return;
                                window.open(`https://wa.me/${selectedClient.phone.replace(/\s+/g,'')}?text=${encodeURIComponent(msg)}`, '_blank');
                              } else {
                                if (mailSettings?.enabled && selectedClient?.email) {
                                  setIsSendingMail(true);
                                  try { await sendOtpEmail(mailSettings, selectedClient.email, code, 'contratto'); toast({ title: "Email Inviata" }); }
                                  catch (err) { window.location.href = `mailto:${selectedClient.email}?subject=Codice Validazione&body=${encodeURIComponent(msg)}`; }
                                  finally { setIsSendingMail(false); }
                                } else if (selectedClient?.email) window.location.href = `mailto:${selectedClient.email}?subject=Codice Validazione&body=${encodeURIComponent(msg)}`;
                              }
                            }}>{isSendingMail ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : null}Invia Codice Validazione</Button>
                          ) : (
                            <div className="space-y-4">
                              <Label className="text-[10px] font-black uppercase">Inserisci Codice Ricevuto</Label>
                              <Input placeholder="••••••" className="h-16 text-center text-3xl font-black rounded-2xl tracking-[0.5em] shadow-inner border-none bg-slate-50" value={enteredOtp} onChange={e=>setEnteredOtp(e.target.value)} maxLength={6} />
                              {enteredOtp === randomOtp && <div className="text-green-600 font-bold text-center flex items-center justify-center gap-2"><CheckCircle2 className="h-4 w-4" /> Firma Validata</div>}
                              <Button variant="link" size="sm" className="text-[10px] uppercase font-bold" onClick={() => setOtpSent(false)}>Invia di nuovo</Button>
                            </div>
                          )}
                        </div>
                      )}
                    </Card>
                  </div>
                </ScrollArea>
              )}
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => wizardStep > 1 ? setWizardStep(wizardStep - 1) : setIsFinalizeModalOpen(false)}>{wizardStep === 1 ? "Annulla" : "Indietro"}</Button>
              <Button 
                onClick={() => wizardStep < 4 ? setWizardStep(wizardStep + 1) : handleSaveFinalizedContract()} 
                disabled={(wizardStep === 4 && (signatureMethod === 'grafica' ? !hasSignature : enteredOtp !== randomOtp))} 
                className="font-black px-12 rounded-2xl h-14 bg-primary text-white shadow-lg shadow-primary/20 gap-2 transition-all hover:scale-105"
              >
                {wizardStep < 4 ? "Prosegui" : "Finalizza ed Acquisisci"} {wizardStep < 4 ? <ChevronRight className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Visualizzazione Contratto */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4"><div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black tracking-tight">{selectedViewContract?.id}</DialogTitle></div></div>
                <div className="flex gap-3"><Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={handlePrintContract}><Printer className="h-4 w-4" /> Stampa</Button><Badge className="bg-green-600 px-4 py-1.5 rounded-full font-black uppercase text-[10px]">{selectedViewContract?.status}</Badge></div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col">
              <Tabs defaultValue="info" className="flex-1 flex flex-col min-h-0">
                <div className="px-8 border-b bg-white"><TabsList className="bg-transparent border-none p-0 h-14"><TabsTrigger value="info" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px]">Informazioni</TabsTrigger><TabsTrigger value="preview" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px]">Anteprima</TabsTrigger></TabsList></div>
                <TabsContent value="info" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col"><ScrollArea className="flex-1"><div className="p-10 max-w-4xl mx-auto space-y-10 pb-20"><div className="grid grid-cols-1 md:grid-cols-2 gap-8"><Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4"><div><p className="font-black text-lg text-slate-800 uppercase">{selectedClient?.name}</p><p className="text-[10px] font-bold text-slate-500 uppercase">{selectedClient?.address}, {selectedClient?.city}</p></div></Card><Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4"><div><p className="text-[9px] font-black text-slate-400 uppercase">Data di Stipula</p><p className="font-bold text-xs">{selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd-MM-yyyy') : 'N/D'}</p></div></Card></div><div className="space-y-6">{selectedViewContract?.items?.map((item, idx) => (<Card key={idx} className="bg-white border-none shadow-sm rounded-3xl overflow-hidden"><div className="p-6 bg-slate-50/50 flex items-center justify-between border-b"><div><p className="font-black text-sm text-slate-800 uppercase">{item.name}</p><p className="text-[9px] font-bold text-muted-foreground uppercase">Quantità: {item.qty} • Prezzo: €{item.price.toLocaleString('it-IT')}</p></div><Badge variant="outline" className="font-black text-[9px] uppercase">{item.status}</Badge></div></Card>))}</div></div></ScrollArea></TabsContent>
                <TabsContent value="preview" className="flex-1 overflow-hidden m-0 p-0 bg-slate-200/50 data-[state=active]:flex data-[state=active]:flex-col"><ScrollArea className="flex-1"><div className="p-10 flex flex-col items-center pb-20"><div id="contract-graphical-view" className="w-full max-w-[210mm] bg-white shadow-2xl p-[10mm] min-h-[297mm] text-slate-800 flex flex-col font-serif relative box-border"><div className="flex justify-between items-start border-b-2 border-primary pb-8 mb-10"><div className="space-y-2">{currentLogo && <img src={currentLogo} alt="Logo" width="160" className="mb-4 object-contain" />}<h2 className="text-2xl font-black text-primary uppercase leading-tight">{companySettings.name}</h2></div><div className="text-right space-y-1"><h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900">Contratto Servizi</h1><p className="text-sm font-black text-primary">Protocollo: {selectedViewContract?.id}</p></div></div><div className="space-y-6 mb-12"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Oggetto della Commissione</h3><Table><TableHeader className="bg-slate-50"><TableRow><TableHead className="font-black text-[9px] uppercase">Descrizione</TableHead><TableHead className="font-black text-[9px] uppercase text-center">Quantità</TableHead><TableHead className="font-black text-[9px] uppercase text-right">Prezzo</TableHead></TableRow></TableHeader><TableBody>{selectedViewContract?.items?.map((item, idx) => (<TableRow key={idx}><TableCell className="py-4 font-black text-[11px] uppercase">{item.name}</TableCell><TableCell className="text-center font-bold text-xs">{item.qty}</TableCell><TableCell className="text-right font-medium text-xs">€{item.price.toLocaleString('it-IT')}</TableCell></TableRow>))}</TableBody></Table></div></div></div></ScrollArea></TabsContent>
              </Tabs>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="outline" onClick={() => setViewingContractId(null)} className="font-black rounded-2xl px-10 h-12">Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Preview Verbale */}
        <Dialog open={!!viewingReport} onOpenChange={(open) => !open && setViewingReport(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50"><div className="flex items-center justify-between"><div className="flex items-center gap-4"><div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><ClipboardCheck className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black tracking-tight">{viewingReport?.id}</DialogTitle></div></div><div className="flex items-center gap-2"><Button variant="outline" size="sm" className="gap-2 font-black text-[10px] uppercase rounded-xl h-10 px-5 shadow-sm bg-white" onClick={() => viewingReport && downloadPdf('inspection-report-pdf', `Verbale_${viewingReport.id}.pdf`)} disabled={isExporting}>{isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} PDF</Button><Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={handlePrintReport}><Printer className="h-4 w-4" /> Stampa</Button></div></div></DialogHeader>
            <ScrollArea className="flex-1 bg-slate-100/50"><div className="p-10 flex flex-col items-center pb-20"><div id="inspection-report-pdf" className="w-full max-w-[210mm] bg-white shadow-xl p-[10mm] min-h-[297mm] border border-slate-200 relative rounded-lg text-slate-800 box-border font-serif"><div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12"><div className="space-y-2">{currentLogo && <img src={currentLogo} alt="Logo" width="140" className="mb-4 object-contain" />}<h2 className="text-2xl font-black text-primary uppercase leading-tight">{companySettings.name}</h2></div><div className="text-right space-y-1"><h1 className="text-4xl font-black tracking-tighter uppercase text-slate-900">Verbale Ispezione</h1><p className="text-sm font-black text-primary">ID: {viewingReport?.id}</p></div></div><div className="space-y-4 mb-12"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Relazione Tecnica</h3><div className="text-sm font-medium leading-relaxed text-slate-600 whitespace-pre-wrap p-6 bg-slate-50 rounded-2xl border border-slate-100 italic">{viewingReport?.content}</div></div></div></div></ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="outline" className="font-black text-xs uppercase tracking-widest rounded-2xl h-12 px-10" onClick={() => setViewingReport(null)}>Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Dettaglio Scadenza */}
        <Dialog open={!!scheduleItemDetail} onOpenChange={(open) => !open && setScheduleItemDetail(null)}>
          <DialogContent className="sm:max-w-[750px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg">
                  <Clock className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black uppercase tracking-tight">Dettaglio Scadenza</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-primary mt-1">Sola Lettura</p>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="max-h-[75vh]">
              <div className="p-8 space-y-8 bg-white">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 border-b pb-2 tracking-widest">Informazioni Operative</h4>
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <Label className="text-[9px] uppercase font-black text-muted-foreground">Prestazione</Label>
                        <p className="font-bold text-slate-800 uppercase text-sm leading-tight">{scheduleItemDetail?.serviceName}</p>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[9px] uppercase font-black text-muted-foreground">Data Prevista</Label>
                        <p className="font-black text-primary text-sm">{scheduleItemDetail?.plannedDeadline ? format(parseISO(scheduleItemDetail.plannedDeadline), 'dd-MM-yyyy') : '—'}</p>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[9px] uppercase font-black text-muted-foreground">Stato Corrente</Label>
                        <Badge variant="outline" className="uppercase text-[9px] font-black bg-slate-50 text-slate-600 border-slate-200">{scheduleItemDetail?.status?.replace('_', ' ')}</Badge>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[9px] uppercase font-black text-muted-foreground">Valore</Label>
                        <p className="font-black text-slate-800 text-sm">€{scheduleItemDetail?.price?.toLocaleString('it-IT')}</p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-6">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 border-b pb-2 tracking-widest">Dati Tecnici</h4>
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <Label className="text-[9px] uppercase font-black text-muted-foreground">Punto di Prelievo / Area</Label>
                        <p className="text-xs font-bold text-slate-600 uppercase">{scheduleItemDetail?.suggestedPoint || 'Non specificato'}</p>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[9px] uppercase font-black text-muted-foreground">Note d'Assegnazione</Label>
                        <p className="text-xs font-medium text-slate-500 italic whitespace-pre-wrap">"{scheduleItemDetail?.assignmentNotes || 'Nessuna nota aggiuntiva'}"</p>
                      </div>
                    </div>
                  </div>
                </div>

                {scheduleItemDetail?.traineeDetails && (
                  <div className="space-y-4 pt-4 border-t border-dashed">
                    <h4 className="text-[10px] font-black uppercase text-primary flex items-center gap-2 tracking-widest">
                      <Users className="h-3 w-3" /> Dati Anagrafici Corsista
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-6 rounded-[2rem] border border-slate-100 shadow-inner">
                      <div className="space-y-1">
                        <Label className="text-[9px] uppercase text-muted-foreground font-black tracking-widest">Nominativo</Label>
                        <p className="text-sm font-black uppercase text-slate-800">{scheduleItemDetail.traineeDetails.name}</p>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[9px] uppercase text-muted-foreground font-black tracking-widest">Mansione</Label>
                        <p className="text-xs font-bold uppercase text-slate-600">{scheduleItemDetail.traineeDetails.jobRole || 'N/D'}</p>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[9px] uppercase text-muted-foreground font-black tracking-widest">Luogo e Data Nascita</Label>
                        <p className="text-xs font-medium uppercase text-slate-600">
                          {scheduleItemDetail.traineeDetails.birthPlace || 'N/D'} • {scheduleItemDetail.traineeDetails.birthDate ? format(parseISO(scheduleItemDetail.traineeDetails.birthDate), 'dd-MM-yyyy') : 'N/D'}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[9px] uppercase text-muted-foreground font-black tracking-widest">Contatti</Label>
                        <div className="flex flex-col gap-1 mt-1">
                          {scheduleItemDetail.traineeDetails.email && (
                            <span className="text-[10px] font-medium flex items-center gap-1.5 text-primary lowercase">
                              <Mail className="h-3 w-3" /> {scheduleItemDetail.traineeDetails.email}
                            </span>
                          )}
                          {scheduleItemDetail.traineeDetails.phone && (
                            <span className="text-[10px] font-medium flex items-center gap-1.5 text-slate-600">
                              <Phone className="h-3 w-3" /> {scheduleItemDetail.traineeDetails.phone}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0">
              <Button variant="outline" onClick={() => setScheduleItemDetail(null)} className="font-black rounded-xl h-12 px-10 uppercase text-xs tracking-widest">Chiudi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Hidden Inputs for Wizard File Management */}
        <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*,.pdf" onChange={handleTraineeAiScan} />
        <input type="file" className="hidden" ref={traineeExcelInputRef} accept=".xlsx,.xls" onChange={(e) => targetTraineeItemIdx !== null && handleTraineeExcelImport(e, targetTraineeItemIdx)} />
      </div>
    </DashboardLayout>
  );
}

function safeFormatDate(dateStr: string) {
  if (!dateStr || !isValid(parseISO(dateStr))) return "—";
  try {
    return format(parseISO(dateStr), "dd-MM-yyyy");
  } catch (e) {
    return "—";
  }
}
