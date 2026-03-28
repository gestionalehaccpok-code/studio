
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHeader, TableRow, TableHead } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useUser } from "@/firebase";
import { useMemo, useState, useEffect, useRef } from "react";
import { format, isWithinInterval, parseISO, addMonths, startOfDay, endOfDay, startOfMonth, endOfMonth, isValid } from "date-fns";
import { 
  Building2, 
  Search, 
  X, 
  PlusCircle, 
  ChevronRight, 
  ChevronLeft,
  Check, 
  Briefcase, 
  Loader2, 
  ArrowRight,
  FlaskConical,
  Droplets,
  Pizza,
  Plus,
  Trash2,
  CalendarRange,
  Users,
  UserPlus,
  Mail,
  Phone,
  Beaker,
  Settings2,
  AlertTriangle,
  FileEdit,
  Edit2,
  Euro,
  RefreshCw,
  Link2,
  Info,
  Tag,
  Layers,
  ChevronDown,
  ChevronUp,
  ChevronsLeft,
  ChevronsRight,
  MapPin,
  Globe,
  ListFilter,
  CalendarDays,
  FileDown,
  Scan,
  FileSpreadsheet,
  Import,
  MessageSquare,
  Clock
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Contract, ContractLineItem, Service, TraineeInfo } from "@/lib/types";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import * as XLSX from 'xlsx';
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";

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

interface PlannedItem {
  id: string;
  name: string;
  serviceId: string;
  type: 'service' | 'sampling';
  category?: string;
  subcategory?: string;
  analysisId?: string;
  duration: number;
  startDate: string;
  repetitions: number;
  price: number;
  trainees?: TraineeInfo[];
  description?: string;
  suggestedPoint?: string;
  reconciled?: boolean;
}

