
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
import { useChat } from "@/lib/contexts/ChatContext";
import { useUser } from "@/firebase";
import { useMemo, useState, useEffect } from "react";
import { format, isWithinInterval, parseISO, addMonths, startOfDay, endOfDay, startOfMonth, endOfMonth, isValid, differenceInMonths } from "date-fns";
import { 
  Building2, 
  Search, 
  X, 
  PlusCircle, 
  ChevronRight, 
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  Check, 
  Calendar, 
  Briefcase, 
  ListChecks, 
  FileText, 
  Loader2, 
  ArrowRight,
  ClipboardList,
  FlaskConical,
  Droplets,
  Pizza,
  Plus,
  Trash2,
  CalendarRange,
  Zap,
  GraduationCap,
  Users,
  UserPlus,
  Mail,
  Phone,
  LayoutGrid,
  Beaker,
  User as UserIcon,
  Settings2,
  AlertTriangle,
  FileEdit,
  MapPin,
  Map as MapIcon,
  Edit2,
  Send,
  Euro,
  RefreshCw,
  Link2,
  Clock,
  MessageSquare,
  Info,
  Tag,
  Layers
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle, 
  AlertDialogTrigger 
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Contract, ContractLineItem, Service, Category, TraineeInfo } from "@/lib/types";
import { useRouter } from "next/navigation";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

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
  duration: number; // in months
  startDate: string;
  repetitions: number;
  price: number;
  trainees?: TraineeInfo[];
  description?: string;
  reconciled?: boolean;
}

