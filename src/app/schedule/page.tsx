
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
import { Checkbox } from "@/components/ui/checkbox";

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
  const { addNotification } = useNotifications();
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
    const now = new Date();
    setDateFrom(format(startOfMonth(now), 'yyyy-MM-dd'));
    setDateTo(format(endOfMonth(now), 'yyyy-MM-dd'));
  }, []);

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
      const matchesRegion = regionFilter === "all" || (PROVINCE_TO_REGION[item.clientProvince?.toUpperCase() || ""] || "") === regionFilter;
      const matchesProvince = provinceFilter === "all" || item.clientProvince?.toUpperCase() === provinceFilter;
      const matchesCategory = categoryFilter === "all" || item.category === categoryFilter;
      const matchesSubcategory = subcategoryFilter === "all" || item.subcategory === subcategoryFilter;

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
              trainees: [trainee]
            });
          });
        } else {
          allMovements.push({
            serviceId: item.serviceId,
            name: item.name,
            qty: 1, price: item.price, taxRate: 22, status: 'pending',
            plannedDeadline: format(currentDeadline, 'yyyy-MM-dd'),
            trainees: []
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
    setSyncFuture(true);
    setIsManageModalOpen(true);
  };

  const handleSaveManagement = () => {
    if (!selectedManageItem || !currentUserProfile) return;
    const job = jobs.find(j => j.id === selectedManageItem.jobId);
    if (!job || !job.items) return;

    let nextItems = [...job.items];
    const itemIdx = selectedManageItem.itemIndex;
    const currentItem = { ...nextItems[itemIdx] };
    
    if (newStatus === 'not_renewed') {
      if (!nonRenewalReason.trim()) return;
      currentItem.status = 'not_renewed';
      currentItem.nonRenewalReason = nonRenewalReason.trim();
    } else {
      currentItem.status = newStatus as any;
    }

    if (isAdminOrOffice) {
      currentItem.plannedDeadline = editDeadline;
      currentItem.price = parseFloat(editPrice) || 0;
      currentItem.assignmentNotes = editNotes;
    }

    nextItems[itemIdx] = currentItem;
    updateJob(job.id, { items: nextItems });
    setIsManageModalOpen(false);
    toast({ title: "Scadenza Aggiornata" });
  };

  const handleSendRectification = () => {
    if (!targetRectifyItem || !rectifyReason.trim() || !currentUserProfile) return;
    setIsSendingRectify(true);
    try {
      addNotification({
        title: "Richiesta Rettifica Scadenza",
        message: rectifyReason.trim(),
        type: 'rectification',
        metadata: {
          contractId: targetRectifyItem.jobId,
          clientId: targetRectifyItem.clientId,
          clientName: targetRectifyItem.clientName,
          serviceName: targetRectifyItem.serviceName,
          deadline: targetRectifyItem.deadline,
          reason: rectifyReason.trim(),
          authorId: currentUserProfile.id,
          authorName: currentUserProfile.name,
          consultantId: currentUserProfile.id
        }
      });
      toast({ title: "Richiesta Inviata" });
      setIsRectifyModalOpen(false);
      setRectifyReason("");
    } finally { setIsSendingRectify(false); }
  };

  const currentCategoryObj = useMemo(() => categories.find(c => c.name === selectedCategory), [categories, selectedCategory]);
  const availableSubcategoriesInModal = useMemo(() => currentCategoryObj?.subcategories || [], [currentCategoryObj]);

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tighter mb-2">Scadenzario Centrale</h1><p className="text-muted-foreground font-medium text-sm">Monitoraggio delle scadenze operative.</p></div>
          {isAdminOrOffice && (
            <Button className="rounded-xl shadow-lg h-11 px-6 gap-2" onClick={() => setIsNewDeadlineOpen(true)}>
              <PlusCircle className="h-5 w-5" /> Nuova Scadenza
            </Button>
          )}
        </div>

        {/* Filtri */}
        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 items-end">
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black">Cliente</Label>
              <Input placeholder="Cerca..." value={searchClient} onChange={e=>setSearchClient(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black">Stato</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none"><SelectValue placeholder="Tutti" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutti</SelectItem>
                  <SelectItem value="pending">In Attesa</SelectItem>
                  <SelectItem value="in_progress">In Lavorazione</SelectItem>
                  <SelectItem value="completed">Completato</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black">Dal</Label>
              <Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black">Al</Label>
              <Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none" />
            </div>
            <Button variant="ghost" onClick={() => { setSearchClient(""); setStatusFilter("all"); }} className="h-10 uppercase font-black text-[10px]">Reset</Button>
          </div>
        </Card>

        {/* Tabella */}
        <Card className="shadow-sm border-none bg-white overflow-hidden">
          <CardContent className="p-0">
            <Table>
              <TableHeader><TableRow className="bg-slate-50/50 h-12"><TableHead className="font-bold uppercase text-[10px] pl-6">Scadenza</TableHead><TableHead className="font-bold uppercase text-[10px]">Stato</TableHead><TableHead className="font-bold uppercase text-[10px]">Cliente</TableHead><TableHead className="font-bold uppercase text-[10px]">Servizio</TableHead><TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead></TableRow></TableHeader>
              <TableBody>
                {paginatedItems.map((item) => (
                  <TableRow key={item.uniqueId} className="hover:bg-slate-50/50 transition-colors h-16">
                    <TableCell className="pl-6"><span className="font-black text-primary">{format(parseISO(item.deadline), 'dd/MM/yyyy')}</span></TableCell>
                    <TableCell>
                      <Badge variant="outline" className="uppercase text-[9px] font-black">
                        {item.status.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell><span className="font-bold text-slate-700 uppercase text-sm">{item.clientName}</span></TableCell>
                    <TableCell><span className="text-xs font-medium uppercase">{item.serviceName}</span></TableCell>
                    <TableCell className="text-right pr-6">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => openManageModal(item)}><Settings2 className="h-4 w-4" /></Button>
                        {isConsultantOrCapo && <Button variant="ghost" size="icon" className="h-8 w-8 text-amber-600" onClick={() => { setTargetRectifyItem(item); setIsRectifyModalOpen(true); }}><Edit2 className="h-4 w-4" /></Button>}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Dialogs */}
        <Dialog open={isManageModalOpen} onOpenChange={setIsManageModalOpen}>
          <DialogContent className="sm:max-w-[700px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><FileEdit className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black">Gestione Scadenza</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-primary mt-1">{selectedManageItem?.jobId} • {selectedManageItem?.clientName}</p>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="max-h-[70vh]">
              <div className="p-8 space-y-8 bg-white">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 border-b pb-2">Informazioni Base</h4>
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <Label className="text-[10px] font-black uppercase text-slate-400">Prestazione</Label>
                        <p className="font-bold text-slate-800 uppercase text-sm">{selectedManageItem?.serviceName}</p>
                      </div>
                      {isAdminOrOffice ? (
                        <>
                          <div className="space-y-2">
                            <Label className="text-[10px] uppercase font-black">Data Scadenza</Label>
                            <Input type="date" value={editDeadline} onChange={e=>setEditDeadline(e.target.value)} className="h-11 rounded-xl bg-slate-50 border-none" />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-[10px] uppercase font-black">Prezzo (€)</Label>
                            <Input type="number" value={editPrice} onChange={e=>setEditPrice(e.target.value)} className="h-11 rounded-xl bg-slate-50 border-none" />
                          </div>
                        </>
                      ) : (
                        <div className="space-y-1">
                          <Label className="text-[10px] uppercase font-black">Data Prevista</Label>
                          <p className="font-black text-primary text-sm">{selectedManageItem?.deadline && format(parseISO(selectedManageItem.deadline), 'dd/MM/yyyy')}</p>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="space-y-6">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 border-b pb-2">Stato e Note</h4>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-[10px] uppercase font-black">Stato Operativo</Label>
                        <Select value={newStatus} onValueChange={setNewStatus} disabled={!isAdminOrOffice}>
                          <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">In Attesa</SelectItem>
                            <SelectItem value="in_progress">In Lavorazione</SelectItem>
                            <SelectItem value="completed">Eseguito</SelectItem>
                            <SelectItem value="not_renewed">Non Rinnovato</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-[10px] uppercase font-black">Note / Istruzioni</Label>
                        <Textarea value={editNotes} onChange={e=>setEditNotes(e.target.value)} className="min-h-[100px] rounded-xl bg-slate-50 border-none" />
                      </div>
                    </div>
                  </div>
                </div>
                {newStatus === 'not_renewed' && isAdminOrOffice && (
                  <div className="space-y-2 mt-4 animate-in fade-in">
                    <Label className="text-[10px] uppercase font-black text-amber-600">Motivazione Non Rinnovo *</Label>
                    <Textarea value={nonRenewalReason} onChange={e=>setNonRenewalReason(e.target.value)} placeholder="Indica il motivo..." />
                  </div>
                )}
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between">
              <Button variant="ghost" onClick={()=>setIsManageModalOpen(false)}>Chiudi</Button>
              {isAdminOrOffice && <Button onClick={handleSaveManagement} className="font-black px-10 rounded-xl bg-primary text-white">Salva</Button>}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isNewDeadlineOpen} onOpenChange={setIsNewDeadlineOpen}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <DialogTitle className="text-2xl font-black">Nuova Pianificazione</DialogTitle>
            </DialogHeader>
            <div className="flex-1 overflow-hidden bg-slate-50/30">
              {wizardStep === 1 && (
                <div className="p-10 space-y-6">
                  <Label className="text-[11px] uppercase font-black">Seleziona Cliente</Label>
                  <Input placeholder="Cerca cliente..." value={clientSearch} onChange={e=>setClientSearch(e.target.value)} className="h-14 rounded-2xl bg-white border-none shadow-lg text-lg font-bold" />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {accessibleClients.filter(c=>c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c=>(
                      <Card key={c.id} onClick={()=>handleSelectClient(c.id)} className={cn("p-6 cursor-pointer border-2 transition-all", selectedClientId === c.id ? "border-primary bg-primary/5" : "border-transparent bg-white")}>
                        <p className="font-black uppercase">{c.name}</p>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
              {wizardStep === 2 && (
                <div className="p-10 space-y-6 overflow-y-auto h-full">
                  <div className="flex justify-between items-center">
                    <h3 className="font-black uppercase">Servizi Selezionati</h3>
                    <Button onClick={()=>setIsServiceModalOpen(true)} className="rounded-xl"><Plus className="h-4 w-4 mr-2" /> Catalogo</Button>
                  </div>
                  <div className="space-y-4">
                    {plannedItems.map(item=>(
                      <Card key={item.id} className="p-4 flex justify-between items-center bg-white shadow-sm">
                        <span className="font-bold uppercase text-xs">{item.name}</span>
                        <Button variant="ghost" onClick={()=>handleRemovePlannedItem(item.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
              {wizardStep === 3 && (
                <div className="p-10 space-y-6 overflow-y-auto h-full">
                  {plannedItems.map(item=>(
                    <Card key={item.id} className="p-6 space-y-4 bg-white rounded-2xl border-none shadow-lg">
                      <h4 className="font-black uppercase text-primary">{item.name}</h4>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-1"><Label className="text-[10px] font-black uppercase">Data Inizio</Label><Input type="date" value={item.startDate} onChange={e=>handleUpdatePlannedItem(item.id, {startDate: e.target.value})} /></div>
                        <div className="space-y-1"><Label className="text-[10px] font-black uppercase">Frequenza (Mesi)</Label><Input type="number" value={item.duration} onChange={e=>handleUpdatePlannedItem(item.id, {duration: parseInt(e.target.value)})} /></div>
                        <div className="space-y-1"><Label className="text-[10px] font-black uppercase">Ripetizioni</Label><Input type="number" value={item.repetitions} onChange={e=>handleUpdatePlannedItem(item.id, {repetitions: parseInt(e.target.value)})} /></div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between">
              <Button variant="ghost" onClick={()=>wizardStep > 1 ? setStep(wizardStep-1) : setIsNewDeadlineOpen(false)}>Indietro</Button>
              {wizardStep < 3 ? <Button onClick={()=>setStep(wizardStep+1)} disabled={!selectedClientId}>Prosegui</Button> : <Button onClick={handleFinalizeSchedule}>Salva</Button>}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isServiceModalOpen} onOpenChange={setIsServiceModalOpen}>
          <DialogContent className="sm:max-w-[800px] h-[80vh] flex flex-col p-0">
            <DialogHeader className="p-6 border-b"><DialogTitle className="font-black uppercase">Catalogo Servizi</DialogTitle></DialogHeader>
            <ScrollArea className="flex-1 p-6">
              <div className="grid grid-cols-2 gap-4">
                {catalogServices.map(s=>(
                  <Card key={s.id} onClick={()=>{handleAddService(s); setIsServiceModalOpen(false);}} className="p-4 cursor-pointer hover:bg-slate-50 transition-colors border-2 hover:border-primary/20 shadow-sm bg-white">
                    <p className="font-bold uppercase text-xs">{s.name}</p>
                    <p className="text-[10px] text-muted-foreground uppercase">{s.category}</p>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          </DialogContent>
        </Dialog>

        <Dialog open={isRectifyModalOpen} onOpenChange={setIsRectifyModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-amber-50/50">
              <DialogTitle className="text-2xl font-black">Richiedi Rettifica</DialogTitle>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase text-slate-500">Motivazione *</Label>
                <Textarea placeholder="Descrivi qui le variazioni..." className="min-h-[150px] rounded-2xl bg-slate-50" value={rectifyReason} onChange={e=>setRectifyReason(e.target.value)} />
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between">
              <Button variant="ghost" onClick={()=>setIsRectifyModalOpen(false)}>Annulla</Button>
              <Button onClick={handleSendRectification} disabled={!rectifyReason.trim()} className="bg-amber-600 text-white font-black px-10 rounded-xl">Invia</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