export default function ScadenzarioPage() {
  const { jobs, addJob, updateJob } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { addNotification } = useNotifications();
  const { services: catalogServices, categories, inspectionSettings } = useServices();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  
  const [isMounted, setIsMounted] = useState(false);

  // Filter States
  const [searchClient, setSearchClient] = useState("");
  const [serviceIdFilter, setServiceIdFilter] = useState("all");
  const [searchTrainee, setSearchTrainee] = useState("");
  const [searchCity, setSearchCity] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [regionFilter, setRegionFilter] = useState("all");
  const [provinceFilter, setProvinceFilter] = useState("all");
  const [consultantFilter, setConsultantFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [subcategoryFilter, setSubcategoryFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  
  const [typeFilter, setTypeFilter] = useState("all");
  const [samplingTypeFilter, setSamplingTypeFilter] = useState("all");

  // Pagination States
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Wizard State
  const [isNewDeadlineOpen, setIsNewDeadlineOpen] = useState(false);
  const [wizardStep, setStep] = useState(1);
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [clientSearch, setClientSearch] = useState("");
  
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [isSamplingModalOpen, setIsSamplingModalOpen] = useState(false);

  // Trainee Import Modal
  const [isImportTraineeModalOpen, setIsImportTraineeModalOpen] = useState(false);
  const [selectedImportTraineeIds, setSelectedImportTraineeIds] = useState<string[]>([]);

  // Selection State
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedWizardSubcategory, setSelectedWizardSubcategory] = useState<string>("all");
  const [plannedItems, setPlannedItems] = useState<PlannedItem[]>([]);
  const [itemsToReconcile, setItemsToReconcile] = useState<any[]>([]);
  const [serviceSearch, setServiceSearch] = useState("");

  // Sampling Choice State
  const [samplingType, setSamplingType] = useState<'tamponi' | 'acqua' | 'alimenti'>('tamponi');
  const [samplingAnalysisId, setSamplingAnalysisId] = useState<string>("");

  // Management Modal State
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [selectedManageItem, setSelectedManageItem] = useState<any>(null);
  const [newStatus, setNewStatus] = useState<string>("");
  const [nonRenewalReason, setNonRenewalReason] = useState<string>("");
  
  // Advanced Editing States
  const [editDeadline, setEditDeadline] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editDuration, setEditDuration] = useState("12");
  const [editNotes, setEditNotes] = useState("");
  const [editSuggestedPoint, setEditSuggestedPoint] = useState("");
  const [syncFuture, setSyncFuture] = useState(true);

  // Rectification Modal State
  const [isRectifyModalOpen, setIsRectifyModalOpen] = useState(false);
  const [rectifyReason, setRectifyReason] = useState("");
  const [targetRectifyItem, setTargetRectifyItem] = useState<any>(null);
  const [isSendingRectify, setIsSendingRectify] = useState(false);

  const [traineeForm, setTraineeForm] = useState<TraineeInfo>({
    name: "",
    birthPlace: "",
    birthDate: "",
    jobRole: "",
    email: "",
    phone: ""
  });

  const [editingTraineeId, setEditingTraineeId] = useState<{ itemId: string, traineeId: string } | null>(null);
  const [isScanningTrainees, setIsScanningTrainees] = useState(false);
  const traineeFileInputRef = useRef<HTMLInputElement>(null);
  const traineeExcelInputRef = useRef<HTMLInputElement>(null);
  const [targetTraineeItemId, setTargetTraineeItemId] = useState<string | null>(null);

  useEffect(() => {
    setIsMounted(true);
    const now = new Date();
    setDateFrom(format(startOfMonth(now), 'yyyy-MM-dd'));
    setDateTo(format(endOfMonth(now), 'yyyy-MM-dd'));
  }, []);

  const safeFormatDate = (dateStr: string) => {
    if (!dateStr || !isValid(parseISO(dateStr))) return "—";
    try {
      return format(parseISO(dateStr), "dd-MM-yyyy");
    } catch (e) {
      return "—";
    }
  };

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio', [currentUserProfile]);
  const isConsultantOrCapo = useMemo(() => currentUserProfile?.role === 'consulente' || currentUserProfile?.role === 'capo area', [currentUserProfile]);

  const accessibleClients = useMemo(() => {
    if (!currentUserProfile) return [];
    const role = currentUserProfile.role;
    const myId = currentUserProfile.id;
    const managedIds = currentUserProfile.managedConsultantIds || [];

    if (role === 'superadmin' || role === 'ufficio') return clients;
    if (role === 'capo area') {
      const myTeamIds = [myId, ...managedIds];
      return clients.filter(c => (c.assignedUserIds || []).some(id => myTeamIds.includes(id)));
    }
    return clients.filter(c => (c.assignedUserIds || []).includes(myId));
  }, [clients, currentUserProfile]);

  const allPendingItems = useMemo(() => {
    if (!currentUserProfile || !isMounted) return [];
    const items: any[] = [];
    
    const accessibleClientIds = new Set(accessibleClients.map(c => c.id));
    const scheduledJobs = jobs.filter(job => job.status === 'scheduled' && accessibleClientIds.has(job.clientId));

    scheduledJobs.forEach(job => {
      const client = clients.find(c => c.id === job.clientId);
      if (!client) return;

      const consultantId = client.assignedUserIds?.find(id => {
        const u = users.find(x => x.id === id);
        return u && (u.role === 'consulente' || u.role === 'capo area');
      });
      const consultant = users.find(u => u.id === consultantId);

      if (job.items) {
        job.items.forEach((item, index) => {
          if (!item.plannedDeadline) return;
          
          const service = catalogServices.find(s => s.id === item.serviceId);
          const trainee = item.trainees && item.trainees.length > 0 ? item.trainees[0] : null;

          items.push({
            uniqueId: `${job.id}-${index}`,
            jobId: job.id, 
            itemIndex: index,
            clientId: job.clientId,
            clientName: client?.name || "N/D",
            clientProvince: client?.province || "",
            clientCity: client?.city || "",
            consultantId: consultantId,
            consultantName: consultant?.name || "Non assegnato",
            serviceName: item.name, 
            serviceId: item.serviceId,
            category: service?.category || "Altro",
            subcategory: service?.subcategory || "Altra",
            deadline: item.plannedDeadline, 
            status: item.status || 'pending',
            createdBy: job.createdBy,
            price: item.price || 0,
            traineeName: trainee?.name || null,
            traineeDetails: trainee,
            assignmentNotes: item.assignmentNotes || "",
            suggestedPoint: item.suggestedPoint || "",
            originalItem: item
          });
        });
      }
    });
    return items;
  }, [jobs, clients, currentUserProfile, isMounted, users, catalogServices, accessibleClients]);

  const previousTraineesOfClient = useMemo(() => {
    if (!selectedClientId) return [];
    const trainees: TraineeInfo[] = [];
    const seenNames = new Set<string>();

    plannedItems.forEach(item => {
      item.trainees?.forEach(t => {
        if (t.name && !seenNames.has(t.name.toLowerCase())) {
          trainees.push({ ...t, id: t.id || `curr-${Math.random()}` });
          seenNames.add(t.name.toLowerCase());
        }
      });
    });

    const clientJobs = jobs.filter(j => j.clientId === selectedClientId && (j.status === 'scheduled' || j.status === 'active'));
    clientJobs.forEach(j => {
      j.items?.forEach(item => {
        item.trainees?.forEach(t => {
          if (t.name && !seenNames.has(t.name.toLowerCase())) {
            trainees.push({ ...t, id: t.id || `hist-${Math.random()}` });
            seenNames.add(t.name.toLowerCase());
          }
        });
      });
    });

    return trainees;
  }, [jobs, selectedClientId, plannedItems]);

  const availableServicesForFilter = useMemo(() => {
    let filtered = catalogServices;
    if (categoryFilter !== 'all') {
      filtered = filtered.filter(s => s.category === categoryFilter);
    }
    if (subcategoryFilter !== 'all') {
      filtered = filtered.filter(s => s.subcategory === subcategoryFilter);
    }
    return filtered.sort((a, b) => a.name.localeCompare(b.name));
  }, [catalogServices, categoryFilter, subcategoryFilter]);

  useEffect(() => {
    if (serviceIdFilter !== 'all') {
      const isAvailable = availableServicesForFilter.some(s => s.id === serviceIdFilter);
      if (!isAvailable) {
        setServiceIdFilter('all');
      }
    }
  }, [availableServicesForFilter, serviceIdFilter]);

  const filteredItems = useMemo(() => {
    return allPendingItems.filter(item => {
      const matchesClient = item.clientName.toLowerCase().includes(searchClient.toLowerCase());
      const matchesService = serviceIdFilter === "all" || item.serviceId === serviceIdFilter;
      const matchesTrainee = !searchTrainee || (item.traineeName || "").toLowerCase().includes(searchTrainee.toLowerCase());
      const matchesCity = !searchCity || item.clientCity.toLowerCase().includes(searchCity.toLowerCase());
      const matchesStatus = statusFilter === "all" || item.status === statusFilter;
      const matchesConsultant = consultantFilter === "all" || item.consultantId === consultantFilter;
      const matchesRegion = regionFilter === "all" || (PROVINCE_TO_REGION[item.clientProvince?.toUpperCase() || ""] || "") === regionFilter;
      const matchesProvince = provinceFilter === "all" || item.clientProvince?.toUpperCase() === provinceFilter;
      const matchesCategory = categoryFilter === "all" || item.category === categoryFilter;
      const matchesSubcategory = subcategoryFilter === "all" || item.subcategory === subcategoryFilter;

      const isSampling = ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(item.serviceId);
      const matchesType = typeFilter === "all" || (typeFilter === "service" && !isSampling) || (typeFilter === "sampling" && isSampling);
      const matchesSamplingType = samplingTypeFilter === "all" || item.serviceId === samplingTypeFilter;

      let matchesDate = true;
      try {
        const itemDate = parseISO(item.deadline);
        const start = startOfDay(parseISO(dateFrom || "1970-01-01"));
        const end = endOfDay(parseISO(dateTo || "2100-01-01"));
        matchesDate = isWithinInterval(itemDate, { start, end });
      } catch (e) { matchesDate = true; }
      
      return matchesClient && matchesService && matchesTrainee && matchesCity && matchesStatus && matchesConsultant && matchesRegion && matchesProvince && matchesDate && matchesCategory && matchesSubcategory && matchesType && matchesSamplingType;
    }).sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [allPendingItems, searchClient, serviceIdFilter, searchTrainee, searchCity, statusFilter, consultantFilter, regionFilter, provinceFilter, dateFrom, dateTo, categoryFilter, subcategoryFilter, typeFilter, samplingTypeFilter]);

  const paginatedItems = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredItems.slice(startIndex, startIndex + pageSize);
  }, [filteredItems, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredItems.length / pageSize);

  const uniqueProvinces = useMemo(() => {
    return Array.from(new Set(allPendingItems.map(i => i.clientProvince?.toUpperCase()).filter(Boolean))).sort();
  }, [allPendingItems]);

  const availableSubcategories = useMemo(() => {
    if (categoryFilter === 'all') return [];
    const cat = categories.find(c => c.name === categoryFilter);
    return cat?.subcategories || [];
  }, [categoryFilter, categories]);

  const resetWizard = () => {
    setStep(1);
    setSelectedClientId("");
    setClientSearch("");
    setPlannedItems([]);
    setItemsToReconcile([]);
    setSelectedCategory("all");
    setSelectedWizardSubcategory("all");
    setTraineeForm({ name: "", birthPlace: "", birthDate: "", jobRole: "", email: "", phone: "" });
    setEditingTraineeId(null);
    setSamplingType('tamponi');
    setSamplingAnalysisId("");
  };

  const handleSelectClient = (clientId: string) => {
    setSelectedClientId(clientId);
    const clientContracts = jobs.filter(j => j.clientId === clientId && j.status === 'active');
    const contractItems = clientContracts.flatMap(c => c.items || []);
    const scheduledJobs = jobs.filter(j => j.clientId === clientId && j.status === 'scheduled');
    const existingScheduledServiceIds = new Set(scheduledJobs.flatMap(j => (j.items || []).map(item => item.serviceId)));

    const newPlannedItems: PlannedItem[] = [];
    const reconcilable: any[] = [];

    contractItems.forEach(item => {
      const service = catalogServices.find(s => s.id === item.serviceId);
      const duration = service?.duration && service.duration !== 'none' ? parseInt(service.duration) : 12;
      
      if (existingScheduledServiceIds.has(item.serviceId)) {
        const existingMovements = scheduledJobs.flatMap(j => (j.items || []).filter(mi => mi.serviceId === item.serviceId).map(mi => ({ ...mi, jobId: j.id })));
        reconcilable.push({ ...item, category: service?.category || 'Tecnico', subcategory: service?.subcategory || 'Altra', duration, existingMovements });
      } else {
        newPlannedItems.push({ id: `ITEM-IMPORT-${Date.now()}-${Math.random()}`, name: item.name, serviceId: item.serviceId, type: 'service', category: service?.category || 'Tecnico', subcategory: service?.subcategory || 'Altra', duration: duration, startDate: format(new Date(), 'yyyy-MM-dd'), repetitions: 2, price: item.price || 0, trainees: item.trainees || [], description: "" });
      }
    });

    setPlannedItems(newPlannedItems);
    setItemsToReconcile(reconcilable);
    setStep(2);
  };

  const handleAddService = (service: Service) => {
    const duration = service.duration && service.duration !== 'none' ? parseInt(service.duration) : 12;
    const newItem: PlannedItem = { id: `ITEM-${Date.now()}`, name: service.name, serviceId: service.id, type: 'service', category: service.category, subcategory: service.subcategory, duration: duration, startDate: format(new Date(), 'yyyy-MM-dd'), repetitions: 2, price: service.price || 0, trainees: [], description: "" };
    setPlannedItems([...plannedItems, newItem]);
    toast({ title: "Servizio Aggiunto" });
  };

  const handleAddSampling = () => {
    if (!samplingAnalysisId) return;
    const analysisList = inspectionSettings[samplingType] || [];
    const analysis = analysisList.find(a => a.id === samplingAnalysisId);
    if (!analysis) return;

    const labels = { tamponi: 'Campionamento Tampone', acqua: 'Campionamento Acqua', alimenti: 'Campionamento Alimento' };
    const newItem: PlannedItem = { id: `SAMP-${Date.now()}`, name: `${labels[samplingType]}: ${analysis.name}`, serviceId: samplingType.toUpperCase(), analysisId: samplingAnalysisId, type: 'sampling', category: 'Tecnico', subcategory: labels[samplingType], duration: 12, startDate: format(new Date(), 'yyyy-MM-dd'), repetitions: 2, price: 0, trainees: [], description: "", suggestedPoint: "" };
    setPlannedItems([...plannedItems, newItem]);
    setIsSamplingModalOpen(false);
    setSamplingAnalysisId("");
  };

  const handleUpdatePlannedItem = (id: string, updates: Partial<PlannedItem>) => {
    setPlannedItems(plannedItems.map(item => item.id === id ? { ...item, ...updates } : item));
  };

  const handleRemovePlannedItem = (id: string) => {
    setPlannedItems(plannedItems.filter(item => item.id !== id));
  };

  const handleAddOrUpdateTrainee = (itemId: string) => {
    if (!traineeForm.name) return;
    const item = plannedItems.find(i => i.id === itemId);
    if (!item) return;

    let updatedTrainees = [...(item.trainees || [])];
    if (editingTraineeId && editingTraineeId.itemId === itemId) {
      updatedTrainees = updatedTrainees.map(t => t.id === editingTraineeId.traineeId ? { ...traineeForm, id: t.id } : t);
      setEditingTraineeId(null);
      toast({ title: "Corsista Aggiornato" });
    } else {
      updatedTrainees.push({ ...traineeForm, id: `TRN-${Date.now()}` });
      toast({ title: "Corsista Aggiunto" });
    }

    handleUpdatePlannedItem(itemId, { trainees: updatedTrainees });
    setTraineeForm({ name: "", birthPlace: "", birthDate: "", jobRole: "", email: "", phone: "" });
  };

  const startEditTrainee = (itemId: string, trainee: TraineeInfo) => {
    setTraineeForm({ ...trainee });
    setEditingTraineeId({ itemId, traineeId: trainee.id! });
  };

  const handleRemoveTrainee = (itemId: string, traineeId: string) => {
    const item = plannedItems.find(i => i.id === itemId);
    if (!item) return;
    handleUpdatePlannedItem(itemId, { trainees: item.trainees?.filter(t => t.id !== traineeId) });
    if (editingTraineeId?.traineeId === traineeId) setEditingTraineeId(null);
  };

  const handleTraineeAiScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !targetTraineeItemId) return;
    setIsScanningTrainees(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      try {
        const result = await extractTraineeData({ imageDataUri: base64 });
        if (result.trainees && result.trainees.length > 0) {
          const extracted = result.trainees[0];
          setTraineeForm({ ...traineeForm, name: extracted.name || "", birthPlace: extracted.birthPlace || "", birthDate: extracted.birthDate || "", email: extracted.email || traineeForm.email, phone: extracted.phone || traineeForm.phone });
          toast({ title: "Dati Estratti con AI", description: "Verifica i campi compilati e clicca su 'Aggiungi Corsista' per confermare." });
        } else {
          toast({ title: "Nessun dato trovato", variant: "destructive" });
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

  const handleTraineeExcelImport = (e: React.ChangeEvent<HTMLInputElement>, itemId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: 'binary', cellDates: true });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json(ws);
      const importedTrainees = data.map((row: any) => {
        const findKey = (search: string) => Object.keys(row).find(k => k.toLowerCase().replace(/\s/g, '') === search.toLowerCase().replace(/\s/g, ''));
        const getName = () => row[findKey('nominativo')] || row[findKey('nome')] || "";
        const getJob = () => row[findKey('mansione')] || "";
        const getBirthPlace = () => row[findKey('luogodinascita')] || row[findKey('luogo')] || "";
        const getBirthDate = () => { const val = row[findKey('datadinascita')] || row[findKey('data')] || ""; return val instanceof Date ? format(val, 'yyyy-MM-dd') : val; };
        return { id: `TRN-XLS-${Date.now()}-${Math.random()}`, name: String(getName()), jobRole: String(getJob()), birthPlace: String(getBirthPlace()), birthDate: String(getBirthDate()), email: String(row[findKey('email')] || ""), phone: String(row[findKey('telefono')] || row[findKey('cellulare')] || ""), isFree: false };
      }).filter(t => t.name);
      if (importedTrainees.length > 0) {
        const item = plannedItems.find(i => i.id === itemId);
        if (item) handleUpdatePlannedItem(itemId, { trainees: [...(item.trainees || []), ...importedTrainees] });
        toast({ title: "Importazione Completata", description: `Caricati ${importedTrainees.length} corsisti.` });
      }
    };
    reader.readAsBinaryString(file);
    if (traineeExcelInputRef.current) traineeExcelInputRef.current.value = "";
  };

  const handleImportSelectedTrainees = () => {
    if (!targetTraineeItemId || selectedImportTraineeIds.length === 0) return;
    const item = plannedItems.find(i => i.id === targetTraineeItemId);
    if (!item) return;
    const toAdd = previousTraineesOfClient.filter(t => selectedImportTraineeIds.includes(t.id!)).map(t => ({ ...t, id: `TRN-IMP-${Date.now()}-${Math.random()}`, isFree: false }));
    handleUpdatePlannedItem(targetTraineeItemId, { trainees: [...(item.trainees || []), ...toAdd] });
    setIsImportTraineeModalOpen(false);
    setSelectedImportTraineeIds([]);
    toast({ title: "Corsisti Importati" });
  };

  const handleFinalizeSchedule = () => {
    if (!selectedClientId || !currentUserProfile) return;
    const allMovements: ContractLineItem[] = [];
    plannedItems.forEach(item => {
      let currentDeadline = parseISO(item.startDate);
      for (let i = 0; i < item.repetitions; i++) {
        const baseItem: any = { serviceId: item.serviceId, name: item.name, qty: 1, price: item.price, taxRate: 22, status: 'pending', plannedDeadline: format(currentDeadline, 'yyyy-MM-dd'), suggestedPoint: item.suggestedPoint || "" };
        if (item.trainees && item.trainees.length > 0) {
          item.trainees.forEach(trainee => { allMovements.push({ ...baseItem, trainees: [trainee] }); });
        } else {
          allMovements.push({ ...baseItem, trainees: [] });
        }
        currentDeadline = addMonths(currentDeadline, item.duration);
      }
    });
    if (allMovements.length > 0) {
      addJob({ id: `SCD-${Date.now()}`, clientId: selectedClientId, title: `Pianificazione Ricorrente`, status: 'scheduled', type: 'manutenzione', startDate: format(new Date(), 'yyyy-MM-dd'), value: 0, clauses: [], createdBy: currentUserProfile.id, items: allMovements } as Contract);
      toast({ title: "Scadenze Salvate" });
    }
    setIsNewDeadlineOpen(false);
    resetWizard();
  };

  const openManageModal = (item: any) => {
    setSelectedManageItem(item);
    setNewStatus(item.status);
    setEditDeadline(item.deadline);
    setEditPrice(item.price.toString());
    const service = catalogServices.find(s => s.id === item.serviceId);
    setEditDuration(service?.duration && service.duration !== 'none' ? service.duration : "12");
    setEditNotes(item.assignmentNotes || "");
    setEditSuggestedPoint(item.suggestedPoint || "");
    setSyncFuture(true);
    setIsManageModalOpen(true);
  };

  const handleSaveManagement = () => {
    if (!selectedManageItem || !currentUserProfile) return;
    const job = jobs.find(j => j.id === selectedManageItem.jobId);
    if (!job || !job.items) return;

    let nextItems = JSON.parse(JSON.stringify(job.items));
    const itemIdx = selectedManageItem.itemIndex;
    const currentItem = nextItems[itemIdx];
    
    if (newStatus === 'not_renewed') {
      if (!nonRenewalReason.trim()) return;
      currentItem.status = 'not_renewed';
      currentItem.nonRenewalReason = nonRenewalReason.trim();
    } else {
      currentItem.status = newStatus as any;
    }

    // Salvataggio note e punto di prelievo (abilitato per tutti, non solo admin)
    currentItem.assignmentNotes = editNotes;
    currentItem.suggestedPoint = editSuggestedPoint;

    // LOGICA DI AUTO-RINNOVO: Se viene completato, genera la prossima scadenza basata sulla frequenza
    if (newStatus === 'completed' && selectedManageItem.status !== 'completed') {
      const duration = parseInt(editDuration) || 12;
      const nextDate = addMonths(parseISO(currentItem.plannedDeadline!), duration);
      const traineeId = currentItem.trainees?.[0]?.id;

      // Controllo se esiste già una scadenza pendente identica per non creare duplicati
      const hasExistingPending = jobs
        .filter(j => j.clientId === selectedManageItem.clientId && j.status === 'scheduled')
        .some(j => {
          const itemsToSearch = j.id === job.id ? nextItems : (j.items || []);
          return itemsToSearch.some(it => 
            it.status === 'pending' && 
            it.serviceId === currentItem.serviceId &&
            ((!traineeId && (!it.trainees || it.trainees.length === 0)) || 
             (traineeId && it.trainees?.[0]?.id === traineeId))
          );
        });

      if (!hasExistingPending) {
        const replicatedItem: ContractLineItem = {
          ...currentItem,
          status: 'pending',
          plannedDeadline: format(nextDate, 'yyyy-MM-dd'),
          completionNotes: null as any,
          completionAttachments: null as any,
          suspensionInfo: null as any,
          assignmentNotes: editNotes
        };
        nextItems.push(replicatedItem);
      }
    }

    if (isAdminOrOffice) {
      currentItem.plannedDeadline = editDeadline;
      currentItem.price = parseFloat(editPrice) || 0;

      if (syncFuture && job.status === 'scheduled') {
        const duration = parseInt(editDuration) || 12;
        const newBaseDate = parseISO(editDeadline);
        const traineeId = currentItem.trainees?.[0]?.id; 
        let occurrenceCount = 1;
        for (let i = 0; i < nextItems.length; i++) {
          if (i <= itemIdx) continue;
          const isSameService = nextItems[i].serviceId === currentItem.serviceId;
          const isSameTrainee = !traineeId || nextItems[i].trainees?.[0]?.id === traineeId;
          if (isSameService && isSameTrainee && nextItems[i].status === 'pending') {
            nextItems[i] = { ...nextItems[i], plannedDeadline: format(addMonths(newBaseDate, duration * occurrenceCount), 'yyyy-MM-dd'), suggestedPoint: editSuggestedPoint };
            occurrenceCount++;
          }
        }
      }
    }
    
    updateJob(job.id, { items: nextItems });
    setIsManageModalOpen(false);
    toast({ title: "Scadenza Aggiornata" });
  };

  const handleDeleteScheduleItem = (item: any) => {
    const job = jobs.find(j => j.id === item.jobId);
    if (!job || !job.items) return;
    updateJob(job.id, { items: job.items.filter((_, idx) => idx !== item.itemIndex) });
    toast({ title: "Scadenza Rimossa" });
  };

  const handleSendRectification = () => {
    if (!targetRectifyItem || !rectifyReason.trim() || !currentUserProfile) return;
    setIsSendingRectify(true);
    const isFormazione = targetRectifyItem.category?.toLowerCase().includes('formazione') || !!targetRectifyItem.traineeName;
    const descriptiveMessage = `${isFormazione ? 'RICHIESTA RETTIFICA FORMAZIONE' : 'RICHIESTA RETTIFICA SERVIZIO'}\nServizio: ${targetRectifyItem.serviceName}\nData prevista: ${safeFormatDate(targetRectifyItem.deadline)}\n\nMotivazione: ${rectifyReason.trim()}`;
    try {
      addNotification({ title: isFormazione ? "Rettifica Formazione" : "Rettifica Servizio", message: descriptiveMessage, type: 'rectification', metadata: { contractId: targetRectifyItem.jobId, clientId: targetRectifyItem.clientId, clientName: targetRectifyItem.clientName, serviceName: targetRectifyItem.serviceName, deadline: targetRectifyItem.deadline, reason: rectifyReason.trim(), authorId: currentUserProfile.id, consultantId: currentUserProfile.id } });
      toast({ title: "Richiesta Rettifica Inviata" });
      setIsRectifyModalOpen(false);
      setRectifyReason("");
    } finally { setIsSendingRectify(false); }
  };

  const handleExportExcel = () => {
    if (filteredItems.length === 0) return;
    const dataToExport = filteredItems.map(item => ({ 'Data Scadenza': safeFormatDate(item.deadline), 'Stato': item.status.replace('_', ' ').toUpperCase(), 'Cliente': item.clientName, 'Città': item.clientCity, 'Provincia': item.clientProvince, 'Regione': PROVINCE_TO_REGION[item.clientProvince?.toUpperCase() || ""] || "", 'Categoria': item.category, 'Servizio': item.serviceName, 'Corsista': item.traineeName || 'N/D', 'Punto Prelievo': item.suggestedPoint || 'N/D', 'Consulente': item.consultantName, 'Importo (€)': item.price }));
    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Scadenze");
    XLSX.writeFile(workbook, `Scadenzario_${format(new Date(), 'dd-MM-yyyy')}.xlsx`);
    toast({ title: "Excel Generato" });
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tighter mb-2">Scadenzario Centrale</h1><p className="text-muted-foreground font-medium text-sm">Monitoraggio delle scadenze operative e dei cicli di campionamento.</p></div>
          <div className="flex gap-2">
            <Button variant="outline" className="rounded-xl h-11 px-6 gap-2 border-primary text-primary hover:bg-primary/5" onClick={handleExportExcel}><FileDown className="h-5 w-5" /> Esporta Excel</Button>
            {isAdminOrOffice && (<Button className="rounded-xl shadow-lg h-11 px-6 gap-2" onClick={() => setIsNewDeadlineOpen(true)}><PlusCircle className="h-5 w-5" /> Nuova Pianificazione</Button>)}
          </div>
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 items-end">
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black flex items-center gap-1.5"><Building2 className="h-3 w-3" /> Cliente</Label><Input placeholder="Cerca..." value={searchClient} onChange={e=>setSearchClient(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs" /></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black flex items-center gap-1.5"><Users className="h-3 w-3" /> Corsista</Label><Input placeholder="Nome corsista..." value={searchTrainee} onChange={e=>setSearchTrainee(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs" /></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black flex items-center gap-1.5"><Layers className="h-3 w-3" /> Macro Tipologia</Label>
              <Select value={typeFilter} onValueChange={setTypeFilter}><SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutte" /></SelectTrigger><SelectContent><SelectItem value="all">Tutte le prestazioni</SelectItem><SelectItem value="service">Servizi Standard / Formazione</SelectItem><SelectItem value="sampling">Campionamenti Tecnici</SelectItem></SelectContent></Select>
            </div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black flex items-center gap-1.5"><FlaskConical className="h-3 w-3" /> Tipo Campionamento</Label>
              <Select value={samplingTypeFilter} onValueChange={setSamplingTypeFilter}><SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutti" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti i campionamenti</SelectItem><SelectItem value="TAMPONI">Tamponi Ambientali</SelectItem><SelectItem value="ACQUA">Acqua Potabile/Tecnica</SelectItem><SelectItem value="ALIMENTI">Matrici Alimentari</SelectItem></SelectContent></Select>
            </div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black flex items-center gap-1.5"><Tag className="h-3 w-3" /> Stato</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}><SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutti" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti gli stati</SelectItem><SelectItem value="pending">In Attesa</SelectItem><SelectItem value="in_progress">In Lavorazione</SelectItem><SelectItem value="completed">Eseguito</SelectItem><SelectItem value="not_renewed">Non Rinnovato</SelectItem></SelectContent></Select>
            </div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Dal</Label><Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none text-xs" /></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Al</Label><Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none text-xs" /></div>
            <Button variant="ghost" onClick={() => { setSearchClient(""); setServiceIdFilter("all"); setSearchCity(""); setSearchTrainee(""); setStatusFilter("all"); setCategoryFilter("all"); setSubcategoryFilter("all"); setConsultantFilter("all"); setRegionFilter("all"); setProvinceFilter("all"); setTypeFilter("all"); setSamplingTypeFilter("all"); }} className="h-10 uppercase font-black text-[10px] gap-2"><X className="h-3 w-3" /> Reset</Button>
          </div>
        </Card>

        <Card className="shadow-sm border-none bg-white overflow-hidden">
          <CardContent className="p-0">
            <Table>
              <TableHeader><TableRow className="bg-slate-50/50 h-12"><TableHead className="font-bold uppercase text-[10px] pl-6">Scadenza</TableHead><TableHead className="font-bold uppercase text-[10px]">Stato</TableHead><TableHead className="font-bold uppercase text-[10px]">Cliente</TableHead><TableHead className="font-bold uppercase text-[10px]">Prestazione / Servizio</TableHead><TableHead className="font-bold uppercase text-[10px]">Consulente</TableHead><TableHead className="font-bold uppercase text-[10px]">Costo</TableHead><TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead></TableRow></TableHeader>
              <TableBody>
                {paginatedItems.map((item) => (
                  <TableRow key={item.uniqueId} className="hover:bg-slate-50/50 transition-colors h-16 group">
                    <TableCell className="pl-6"><span className="font-black text-primary text-sm">{safeFormatDate(item.deadline)}</span></TableCell>
                    <TableCell><Badge variant="outline" className={cn("uppercase text-[9px] font-black px-2 py-0.5 border-none shadow-sm ring-1 ring-opacity-20", item.status === 'completed' ? "bg-green-50 text-green-700 ring-green-500" : item.status === 'in_progress' ? "bg-blue-50 text-blue-700 ring-blue-500" : item.status === 'not_renewed' ? "bg-red-50 text-red-700 ring-red-500" : "bg-orange-50 text-orange-700 ring-orange-500")}>{item.status.replace('_', ' ')}</Badge></TableCell>
                    <TableCell><div className="flex flex-col"><span className="font-bold text-slate-700 uppercase text-sm">{item.clientName}</span><span className="text-[10px] font-black text-muted-foreground uppercase">{item.clientCity}</span></div></TableCell>
                    <TableCell><div className="flex flex-col"><span className="text-xs font-bold uppercase text-slate-600">{item.serviceName}</span>{item.suggestedPoint && (<span className="text-[9px] font-black text-blue-600 uppercase mt-0.5 flex items-center gap-1"><MapPin className="h-2.5 w-2.5" /> Punto: {item.suggestedPoint}</span>)}{item.traineeName && (<span className="text-[10px] font-black text-primary uppercase mt-0.5">Corsista: {item.traineeName}</span>)}</div></TableCell>
                    <TableCell><span className="text-[10px] font-black uppercase text-slate-500">{item.consultantName}</span></TableCell>
                    <TableCell><span className="text-xs font-black text-slate-700">€{item.price.toLocaleString('it-IT')}</span></TableCell>
                    <TableCell className="text-right pr-6"><div className="flex justify-end gap-1"><Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => openManageModal(item)} title="Gestisci Scadenza"><Settings2 className="h-4 w-4" /></Button>{isConsultantOrCapo && <Button variant="ghost" size="icon" className="h-8 w-8 text-amber-600" onClick={() => { setTargetRectifyItem(item); setIsRectifyModalOpen(true); }} title="Richiedi Rettifica"><Edit2 className="h-4 w-4" /></Button>}</div></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="p-6 border-t bg-slate-50/30 flex items-center justify-between">
              <div className="text-xs font-bold text-slate-500">Mostrati {paginatedItems.length} di {filteredItems.length} elementi</div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}><ChevronsLeft className="h-4 w-4" /></Button>
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} disabled={currentPage === 1}><ChevronLeft className="h-4 w-4" /></Button>
                <span className="text-xs font-black text-primary mx-2">{currentPage} / {totalPages || 1}</span>
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} disabled={currentPage === totalPages || totalPages === 0}><ChevronRight className="h-4 w-4" /></Button>
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || totalPages === 0}><ChevronsRight className="h-4 w-4" /></Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Modal Gestione Scadenza */}
        <Dialog open={isManageModalOpen} onOpenChange={setIsManageModalOpen}>
          <DialogContent className="sm:max-w-[750px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4"><div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><FileEdit className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">Gestione Scadenza</DialogTitle><p className="text-[10px] font-black uppercase text-primary mt-1">{selectedManageItem?.jobId} • {selectedManageItem?.clientName}</p></div></div>
            </DialogHeader>
            <ScrollArea className="max-h-[70vh]">
              <div className="p-8 space-y-8 bg-white">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 border-b pb-2">Info Base</h4>
                    <div className="space-y-4">
                      <div className="space-y-1"><Label className="text-[10px] font-black uppercase text-slate-400">Prestazione</Label><p className="font-bold text-slate-800 uppercase text-sm">{selectedManageItem?.serviceName}</p></div>
                      {isAdminOrOffice ? (
                        <>
                          <div className="space-y-2"><Label className="text-[10px] uppercase">Data Scadenza</Label><Input type="date" value={editDeadline} onChange={e=>setEditDeadline(e.target.value)} className="h-11 rounded-xl bg-slate-50" /></div>
                          <div className="space-y-2"><Label className="text-[10px] uppercase">Importo (€)</Label><Input type="number" value={editPrice} onChange={e=>setEditPrice(e.target.value)} className="h-11 rounded-xl bg-slate-50" /></div>
                          {selectedManageItem?.serviceId && ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(selectedManageItem.serviceId) && (<div className="space-y-2"><Label className="text-[10px] uppercase text-blue-600">Punto di Prelievo Suggerito</Label><Input value={editSuggestedPoint} onChange={e=>setEditSuggestedPoint(e.target.value)} className="h-11 rounded-xl bg-blue-50/50" /></div>)}
                        </>
                      ) : (
                        <>
                          <div className="space-y-1"><Label className="text-[10px] uppercase">Data Prevista</Label><p className="font-black text-primary text-sm">{safeFormatDate(selectedManageItem?.deadline)}</p></div>
                          {selectedManageItem?.serviceId && ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(selectedManageItem.serviceId) && (<div className="space-y-1"><Label className="text-[10px] uppercase text-blue-600">Punto di Prelievo Suggerito</Label><p className="font-bold text-slate-700 text-sm uppercase">{selectedManageItem?.suggestedPoint || 'N/D'}</p></div>)}
                        </>
                      )}
                    </div>
                  </div>
                  <div className="space-y-6">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 border-b pb-2">Stato e Note</h4>
                    <div className="space-y-4">
                      <div className="space-y-2"><Label className="text-[10px] uppercase">Stato Operativo</Label><Select value={newStatus} onValueChange={setNewStatus} disabled={!isAdminOrOffice}><SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="pending">In Attesa</SelectItem><SelectItem value="in_progress">In Lavorazione</SelectItem><SelectItem value="completed">Eseguito / Completato</SelectItem><SelectItem value="not_renewed" className="text-destructive font-bold">Non Rinnovato</SelectItem></SelectContent></Select></div>
                      <div className="space-y-2"><Label className="text-[10px] uppercase">Note / Istruzioni</Label><Textarea value={editNotes} onChange={e=>setEditNotes(e.target.value)} placeholder="Annotazioni per l'operatore..." className="min-h-[100px] bg-slate-50" /></div>
                    </div>
                  </div>
                </div>
                {isAdminOrOffice && newStatus !== 'not_renewed' && (
                  <div className="p-6 bg-primary/5 rounded-[2rem] border border-primary/10 space-y-4">
                    <div className="flex items-center justify-between"><div className="flex items-center gap-2 text-primary"><RefreshCw className="h-4 w-4" /><Label className="text-[10px] uppercase">Frequenza e Rinnovo Automatico</Label></div><Switch checked={syncFuture} onCheckedChange={setSyncFuture} /></div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in">
                      <div className="space-y-2"><Label className="text-[10px] uppercase">Cadenza Rinnovo (Mesi)</Label><Select value={editDuration} onValueChange={setEditDuration}><SelectTrigger className="h-10 rounded-xl"><SelectValue /></SelectTrigger><SelectContent>{[1,3,6,12,24,36,48,60].map(m => (<SelectItem key={m} value={m.toString()}>{m} Mesi</SelectItem>))}</SelectContent></Select></div>
                      {syncFuture && (<Alert className="bg-white border-primary/20 py-2"><Info className="h-3 w-3 text-primary" /><AlertDescription className="text-[9px] text-slate-600 font-medium">La data delle scadenze future verrà ricalcolata a cascata partendo dalla nuova data impostata ({safeFormatDate(editDeadline)}).</AlertDescription></Alert>)}
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between"><Button variant="ghost" className="font-bold rounded-2xl h-12" onClick={()=>setIsManageModalOpen(false)}>Chiudi</Button><Button onClick={handleSaveManagement} className="font-black px-12 rounded-2xl h-14 bg-primary text-white">Salva Modifiche</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Nuova Pianificazione */}
        <Dialog open={isNewDeadlineOpen} onOpenChange={setIsNewDeadlineOpen}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50"><div className="flex items-center gap-4"><div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><CalendarRange className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">Pianificazione Scadenze</DialogTitle><p className="text-[10px] font-black uppercase text-primary">Configurazione ricorrenze</p></div></div></DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col bg-slate-50/30">
              {wizardStep === 1 && (
                <div className="flex-1 overflow-y-auto p-10 space-y-8"><div className="space-y-4"><Label className="text-[11px] uppercase font-black text-slate-500">1. Seleziona Committente</Label><div className="relative"><Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" /><Input placeholder="Cerca cliente..." className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" value={clientSearch} onChange={e => setClientSearch(e.target.value)} /></div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{accessibleClients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).slice(0, 6).map(c => (<Card key={c.id} className="p-6 border-2 cursor-pointer transition-all hover:border-primary" onClick={() => handleSelectClient(c.id)}><p className="font-black uppercase text-slate-800">{c.name}</p><p className="text-[10px] font-bold text-muted-foreground">{c.address}, {c.city}</p></Card>))}</div>
                </div></div>
              )}
              {wizardStep === 2 && (
                <div className="flex-1 p-10 space-y-8 overflow-y-auto"><div className="flex items-center justify-between gap-4"><Button onClick={() => setIsServiceModalOpen(true)} className="rounded-xl font-bold h-12 w-full"><Plus className="h-4 w-4" /> Servizio Catalogo</Button><Button onClick={() => setIsSamplingModalOpen(true)} variant="outline" className="rounded-xl font-bold h-12 w-full border-primary text-primary"><Beaker className="h-4 w-4" /> Campionamento Tecnico</Button></div>
                  <div className="space-y-4">{plannedItems.map(item => (<Card key={item.id} className="p-5 bg-white flex items-center justify-between"><div className="flex items-center gap-4"><div><p className="font-black text-xs uppercase">{item.name}</p><Badge variant="outline" className="text-[8px] uppercase">{item.category}</Badge></div></div><Button variant="ghost" size="icon" className="text-destructive" onClick={() => handleRemovePlannedItem(item.id)}><Trash2 className="h-4 w-4" /></Button></Card>))}</div>
                </div>
              )}
              {wizardStep === 3 && (
                <div className="flex-1 overflow-y-auto p-10 space-y-6">{plannedItems.map(item => (<Card key={item.id} className="p-8 rounded-3xl bg-white space-y-6 relative overflow-hidden"><div className="absolute top-0 left-0 w-1.5 h-full bg-primary" /><h4 className="font-black uppercase text-slate-800">{item.name}</h4>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6 pt-4 border-t border-dashed">
                    <div className="space-y-2"><Label className="text-[9px] font-black uppercase">Data Inizio</Label><Input type="date" value={item.startDate} onChange={e => handleUpdatePlannedItem(item.id, { startDate: e.target.value })} className="h-11" /></div>
                    <div className="space-y-2"><Label className="text-[9px] font-black uppercase">Frequenza (Mesi)</Label><Select value={item.duration.toString()} onValueChange={v => handleUpdatePlannedItem(item.id, { duration: parseInt(v) })}><SelectTrigger className="h-11"><SelectValue /></SelectTrigger><SelectContent>{[1,3,6,12,24,36].map(m=>(<SelectItem key={m} value={m.toString()}>{m} Mesi</SelectItem>))}</SelectContent></Select></div>
                    <div className="space-y-2"><Label className="text-[9px] font-black uppercase">N. Ripetizioni</Label><Input type="number" min={1} value={item.repetitions} onChange={e => handleUpdatePlannedItem(item.id, { repetitions: parseInt(e.target.value) || 1 })} className="h-11" /></div>
                    <div className="space-y-2"><Label className="text-[9px] font-black uppercase">Prezzo (€)</Label><Input type="number" value={item.price} onChange={e => handleUpdatePlannedItem(item.id, { price: parseFloat(e.target.value) || 0 })} className="h-11" /></div>
                    {item.type === 'sampling' && (<div className="col-span-full space-y-2"><Label className="text-[9px] font-black uppercase text-blue-600">Punto di Prelievo Suggerito</Label><Input placeholder="es. Rubinetto n.3, Bancone principale..." value={item.suggestedPoint || ""} onChange={e => handleUpdatePlannedItem(item.id, { suggestedPoint: e.target.value })} className="h-11 bg-blue-50/30" /></div>)}
                  </div></Card>))}</div>
              )}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between"><Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => wizardStep > 1 ? setStep(wizardStep - 1) : setIsNewDeadlineOpen(false)}>{wizardStep === 1 ? "Annulla" : "Indietro"}</Button><Button onClick={() => wizardStep < 3 ? setStep(wizardStep + 1) : handleFinalizeSchedule()} disabled={(wizardStep === 1 && !selectedClientId) || (wizardStep === 2 && plannedItems.length === 0)} className="font-black px-12 rounded-2xl h-14">{wizardStep === 3 ? "Conferma" : "Prosegui"}</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Servizi Catalogo */}
        <Dialog open={isServiceModalOpen} onOpenChange={setIsServiceModalOpen}><DialogContent className="sm:max-w-[900px] h-[80vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl"><DialogHeader className="p-8 border-b bg-slate-50/50"><DialogTitle className="text-2xl font-black uppercase tracking-tight">Catalogo Prestazioni</DialogTitle></DialogHeader>
          <ScrollArea className="flex-1 p-8"><div className="grid grid-cols-1 md:grid-cols-2 gap-4">{catalogServices.map(service => (<Card key={service.id} className="p-5 cursor-pointer hover:border-primary transition-all" onClick={()=>{handleAddService(service); setIsServiceModalOpen(false);}}><p className="font-black uppercase text-xs">{service.name}</p><p className="text-[10px] font-bold text-muted-foreground uppercase">{service.category}</p></Card>))}</div></ScrollArea></DialogContent></Dialog>

        {/* Modal Campionamento Tecnico */}
        <Dialog open={isSamplingModalOpen} onOpenChange={setIsSamplingModalOpen}><DialogContent className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden"><DialogHeader className="p-8 border-b bg-blue-50/50"><DialogTitle className="text-2xl font-black uppercase">Campionamento</DialogTitle></DialogHeader>
          <div className="p-8 space-y-6 bg-white">
            <div className="space-y-3"><Label className="text-[10px] font-black uppercase">Tipologia</Label><Tabs value={samplingType} onValueChange={(v:any)=>setSamplingType(v)}><TabsList className="grid grid-cols-3 bg-slate-100 p-1"><TabsTrigger value="tamponi" className="font-bold text-[10px]">Tamponi</TabsTrigger><TabsTrigger value="acqua" className="font-bold text-[10px]">Acqua</TabsTrigger><TabsTrigger value="alimenti" className="font-bold text-[10px]">Alimenti</TabsTrigger></TabsList></Tabs></div>
            <div className="space-y-3"><Label className="text-[10px] font-black uppercase">Analisi</Label><Select value={samplingAnalysisId} onValueChange={setSamplingAnalysisId}><SelectTrigger className="h-12"><SelectValue placeholder="Seleziona..." /></SelectTrigger><SelectContent>{(inspectionSettings[samplingType] || []).map(a => (<SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>))}</SelectContent></Select></div>
          </div>
          <DialogFooter className="p-8 border-t bg-slate-50/50"><Button onClick={handleAddSampling} disabled={!samplingAnalysisId} className="bg-blue-600 text-white font-black px-10 rounded-xl h-12">Aggiungi</Button></DialogFooter></DialogContent>

        {/* Modal Richiesta Rettifica */}
        <Dialog open={isRectifyModalOpen} onOpenChange={setIsRectifyModalOpen}><DialogContent className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden"><DialogHeader className="p-8 border-b bg-amber-50/50"><DialogTitle className="text-2xl font-black uppercase">Richiedi Rettifica</DialogTitle></DialogHeader>
          <div className="p-8 space-y-6 bg-white"><div className="space-y-3"><Label className="text-[10px] font-black uppercase">Motivazione *</Label><Textarea placeholder="Descrivi le variazioni necessarie..." className="min-h-[150px]" value={rectifyReason} onChange={e=>setRectifyReason(e.target.value)} /></div></div>
          <DialogFooter className="p-8 border-t bg-amber-50/50"><Button onClick={handleSendRectification} disabled={!rectifyReason.trim()} className="bg-amber-600 text-white font-black px-10 rounded-xl h-12">Invia Richiesta</Button></DialogFooter></DialogContent>

        <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*" onChange={handleTraineeAiScan} />
        <input type="file" className="hidden" ref={traineeExcelInputRef} accept=".xlsx,.xls" onChange={(e) => targetTraineeItemId && handleTraineeExcelImport(e, targetTraineeItemId)} />
      </div>
    </DashboardLayout>
  );
}