export default function ScadenzarioPage() {
  const { jobs, addJob, updateJob } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { sendMessage } = useChat();
  const { services: catalogServices, categories, inspectionSettings } = useServices();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  
  const [isMounted, setIsMounted] = useState(false);

  // Filter States
  const [searchClient, setSearchClient] = useState("");
  const [searchTrainee, setSearchTrainee] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [regionFilter, setRegionFilter] = useState("all");
  const [provinceFilter, setProvinceFilter] = useState("all");
  const [consultantFilter, setConsultantFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [subcategoryFilter, setSubcategoryFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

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

  // Selection State
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>("all");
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
  const [syncFuture, setSyncFuture] = useState(true);

  // Rectification Modal State
  const [isRectifyModalOpen, setIsRectifyModalOpen] = useState(false);
  const [rectifyReason, setRectifyReason] = useState("");
  const [targetRectifyItem, setTargetRectifyItem] = useState<any>(null);
  const [isSendingRectify, setIsSendingRectify] = useState(false);

  // Trainee Form State
  const [traineeForm, setTraineeForm] = useState<TraineeInfo>({
    name: "",
    birthPlace: "",
    birthDate: "",
    jobRole: "",
    email: "",
    phone: ""
  });

  useEffect(() => {
    setIsMounted(true);
    setStartDateRange();
  }, []);

  const setStartDateRange = () => {
    const now = new Date();
    setDateFrom(format(startOfMonth(now), 'yyyy-MM-dd'));
    setDateTo(format(endOfMonth(now), 'yyyy-MM-dd'));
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
            originalItem: item
          });
        });
      }
    });
    return items;
  }, [jobs, clients, currentUserProfile, isMounted, users, catalogServices, accessibleClients]);

  const filteredItems = useMemo(() => {
    return allPendingItems.filter(item => {
      const matchesClient = item.clientName.toLowerCase().includes(searchClient.toLowerCase());
      const matchesTrainee = !searchTrainee || (item.traineeName || "").toLowerCase().includes(searchTrainee.toLowerCase());
      const matchesStatus = statusFilter === "all" || item.status === statusFilter;
      const matchesConsultant = consultantFilter === "all" || item.consultantId === consultantFilter;
      const matchesCategory = categoryFilter === "all" || item.category === categoryFilter;
      const matchesSubcategory = subcategoryFilter === "all" || item.subcategory === subcategoryFilter;
      
      const clientProvince = item.clientProvince?.toUpperCase() || "";
      const clientRegion = PROVINCE_TO_REGION[clientProvince] || "";
      
      const matchesRegion = regionFilter === "all" || clientRegion === regionFilter;
      const matchesProvince = provinceFilter === "all" || clientProvince === provinceFilter;

      let matchesDate = true;
      try {
        const itemDate = parseISO(item.deadline);
        const start = startOfDay(parseISO(dateFrom || "1970-01-01"));
        const end = endOfDay(parseISO(dateTo || "2100-01-01"));
        matchesDate = isWithinInterval(itemDate, { start, end });
      } catch (e) { matchesDate = true; }
      
      return matchesClient && matchesTrainee && matchesStatus && matchesConsultant && matchesRegion && matchesProvince && matchesDate && matchesCategory && matchesSubcategory;
    }).sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [allPendingItems, searchClient, searchTrainee, statusFilter, consultantFilter, regionFilter, provinceFilter, dateFrom, dateTo, categoryFilter, subcategoryFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchClient, searchTrainee, statusFilter, consultantFilter, regionFilter, provinceFilter, dateFrom, dateTo, pageSize, categoryFilter, subcategoryFilter]);

  const paginatedItems = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredItems.slice(startIndex, startIndex + pageSize);
  }, [filteredItems, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredItems.length / pageSize);

  const uniqueProvinces = useMemo(() => {
    return Array.from(new Set(allPendingItems.map(i => i.clientProvince?.toUpperCase()).filter(Boolean))).sort();
  }, [allPendingItems]);

  const resetWizard = () => {
    setStep(1);
    setSelectedClientId("");
    setClientSearch("");
    setPlannedItems([]);
    setItemsToReconcile([]);
    setSelectedCategory("all");
    setSelectedSubcategory("all");
    setTraineeForm({ name: "", birthPlace: "", birthDate: "", jobRole: "", email: "", phone: "" });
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

    if (newPlannedItems.length > 0 || reconcilable.length > 0) {
      toast({ 
        title: "Dati Contratto Rilevati", 
        description: `Trovati ${newPlannedItems.length} nuovi servizi e ${reconcilable.length} da riconciliare.` 
      });
    }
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
    toast({ title: "Servizio Aggiunto", description: `"${service.name}" aggiunto alla pianificazione.` });
  };

  const handleAddSampling = () => {
    if (!samplingAnalysisId) {
      toast({ title: "Attenzione", description: "Seleziona un tipo di analisi.", variant: "destructive" });
      return;
    }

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
    toast({ title: "Campionamento Aggiunto", description: `Pianificazione ${samplingType} aggiunta.` });
  };

  const handleUpdatePlannedItem = (id: string, updates: Partial<PlannedItem>) => {
    setPlannedItems(plannedItems.map(item => item.id === id ? { ...item, ...updates } : item));
  };

  const handleRemovePlannedItem = (id: string) => {
    setPlannedItems(plannedItems.filter(item => item.id !== id));
  };

  const handleDeleteMovement = (jobId: string, itemIndex: number) => {
    const job = jobs.find(j => j.id === jobId);
    if (!job || !job.items) return;
    
    const nextItems = job.items.filter((_, idx) => idx !== itemIndex);
    updateJob(jobId, { items: nextItems });
    toast({ title: "Movimento Eliminato" });
  };

  const handleAddTrainee = (itemId: string) => {
    if (!traineeForm.name) return;
    const item = plannedItems.find(i => i.id === itemId);
    if (!item) return;

    const newTrainee = { ...traineeForm, id: `TRN-${Date.now()}` };
    const updatedTrainees = [...(item.trainees || []), newTrainee];
    handleUpdatePlannedItem(itemId, { trainees: updatedTrainees });
    setTraineeForm({ name: "", birthPlace: "", birthDate: "", jobRole: "", email: "", phone: "" });
  };

  const handleRemoveTrainee = (itemId: string, traineeId: string) => {
    const item = plannedItems.find(i => i.id === itemId);
    if (!item) return;
    handleUpdatePlannedItem(itemId, { trainees: item.trainees?.filter(t => t.id !== traineeId) });
  };

  const handleFinalizeSchedule = () => {
    if (!selectedClientId || (plannedItems.length === 0 && itemsToReconcile.length === 0) || !currentUserProfile) return;

    const allMovements: ContractLineItem[] = [];

    plannedItems.forEach(item => {
      let currentDeadline = parseISO(item.startDate);
      for (let i = 0; i < item.repetitions; i++) {
        if (item.trainees && item.trainees.length > 0) {
          item.trainees.forEach(trainee => {
            allMovements.push({
              serviceId: item.serviceId,
              name: item.name,
              description: item.description,
              qty: 1,
              price: item.price,
              taxRate: 22,
              status: 'pending',
              plannedDeadline: format(currentDeadline, 'yyyy-MM-dd'),
              trainees: [trainee]
            });
          });
        } else {
          allMovements.push({
            serviceId: item.serviceId,
            name: item.name,
            description: item.description,
            qty: 1,
            price: item.price,
            taxRate: 22,
            status: 'pending',
            plannedDeadline: format(currentDeadline, 'yyyy-MM-dd'),
            trainees: []
          });
        }
        currentDeadline = addMonths(currentDeadline, item.duration);
      }
    });

    const newJob: Contract = {
      id: `SCD-${Date.now()}`,
      clientId: selectedClientId,
      title: `Pianificazione Ricorrente`,
      status: 'scheduled',
      type: 'manutenzione',
      startDate: format(new Date(), 'yyyy-MM-dd'),
      value: 0,
      clauses: [],
      createdBy: currentUserProfile.id,
      items: allMovements
    };

    if (allMovements.length > 0) {
      addJob(JSON.parse(JSON.stringify(newJob)));
      toast({ title: "Scadenze Salvate", description: `Inseriti ${allMovements.length} movimenti nello scadenzario.` });
    } else {
      toast({ title: "Aggiornamento Completato", description: "Riconciliazione movimenti effettuata." });
    }

    setIsNewDeadlineOpen(false);
    resetWizard();
  };

  const handleSaveManagement = () => {
    if (!selectedManageItem || !currentUserProfile) return;

    const job = jobs.find(j => j.id === selectedManageItem.jobId);
    if (!job || !job.items) return;

    let nextItems = [...job.items];
    const itemIdx = selectedManageItem.itemIndex;
    const oldDeadline = selectedManageItem.deadline;
    const currentServiceId = selectedManageItem.serviceId;
    const currentTraineeName = selectedManageItem.traineeName;

    const currentItem = { ...nextItems[itemIdx] };
    
    if (newStatus === 'not_renewed') {
      if (!nonRenewalReason.trim()) {
        toast({ title: "Attenzione", description: "Inserisci la motivazione del non rinnovo.", variant: "destructive" });
        return;
      }
      
      currentItem.status = 'not_renewed';
      currentItem.nonRenewalReason = nonRenewalReason.trim();

      nextItems = nextItems.filter((item, idx) => {
        if (idx === itemIdx) return true;
        const isFuture = item.plannedDeadline && item.plannedDeadline > oldDeadline;
        const isSameService = item.serviceId === currentServiceId;
        const isSameTrainee = (!currentTraineeName && (!item.trainees || item.trainees.length === 0)) || 
                              (item.trainees && item.trainees.length > 0 && item.trainees[0].name === currentTraineeName);
        return !(isFuture && isSameService && isSameTrainee);
      });
    } else {
      currentItem.status = newStatus as any;
    }

    // Auto-Rescheduling: If marked as completed, create the next one if it doesn't exist
    if (newStatus === 'completed') {
      const durationMonths = parseInt(editDuration) || 12;
      
      // Check if a future pending item for this service/trainee already exists
      const futureExists = nextItems.some((item, idx) => {
        if (idx === itemIdx) return false;
        const isFuture = item.plannedDeadline && item.plannedDeadline > oldDeadline;
        const isSameService = item.serviceId === currentServiceId;
        const isSameTrainee = (!currentTraineeName && (!item.trainees || item.trainees.length === 0)) || 
                              (item.trainees && item.trainees.length > 0 && item.trainees[0].name === currentTraineeName);
        const isPending = item.status === 'pending';
        return isFuture && isSameService && isSameTrainee && isPending;
      });

      if (!futureExists) {
        const baseDate = parseISO(editDeadline || oldDeadline);
        const nextDate = addMonths(baseDate, durationMonths);
        
        const nextOccurrence: ContractLineItem = {
          ...currentItem,
          status: 'pending',
          plannedDeadline: format(nextDate, 'yyyy-MM-dd'),
          completionNotes: undefined,
          completionAttachments: undefined,
          suspensionInfo: undefined
        };
        
        nextItems.push(nextOccurrence);
        toast({ title: "Nuova Scadenza Generata", description: `Pianificata prossima ricorrenza per il ${format(nextDate, 'dd/MM/yyyy')}` });
      }
    }

    if (isAdminOrOffice) {
      currentItem.plannedDeadline = editDeadline;
      currentItem.price = parseFloat(editPrice) || 0;
      currentItem.assignmentNotes = editNotes;

      if (syncFuture && newStatus !== 'not_renewed') {
        const durationMonths = parseInt(editDuration) || 12;
        let baseDate = parseISO(editDeadline);
        
        const futureItemsIndices = nextItems
          .map((item, idx) => ({ item, idx }))
          .filter(({ item, idx }) => {
            if (idx === itemIdx) return false;
            const isFuture = item.plannedDeadline && item.plannedDeadline > oldDeadline;
            const isSameService = item.serviceId === currentServiceId;
            const isSameTrainee = (!currentTraineeName && (!item.trainees || item.trainees.length === 0)) || 
                                  (item.trainees && item.trainees.length > 0 && item.trainees[0].name === currentTraineeName);
            const isPending = item.status === 'pending';
            return isFuture && isSameService && isSameTrainee && isPending;
          })
          .sort((a, b) => (a.item.plannedDeadline || "").localeCompare(b.item.plannedDeadline || ""))
          .map(x => x.idx);

        futureItemsIndices.forEach((idx, i) => {
          const nextDate = addMonths(baseDate, durationMonths * (i + 1));
          nextItems[idx] = {
            ...nextItems[idx],
            plannedDeadline: format(nextDate, 'yyyy-MM-dd'),
            price: currentItem.price 
          };
        });
      }
    }

    nextItems[itemIdx] = currentItem;
    updateJob(job.id, { items: nextItems });
    setIsManageModalOpen(false);
    setSelectedManageItem(null);
    setNewStatus("");
    setNonRenewalReason("");
    toast({ title: "Scadenza Aggiornata", description: "Le modifiche sono state salvate correttamente." });
  };

  const handleSendRectification = () => {
    if (!targetRectifyItem || !rectifyReason.trim() || !currentUserProfile) return;

    setIsSendingRectify(true);
    try {
      const msgText = `RICHIESTA RETTIFICA SCADENZA:\nCliente: ${targetRectifyItem.clientName}\nServizio: ${targetRectifyItem.serviceName}\nScadenza: ${format(parseISO(targetRectifyItem.deadline), 'dd/MM/yyyy')}\n\nMotivazione: ${rectifyReason.trim()}`;
      
      const recipients = users.filter(u => u.role === 'ufficio' || u.role === 'superadmin');
      recipients.forEach(r => {
        if (r.id !== authUser?.uid) {
          sendMessage(r.id, msgText, 'direct');
        }
      });

      toast({ title: "Richiesta Inviata in Chat", description: "L'ufficio è stato notificato tramite messaggio diretto." });
      setIsRectifyModalOpen(false);
      setRectifyReason("");
      setTargetRectifyItem(null);
    } catch (err) {
      toast({ title: "Errore", description: "Impostibile inviare la richiesta.", variant: "destructive" });
    } finally {
      setIsSendingRectify(false);
    }
  };

  const openManageModal = (item: any) => {
    setSelectedManageItem(item);
    setNewStatus(item.status);
    setEditDeadline(item.deadline);
    setEditPrice(item.price.toString());
    setEditNotes(item.originalItem?.assignmentNotes || "");
    const service = catalogServices.find(s => s.id === item.serviceId);
    setEditDuration(service?.duration && service.duration !== 'none' ? service.duration : "12");
    setIsManageModalOpen(true);
  };

  const currentCategoryObj = useMemo(() => categories.find(c => c.name === selectedCategory), [categories, selectedCategory]);
  const availableSubcategoriesInModal = useMemo(() => currentCategoryObj?.subcategories || [], [currentCategoryObj]);

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tighter mb-2">Scadenzario Centrale</h1><p className="text-muted-foreground font-medium text-sm">Monitoraggio delle scadenze operative per i clienti assegnati.</p></div>
          {isAdminOrOffice && (
            <Button className="rounded-xl shadow-lg h-11 px-6 gap-2" onClick={() => setIsNewDeadlineOpen(true)}>
              <PlusCircle className="h-5 w-5" /> Nuova Scadenza
            </Button>
          )}
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 items-end">
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Ragione Sociale</Label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Cerca cliente..." className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs font-bold" value={searchClient} onChange={e=>setSearchClient(e.target.value)} />
              </div>
            </div>
            
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Cerca Corsista</Label>
              <div className="relative">
                <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Nome partecipante..." className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs font-bold" value={searchTrainee} onChange={e=>setSearchTrainee(e.target.value)} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Regione</Label>
              <Select value={regionFilter} onValueChange={setRegionFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold"><SelectValue placeholder="Tutte" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutte le regioni</SelectItem>
                  {REGIONS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Provincia</Label>
              <Select value={provinceFilter} onValueChange={setProvinceFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold"><SelectValue placeholder="Tutte" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutte le province</SelectItem>
                  {uniqueProvinces.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {currentUserProfile?.role !== 'consulente' && (
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Consulente</Label>
                <Select value={consultantFilter} onValueChange={setConsultantFilter}>
                  <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold"><SelectValue placeholder="Tutti" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti i consulenti</SelectItem>
                    {users
                      .filter(u => {
                        if (currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio') {
                          return u.role !== 'ufficio';
                        }
                        if (currentUserProfile?.role === 'capo area') {
                          return u.id === currentUserProfile.id || (currentUserProfile.managedConsultantIds || []).includes(u.id);
                        }
                        return false;
                      })
                      .map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)
                    }
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Categoria</Label>
              <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setSubcategoryFilter("all"); }}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold">
                  <div className="flex items-center gap-2">
                    <Tag className="h-3 w-3" />
                    <SelectValue placeholder="Tutte" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutte le categorie</SelectItem>
                  {categories.map(c => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Sottocategoria</Label>
              <Select value={subcategoryFilter} onValueChange={setSubcategoryFilter} disabled={categoryFilter === "all"}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold">
                  <SelectValue placeholder="Tutte" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutte le sottocategorie</SelectItem>
                  {categories.find(c => c.name === categoryFilter)?.subcategories.map(s => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Stato Scadenza</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold"><SelectValue placeholder="Tutti" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutti gli stati</SelectItem>
                  <SelectItem value="pending">In Attesa</SelectItem>
                  <SelectItem value="in_progress">In Corso</SelectItem>
                  <SelectItem value="completed">Eseguito</SelectItem>
                  <SelectItem value="not_renewed">Non Rinnovato</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Dal</Label>
              <Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold" />
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Al</Label>
              <Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold" />
            </div>

            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => { 
                setStartDateRange();
                setSearchClient(""); 
                setSearchTrainee(""); 
                setStatusFilter("all"); 
                setRegionFilter("all"); 
                setProvinceFilter("all"); 
                setConsultantFilter("all"); 
                setCategoryFilter("all");
                setSubcategoryFilter("all");
              }} className="text-[10px] font-black uppercase gap-2 h-10 px-4">
                <X className="h-3 w-3" /> Reset
              </Button>
            </div>
          </div>
        </Card>

        <Card className="shadow-sm border-none bg-white overflow-hidden">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50 h-12">
                  <TableHead className="font-bold uppercase text-[10px] pl-6">Scadenza</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Stato</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Cliente</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Consulente</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Prestazione / Corsista</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Importo</TableHead>
                  <TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedItems.map((item) => (
                  <TableRow key={item.uniqueId} className="hover:bg-slate-50/50 transition-colors group">
                    <TableCell className="pl-6">
                      <div className="flex flex-col">
                        <span className="font-black text-sm text-primary">{format(parseISO(item.deadline), 'dd/MM/yyyy')}</span>
                        <span className="text-[9px] uppercase font-bold text-slate-400">Protocollo {item.jobId}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {item.status === 'completed' ? <Badge className="bg-green-600 uppercase text-[9px] font-black">Eseguito</Badge> : 
                       item.status === 'in_progress' ? <Badge variant="outline" className="text-blue-600 border-blue-200 bg-blue-50 uppercase text-[9px] font-black">In Corso</Badge> : 
                       item.status === 'not_renewed' ? <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50 uppercase text-[9px] font-black">Non Rinnovato</Badge> :
                       <Badge variant="outline" className="text-slate-500 uppercase text-[9px] font-black">In Attesa</Badge>}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-bold text-sm text-slate-700 uppercase">{item.clientName}</span>
                        <span className="text-[9px] font-black text-muted-foreground uppercase">{item.clientCity} ({item.clientProvince})</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-[10px] font-black uppercase text-slate-500">{item.consultantName}</span>
                    </TableCell>
                    <TableCell className="text-xs font-bold text-slate-600 uppercase">
                      <div className="flex flex-col">
                        <span className="truncate max-w-[200px]">{item.serviceName}</span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <Badge variant="secondary" className="text-[8px] font-black uppercase bg-slate-100 text-slate-500 border-none px-1.5 h-3.5">{item.category}</Badge>
                          {item.subcategory && <span className="text-[8px] text-muted-foreground font-bold">• {item.subcategory}</span>}
                        </div>
                        {item.traineeName && (
                          <span className="text-[9px] font-black text-primary mt-1 border-l-2 border-primary/20 pl-1.5 uppercase">
                            Corsista: {item.traineeName}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs font-black text-slate-700">€{item.price?.toLocaleString('it-IT')}</span>
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      <div className="flex justify-end gap-1">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-primary" 
                          onClick={() => openManageModal(item)}
                          title={isAdminOrOffice ? "Gestione" : "Dettaglio (Sola Lettura)"}
                        >
                          <Settings2 className="h-4 w-4" />
                        </Button>
                        
                        {isConsultantOrCapo && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-amber-600"
                            onClick={() => { setTargetRectifyItem(item); setIsRectifyModalOpen(true); }}
                            title="Richiedi Rettifica"
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                        )}

                        {isAdminOrOffice && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" title="Elimina"><Trash2 className="h-4 w-4" /></Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                              <AlertDialogHeader>
                                <div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div>
                                <AlertDialogTitle className="text-2xl font-black">Elimina Movimento</AlertDialogTitle>
                                <AlertDialogDescription className="text-sm font-medium text-slate-600">
                                  Sei sicuro di voler eliminare definitivamente questa singola scadenza del <strong>{format(parseISO(item.deadline), 'dd/MM/yyyy')}</strong>?<br/>L'operazione non influenzerà le altre pianificazioni.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2">
                                <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDeleteMovement(item.jobId, item.itemIndex)} className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8">Conferma Eliminazione</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {paginatedItems.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="h-48 text-center text-muted-foreground italic">Nessuna scadenza trovata.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            <div className="p-6 border-t bg-slate-50/30 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="text-xs font-bold text-slate-500">
                  Mostrati {paginatedItems.length} di {filteredItems.length} movimenti
                </div>
                <div className="flex items-center gap-2">
                  <Label className="text-[10px] font-black uppercase text-slate-400">Righe per pagina:</Label>
                  <Select value={pageSize.toString()} onValueChange={(v) => setPageSize(parseInt(v))}>
                    <SelectTrigger className="h-8 w-20 text-xs font-bold bg-white border-slate-200">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[10, 20, 50, 100].map(size => (
                        <SelectItem key={size} value={size.toString()}>{size}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg bg-white" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>
                  <ChevronsLeft className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg bg-white" onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} disabled={currentPage === 1}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="flex items-center gap-1.5 mx-2">
                  <span className="text-xs font-black text-primary px-2 py-1 bg-primary/5 rounded-md">{currentPage}</span>
                  <span className="text-xs font-bold text-slate-400">/</span>
                  <span className="text-xs font-bold text-slate-400">{totalPages || 1}</span>
                </div>
                <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg bg-white" onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} disabled={currentPage === totalPages || totalPages === 0}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg bg-white" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || totalPages === 0}>
                  <ChevronsRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Dialog open={isManageModalOpen} onOpenChange={setIsManageModalOpen}>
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
                            <Input 
                              type="date" 
                              value={editDeadline} 
                              onChange={e => setEditDeadline(e.target.value)} 
                              className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-slate-500">Importo (€)</Label>
                            <div className="relative">
                              <Euro className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                              <Input 
                                type="number" 
                                value={editPrice} 
                                onChange={e => setEditPrice(e.target.value)} 
                                className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-black pl-9 text-primary"
                              />
                            </div>
                          </div>
                        </>
                      ) : (
                        <div className="space-y-1">
                          <Label className="text-[10px] font-black uppercase text-slate-400">Data Prevista</Label>
                          <p className="font-black text-primary text-sm">{selectedManageItem?.deadline && format(parseISO(selectedManageItem.deadline), 'dd/MM/yyyy')}</p>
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
                          <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold">
                            <SelectValue />
                          </SelectTrigger>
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
                        <Textarea 
                          value={editNotes} 
                          onChange={e => setEditNotes(e.target.value)} 
                          placeholder="Annotazioni interne o note per l'ufficio..."
                          className="min-h-[100px] rounded-xl bg-slate-50 border-none shadow-inner text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {isAdminOrOffice && newStatus !== 'not_renewed' && (
                  <div className="p-6 bg-primary/5 rounded-[2rem] border border-primary/10 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-primary">
                        <RefreshCw className="h-4 w-4" />
                        <Label className="text-[10px] font-black uppercase tracking-widest">Frequenza e Cadenza</Label>
                      </div>
                      <Switch checked={syncFuture} onCheckedChange={setSyncFuture} />
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-top-2">
                      <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-slate-500">Cadenza Servizio (Frequenza Mesi)</Label>
                        <Select value={editDuration} onValueChange={setEditDuration}>
                          <SelectTrigger className="h-10 rounded-xl bg-white shadow-sm border-slate-200 font-bold">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {Array.from({ length: 60 }, (_, i) => i + 1).map(m => (
                              <SelectItem key={m} value={m.toString()}>{m} Mesi</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      {syncFuture && (
                        <Alert className="bg-white border-primary/20 py-2">
                          <Info className="h-3 w-3 text-primary" />
                          <AlertDescription className="text-[9px] text-slate-600 font-medium">
                            La data delle scadenze future verrà ricalcolata a cascata partendo dalla nuova data impostata ({editDeadline}).
                          </AlertDescription>
                        </Alert>
                      )}
                    </div>
                  </div>
                )}

                {selectedManageItem?.traineeName && (
                  <div className="space-y-4 p-6 bg-slate-50 rounded-3xl border border-slate-100 shadow-inner">
                    <Label className="text-[10px] font-black uppercase text-primary flex items-center gap-2 tracking-widest">
                      <Users className="h-4 w-4" /> Anagrafica Corsista
                    </Label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-1">
                        <p className="text-[9px] font-black text-slate-400 uppercase">Nominativo</p>
                        <p className="text-sm font-black uppercase text-slate-700">{selectedManageItem.traineeName}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[9px] font-black text-slate-400 uppercase">Mansione</p>
                        <p className="text-sm font-bold uppercase text-slate-600">{selectedManageItem.traineeDetails?.jobRole || 'N/D'}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[9px] font-black text-slate-400 uppercase">Luogo e Data di Nascita</p>
                        <p className="text-xs font-medium text-slate-600 uppercase">
                          {selectedManageItem.traineeDetails?.birthPlace || 'N/D'} 
                          {selectedManageItem.traineeDetails?.birthDate ? ` • ${format(parseISO(selectedManageItem.traineeDetails.birthDate), 'dd/MM/yyyy')}` : ''}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[9px] font-black text-slate-400 uppercase">Contatti Diretti</p>
                        <div className="flex flex-col gap-1">
                          {selectedManageItem.traineeDetails?.email && (
                            <span className="text-[10px] flex items-center gap-1.5 font-bold text-slate-500">
                              <Mail className="h-3 w-3 text-primary" /> {selectedManageItem.traineeDetails.email}
                            </span>
                          )}
                          {selectedManageItem.traineeDetails?.phone && (
                            <span className="text-[10px] flex items-center gap-1.5 font-bold text-slate-500">
                              <Phone className="h-3 w-3 text-primary" /> {selectedManageItem.traineeDetails.phone}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {newStatus === 'not_renewed' && isAdminOrOffice && (
                  <div className="space-y-3 p-6 bg-amber-50 border border-amber-100 rounded-2xl animate-in zoom-in-95">
                    <div className="flex items-center gap-2 text-amber-700 mb-2">
                      <AlertTriangle className="h-4 w-4" />
                      <p className="text-[10px] font-black uppercase">Attenzione: Procedura di disdetta</p>
                    </div>
                    <Label className="text-[10px] font-black uppercase text-amber-600">Motivazione del non rinnovo *</Label>
                    <Textarea 
                      placeholder="Indica il motivo della disdetta o interruzione del servizio..." 
                      className="min-h-[100px] bg-white border-amber-200"
                      value={nonRenewalReason}
                      onChange={e => setNonRenewalReason(e.target.value)}
                    />
                  </div>
                )}
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => setIsManageModalOpen(false)}>Chiudi</Button>
              {isAdminOrOffice && (
                <Button onClick={handleSaveManagement} className="font-black px-12 rounded-2xl h-14 shadow-lg shadow-primary/20 bg-primary text-white hover:bg-primary/90">
                  Salva Modifiche
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isRectifyModalOpen} onOpenChange={setIsRectifyModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-amber-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-amber-100 text-amber-600 rounded-2xl"><Edit2 className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black">Richiedi Rettifica</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-amber-700 tracking-widest mt-1">Invio segnalazione via Chat</p>
                </div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <p className="text-[9px] font-black uppercase text-slate-400 mb-1">Riferimento Scadenza</p>
                <p className="text-sm font-bold text-slate-700 uppercase">{targetRectifyItem?.clientName}</p>
                <p className="text-xs font-medium text-slate-500">{targetRectifyItem?.serviceName} del {targetRectifyItem?.deadline && format(parseISO(targetRectifyItem.deadline), 'dd/MM/yyyy')}</p>
              </div>

              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Motivazione della Rettifica *</Label>
                <Textarea 
                  placeholder="Descrivi qui le variazioni necessarie..." 
                  className="min-h-[150px] rounded-2xl bg-slate-50 border-none shadow-none focus-visible:ring-0"
                  value={rectifyReason}
                  onChange={e => setRectifyReason(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold rounded-2xl" onClick={() => setIsRectifyModalOpen(false)}>Annulla</Button>
              <Button 
                onClick={handleSendRectification} 
                disabled={!rectifyReason.trim() || isSendingRectify}
                className="bg-amber-600 hover:bg-amber-700 text-white font-black px-10 rounded-xl shadow-lg gap-2"
              >
                {isSendingRectify ? <Loader2 className="h-4 w-4 animate-spin" /> : <Edit2 className="h-4 w-4" />} Invia Richiesta
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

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
                      <Input 
                        placeholder="Cerca cliente..." 
                        className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" 
                        value={clientSearch} 
                        onChange={e => setClientSearch(e.target.value)} 
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {accessibleClients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (
                        <Card 
                          key={c.id} 
                          className={cn(
                            "p-6 border-2 cursor-pointer transition-all hover:shadow-md",
                            selectedClientId === c.id ? "border-primary bg-primary/5 ring-2 ring-primary/5" : "border-transparent bg-white"
                          )}
                          onClick={() => handleSelectClient(c.id)}
                        >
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
                        <Button onClick={() => setIsServiceModalOpen(true)} className="rounded-xl font-bold gap-2">
                          <Plus className="h-4 w-4" /> Servizio Catalogo
                        </Button>
                        <Button onClick={() => setIsSamplingModalOpen(true)} variant="outline" className="rounded-xl font-bold gap-2 border-primary text-primary">
                          <Beaker className="h-4 w-4" /> Campionamento Tecnico
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h4 className="text-[10px] font-black uppercase text-primary tracking-widest px-1">Nuove Pianificazioni</h4>
                      {plannedItems.map((item) => (
                        <Card key={item.id} className="p-5 border-none shadow-sm bg-white flex items-center justify-between group animate-in fade-in slide-in-from-top-2">
                          <div className="flex items-center gap-4">
                            <div className={cn("p-2.5 rounded-xl", item.type === 'service' ? "bg-primary/10 text-primary" : "bg-blue-100 text-blue-600")}>
                              {item.type === 'service' ? <Briefcase className="h-5 w-5" /> : <FlaskConical className="h-5 w-5" />}
                            </div>
                            <div>
                              <p className="font-black text-xs uppercase text-slate-800">{item.name}</p>
                              <Badge variant="outline" className="text-[8px] font-black uppercase bg-slate-50 mt-1">{item.category}</Badge>
                            </div>
                          </div>
                          <Button variant="ghost" size="icon" className="text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemovePlannedItem(item.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </Card>
                      ))}
                    </div>

                    {itemsToReconcile.length > 0 && (
                      <div className="space-y-4">
                        <div className="flex items-center gap-2 px-1">
                          <h4 className="text-[10px] font-black uppercase text-amber-600 tracking-widest">Riconciliazione Movimenti Esistenti</h4>
                          <Badge className="bg-amber-100 text-amber-700 text-[8px] h-4 border-none font-black">{itemsToReconcile.length}</Badge>
                        </div>
                        <div className="space-y-3">
                          {itemsToReconcile.map((item, idx) => (
                            <Card key={idx} className="p-5 border-none shadow-sm bg-white border-l-4 border-amber-400">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                  <div className={cn("p-2.5 bg-amber-50 text-amber-600 rounded-xl")}>
                                    <RefreshCw className="h-5 w-5" />
                                  </div>
                                  <div>
                                    <p className="font-black text-xs uppercase text-slate-800">{item.name}</p>
                                    <div className="flex items-center gap-2 mt-1">
                                      <Badge variant="outline" className="text-[8px] font-black uppercase bg-slate-50">{item.category}</Badge>
                                      <span className="text-[9px] font-bold text-amber-600 flex items-center gap-1">
                                        <Link2 className="h-2.5 w-2.5" /> Già Pianificato
                                      </span>
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-3">
                                  <Checkbox id={`recon-${idx}`} checked={item.reconciled} onCheckedChange={(checked) => {
                                    const next = [...itemsToReconcile];
                                    next[idx] = { ...next[idx], reconciled: !!checked };
                                    setItemsToReconcile(next);
                                  }} />
                                  <Label htmlFor={`recon-${idx}`} className="text-[10px] font-black uppercase cursor-pointer">Riconcilia</Label>
                                </div>
                              </div>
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
                      return (
                        <Card key={item.id} className="p-8 rounded-[2rem] border-none shadow-lg bg-white space-y-6 relative overflow-hidden group">
                          <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
                          <div className="flex items-start justify-between gap-6">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-3 mb-1">
                                <p className="text-[10px] font-black uppercase text-primary tracking-widest">{item.type === 'service' ? 'Catalogo' : 'Tecnico'}</p>
                                <Badge variant="outline" className="text-[8px] font-black uppercase bg-slate-50">{item.category}</Badge>
                              </div>
                              <h4 className="text-lg font-black uppercase text-slate-800 leading-tight">{item.name}</h4>
                            </div>
                            <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:bg-red-50 rounded-xl" onClick={() => handleRemovePlannedItem(item.id)}>
                              <Trash2 className="h-4.5 w-4.5" />
                            </Button>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 pt-4 border-t border-dashed">
                            <div className="space-y-2">
                              <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Data Primo Inserimento</Label>
                              <Input 
                                type="date" 
                                className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold"
                                value={item.startDate}
                                onChange={e => handleUpdatePlannedItem(item.id, { startDate: e.target.value })}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Frequenza (Mesi)</Label>
                              <Select 
                                value={item.duration.toString()} 
                                onValueChange={v => handleUpdatePlannedItem(item.id, { duration: parseInt(v) })}
                              >
                                <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {Array.from({ length: 60 }, (_, i) => i + 1).map(m => (
                                    <SelectItem key={m} value={m.toString()}>{m} Mesi</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2">
                              <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">N. Ripetizioni</Label>
                              <Input 
                                type="number" 
                                min={1}
                                className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold text-center"
                                value={item.repetitions}
                                onChange={e => handleUpdatePlannedItem(item.id, { repetitions: parseInt(e.target.value) || 1 })}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Prezzo (€)</Label>
                              <div className="relative">
                                <Euro className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                <Input 
                                  type="number" 
                                  className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-black pl-9 text-primary"
                                  value={item.price}
                                  onChange={e => handleUpdatePlannedItem(item.id, { price: parseFloat(e.target.value) || 0 })}
                                />
                              </div>
                            </div>
                          </div>

                          {isFormazione && (
                            <div className="pt-6 border-t border-dashed space-y-4">
                              <div className="flex items-center justify-between">
                                <h5 className="text-[10px] font-black uppercase text-primary flex items-center gap-2">
                                  <Users className="h-4 w-4" /> Gestione Corsisti ({item.trainees?.length || 0})
                                </h5>
                              </div>
                              
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                {item.trainees?.map((t, idx) => (
                                  <div key={t.id || idx} className="p-3 bg-slate-50 rounded-xl flex items-center justify-between border border-slate-100">
                                    <div className="min-w-0">
                                      <p className="text-xs font-black uppercase truncate">{t.name}</p>
                                      <p className="text-[9px] text-muted-foreground font-bold truncate">
                                        {t.jobRole} • {t.birthPlace} ({t.birthDate ? format(parseISO(t.birthDate), 'dd/MM/yy') : '-'})
                                      </p>
                                    </div>
                                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleRemoveTrainee(item.id, t.id!)}>
                                      <X className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                ))}
                              </div>

                              <div className="p-6 bg-slate-50/50 rounded-2xl border border-dashed space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Nominativo</Label><Input value={traineeForm.name} onChange={e=>setTraineeForm({...traineeForm, name:e.target.value})} className="h-9 text-xs" /></div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Luogo di Nascita</Label><Input value={traineeForm.birthPlace} onChange={e=>setTraineeForm({...traineeForm, birthPlace:e.target.value})} className="h-9 text-xs" /></div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Data di Nascita</Label><Input type="date" value={traineeForm.birthDate} onChange={e=>setTraineeForm({...traineeForm, birthDate:e.target.value})} className="h-9 text-xs" /></div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Mansione</Label><Input value={traineeForm.jobRole} onChange={e=>setTraineeForm({...traineeForm, jobRole:e.target.value})} className="h-9 text-xs" /></div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Telefono</Label><Input value={traineeForm.phone} onChange={e=>setTraineeForm({...traineeForm, phone:e.target.value})} className="h-9 text-xs" /></div>
                                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Email</Label><Input type="email" value={traineeForm.email} onChange={e=>setTraineeForm({...traineeForm, email:e.target.value})} className="h-9 text-xs" /></div>
                                </div>
                                <Button size="sm" variant="outline" className="w-full h-10 rounded-xl font-bold gap-2" onClick={() => handleAddTrainee(item.id)}>
                                  <UserPlus className="h-4 w-4" /> Aggiungi Corsista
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
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => wizardStep > 1 ? setStep(wizardStep - 1) : setIsNewDeadlineOpen(false)}>
                {wizardStep === 1 ? "Annulla" : "Indietro"}
              </Button>
              <div className="flex gap-3">
                {wizardStep === 3 && (
                  <Button onClick={handleFinalizeSchedule} className="font-black px-12 rounded-2xl h-14 shadow-lg shadow-primary/20 bg-primary text-white hover:bg-primary/90">
                    Conferma Pianificazione
                  </Button>
                )}
                {wizardStep < 3 && (
                  <Button 
                    onClick={() => setStep(wizardStep + 1)} 
                    disabled={(wizardStep === 1 && !selectedClientId) || (wizardStep === 2 && plannedItems.length === 0 && itemsToReconcile.filter(i=>i.reconciled).length === 0)}
                    className="font-black px-12 rounded-2xl h-14 gap-2"
                  >
                    Prosegui <ArrowRight className="h-5 w-5" />
                  </Button>
                )}
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Selezione Servizio Catalogo */}
        <Dialog open={isServiceModalOpen} onOpenChange={setIsServiceModalOpen}>
          <DialogContent className="sm:max-w-[1000px] h-[85vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary text-white rounded-lg"><Layers className="h-6 w-6" /></div>
                <DialogTitle className="text-2xl font-black uppercase tracking-tight">Catalogo Prestazioni</DialogTitle>
              </div>
            </DialogHeader>
            
            <div className="flex-1 flex overflow-hidden">
              <div className="flex-1 flex flex-col overflow-hidden bg-white">
                <div className="p-6 border-b space-y-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                      placeholder="Cerca servizio per nome..." 
                      className="pl-9 h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold"
                      value={serviceSearch}
                      onChange={(e) => setServiceSearch(e.target.value)}
                    />
                  </div>
                  
                  {selectedCategory !== 'all' && availableSubcategoriesInModal.length > 0 && (
                    <div className="flex flex-wrap gap-2 animate-in fade-in slide-in-from-top-1">
                      <Button 
                        variant={selectedSubcategory === 'all' ? 'default' : 'outline'} 
                        size="sm" 
                        onClick={() => setSelectedSubcategory('all')}
                        className="h-7 text-[9px] font-black uppercase rounded-full"
                      >
                        Tutte le sottocategorie
                      </Button>
                      {availableSubcategoriesInModal.map((sub, idx) => (
                        <Button 
                          key={idx} 
                          variant={selectedSubcategory === sub ? 'default' : 'outline'} 
                          size="sm" 
                          onClick={() => setSelectedSubcategory(sub)}
                          className="h-7 text-[9px] font-black uppercase rounded-full"
                        >
                          {sub}
                        </Button>
                      ))}
                    </div>
                  )}
                </div>

                <ScrollArea className="flex-1 p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-10">
                    {catalogServices.filter(s => 
                      (selectedCategory === 'all' || s.category === selectedCategory) &&
                      (selectedSubcategory === 'all' || s.subcategory === selectedSubcategory) &&
                      (s.name.toLowerCase().includes(serviceSearch.toLowerCase()))
                    ).map(service => (
                      <Card 
                        key={service.id} 
                        className={cn(
                          "p-5 border-none shadow-sm transition-all cursor-pointer hover:scale-[1.02] relative group",
                          plannedItems.some(pi => pi.serviceId === service.id) ? "bg-primary text-white" : "bg-white border border-slate-100"
                        )} 
                        onClick={() => { handleAddService(service); setIsServiceModalOpen(false); }}
                      >
                        <div className="flex flex-col gap-1">
                          <p className="font-black text-xs uppercase leading-tight">{service.name}</p>
                          <div className="flex items-center gap-2">
                            <span className={cn("text-[8px] font-black uppercase", plannedItems.some(pi => pi.serviceId === service.id) ? "text-white/70" : "text-primary")}>{service.category}</span>
                            {service.subcategory && <span className="text-[8px] font-bold opacity-50">• {service.subcategory}</span>}
                          </div>
                          <p className={cn("text-xs font-black mt-2", plannedItems.some(pi => pi.serviceId === service.id) ? "text-white" : "text-slate-700")}>€{service.price.toLocaleString('it-IT')}</p>
                        </div>
                        {plannedItems.some(pi => pi.serviceId === service.id) && (
                          <div className="absolute top-2 right-2 h-5 w-5 bg-white/20 rounded-full flex items-center justify-center">
                            <Check className="h-3 w-3 text-white" />
                          </div>
                        )}
                      </Card>
                    ))}
                  </div>
                </ScrollArea>
              </div>

              <div className="w-64 border-l bg-slate-50 flex flex-col overflow-hidden">
                <div className="p-4 border-b bg-slate-100/50">
                  <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Macro Categorie</Label>
                </div>
                <ScrollArea className="flex-1">
                  <div className="p-3 space-y-1">
                    <button 
                      className={cn(
                        "w-full text-left px-4 py-3 rounded-xl text-[10px] font-black uppercase transition-all duration-200 flex items-center justify-between group",
                        selectedCategory === 'all' ? "bg-primary text-white shadow-md shadow-primary/20" : "hover:bg-white text-slate-600"
                      )} 
                      onClick={() => { setSelectedCategory('all'); setSelectedSubcategory('all'); }}
                    >
                      <span>Tutte le Prestazioni</span>
                      <ChevronRight className={cn("h-3 w-3 transition-transform", selectedCategory === 'all' ? "translate-x-0" : "-translate-x-2 opacity-0 group-hover:opacity-100 group-hover:translate-x-0")} />
                    </button>
                    {categories.map(cat => (
                      <button 
                        key={cat.id} 
                        className={cn(
                          "w-full text-left px-4 py-3 rounded-xl text-[10px] font-black uppercase transition-all duration-200 flex items-center justify-between group",
                          selectedCategory === cat.name ? "bg-primary text-white shadow-md shadow-primary/20" : "hover:bg-white text-slate-600"
                        )} 
                        onClick={() => { setSelectedCategory(cat.name); setSelectedSubcategory('all'); }}
                      >
                        <span className="truncate pr-2">{cat.name}</span>
                        <ChevronRight className={cn("h-3 w-3 transition-transform", selectedCategory === cat.name ? "translate-x-0" : "-translate-x-2 opacity-0 group-hover:opacity-100 group-hover:translate-x-0")} />
                      </button>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            </div>

            <DialogFooter className="p-4 border-t bg-slate-50/50">
              <Button variant="ghost" onClick={() => setIsServiceModalOpen(false)} className="font-bold rounded-xl h-10">Annulla</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Campionamento Tecnico */}
        <Dialog open={isSamplingModalOpen} onOpenChange={setIsSamplingModalOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="text-xl font-black uppercase flex items-center gap-2">
                <Beaker className="h-6 w-6 text-primary" /> Pianifica Campionamento
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-6 py-4">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Tipologia Campionamento</Label>
                <RadioGroup value={samplingType} onValueChange={(v: any) => { setSamplingType(v); setSamplingAnalysisId(""); }} className="grid grid-cols-3 gap-4">
                  <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center transition-all", samplingType === 'tamponi' ? "border-primary bg-primary/5 shadow-inner" : "border-slate-100 bg-slate-50")} onClick={() => setSamplingType('tamponi')}>
                    <FlaskConical className="h-5 w-5 mx-auto mb-2" />
                    <span className="text-[10px] font-black uppercase">Tamponi</span>
                  </div>
                  <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center transition-all", samplingType === 'acqua' ? "border-blue-500 bg-blue-50 shadow-inner" : "border-slate-100 bg-slate-50")} onClick={() => setSamplingType('acqua')}>
                    <Droplets className="h-5 w-5 mx-auto mb-2 text-blue-500" />
                    <span className="text-[10px] font-black uppercase">Acqua</span>
                  </div>
                  <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center transition-all", samplingType === 'alimenti' ? "border-orange-500 bg-orange-50 shadow-inner" : "border-slate-100 bg-slate-50")} onClick={() => setSamplingType('alimenti')}>
                    <Pizza className="h-5 w-5 mx-auto mb-2 text-orange-500" />
                    <span className="text-[10px] font-black uppercase">Alimenti</span>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Analisi Specifica</Label>
                <Select value={samplingAnalysisId} onValueChange={setSamplingAnalysisId}>
                  <SelectTrigger className="h-12 rounded-xl">
                    <SelectValue placeholder="Seleziona analisi..." />
                  </SelectTrigger>
                  <SelectContent>
                    {(inspectionSettings[samplingType] || []).map(a => (
                      <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsSamplingModalOpen(false)}>Annulla</Button>
              <Button onClick={handleAddSampling} disabled={!samplingAnalysisId} className="px-8 font-black">Aggiungi alla Lista</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
