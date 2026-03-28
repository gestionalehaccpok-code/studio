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
  Import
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
  
  // Nuovi filtri Campionamenti
  const [typeFilter, setTypeFilter] = useState("all"); // all, service, sampling
  const [samplingTypeFilter, setSamplingTypeFilter] = useState("all"); // all, TAMPONI, ACQUA, ALIMENTI

  // Pagination States
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Wizard State
  const [isNewDeadlineOpen, setIsNewDeadlineOpen] = useState(false);
  const [wizardStep, setStep] = useState(1);
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [clientSearch, setClientSearch] = useState("");
  
  // Modals for Step 2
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
    if (!dateStr) return "—";
    try {
      const date = parseISO(dateStr);
      if (!isValid(date)) return dateStr;
      return format(date, "dd-MM-yyyy");
    } catch (e) {
      return dateStr;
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

    // 1. Dalla pianificazione corrente (altri servizi configurati ora)
    plannedItems.forEach(item => {
      item.trainees?.forEach(t => {
        if (t.name && !seenNames.has(t.name.toLowerCase())) {
          trainees.push({ ...t, id: t.id || `curr-${Math.random()}` });
          seenNames.add(t.name.toLowerCase());
        }
      });
    });

    // 2. Dallo storico (Pianificazioni salvate nel DB)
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

      // Logica Macro Tipologia e Campionamento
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
    const existingScheduledServiceIds = new Set(
      scheduledJobs.flatMap(j => (j.items || []).map(item => item.serviceId))
    );

    const newPlannedItems: PlannedItem[] = [];
    const reconcilable: any[] = [];

    contractItems.forEach(item => {
      const service = catalogServices.find(s => s.id === item.serviceId);
      const duration = service?.duration && service.duration !== 'none' ? parseInt(service.duration) : 12;
      
      if (existingScheduledServiceIds.has(item.serviceId)) {
        const existingMovements = scheduledJobs.flatMap(j => (j.items || []).filter(mi => mi.serviceId === item.serviceId).map(mi => ({ ...mi, jobId: j.id })));
        reconcilable.push({ 
          ...item, 
          category: service?.category || 'Tecnico', 
          subcategory: service?.subcategory || 'Altra',
          duration,
          existingMovements 
        });
      } else {
        newPlannedItems.push({
          id: `ITEM-IMPORT-${Date.now()}-${Math.random()}`,
          name: item.name,
          serviceId: item.serviceId,
          type: 'service',
          category: service?.category || 'Tecnico', 
          subcategory: service?.subcategory || 'Altra',
          duration: duration,
          startDate: format(new Date(), 'yyyy-MM-dd'),
          repetitions: 2,
          price: item.price || 0,
          trainees: item.trainees || [],
          description: item.description || ""
        });
      }
    });

    setPlannedItems(newPlannedItems);
    setItemsToReconcile(reconcilable);
    setStep(2);
  };

  const handleAddService = (service: Service) => {
    const duration = service.duration && service.duration !== 'none' ? parseInt(service.duration) : 12;
    const newItem: PlannedItem = {
      id: `ITEM-${Date.now()}`,
      name: service.name,
      serviceId: service.id,
      type: 'service',
      category: service.category,
      subcategory: service.subcategory,
      duration: duration,
      startDate: format(new Date(), 'yyyy-MM-dd'),
      repetitions: 2,
      price: service.price || 0,
      trainees: [],
      description: ""
    };
    setPlannedItems([...plannedItems, newItem]);
    toast({ title: "Servizio Aggiunto" });
  };

  const handleAddSampling = () => {
    if (!samplingAnalysisId) return;
    const analysisList = inspectionSettings[samplingType] || [];
    const analysis = analysisList.find(a => a.id === samplingAnalysisId);
    if (!analysis) return;

    const labels = { tamponi: 'Campionamento Tampone', acqua: 'Campionamento Acqua', alimenti: 'Campionamento Alimento' };
    const newItem: PlannedItem = {
      id: `SAMP-${Date.now()}`,
      name: `${labels[samplingType]}: ${analysis.name}`,
      serviceId: samplingType.toUpperCase(),
      analysisId: samplingAnalysisId,
      type: 'sampling',
      category: 'Tecnico',
      subcategory: labels[samplingType],
      duration: 12,
      startDate: format(new Date(), 'yyyy-MM-dd'),
      repetitions: 2,
      price: 0,
      trainees: [],
      description: ""
    };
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
      updatedTrainees = updatedTrainees.map(t => 
        t.id === editingTraineeId.traineeId ? { ...traineeForm, id: t.id } : t
      );
      setEditingTraineeId(null);
      toast({ title: "Corsista Aggiornato" });
    } else {
      const newTrainee = { ...traineeForm, id: `TRN-${Date.now()}` };
      updatedTrainees.push(newTrainee);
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
          setTraineeForm({
            ...traineeForm,
            name: extracted.name || "",
            birthPlace: extracted.birthPlace || "",
            birthDate: extracted.birthDate || "",
            email: extracted.email || traineeForm.email,
            phone: extracted.phone || traineeForm.phone,
          });
          toast({ 
            title: "Dati Estratti con AI", 
            description: "Verifica i campi compilati e clicca su 'Aggiungi Corsista' per confermare." 
          });
        } else {
          toast({ title: "Nessun dato trovato", description: "L'AI non ha individuato corsisti nel documento.", variant: "destructive" });
        }
      } catch (err) {
        toast({ title: "Errore Scansione", description: "Si è verificato un errore durante l'analisi del documento.", variant: "destructive" });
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
          isFree: false
        };
      }).filter(t => t.name);

      if (importedTrainees.length > 0) {
        const item = plannedItems.find(i => i.id === itemId);
        if (item) {
          handleUpdatePlannedItem(itemId, { trainees: [...(item.trainees || []), ...importedTrainees] });
          toast({ title: "Importazione Completata", description: `Caricati ${importedTrainees.length} corsisti da Excel.` });
        }
      }
    };
    reader.readAsBinaryString(file);
    if (traineeExcelInputRef.current) traineeExcelInputRef.current.value = "";
  };

  const handleImportSelectedTrainees = () => {
    if (!targetTraineeItemId || selectedImportTraineeIds.length === 0) return;
    const item = plannedItems.find(i => i.id === targetTraineeItemId);
    if (!item) return;

    const toAdd = previousTraineesOfClient
      .filter(t => selectedImportTraineeIds.includes(t.id!))
      .map(t => ({ ...t, id: `TRN-IMP-${Date.now()}-${Math.random()}`, isFree: false }));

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
        if (item.trainees && item.trainees.length > 0) {
          item.trainees.forEach(trainee => {
            allMovements.push({
              serviceId: item.serviceId,
              name: item.name,
              qty: 1, price: item.price, taxRate: 22, status: 'pending',
              plannedDeadline: format(currentDeadline, 'yyyy-MM-dd'),
              trainees: [trainee],
              suggestedPoint: item.suggestedPoint || ""
            });
          });
        } else {
          allMovements.push({
            serviceId: item.serviceId,
            name: item.name,
            qty: 1, price: item.price, taxRate: 22, status: 'pending',
            plannedDeadline: format(currentDeadline, 'yyyy-MM-dd'),
            trainees: [],
            suggestedPoint: item.suggestedPoint || ""
          });
        }
        currentDeadline = addMonths(currentDeadline, item.duration);
      }
    });

    if (allMovements.length > 0) {
      addJob({
        id: `SCD-${Date.now()}`,
        clientId: selectedClientId,
        title: `Pianificazione Ricorrente`,
        status: 'scheduled',
        type: 'manutenzione',
        startDate: format(new Date(), 'yyyy-MM-dd'),
        value: 0, clauses: [],
        createdBy: currentUserProfile.id,
        items: allMovements
      } as Contract);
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
    setEditDuration(service?.duration || "12");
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

    if (newStatus === 'completed' && selectedManageItem.status !== 'completed') {
      const duration = parseInt(editDuration) || 12;
      const nextDate = addMonths(parseISO(currentItem.plannedDeadline!), duration);
      const traineeId = currentItem.trainees?.[0]?.id;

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
          assignmentNotes: null as any
        };
        nextItems.push(replicatedItem);
      }
    }

    if (isAdminOrOffice) {
      currentItem.plannedDeadline = editDeadline;
      currentItem.price = parseFloat(editPrice) || 0;
      currentItem.assignmentNotes = editNotes;
      currentItem.suggestedPoint = editSuggestedPoint;

      if (syncFuture && job.status === 'scheduled') {
        const duration = parseInt(editDuration);
        const newBaseDate = parseISO(editDeadline);
        const traineeId = currentItem.trainees?.[0]?.id; 
        
        let occurrenceCount = 1;
        for (let i = itemIdx + 1; i < nextItems.length; i++) {
          const isSameService = nextItems[i].serviceId === currentItem.serviceId;
          const isSameTrainee = !traineeId || nextItems[i].trainees?.[0]?.id === traineeId;

          if (isSameService && isSameTrainee) {
            nextItems[i] = {
              ...nextItems[i],
              plannedDeadline: format(addMonths(newBaseDate, duration * occurrenceCount), 'yyyy-MM-dd'),
              suggestedPoint: editSuggestedPoint
            };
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

    const nextItems = job.items.filter((_, idx) => idx !== item.itemIndex);
    updateJob(job.id, { items: nextItems });
    toast({ title: "Scadenza Rimossa" });
  };

  const handleSendRectification = () => {
    if (!targetRectifyItem || !rectifyReason.trim() || !currentUserProfile) return;
    setIsSendingRectify(true);
    
    const isFormazione = targetRectifyItem.category?.toLowerCase().includes('formazione') || !!targetRectifyItem.traineeName;
    const formattedDate = safeFormatDate(targetRectifyItem.deadline);
    
    let descriptiveMessage = "";
    if (isFormazione) {
      descriptiveMessage = `RICHIESTA RETTIFICA FORMAZIONE\n` + 
        `Corsista: ${targetRectifyItem.traineeName || 'N/D'}\n` +
        `Corso: ${targetRectifyItem.serviceName}\n` +
        `Data prevista: ${formattedDate}\n\n` +
        `Motivazione consulente: ${rectifyReason.trim()}`;
    } else {
      descriptiveMessage = `RICHIESTA RETTIFICA SERVIZIO STANDARD\n` +
        `Servizio: ${targetRectifyItem.serviceName}\n` +
        `Data prevista: ${formattedDate}\n\n` +
        `Motivazione consulente: ${rectifyReason.trim()}`;
    }

    try {
      addNotification({
        title: isFormazione ? "Rettifica Formazione" : "Rettifica Servizio",
        message: descriptiveMessage,
        type: 'rectification',
        metadata: {
          contractId: targetRectifyItem.jobId,
          clientId: targetRectifyItem.clientId,
          clientName: targetRectifyItem.clientName,
          serviceName: targetRectifyItem.serviceName,
          deadline: targetRectifyItem.deadline,
          reason: rectifyReason.trim(),
          traineeName: targetRectifyItem.traineeName,
          authorId: currentUserProfile.id,
          authorName: currentUserProfile.name,
          consultantId: currentUserProfile.id
        }
      });
      toast({ title: "Richiesta Rettifica Inviata" });
      setIsRectifyModalOpen(false);
      setRectifyReason("");
    } finally { setIsSendingRectify(false); }
  };

  const handleExportExcel = () => {
    if (filteredItems.length === 0) {
      toast({ title: "Nessun dato", description: "Non ci sono movimenti da esportare con i filtri attuali.", variant: "destructive" });
      return;
    }

    const dataToExport = filteredItems.map(item => ({
      'Data Scadenza': safeFormatDate(item.deadline),
      'Stato': item.status.replace('_', ' ').toUpperCase(),
      'Cliente': item.clientName,
      'Città': item.clientCity,
      'Provincia': item.clientProvince,
      'Regione': PROVINCE_TO_REGION[item.clientProvince?.toUpperCase() || ""] || "",
      'Categoria': item.category,
      'Servizio': item.serviceName,
      'Corsista': item.traineeName || 'N/D',
      'Punto Prelievo': item.suggestedPoint || 'N/D',
      'Consulente': item.consultantName,
      'Importo (€)': item.price
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Scadenze");

    const fileName = `Scadenzario_${format(new Date(), 'dd-MM-yyyy_HHmm')}.xlsx`;
    XLSX.writeFile(workbook, fileName);
    
    toast({ title: "Excel Generato", description: `File ${fileName} scaricato con successo.` });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return "bg-green-50 text-green-700 border-green-200 shadow-sm ring-1 ring-green-100";
      case 'in_progress': return "bg-blue-50 text-blue-700 border-blue-200 shadow-sm ring-1 ring-blue-100";
      case 'pending': return "bg-orange-50 text-orange-700 border-orange-200 shadow-sm ring-1 ring-orange-100";
      case 'not_renewed': return "bg-red-50 text-red-700 border-red-200 shadow-sm ring-1 ring-red-100";
      default: return "bg-slate-50 text-slate-600 border-slate-200";
    }
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tighter mb-2">Scadenzario Centrale</h1><p className="text-muted-foreground font-medium text-sm">Monitoraggio delle scadenze operative e dei cicli di campionamento.</p></div>
          <div className="flex gap-2">
            <Button variant="outline" className="rounded-xl h-11 px-6 gap-2 border-primary text-primary hover:bg-primary/5" onClick={handleExportExcel}>
              <FileDown className="h-5 w-5" /> Esporta Excel
            </Button>
            {isAdminOrOffice && (
              <Button className="rounded-xl shadow-lg h-11 px-6 gap-2" onClick={() => setIsNewDeadlineOpen(true)}>
                <PlusCircle className="h-5 w-5" /> Nuova Pianificazione
              </Button>
            )}
          </div>
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 items-end">
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><Building2 className="h-3 w-3" /> Cliente</Label><Input placeholder="Cerca..." value={searchClient} onChange={e=>setSearchClient(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs" /></div>
            
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><Users className="h-3 w-3" /> Corsista</Label><Input placeholder="Nome corsista..." value={searchTrainee} onChange={e=>setSearchTrainee(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs" /></div>

            {/* Nuovi Filtri Campionamenti e Tipologia */}
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><Layers className="h-3 w-3" /> Macro Tipologia</Label>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutte" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutte le prestazioni</SelectItem>
                  <SelectItem value="service">Servizi Standard / Formazione</SelectItem>
                  <SelectItem value="sampling">Campionamenti Tecnici</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><FlaskConical className="h-3 w-3" /> Tipo Campionamento</Label>
              <Select value={samplingTypeFilter} onValueChange={setSamplingTypeFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutti" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutti i campionamenti</SelectItem>
                  <SelectItem value="TAMPONI">Tamponi Ambientali</SelectItem>
                  <SelectItem value="ACQUA">Acqua Potabile/Tecnica</SelectItem>
                  <SelectItem value="ALIMENTI">Matrici Alimentari</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><Layers className="h-3 w-3" /> Area / Categoria</Label>
              <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setSubcategoryFilter("all"); }}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutte" /></SelectTrigger>
                <SelectContent><SelectItem value="all">Tutte le aree</SelectItem>{categories.map(c=>(<SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>))}</SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><Settings2 className="h-3 w-3" /> Sottocategoria</Label>
              <Select value={subcategoryFilter} onValueChange={setSubcategoryFilter} disabled={categoryFilter === 'all'}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutte" /></SelectTrigger>
                <SelectContent><SelectItem value="all">Tutte</SelectItem>{availableSubcategories.map((s, idx)=>(<SelectItem key={idx} value={s}>{s}</SelectItem>))}</SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><Briefcase className="h-3 w-3" /> Servizio Specifico</Label>
              <Select value={serviceIdFilter} onValueChange={setServiceIdFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Seleziona..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutti i servizi</SelectItem>
                  {availableServicesForFilter.map(s => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><Tag className="h-3 w-3" /> Stato</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutti" /></SelectTrigger>
                <SelectContent><SelectItem value="all">Tutti gli stati</SelectItem><SelectItem value="pending">In Attesa</SelectItem><SelectItem value="in_progress">In Lavorazione</SelectItem><SelectItem value="completed">Eseguito</SelectItem><SelectItem value="not_renewed">Non Rinnovato</SelectItem></SelectContent>
              </Select>
            </div>
            
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><Globe className="h-3 w-3" /> Regione</Label>
              <Select value={regionFilter} onValueChange={setRegionFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutte le regioni" /></SelectTrigger>
                <SelectContent><SelectItem value="all">Tutte le regioni</SelectItem>{REGIONS.map(r=>(<SelectItem key={r} value={r}>{r}</SelectItem>))}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><MapPin className="h-3 w-3" /> Città</Label><Input placeholder="Cerca città..." value={searchCity} onChange={e=>setSearchCity(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs" /></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><MapPin className="h-3 w-3" /> Prov.</Label>
              <Select value={provinceFilter} onValueChange={setProvinceFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutte" /></SelectTrigger>
                <SelectContent><SelectItem value="all">Tutte</SelectItem>{uniqueProvinces.map(p=>(<SelectItem key={p} value={p}>{p}</SelectItem>))}</SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground">Dal</Label><Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none text-xs" /></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground">Al</Label><Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none text-xs" /></div>
            
            {isAdminOrOffice && (
              <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><Users className="h-3 w-3" /> Consulente</Label>
                <Select value={consultantFilter} onValueChange={setConsultantFilter}>
                  <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutti" /></SelectTrigger>
                  <SelectContent><SelectItem value="all">Tutti</SelectItem>{users.filter(u=>u.role!=='ufficio').map(u=>(<SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>))}</SelectContent>
                </Select>
              </div>
            )}

            <div className="flex items-end h-10">
              <Button variant="ghost" onClick={() => { setSearchClient(""); setServiceIdFilter("all"); setSearchCity(""); setSearchTrainee(""); setStatusFilter("all"); setCategoryFilter("all"); setSubcategoryFilter("all"); setConsultantFilter("all"); setRegionFilter("all"); setProvinceFilter("all"); setTypeFilter("all"); setSamplingTypeFilter("all"); }} className="w-full h-10 uppercase font-black text-[10px] gap-2"><X className="h-3 w-3" /> Reset Filtri</Button>
            </div>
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
                    <TableCell>
                      <Badge variant="outline" className={cn("uppercase text-[9px] font-black px-2 py-0.5 border-none", getStatusColor(item.status))}>
                        {item.status.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col"><span className="font-bold text-slate-700 uppercase text-sm">{item.clientName}</span><span className="text-[10px] font-black text-muted-foreground uppercase">{item.clientCity} ({item.clientProvince})</span></div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-xs font-bold uppercase text-slate-600">{item.serviceName}</span>
                        {item.suggestedPoint && (
                          <span className="text-[9px] font-black text-blue-600 uppercase mt-0.5 flex items-center gap-1">
                            <MapPin className="h-2.5 w-2.5" /> Punto: {item.suggestedPoint}
                          </span>
                        )}
                        {item.traineeName && (
                          <span className="text-[10px] font-black text-primary uppercase mt-0.5">Corsista: {item.traineeName}</span>
                        )}
                        <Badge variant="secondary" className="w-fit text-[8px] font-black mt-1 bg-slate-100 text-slate-500 uppercase">{item.category}</Badge>
                      </div>
                    </TableCell>
                    <TableCell><span className="text-[10px] font-black uppercase text-slate-500">{item.consultantName}</span></TableCell>
                    <TableCell><span className="text-xs font-black text-slate-700">€{item.price.toLocaleString('it-IT')}</span></TableCell>
                    <TableCell className="text-right pr-6">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => openManageModal(item)} title="Gestisci Scadenza"><Settings2 className="h-4 w-4" /></Button>
                        {isConsultantOrCapo && <Button variant="ghost" size="icon" className="h-8 w-8 text-amber-600" onClick={() => { setTargetRectifyItem(item); setIsRectifyModalOpen(true); }} title="Richiedi Rettifica"><Edit2 className="h-4 w-4" /></Button>}
                        {isAdminOrOffice && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" title="Elimina Scadenza"><Trash2 className="h-4 w-4" /></Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                              <AlertDialogHeader>
                                <div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div>
                                <AlertDialogTitle className="text-2xl font-black">Elimina Scadenza</AlertDialogTitle>
                                <AlertDialogDescription asChild>
                                  <div className="text-sm font-medium text-slate-600">
                                    Sei sicuro di voler eliminare definitivamente la scadenza del <strong>{safeFormatDate(item.deadline)}</strong> per il servizio <strong>{item.serviceName}</strong>? L'operazione non può essere annullata.
                                  </div>
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2">
                                <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDeleteScheduleItem(item)} className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8">Conferma Eliminazione</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredItems.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="h-64 text-center">
                      <div className="flex flex-col items-center justify-center gap-3 text-muted-foreground">
                        <ListFilter className="h-12 w-12 opacity-10 mb-2" />
                        <p className="text-sm font-bold uppercase">Nessuna scadenza trovata</p>
                        <p className="text-xs italic">Modifica i criteri di ricerca o resetta i filtri.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            <div className="p-6 border-t bg-slate-50/30 flex items-center justify-between">
              <div className="text-xs font-bold text-slate-500">Mostrati {paginatedItems.length} di {filteredItems.length} elementi</div>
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

        {/* Modal Gestione Scadenza */}
        <Dialog open={isManageModalOpen} onOpenChange={isManageModalOpen => setIsManageModalOpen(isManageModalOpen)}>
          <DialogContent className="sm:max-w-[750px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><FileEdit className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black">Gestione Scadenza</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-primary tracking-widest mt-1">{selectedManageItem?.jobId} • {selectedManageItem?.clientName}</p>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="max-h-[70vh]">
              <div className="p-8 space-y-8 bg-white">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2">Informazioni Base</h4>
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <Label className="text-[10px] font-black uppercase text-slate-400">Prestazione</Label>
                        <p className="font-bold text-slate-800 uppercase text-sm">{selectedManageItem?.serviceName}</p>
                      </div>
                      {isAdminOrOffice ? (
                        <>
                          <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-slate-500">Data Scadenza</Label>
                            <Input type="date" value={editDeadline} onChange={e=>setEditDeadline(e.target.value)} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-slate-500">Importo (€)</Label>
                            <div className="relative">
                              <Euro className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                              <Input type="number" value={editPrice} onChange={e=>setEditPrice(e.target.value)} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-black pl-9 text-primary" />
                            </div>
                          </div>
                          {selectedManageItem?.originalItem?.serviceId && ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(selectedManageItem.originalItem.serviceId) && (
                            <div className="space-y-2">
                              <Label className="text-[10px] font-black uppercase text-blue-600">Punto di Prelievo Suggerito</Label>
                              <Input value={editSuggestedPoint} onChange={e=>setEditSuggestedPoint(e.target.value)} className="h-11 rounded-xl bg-blue-50/50 border-none shadow-inner font-bold" placeholder="es. Rubinetto cucina..." />
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="space-y-1">
                          <Label className="text-[10px] font-black uppercase text-slate-400">Data Prevista</Label>
                          <p className="font-black text-primary text-sm">{selectedManageItem?.deadline && safeFormatDate(selectedManageItem.deadline)}</p>
                          {selectedManageItem?.suggestedPoint && (
                            <div className="mt-2 p-2 bg-blue-50 rounded-lg border border-blue-100 flex items-center gap-2">
                              <MapPin className="h-3 w-3 text-blue-600" />
                              <span className="text-[10px] font-black uppercase text-blue-700">Punto: {selectedManageItem.suggestedPoint}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="space-y-6">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2">Stato e Note</h4>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-slate-500">Stato Operativo</Label>
                        <Select value={newStatus} onValueChange={setNewStatus} disabled={!isAdminOrOffice}>
                          <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">In Attesa</SelectItem>
                            <SelectItem value="in_progress">In Lavorazione</SelectItem>
                            <SelectItem value="completed">Eseguito / Completato</SelectItem>
                            <SelectItem value="not_renewed" className="text-destructive font-bold">Non Rinnovato (Cancella future)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-slate-500">Note Libere / Istruzioni</Label>
                        <Textarea value={editNotes} onChange={e=>setEditNotes(e.target.value)} placeholder="Annotazioni interne o note per l'ufficio..." className="min-h-[100px] rounded-xl bg-slate-50 border-none shadow-inner text-xs" />
                      </div>
                    </div>
                  </div>
                </div>
                
                {isAdminOrOffice && newStatus !== 'not_renewed' && (
                  <div className="p-6 bg-primary/5 rounded-[2rem] border border-primary/10 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-primary"><RefreshCw className="h-4 w-4" /><Label className="text-[10px] font-black uppercase tracking-widest">Frequenza e Cadenza</Label></div>
                      <Switch checked={syncFuture} onCheckedChange={setSyncFuture} />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-top-2">
                      <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-slate-500">Cadenza Servizio (Frequenza Mesi)</Label>
                        <Select value={editDuration} onValueChange={setEditDuration}>
                          <SelectTrigger className="h-10 rounded-xl bg-white shadow-sm border-slate-200 font-bold"><SelectValue /></SelectTrigger>
                          <SelectContent>{Array.from({ length: 60 }, (_, i) => i + 1).map(m => (<SelectItem key={m} value={m.toString()}>{m} Mesi</SelectItem>))}</SelectContent>
                        </Select>
                      </div>
                      {syncFuture && (
                        <Alert className="bg-white border-primary/20 py-2">
                          <Info className="h-3 w-3 text-primary" />
                          <AlertDescription className="text-[9px] text-slate-600 font-medium">
                            La data delle scadenze future verrà ricalcolata a cascata partendo dalla nuova data impostata ({editDeadline ? safeFormatDate(editDeadline) : "..."}).
                          </AlertDescription>
                        </Alert>
                      )}
                    </div>
                  </div>
                )}

                {selectedManageItem?.traineeName && (
                  <div className="space-y-4 p-6 bg-slate-50 rounded-3xl border border-slate-100 shadow-inner">
                    <Label className="text-[10px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><Users className="h-4 w-4" /> Anagrafica Corsista</Label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-1"><p className="text-[9px] font-black text-slate-400 uppercase">Nominativo</p><p className="text-sm font-black uppercase text-slate-700">{selectedManageItem.traineeName}</p></div>
                      <div className="space-y-1"><p className="text-[9px] font-black text-slate-400 uppercase">Mansione</p><p className="text-sm font-bold uppercase text-slate-600">{selectedManageItem.traineeDetails?.jobRole || 'N/D'}</p></div>
                      <div className="space-y-1"><p className="text-[9px] font-black text-slate-400 uppercase">Luogo e Data di Nascita</p><p className="text-xs font-medium text-slate-600 uppercase">{selectedManageItem.traineeDetails?.birthPlace || 'N/D'} {selectedManageItem.traineeDetails?.birthDate ? ` • ${safeFormatDate(selectedManageItem.traineeDetails.birthDate)}` : ''}</p></div>
                      <div className="space-y-1"><p className="text-[9px] font-black text-slate-400 uppercase">Contatti Diretti</p>
                        <div className="flex flex-col gap-1">
                          {selectedManageItem.traineeDetails?.email && (<span className="text-[10px] flex items-center gap-1.5 font-bold text-slate-500"><Mail className="h-3 w-3 text-primary" /> {selectedManageItem.traineeDetails.email}</span>)}
                          {selectedManageItem.traineeDetails?.phone && (<span className="text-[10px] flex items-center gap-1.5 font-bold text-slate-500"><Phone className="h-3 w-3 text-primary" /> {selectedManageItem.traineeDetails.phone}</span>)}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {newStatus === 'not_renewed' && isAdminOrOffice && (
                  <div className="space-y-3 p-6 bg-amber-50 border border-amber-100 rounded-2xl animate-in zoom-in-95">
                    <div className="flex items-center gap-2 text-amber-700 mb-2"><AlertTriangle className="h-4 w-4" /><p className="text-[10px] font-black uppercase">Attenzione: Procedura di disdetta</p></div>
                    <Label className="text-[10px] font-black uppercase text-amber-600">Motivazione del non rinnovo *</Label>
                    <Textarea placeholder="Indica il motivo della disdetta o interruzione del servizio..." className="min-h-[100px] bg-white border-amber-200" value={nonRenewalReason} onChange={e=>setNonRenewalReason(e.target.value)} />
                  </div>
                )}
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={()=>setIsManageModalOpen(false)}>Chiudi</Button>
              {isAdminOrOffice && <Button onClick={handleSaveManagement} className="font-black px-12 rounded-2xl h-14 shadow-lg shadow-primary/20 bg-primary text-white hover:bg-primary/90">Salva Modifiche</Button>}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Nuova Pianificazione (Wizard) */}
        <Dialog open={isNewDeadlineOpen} onOpenChange={(o) => { setIsNewDeadlineOpen(o); if(!o) resetWizard(); }}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><CalendarRange className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black">Pianificazione Scadenze</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">Configurazione ricorrenze e campionamenti</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col bg-slate-50/30">
              {wizardStep === 1 && (
                <div className="flex-1 overflow-y-auto p-10 space-y-8">
                  <div className="space-y-4">
                    <Label className="text-[11px] uppercase font-black text-slate-500 ml-1">1. Seleziona Committente</Label>
                    <div className="relative">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                      <Input placeholder="Cerca cliente..." className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" value={clientSearch} onChange={e => setClientSearch(e.target.value)} />
                    </div>
                    {clientSearch.trim().length >= 2 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {accessibleClients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (
                          <Card key={c.id} className={cn("p-6 border-2 cursor-pointer transition-all hover:shadow-md", selectedClientId === c.id ? "border-primary bg-primary/5 ring-2 ring-primary/5" : "border-transparent bg-white")} onClick={() => handleSelectClient(c.id)}>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div className={cn("p-3 rounded-2xl", selectedClientId === c.id ? "bg-primary text-white" : "bg-slate-100")}>
                                  <Building2 className="h-6 w-6" />
                                </div>
                                <div>
                                  <p className="font-black text-slate-800 uppercase tracking-tight">{c.name}</p>
                                  <p className="text-[10px] font-bold text-muted-foreground uppercase">{c.address}, {c.city} ({c.province})</p>
                                </div>
                              </div>
                              {selectedClientId === c.id && <div className="h-6 w-6 bg-primary rounded-full flex items-center justify-center text-white"><Check className="h-4 w-4" /></div>}
                            </div>
                          </Card>
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-64 text-center space-y-4 bg-white/50 rounded-3xl border border-dashed">
                        <div className="p-4 bg-slate-100 rounded-full text-slate-400"><Search className="h-10 w-10" /></div>
                        <div className="space-y-1"><p className="font-black text-slate-600 uppercase">Inizia a digitare...</p><p className="text-xs text-muted-foreground font-medium">Inserisci almeno 2 caratteri per visualizzare i clienti.</p></div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {wizardStep === 2 && (
                <div className="flex-1 p-10 space-y-8 overflow-y-auto">
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <Label className="text-[11px] uppercase font-black text-slate-500 ml-1">2. Scegli Prestazioni da Pianificare</Label>
                        <p className="text-xs text-muted-foreground font-medium px-1">Seleziona dal catalogo o gestisci i movimenti esistenti.</p>
                      </div>
                      <div className="flex gap-3">
                        <Button onClick={() => setIsServiceModalOpen(true)} className="rounded-xl font-bold gap-2"><Plus className="h-4 w-4" /> Servizio Catalogo</Button>
                        <Button onClick={() => setIsSamplingModalOpen(true)} variant="outline" className="rounded-xl font-bold gap-2 border-primary text-primary"><Beaker className="h-4 w-4" /> Campionamento Tecnico</Button>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h4 className="text-[10px] font-black uppercase text-primary tracking-widest px-1">Nuove Pianificazioni</h4>
                      {plannedItems.filter(pi => !pi.reconciled).map((item) => (
                        <Card key={item.id} className="p-5 border-none shadow-sm bg-white flex items-center justify-between group animate-in fade-in slide-in-from-top-2">
                          <div className="flex items-center gap-4">
                            <div className={cn("p-2.5 rounded-xl", item.type === 'service' ? "bg-primary/10 text-primary" : "bg-blue-100 text-blue-600")}>{item.type === 'service' ? <Briefcase className="h-5 w-5" /> : <FlaskConical className="h-5 w-5" />}</div>
                            <div>
                              <p className="font-black text-xs uppercase text-slate-800">{item.name}</p>
                              <Badge variant="outline" className="text-[8px] font-black uppercase bg-slate-50 mt-1">{item.category}</Badge>
                            </div>
                          </div>
                          <Button variant="ghost" size="icon" className="text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemovePlannedItem(item.id)}><Trash2 className="h-4 w-4" /></Button>
                        </Card>
                      ))}
                    </div>

                    {itemsToReconcile.length > 0 && (
                      <div className="space-y-4">
                        <div className="flex items-center gap-2 px-1"><h4 className="text-[10px] font-black uppercase text-amber-600 tracking-widest">Riconciliazione Movimenti Esistenti</h4><Badge className="bg-amber-100 text-amber-700 text-[8px] h-4 border-none font-black">{itemsToReconcile.length}</Badge></div>
                        <div className="space-y-3">
                          {itemsToReconcile.map((item, idx) => (
                            <Card key={idx} className="p-5 border-none shadow-sm bg-white border-l-4 border-amber-400">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                  <div className={cn("p-2.5 bg-amber-50 text-amber-600 rounded-xl")}><RefreshCw className="h-5 w-5" /></div>
                                  <div>
                                    <p className="font-black text-xs uppercase text-slate-800">{item.name}</p>
                                    <div className="flex items-center gap-2 mt-1"><Badge variant="outline" className="text-[8px] font-black uppercase bg-slate-50">{item.category}</Badge><span className="text-[9px] font-bold text-amber-600 flex items-center gap-1"><Link2 className="h-2.5 w-2.5" /> Già Pianificato</span></div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-3">
                                  <Checkbox 
                                    id={`recon-${idx}`} 
                                    checked={plannedItems.some(pi => pi.serviceId === item.serviceId && pi.reconciled)} 
                                    onCheckedChange={(checked) => {
                                      if (checked) {
                                        const pi: PlannedItem = {
                                          id: `RECON-${Date.now()}-${Math.random()}`,
                                          name: item.name,
                                          serviceId: item.serviceId,
                                          type: 'service',
                                          category: item.category,
                                          subcategory: item.subcategory,
                                          duration: item.duration,
                                          startDate: format(new Date(), 'yyyy-MM-dd'),
                                          repetitions: 2,
                                          price: item.price,
                                          trainees: item.trainees || [],
                                          reconciled: true
                                        };
                                        setPlannedItems([...plannedItems, pi]);
                                      } else {
                                        setPlannedItems(plannedItems.filter(pi => !(pi.serviceId === item.serviceId && pi.reconciled)));
                                      }
                                    }} 
                                  />
                                  <Label htmlFor={`recon-${idx}`} className="text-[10px] font-black uppercase cursor-pointer">Riconcilia</Label>
                                </div>
                              </div>
                              {item.existingMovements && item.existingMovements.length > 0 && (
                                <div className="mt-4 pt-4 border-t border-dashed border-amber-100">
                                  <p className="text-[9px] font-black uppercase text-amber-600 mb-2 flex items-center gap-1.5">
                                    <CalendarDays className="h-3 w-3" /> Scadenze attive in archivio:
                                  </p>
                                  <div className="flex flex-wrap gap-2">
                                    {item.existingMovements.sort((a: any, b: any) => a.plannedDeadline.localeCompare(b.plannedDeadline)).map((m: any, mIdx: number) => (
                                      <Badge key={mIdx} variant="secondary" className="bg-amber-50 text-amber-700 border-amber-100 text-[9px] font-bold">
                                        {safeFormatDate(m.plannedDeadline)}
                                      </Badge>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </Card>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {wizardStep === 3 && (
                <div className="flex-1 overflow-y-auto p-10 space-y-6">
                  <div className="max-w-4xl mx-auto space-y-6">
                    {plannedItems.map((item) => {
                      const isFormazione = item.category?.toLowerCase().includes('formazione');
                      const isSampling = item.type === 'sampling';
                      const isEditingCurrent = editingTraineeId?.itemId === item.id;
                      
                      return (
                        <Card key={item.id} className="p-8 rounded-[2rem] border-none shadow-lg bg-white space-y-6 relative overflow-hidden group">
                          <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
                          <div className="flex items-start justify-between gap-6">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-3 mb-1">
                                <p className="text-[10px] font-black uppercase text-primary tracking-widest">
                                  {item.reconciled ? 'Riconciliazione' : (item.type === 'service' ? 'Catalogo' : 'Tecnico')}
                                </p>
                                <Badge variant="outline" className="text-[8px] font-black uppercase bg-slate-50">{item.category}</Badge>
                              </div>
                              <h4 className="text-lg font-black uppercase text-slate-800 leading-tight">{item.name}</h4>
                            </div>
                            <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:bg-red-50 rounded-xl" onClick={() => handleRemovePlannedItem(item.id)}><Trash2 className="h-4.5 w-4.5" /></Button>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 pt-4 border-t border-dashed">
                            <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Data Primo Inserimento</Label><Input type="date" className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={item.startDate} onChange={e => handleUpdatePlannedItem(item.id, { startDate: e.target.value })} /></div>
                            <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-500">Frequenza (Mesi)</Label>
                              <Select value={item.duration.toString()} onValueChange={v => handleUpdatePlannedItem(item.id, { duration: parseInt(v) })}>
                                <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold"><SelectValue /></SelectTrigger>
                                <SelectContent>{Array.from({ length: 60 }, (_, i) => i + 1).map(m => (<SelectItem key={m} value={m.toString()}>{m} Mesi</SelectItem>))}</SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">N. Ripetizioni</Label><Input type="number" min={1} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold text-center" value={item.repetitions} onChange={e => handleUpdatePlannedItem(item.id, { repetitions: parseInt(e.target.value) || 1 })} /></div>
                            <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Prezzo (€)</Label>
                              <div className="relative"><Euro className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" /><Input type="number" className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-black pl-9 text-primary" value={item.price} onChange={e => handleUpdatePlannedItem(item.id, { price: parseFloat(e.target.value) || 0 })} /></div>
                            </div>
                          </div>

                          {isSampling && (
                            <div className="pt-4 animate-in slide-in-from-top-2">
                              <Label className="text-[10px] font-black uppercase text-blue-600 ml-1">Punto di Prelievo Suggerito</Label>
                              <Input 
                                placeholder="es. Rubinetto cucina, Pozzetto uscita..." 
                                className="h-11 rounded-xl bg-blue-50/30 border-none shadow-inner mt-1.5 font-bold" 
                                value={item.suggestedPoint || ""} 
                                onChange={e => handleUpdatePlannedItem(item.id, { suggestedPoint: e.target.value })} 
                              />
                            </div>
                          )}

                          {isFormazione && (
                            <div className="pt-6 border-t border-dashed space-y-4">
                              <div className="flex items-center justify-between">
                                <h5 className="text-[10px] font-black uppercase text-primary flex items-center gap-2"><Users className="h-4 w-4" /> Gestione Corsisti ({item.trainees?.length || 0})</h5>
                                <div className="flex gap-2">
                                  <Button 
                                    variant="outline" 
                                    size="sm" 
                                    className="h-8 rounded-lg font-bold text-[10px] uppercase gap-2" 
                                    onClick={() => { setTargetTraineeItemId(item.id); setIsImportTraineeModalOpen(true); }}
                                  >
                                    <Import className="h-3 w-3" /> Importa Corsisti
                                  </Button>
                                  <Button 
                                    variant="outline" 
                                    size="sm" 
                                    className="h-8 rounded-lg font-bold text-[10px] uppercase gap-2 border-green-600 text-green-600" 
                                    onClick={() => { setTargetTraineeItemId(item.id); traineeExcelInputRef.current?.click(); }}
                                  >
                                    <FileSpreadsheet className="h-3 w-3" /> Importa Excel
                                  </Button>
                                  <Button 
                                    variant="outline" 
                                    size="sm" 
                                    className="h-8 rounded-lg font-bold text-[10px] uppercase gap-2 border-primary text-primary" 
                                    onClick={() => { setTargetTraineeItemId(item.id); traineeFileInputRef.current?.click(); }} 
                                    disabled={isScanningTrainees}
                                  >
                                    {isScanningTrainees ? <Loader2 className="h-3 w-3 animate-spin" /> : <Scan className="h-3 w-3" />} Scan AI ID
                                  </Button>
                                </div>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                {item.trainees?.map((t, idx) => (
                                  <div key={t.id || idx} className="p-3 bg-slate-50 rounded-xl flex items-center justify-between border border-slate-100 hover:ring-2 ring-primary/10 transition-all group/t">
                                    <div className="min-w-0">
                                      <p className="text-xs font-black uppercase truncate">{t.name}</p>
                                      <p className="text-[9px] text-muted-foreground font-bold truncate">
                                        {t.jobRole} • {t.birthPlace} ({t.birthDate ? safeFormatDate(t.birthDate) : '-'})
                                      </p>
                                    </div>
                                    <div className="flex gap-1 opacity-0 group-hover/t:opacity-100 transition-opacity">
                                      <Button variant="ghost" size="icon" className="h-7 w-7 text-primary" onClick={() => startEditTrainee(item.id, t)}>
                                        <Edit2 className="h-3.5 w-3.5" />
                                      </Button>
                                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleRemoveTrainee(item.id, t.id!)}>
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </Button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                              <div className={cn("p-6 rounded-2xl border border-dashed space-y-4 transition-colors", isEditingCurrent ? "bg-primary/5 border-primary/30" : "bg-slate-50/50 border-slate-200")}>
                                {isEditingCurrent && (
                                  <div className="flex items-center justify-between border-b border-primary/10 pb-2 mb-2">
                                    <p className="text-[10px] font-black uppercase text-primary flex items-center gap-2"><Edit2 className="h-3 w-3" /> Modifica Corsista</p>
                                    <Button variant="ghost" size="sm" className="h-6 text-[9px] font-black uppercase" onClick={() => { setEditingTraineeId(null); setTraineeForm({ name: "", birthPlace: "", birthDate: "", jobRole: "", email: "", phone: "" }); }}>Annulla</Button>
                                  </div>
                                )}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Nominativo</Label><Input value={traineeForm.name} onChange={e=>setTraineeForm({...traineeForm, name:e.target.value})} className="h-9 text-xs" /></div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Luogo di Nascita</Label><Input value={traineeForm.birthPlace} onChange={e=>setTraineeForm({...traineeForm, birthPlace:e.target.value})} className="h-9 text-xs" /></div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Data di Nascita</Label><Input type="date" value={traineeForm.birthDate} onChange={e=>setTraineeForm({...traineeForm, birthDate:e.target.value})} className="h-9 text-xs" /></div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Mansione</Label><Input value={traineeForm.jobRole} onChange={e=>setTraineeForm({...traineeForm, jobRole:e.target.value})} className="h-9 text-xs" /></div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Telefono</Label><Input value={traineeForm.phone} onChange={e=>setTraineeForm({...traineeForm, phone:e.target.value})} className="h-9 text-xs" /></div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Email</Label><Input type="email" value={traineeForm.email} onChange={e=>setTraineeForm({...traineeForm, email:e.target.value})} className="h-9 text-xs" /></div>
                                </div>
                                <Button size="sm" variant={isEditingCurrent ? "default" : "outline"} className="w-full h-10 rounded-xl font-bold gap-2" onClick={() => handleAddOrUpdateTrainee(item.id)}>
                                  {isEditingCurrent ? <Check className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                                  {isEditingCurrent ? "Salva Modifiche" : "Aggiungi Corsista"}
                                </Button>
                              </div>
                            </div>
                          )}
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => wizardStep > 1 ? setStep(wizardStep - 1) : setIsNewDeadlineOpen(false)}>{wizardStep === 1 ? "Annulla" : "Indietro"}</Button>
              <div className="flex gap-3">
                {wizardStep === 3 && (<Button onClick={handleFinalizeSchedule} className="font-black px-12 rounded-2xl h-14 shadow-lg shadow-primary/20 bg-primary text-white hover:bg-primary/90">Conferma Pianificazione</Button>)}
                {wizardStep < 3 && (<Button onClick={() => setStep(wizardStep + 1)} disabled={(wizardStep === 1 && !selectedClientId) || (wizardStep === 2 && plannedItems.length === 0)} className="font-black px-12 rounded-2xl h-14 gap-2">Prosegui <ArrowRight className="h-5 w-5" /></Button>)}
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Selezione Servizio Catalogo */}
        <Dialog open={isServiceModalOpen} onOpenChange={setIsServiceModalOpen}>
          <DialogContent className="sm:max-w-[1100px] h-[85vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 flex flex-row items-center justify-between">
              <div className="flex items-center gap-4"><div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><Layers className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">Catalogo Servizi</DialogTitle><p className="text-[10px] font-black uppercase text-primary">Seleziona la prestazione da pianificare</p></div></div>
              <div className="relative w-72"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Cerca nel catalogo..." className="pl-9 h-10 border-none bg-slate-100 shadow-inner rounded-xl" value={serviceSearch} onChange={e=>setServiceSearch(e.target.value)} /></div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex">
              <div className="w-72 border-r bg-slate-50/50 p-6 flex flex-col gap-4">
                <Label className="text-[10px] font-black uppercase text-slate-400 px-2 tracking-widest">Categorie</Label>
                <ScrollArea className="flex-1">
                  <div className="space-y-1 pr-4">
                    <Button 
                      variant={selectedCategory === 'all' ? 'default' : 'ghost'} 
                      className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left whitespace-normal leading-tight" 
                      onClick={()=>{setSelectedCategory('all'); setSelectedWizardSubcategory('all');}}
                    >
                      Tutte le categorie
                    </Button>
                    {categories.map(cat => (
                      <Button 
                        key={cat.id} 
                        variant={selectedCategory === cat.name ? 'default' : 'ghost'} 
                        className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left whitespace-normal leading-tight" 
                        onClick={()=>{setSelectedCategory(cat.name); setSelectedWizardSubcategory('all');}}
                      >
                        {cat.name}
                      </Button>
                    ))}
                  </div>
                </ScrollArea>
              </div>
              
              <div className="flex-1 flex flex-col min-h-0 bg-white">
                {selectedCategory !== 'all' && (
                  <div className="px-8 py-4 border-b bg-white flex flex-wrap gap-2">
                    <Button 
                      variant={selectedWizardSubcategory === 'all' ? 'default' : 'outline'} 
                      size="sm" 
                      onClick={() => setSelectedWizardSubcategory('all')}
                      className="h-7 text-[9px] font-black uppercase rounded-full"
                    >
                      Tutte
                    </Button>
                    {categories.find(c => c.name === selectedCategory)?.subcategories.map((sub, idx) => (
                      <Button 
                        key={idx} 
                        variant={selectedWizardSubcategory === sub ? 'default' : 'outline'} 
                        size="sm" 
                        onClick={() => setSelectedWizardSubcategory(sub)}
                        className="h-7 text-[9px] font-black uppercase rounded-full"
                      >
                        {sub}
                      </Button>
                    ))}
                  </div>
                )}

                <ScrollArea className="flex-1 p-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {catalogServices
                      .filter(s => (selectedCategory === 'all' || s.category === selectedCategory) && 
                                   (selectedWizardSubcategory === 'all' || s.subcategory === selectedWizardSubcategory) &&
                                   s.name.toLowerCase().includes(serviceSearch.toLowerCase()))
                      .map(service => (
                        <Card key={service.id} className="p-5 bg-white border-2 border-transparent hover:border-primary/20 hover:bg-primary/[0.02] cursor-pointer transition-all group" onClick={()=>{handleAddService(service); setIsServiceModalOpen(false);}}>
                          <div className="flex justify-between items-center"><div className="space-y-1"><p className="font-black uppercase text-xs text-slate-800">{service.name}</p><p className="text-[10px] font-bold text-muted-foreground uppercase">{service.category} • {service.subcategory}</p></div><ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-primary" /></div>
                        </Card>
                      ))}
                  </div>
                </ScrollArea>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal Campionamento Tecnico */}
        <Dialog open={isSamplingModalOpen} onOpenChange={setIsSamplingModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-blue-50/50">
              <div className="flex items-center gap-4"><div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg"><Beaker className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">Campionamento</DialogTitle><p className="text-[10px] font-black uppercase text-blue-600">Pianificazione prelievi tecnici</p></div></div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Tipologia Campionamento</Label>
                <Tabs value={samplingType} onValueChange={(v:any)=>setSamplingType(v)}>
                  <TabsList className="grid grid-cols-3 bg-slate-100 p-1 rounded-xl">
                    <TabsTrigger value="tamponi" className="font-bold text-[10px] uppercase">Tamponi</TabsTrigger>
                    <TabsTrigger value="acqua" className="font-bold text-[10px] uppercase">Acqua</TabsTrigger>
                    <TabsTrigger value="alimenti" className="font-bold text-[10px] uppercase">Alimenti</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Analisi da Pianificare</Label>
                <Select value={samplingAnalysisId} onValueChange={setSamplingAnalysisId}>
                  <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold"><SelectValue placeholder="Seleziona analisi..." /></SelectTrigger>
                  <SelectContent>{(inspectionSettings[samplingType] || []).map(a => (<SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>))}</SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold rounded-2xl h-12" onClick={()=>setIsSamplingModalOpen(false)}>Annulla</Button>
              <Button onClick={handleAddSampling} disabled={!samplingAnalysisId} className="bg-blue-600 hover:bg-blue-700 text-white font-black px-10 rounded-xl h-12 shadow-lg shadow-blue-100">Aggiungi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Importa Corsisti */}
        <Dialog open={isImportTraineeModalOpen} onOpenChange={setIsImportTraineeModalOpen}>
          <DialogContent className="sm:max-w-[600px] max-h-[80vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <DialogTitle className="text-xl font-black flex items-center gap-2 uppercase tracking-tight">
                <Users className="h-6 w-6 text-primary" /> Seleziona Corsisti da Importare
              </DialogTitle>
              <DialogDescription className="text-[10px] font-bold uppercase text-primary">Attingi dai partecipanti della lavorazione o dallo storico</DialogDescription>
            </DialogHeader>
            <ScrollArea className="flex-1 p-6">
              <div className="grid gap-3">
                {previousTraineesOfClient.map((t) => (
                  <div key={t.id} className={cn("p-4 rounded-xl border transition-all flex items-center gap-4 cursor-pointer", selectedImportTraineeIds.includes(t.id!) ? "bg-primary/5 border-primary ring-1 ring-primary/10" : "bg-white border-slate-100 hover:border-primary/20")} onClick={() => {
                    if (selectedImportTraineeIds.includes(t.id!)) setSelectedImportTraineeIds(selectedImportTraineeIds.filter(id => id !== t.id));
                    else setSelectedImportTraineeIds([...selectedImportTraineeIds, t.id!]);
                  }}>
                    <Checkbox checked={selectedImportTraineeIds.includes(t.id!)} onCheckedChange={() => {}} />
                    <div className="flex-1">
                      <p className="text-sm font-black uppercase text-slate-800">{t.name}</p>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">{t.jobRole} • {t.birthPlace} ({t.birthDate ? safeFormatDate(t.birthDate) : '-'})</p>
                    </div>
                  </div>
                ))}
                {previousTraineesOfClient.length === 0 && (
                  <div className="text-center py-12 opacity-30 italic text-sm">Nessun corsista trovato nella sessione o nello storico.</div>
                )}
              </div>
            </ScrollArea>
            <DialogFooter className="p-6 border-t bg-slate-50/50 flex justify-between">
              <Button variant="ghost" className="font-bold rounded-xl" onClick={() => setIsImportTraineeModalOpen(false)}>Annulla</Button>
              <Button onClick={handleImportSelectedTrainees} disabled={selectedImportTraineeIds.length === 0} className="font-black rounded-xl px-10 gap-2">Importa Selezionati ({selectedImportTraineeIds.length})</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Richiesta Rettifica */}
        <Dialog open={isRectifyModalOpen} onOpenChange={setIsRectifyModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-amber-50/50">
              <div className="flex items-center gap-4"><div className="p-3 bg-amber-500 text-white rounded-2xl shadow-lg"><AlertTriangle className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">Richiedi Rettifica</DialogTitle><p className="text-[10px] font-black uppercase text-amber-600">Segnalazione variazioni all'ufficio</p></div></div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 space-y-1">
                <p className="text-[10px] font-black uppercase text-amber-700">Oggetto della richiesta</p>
                <p className="text-sm font-bold text-slate-700">{targetRectifyItem?.serviceName} - {targetRectifyItem?.clientName}</p>
                {targetRectifyItem?.traineeName && (
                  <p className="text-[10px] font-black uppercase text-primary">Corsista: {targetRectifyItem.traineeName}</p>
                )}
              </div>
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase text-slate-500">Motivazione della Rettifica *</Label>
                <Textarea placeholder="Descrivi qui le variazioni necessarie (es. cambio data, disdetta corsista, etc...)" className="min-h-[150px] rounded-2xl border-none bg-slate-50 shadow-inner p-4 text-sm font-medium" value={rectifyReason} onChange={e=>setRectifyReason(e.target.value)} />
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-amber-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold h-12 px-8 rounded-xl" onClick={()=>setIsRectifyModalOpen(false)}>Annulla</Button>
              <Button onClick={handleSendRectification} disabled={!rectifyReason.trim() || isSendingRectify} className="bg-amber-600 hover:bg-amber-700 text-white font-black px-10 rounded-xl h-12 shadow-lg shadow-amber-100 gap-2">
                {isSendingRectify ? <Loader2 className="h-4 w-4 animate-spin" /> : <Edit2 className="h-4 w-4" />} Invia Richiesta
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Input File Hidden per AI Scan */}
        <input 
          type="file" 
          className="hidden" 
          ref={traineeFileInputRef} 
          accept="image/*" 
          onChange={handleTraineeAiScan} 
        />
        <input 
          type="file" 
          className="hidden" 
          ref={traineeExcelInputRef} 
          accept=".xlsx,.xls" 
          onChange={(e) => targetTraineeItemId && handleTraineeExcelImport(e, targetTraineeItemId)} 
        />
      </div>
    </DashboardLayout>
  );
}
