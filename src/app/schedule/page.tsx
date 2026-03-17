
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
import { useUser, useFirestore } from "@/firebase";
import { useMemo, useState, useEffect, useRef } from "react";
import { format, isWithinInterval, parseISO, addMonths, startOfDay, endOfDay, differenceInMonths, isValid } from "date-fns";
import { 
  CalendarDays, 
  Search, 
  Filter, 
  X, 
  Building2, 
  ClipboardList,
  Clock,
  AlertTriangle,
  Plus,
  Check,
  Briefcase,
  FlaskConical,
  Layers,
  Trash2,
  CheckCircle2,
  ChevronRight,
  Info,
  Euro,
  Users,
  UserPlus,
  Scan,
  Loader2,
  GraduationCap,
  Edit2,
  MessageSquare,
  AlertCircle,
  User,
  Calendar,
  Mail,
  Phone,
  MapPin,
  PlusCircle,
  Droplets,
  Pizza,
  Beaker,
  Thermometer,
  Tag,
  FileText,
  Copy,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Link2,
  LayoutGrid,
  Save,
  Settings2,
  UserX,
  Send,
  RefreshCw
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Contract, TraineeInfo, InspectionData, Service } from "@/lib/types";
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { useRouter } from "next/navigation";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { writeBatch, doc } from "firebase/firestore";
import React from "react";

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

interface ScheduledItemConfig {
  id: string;
  serviceId: string;
  name: string;
  type: "servizio" | "campionamento";
  date: string;
  price: number;
  repetitions: number;
  interval: number;
  defaultDuration: string;
  trainees: TraineeInfo[];
  inspectionData?: InspectionData;
}

export default function ScadenzarioPage() {
  const { jobs, addJob, updateJob, deleteJob, isLoading: isLoadingJobs } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices, categories: catalogCategories, inspectionSettings } = useServices();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const router = useRouter();
  
  const [isMounted, setIsMounted] = useState(false);
  const [now, setNow] = useState<Date | null>(null);

  // Filter States
  const [searchClient, setSearchClient] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [subcategoryFilter, setSubcategoryFilter] = useState("all");
  const [serviceFilter, setServiceFilter] = useState("all");
  const [teamFilter, setTeamFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [regionFilter, setRegionFilter] = useState("all");
  const [provinceFilter, setProvinceFilter] = useState("");
  const [cityFilter, setCityFilter] = useState("");
  const [dateFrom, setDateFrom] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [dateTo, setDateTo] = useState(format(addMonths(new Date(), 3), 'yyyy-MM-dd'));

  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  
  // States for detail editing
  const [editingDetailDate, setEditingDeadlineDate] = useState("");
  const [editingDetailStatus, setEditingDeadlineStatus] = useState("");
  const [editingDetailNotes, setEditingDeadlineNotes] = useState("");
  const [isNonRenewalAlertOpen, setIsNonRenewalAlertOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  // Variation Request State
  const [requestMessage, setRequestMessage] = useState("");
  const [isSendingRequest, setIsSendingRequest] = useState(false);

  // Trainee Non-Renewal States
  const [isTraineeNonRenewalModalOpen, setIsTraineeNonRenewalModalOpen] = useState(false);
  const [activeTraineeForNonRenewal, setActiveTraineeForNonRenewal] = useState<{itemIdx: number, traineeIdx: number} | null>(null);
  const [traineeNonRenewalReason, setTraineeNonRenewalReason] = useState("");

  const [isNewDeadlineOpen, setIsNewDeadlineOpen] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [clientSearch, setClientSearch] = useState("");

  // Category Filtering for Modal
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [activeSubcategory, setActiveSubcategory] = useState<string>("all");

  // Multi-item scheduling state
  const [scheduledItems, setScheduledItems] = useState<ScheduledItemConfig[]>([]);
  
  const [isExtractingTrainees, setIsExtractingTrainees] = useState(false);
  const traineeFileInputRef = useRef<HTMLInputElement>(null);
  const [activeItemForExtraction, setActiveItemForExtraction] = useState<string | null>(null);

  // Import from Contract State
  const [isImportSelectorOpen, setIsImportModalOpen] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    setNow(new Date());
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => {
    return currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio';
  }, [currentUserProfile]);

  useEffect(() => {
    if (isMounted && currentUserProfile) {
      const isAuthorized = currentUserProfile.role !== 'consulente' || !!currentUserProfile.canViewSchedule;
      if (!isAuthorized) {
        router.push('/dashboard');
      }
    }
  }, [isMounted, currentUserProfile, router]);

  const allPendingItems = useMemo(() => {
    if (!currentUserProfile || !isMounted) return [];

    const role = currentUserProfile.role;
    const myId = currentUserProfile.id;
    const managedIds = currentUserProfile.managedConsultantIds || [];
    const myTeamIds = [myId, ...managedIds];

    const items: any[] = [];
    const scheduledJobs = jobs.filter(job => job.status === 'scheduled');

    scheduledJobs.forEach(job => {
      const client = clients.find(c => c.id === job.clientId);
      if (!client) return;

      // Visibility Check per Ruolo
      let isVisible = false;
      if (role === 'superadmin' || role === 'ufficio') {
        isVisible = true;
      } else if (role === 'capo area') {
        // Capo area: vede se stesso e il suo team (sia per creatore che per assegnazione cliente)
        const creatorMatch = myTeamIds.includes(job.createdBy || "");
        const clientMatch = (client.assignedUserIds || []).some(uid => myTeamIds.includes(uid));
        isVisible = creatorMatch || clientMatch;
      } else if (role === 'consulente') {
        // Consulente: vede solo se è assegnato all'anagrafica cliente
        isVisible = (client.assignedUserIds || []).includes(myId);
      }

      if (isVisible && job.items) {
        job.items.forEach((item, index) => {
          items.push({
            uniqueId: `${job.id}-${index}`,
            jobId: job.id, 
            itemIndex: index,
            jobStatus: job.status,
            clientId: job.clientId,
            clientName: client?.name || "N/D",
            clientProvince: client?.province || "",
            clientCity: client?.city || "",
            serviceName: item.name, 
            serviceId: item.serviceId,
            deadline: item.plannedDeadline || job.endDate, 
            status: item.status || 'pending',
            assignedToIds: item.assignedToIds || [],
            trainees: item.trainees || [],
            assignmentNotes: item.assignmentNotes,
            createdBy: job.createdBy
          });
        });
      }
    });
    return items;
  }, [jobs, clients, currentUserProfile, isMounted]);

  const filteredItems = useMemo(() => {
    return allPendingItems.filter(item => {
      const sDetail = catalogServices.find(s => s.id === item.serviceId);
      
      const matchesClient = item.clientName.toLowerCase().includes(searchClient.toLowerCase());
      const matchesCategory = categoryFilter === "all" || sDetail?.category === categoryFilter;
      const matchesSubcategory = subcategoryFilter === "all" || sDetail?.subcategory === subcategoryFilter;
      const matchesService = serviceFilter === "all" || item.serviceId === serviceFilter;
      const matchesTeam = teamFilter === "all" || item.createdBy === teamFilter;
      const matchesStatus = statusFilter === "all" || item.status === statusFilter;
      
      // Geographic matches
      const clientRegion = PROVINCE_TO_REGION[item.clientProvince.toUpperCase()] || "";
      const matchesRegion = regionFilter === "all" || clientRegion === regionFilter;
      const matchesProvince = !provinceFilter || item.clientProvince.toLowerCase().includes(provinceFilter.toLowerCase());
      const matchesCity = !cityFilter || item.clientCity.toLowerCase().includes(cityFilter.toLowerCase());

      let matchesDate = true;
      try {
        const itemDate = parseISO(item.deadline);
        const start = startOfDay(parseISO(dateFrom));
        const end = endOfDay(parseISO(dateTo));
        matchesDate = isWithinInterval(itemDate, { start: startOfDay(start), end: endOfDay(end) });
      } catch (e) { matchesDate = true; }

      return matchesClient && 
             matchesCategory && 
             matchesSubcategory && 
             matchesService && 
             matchesTeam && 
             matchesStatus && 
             matchesRegion && 
             matchesProvince && 
             matchesCity && 
             matchesDate;
    }).sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [allPendingItems, catalogServices, searchClient, categoryFilter, subcategoryFilter, serviceFilter, teamFilter, statusFilter, regionFilter, provinceFilter, cityFilter, dateFrom, dateTo]);

  const filteredCatalogServices = useMemo(() => {
    return catalogServices.filter(s => {
      const matchesCategory = activeCategory === 'all' || s.category === activeCategory;
      const matchesSubcategory = activeSubcategory === 'all' || s.subcategory === activeSubcategory;
      return matchesCategory && matchesSubcategory;
    });
  }, [catalogServices, activeCategory, activeSubcategory]);

  const subcategoriesForActiveCategory = useMemo(() => {
    if (activeCategory === 'all') return [];
    return catalogCategories.find(c => c.name === activeCategory)?.subcategories || [];
  }, [activeCategory, catalogCategories]);

  const subcategoriesForFilterCategory = useMemo(() => {
    if (categoryFilter === 'all') return [];
    return catalogCategories.find(c => c.name === categoryFilter)?.subcategories || [];
  }, [categoryFilter, catalogCategories]);

  const servicesForFilterSubcategory = useMemo(() => {
    if (categoryFilter === 'all') return catalogServices;
    return catalogServices.filter(s => {
      const matchesCat = s.category === categoryFilter;
      const matchesSub = subcategoryFilter === 'all' || s.subcategory === subcategoryFilter;
      return matchesCat && matchesSub;
    });
  }, [categoryFilter, subcategoryFilter, catalogServices]);

  const contractsOfSelectedClient = useMemo(() => {
    if (!selectedClientId) return [];
    return jobs.filter(j => j.clientId === selectedClientId && (j.status === 'active' || j.status === 'terminated'));
  }, [selectedClientId, jobs]);

  const handleAddServiceToList = (serviceId: string) => {
    const s = catalogServices.find(x => x.id === serviceId);
    if (!s) return;

    const defaultDur = s.duration && s.duration !== 'none' ? parseInt(s.duration) : 12;

    const newItem: ScheduledItemConfig = {
      id: `ITEM-${Date.now()}`,
      serviceId: s.id,
      name: s.name,
      type: s.type === 'visita ispettiva' ? 'campionamento' : 'servizio',
      date: format(new Date(), 'yyyy-MM-dd'),
      price: s.price || 0,
      repetitions: 2,
      interval: defaultDur,
      defaultDuration: s.duration || "12",
      trainees: [],
      inspectionData: s.type === 'visita ispettiva' ? { tamponi: [], prelieviAcqua: [], prelieviAlimenti: [], checklist: [] } : undefined
    };

    setScheduledItems([...scheduledItems, newItem]);
    toast({ title: "Servizio Aggiunto", description: `${s.name} inserito in pianificazione.` });
  };

  const handleRemoveScheduledItem = (id: string) => {
    setScheduledItems(scheduledItems.filter(item => item.id !== id));
  };

  const updateScheduledItem = (id: string, updates: Partial<ScheduledItemConfig>) => {
    setScheduledItems(scheduledItems.map(item => item.id === id ? { ...item, ...updates } : item));
  };

  const handleExtractTrainees = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeItemForExtraction) return;
    setIsExtractingTrainees(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      try {
        const { trainees } = await extractTraineeData({ imageDataUri: base64 });
        const newTrainees = trainees.map(t => ({ 
          ...t, 
          id: `TRN-AI-${Math.random().toString(36).substr(2, 9)}`, 
          jobRole: "" 
        }));
        
        const item = scheduledItems.find(i => i.id === activeItemForExtraction);
        if (item) {
          updateScheduledItem(activeItemForExtraction, { trainees: [...item.trainees, ...newTrainees] });
        }
        
        toast({ title: "AI Scan Completato", description: `Estratti ${trainees.length} partecipanti.` });
      } catch (err) {
        toast({ title: "Errore Scansione", description: "Impossibile analizzare l'immagine.", variant: "destructive" });
      } finally {
        setIsExtractingTrainees(false);
        setActiveItemForExtraction(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveManualDeadline = () => {
    if (!selectedClientId || scheduledItems.length === 0 || !currentUserProfile) return;

    const batchTimestamp = Date.now();

    scheduledItems.forEach(item => {
      const parsedBase = parseISO(item.date);
      if (!isValid(parsedBase)) return;

      const baseDate = parsedBase;
      for (let i = 0; i < item.repetitions; i++) {
        const currentDeadlineDate = format(addMonths(baseDate, i * item.interval), 'yyyy-MM-dd');
        
        const cleanInspectionData = item.inspectionData && (
          item.inspectionData.tamponi.length > 0 || 
          item.inspectionData.prelieviAcqua.length > 0 || 
          item.inspectionData.prelieviAlimenti.length > 0
        ) ? item.inspectionData : null;

        const newJob: any = {
          id: `SCD-${batchTimestamp}-${item.serviceId}-${i}`,
          clientId: selectedClientId,
          title: `Scadenza: ${item.name}`,
          status: 'scheduled',
          type: item.type === 'servizio' ? 'Servizio Programmato' : 'Campionamento Tecnico',
          startDate: format(new Date(), 'yyyy-MM-dd'),
          endDate: currentDeadlineDate,
          value: item.price,
          items: [{ 
            serviceId: item.serviceId, 
            name: item.name, 
            qty: item.trainees.length > 0 ? item.trainees.length : 1, 
            price: item.price, 
            taxRate: 22, 
            status: 'pending', 
            trainees: item.trainees 
          }],
          clauses: [],
          createdBy: currentUserProfile.id
        };

        if (cleanInspectionData) {
          newJob.inspectionData = cleanInspectionData;
        }

        addJob(newJob as Contract);
      }
    });

    setIsNewDeadlineOpen(false);
    resetDeadlineForm();
    toast({ title: "Scadenze Programmate", description: `Inserite le ricorrenze nello scadenzario centrale.` });
  };

  const handleUpdateDeadlineDetail = async () => {
    if (!viewingContractId || !firestore) return;
    setIsUpdating(true);

    try {
      const currentContract = jobs.find(j => j.id === viewingContractId);
      if (!currentContract) throw new Error("Contract not found");

      const parts = currentContract.id.split('-');
      const isSeries = parts.length >= 4 && parts[0] === 'SCD';
      
      const batch = writeBatch(firestore);

      if (editingDetailStatus === 'not_renewed') {
        if (isSeries) {
          const batchTimestamp = parts[1];
          const serviceId = parts[2];
          const currentIndex = parseInt(parts[3]);

          const futureContracts = jobs.filter(j => {
            const p = j.id.split('-');
            return p[0] === 'SCD' && p[1] === batchTimestamp && p[2] === serviceId && parseInt(p[3]) > currentIndex;
          });

          futureContracts.forEach(fc => {
            batch.delete(doc(firestore, 'contracts', fc.id));
          });
        }
      }

      const updatedItems = currentContract.items?.map(it => ({ 
        ...it, 
        status: editingDetailStatus as any,
        assignmentNotes: editingDetailNotes 
      })) || [];

      batch.update(doc(firestore, 'contracts', currentContract.id), {
        endDate: editingDetailDate,
        items: updatedItems
      });

      if (isSeries && editingDetailDate !== currentContract.endDate && editingDetailStatus !== 'not_renewed') {
        const batchTimestamp = parts[1];
        const serviceId = parts[2];
        const currentIndex = parseInt(parts[3]);
        
        const oldDate = parseISO(currentContract.endDate);
        const newDate = parseISO(editingDetailDate);
        
        if (isValid(newDate)) {
          const futureContracts = jobs.filter(j => {
            const p = j.id.split('-');
            return p[0] === 'SCD' && p[1] === batchTimestamp && p[2] === serviceId && parseInt(p[3]) > currentIndex;
          });

          futureContracts.forEach(fc => {
            const fcParts = fc.id.split('-');
            const fcIndex = parseInt(fcParts[3]);
            const indexDiff = fcIndex - currentIndex;
            
            const originalFirst = jobs.find(j => j.id === `SCD-${batchTimestamp}-${serviceId}-0`);
            const originalSecond = jobs.find(j => j.id === `SCD-${batchTimestamp}-${serviceId}-1`);
            let interval = 12;
            if (originalFirst && originalSecond) {
              const d1 = parseISO(originalFirst.endDate);
              const d2 = parseISO(originalSecond.endDate);
              if (isValid(d1) && isValid(d2)) {
                interval = differenceInMonths(d2, d1);
              }
            }

            const recalculatedDate = format(addMonths(newDate, indexDiff * interval), 'yyyy-MM-dd');
            batch.update(doc(firestore, 'contracts', fc.id), {
              endDate: recalculatedDate
            });
          });
        }
      }

      await batch.commit();
      toast({ title: "Scadenza Aggiornata", description: "Le modifiche sono state applicate correttamente." });
      setViewingContractId(null);
    } catch (err) {
      console.error(err);
      toast({ title: "Errore", description: "Impossibile aggiornare la scadenza.", variant: "destructive" });
    } finally {
      setIsUpdating(false);
      setIsNonRenewalAlertOpen(false);
    }
  };

  const handleSendRequest = async () => {
    if (!viewingContractId || !requestMessage.trim() || !currentUserProfile) return;
    setIsSendingRequest(true);
    
    const contract = jobs.find(j => j.id === viewingContractId);
    const client = clients.find(c => c.id === contract?.clientId);
    const adminUsers = users.filter(u => u.role === 'superadmin' || u.role === 'ufficio');

    try {
      // Notifica tutti gli admin e ufficio
      adminUsers.forEach(admin => {
        addNotification({
          userId: admin.id,
          title: `Richiesta Variazione: ${contract?.id}`,
          message: `${currentUserProfile.name} richiede per ${client?.name}: ${requestMessage}`,
          type: 'system',
          link: `/schedule`
        });
      });

      toast({ 
        title: "Richiesta Inviata", 
        description: "L'ufficio è stato notificato della tua richiesta di variazione." 
      });
      setRequestMessage("");
    } catch (err) {
      console.error(err);
      toast({ title: "Errore", description: "Impossibile inviare la richiesta.", variant: "destructive" });
    } finally {
      setIsSendingRequest(false);
    }
  };

  const handleTraineeNonRenewal = async (itemIdx: number, traineeIdx: number, reason: string) => {
    if (!viewingContractId) return;
    const contract = jobs.find(j => j.id === viewingContractId);
    if (!contract || !contract.items) return;

    const newItems = [...contract.items];
    const item = { ...newItems[itemIdx] };
    const trainees = [...(item.trainees || [])];
    
    trainees[traineeIdx] = {
      ...trainees[traineeIdx],
      isNotRenewed: true,
      nonRenewalReason: reason
    };
    
    item.trainees = trainees;
    newItems[itemIdx] = item;

    updateJob(viewingContractId, { items: newItems });
    setIsTraineeNonRenewalModalOpen(false);
    setActiveTraineeForNonRenewal(null);
    setTraineeNonRenewalReason("");
    toast({ title: "Corsista non rinnovato", description: "Lo stato è stato aggiornato correttamente." });
  };

  const handleRevertTraineeNonRenewal = (itemIdx: number, traineeIdx: number) => {
    if (!viewingContractId) return;
    const contract = jobs.find(j => j.id === viewingContractId);
    if (!contract || !contract.items) return;

    const newItems = [...contract.items];
    const item = { ...newItems[itemIdx] };
    const trainees = [...(item.trainees || [])];
    
    trainees[traineeIdx] = {
      ...trainees[traineeIdx],
      isNotRenewed: false,
      nonRenewalReason: undefined
    };
    
    item.trainees = trainees;
    newItems[itemIdx] = item;

    updateJob(viewingContractId, { items: newItems });
    toast({ title: "Corsista ripristinato", description: "Il corsista è tornato in lista attiva." });
  };

  const resetDeadlineForm = () => {
    setSelectedClientId("");
    setClientSearch("");
    setScheduledItems([]);
    setActiveCategory("all");
    setActiveSubcategory("all");
  };

  const handleImportFromContract = (contractId: string, itemIdx: number) => {
    const contract = jobs.find(j => j.id === contractId);
    const item = contract?.items?.[itemIdx];
    if (!item) return;

    const catalogService = catalogServices.find(s => s.id === item.serviceId);
    const defaultDur = catalogService?.duration && catalogService.duration !== 'none' ? parseInt(catalogService.duration) : 12;

    const newItem: ScheduledItemConfig = {
      id: `ITEM-IMP-${Date.now()}-${itemIdx}`,
      serviceId: item.serviceId,
      name: item.name,
      type: catalogService?.type === 'visita ispettiva' ? 'campionamento' : 'servizio',
      date: format(new Date(), 'yyyy-MM-dd'),
      price: item.price,
      repetitions: 2,
      interval: defaultDur,
      defaultDuration: catalogService?.duration || "12",
      trainees: item.trainees || [],
      inspectionData: contract.inspectionData
    };

    setScheduledItems([...scheduledItems, newItem]);
    setIsImportModalOpen(false);
    toast({ title: "Dati Importati", description: `Configurazione caricata dal contratto ${contractId}.` });
  };

  const resetFilters = () => {
    setSearchClient("");
    setCategoryFilter("all");
    setSubcategoryFilter("all");
    setServiceFilter("all");
    setTeamFilter("all");
    setStatusFilter("all");
    setRegionFilter("all");
    setProvinceFilter("");
    setCityFilter("");
    setDateFrom(format(new Date(), 'yyyy-MM-dd'));
    setDateTo(format(addMonths(new Date(), 3), 'yyyy-MM-dd'));
  };

  const viewingContract = useMemo(() => 
    jobs.find(j => j.id === viewingContractId) || null, 
    [jobs, viewingContractId]
  );

  useEffect(() => {
    if (viewingContract) {
      setEditingDeadlineDate(viewingContract.endDate);
      setEditingDeadlineStatus(viewingContract.items?.[0]?.status || 'pending');
      setEditingDeadlineNotes(viewingContract.items?.[0]?.assignmentNotes || "");
    }
  }, [viewingContract]);

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Scadenzario Centrale</h1>
            <p className="text-muted-foreground font-medium">Monitoraggio delle scadenze operative per i clienti assegnati.</p>
          </div>
          {isAdminOrOffice && (
            <Button className="rounded-xl shadow-lg h-11 px-6 gap-2" onClick={() => { resetDeadlineForm(); setIsNewDeadlineOpen(true); }}>
              <PlusCircle className="h-5 w-5" /> Nuova Scadenza
            </Button>
          )}
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground">Cliente</Label>
              <Input placeholder="Ragione sociale..." value={searchClient} onChange={e=>setSearchClient(e.target.value)} className="h-9 text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground">Area / Categoria</Label>
              <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setSubcategoryFilter("all"); setServiceFilter("all"); }}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Tutte" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutte le categorie</SelectItem>
                  {catalogCategories.map(c => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground">Sottocategoria</Label>
              <Select value={subcategoryFilter} onValueChange={(v) => { setSubcategoryFilter(v); setServiceFilter("all"); }} disabled={categoryFilter === 'all'}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Tutte" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutte le sottocategorie</SelectItem>
                  {subcategoriesForFilterCategory.map((sub, i) => <SelectItem key={i} value={sub}>{sub}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground">Prestazione Specifica</Label>
              <Select value={serviceFilter} onValueChange={setServiceFilter}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Tutte" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutti i servizi</SelectItem>
                  {servicesForFilterSubcategory.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground">Stato</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Tutti gli stati" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutti gli stati</SelectItem>
                  <SelectItem value="pending">In attesa</SelectItem>
                  <SelectItem value="in_progress">In corso</SelectItem>
                  <SelectItem value="completed">Completati</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground">Regione</Label>
              <Select value={regionFilter} onValueChange={setRegionFilter}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Tutte" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutte le regioni</SelectItem>
                  {REGIONS.map(reg => <SelectItem key={reg} value={reg}>{reg}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground">Provincia (Sigla)</Label>
              <Input placeholder="es. MI" maxLength={2} value={provinceFilter} onChange={e=>setProvinceFilter(e.target.value)} className="h-9 text-xs uppercase" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground">Città</Label>
              <Input placeholder="Comune..." value={cityFilter} onChange={e=>setCityFilter(e.target.value)} className="h-9 text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground">Referente / Team</Label>
              <Select value={teamFilter} onValueChange={setTeamFilter}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Tutto il team" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutto il team</SelectItem>
                  {users.filter(u => u.role !== 'ufficio').map(u => (
                    <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end gap-2">
              <div className="flex-1 space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Dal</Label>
                <Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="h-9 text-xs" />
              </div>
              <div className="flex-1 space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Al</Label>
                <Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-9 text-xs" />
              </div>
            </div>
          </div>
          <div className="flex justify-end mt-6">
            <Button variant="ghost" size="sm" onClick={resetFilters} className="text-[10px] font-black uppercase gap-2 h-9">
              <X className="h-3 w-3" /> Resetta Filtri
            </Button>
          </div>
        </Card>

        <Card className="shadow-sm border-none bg-white overflow-hidden">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50 h-12">
                  <TableHead className="font-black uppercase text-[10px] pl-6">Scadenza</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Cliente / Zona</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Servizio / Prestazione</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Referente</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Stato</TableHead>
                  <TableHead className="text-right font-black uppercase text-[10px] pr-6">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingJobs ? (
                  <TableRow><TableCell colSpan={6} className="h-32 text-center text-muted-foreground">Caricamento dati...</TableCell></TableRow>
                ) : filteredItems.map((item) => {
                  const creator = users.find(u => u.id === item.createdBy);
                  const region = PROVINCE_TO_REGION[item.clientProvince.toUpperCase()] || "N/D";
                  return (
                    <TableRow key={item.uniqueId} className="hover:bg-slate-50/50 transition-colors group">
                      <TableCell className="pl-6">
                        <div className="flex flex-col">
                          <span className="font-black text-sm text-slate-800">{format(parseISO(item.deadline), 'dd/MM/yyyy')}</span>
                          <span className="text-[9px] text-muted-foreground uppercase font-bold">Rif. {item.jobId}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-bold text-sm text-slate-700">{item.clientName}</span>
                          <div className="flex items-center gap-1.5 text-[9px] font-black uppercase text-muted-foreground tracking-tighter mt-0.5">
                            <MapPin className="h-2.5 w-2.5" /> {item.clientCity} ({item.clientProvince}) • {region}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 bg-primary/10 rounded-lg text-primary">
                            {item.serviceName.toLowerCase().includes('formazione') ? <GraduationCap className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />}
                          </div>
                          <div className="flex flex-col">
                            <span className="font-bold text-xs text-slate-700">{item.serviceName}</span>
                            {catalogServices.find(s=>s.id===item.serviceId)?.category && (
                              <span className="text-[8px] font-black text-primary uppercase">{catalogServices.find(s=>s.id===item.serviceId)?.category}</span>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-xs font-medium text-slate-500">{creator?.name || "N/D"}</span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn(
                          "uppercase text-[9px] font-black px-2 py-0.5",
                          item.status === 'completed' ? "bg-green-50 text-green-700 border-green-200" :
                          item.status === 'in_progress' ? "bg-blue-50 text-blue-700 border-blue-200" :
                          item.status === 'not_renewed' ? "bg-red-50 text-red-700 border-red-200" :
                          "bg-slate-100 text-slate-500 border-slate-200"
                        )}>
                          {item.status === 'pending' ? 'In Attesa' : item.status.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-primary opacity-0 group-hover:opacity-100" onClick={()=>setViewingContractId(item.jobId)}>
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                          {isAdminOrOffice && (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 hover:bg-red-50" title="Elimina Scadenza">
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent className="rounded-2xl border-none shadow-2xl">
                                <AlertDialogHeader>
                                  <div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4">
                                    <Trash2 className="h-8 w-8" />
                                  </div>
                                  <AlertDialogTitle className="text-2xl font-black">Elimina Scadenza</AlertDialogTitle>
                                  <AlertDialogDescription className="text-sm font-medium text-slate-600 leading-relaxed">
                                    Sei sicuro di voler eliminare permanentemente questa scadenza? <br /><br />
                                    <span className="font-bold text-slate-900">L'azione è irreversibile e il record verrà rimosso dallo scadenzario centrale.</span>
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2">
                                  <AlertDialogCancel className="rounded-xl font-bold border-none shadow-none">Annulla</AlertDialogCancel>
                                  <AlertDialogAction 
                                    className="rounded-xl font-black bg-red-600 hover:bg-red-700 px-8"
                                    onClick={() => {
                                      deleteJob(item.jobId);
                                      toast({ title: "Scadenza Rimossa", description: "Il record è stato eliminato con successo." });
                                    }}
                                  >
                                    Conferma Eliminazione
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {!isLoadingJobs && filteredItems.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="h-48 text-center text-muted-foreground italic">
                      Nessuna scadenza trovata per i criteri selezionati.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Modal Nuova Scadenza */}
        <Dialog open={isNewDeadlineOpen} onOpenChange={(open) => { setIsNewDeadlineOpen(open); if(!open) resetDeadlineForm(); }}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 relative">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-4 bg-primary text-white rounded-2xl shadow-lg shadow-primary/20">
                    <CalendarDays className="h-8 w-8" />
                  </div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">Programmazione Scadenza</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">
                      Inserimento ricorrenza tecnica nello scadenzario centrale
                    </DialogDescription>
                  </div>
                </div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto p-10 bg-slate-50/30 space-y-10">
              <div className="space-y-6">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="h-6 w-6 rounded-full bg-primary text-white flex items-center justify-center text-[10px] font-black">1</div>
                    <Label className="text-[11px] uppercase font-black text-slate-500 tracking-wider">Identificazione Committente</Label>
                  </div>
                </div>
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input 
                    placeholder="Cerca per Ragione Sociale o P.IVA..." 
                    className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold"
                    value={clientSearch}
                    onChange={e => setClientSearch(e.target.value)}
                  />
                </div>
                <ScrollArea className="h-48 rounded-[2rem] border-none bg-transparent">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {clients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase()) || c.vatNumber.includes(clientSearch)).map(c => (
                      <div 
                        key={c.id} 
                        className={cn(
                          "p-6 rounded-3xl border-2 transition-all flex items-center justify-between bg-white group hover:ring-4 ring-primary/5 cursor-pointer",
                          selectedClientId === c.id ? "border-primary shadow-xl scale-[1.02]" : "border-transparent shadow-sm"
                        )}
                        onClick={() => setSelectedClientId(c.id)}
                      >
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            "p-3 rounded-2xl shadow-sm transition-colors",
                            selectedClientId === c.id ? "bg-primary text-white" : "bg-slate-50 text-slate-400 group-hover:bg-slate-100"
                          )}>
                            <Building2 className="h-6 w-6" />
                          </div>
                          <div className="space-y-0.5">
                            <p className="font-black text-slate-800 leading-tight">{c.name}</p>
                            <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">{c.city} • {c.address}</p>
                          </div>
                        </div>
                        {selectedClientId === c.id && (
                          <div className="bg-primary text-white p-1 rounded-full"><Check className="h-4 w-4" /></div>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>

              {selectedClientId && (
                <div className="space-y-6 animate-in fade-in duration-500">
                  <div className="flex items-center justify-between border-b pb-4">
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-full bg-primary text-white flex items-center justify-center text-[10px] font-black">2</div>
                      <Label className="text-[11px] uppercase font-black text-slate-500 tracking-wider">Aggiunta Prestazioni al Catalogo</Label>
                    </div>
                    {contractsOfSelectedClient.length > 0 && (
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="rounded-xl font-black text-[10px] uppercase border-primary/20 text-primary hover:bg-primary/5 gap-2 h-9"
                        onClick={() => setIsImportModalOpen(true)}
                      >
                        <Copy className="h-3.5 w-3.5" /> Importa da Contratto
                      </Button>
                    )}
                  </div>

                  <Card className="border-none shadow-sm bg-white p-6 rounded-3xl">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Categoria</Label>
                        <Select value={activeCategory} onValueChange={(v)=>{setActiveCategory(v); setActiveSubcategory("all");}}>
                          <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none"><SelectValue placeholder="Area..." /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">Tutte le categorie</SelectItem>
                            {catalogCategories.map(c => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Sottocategoria</Label>
                        <Select value={activeSubcategory} onValueChange={setActiveSubcategory} disabled={activeCategory === 'all'}>
                          <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none"><SelectValue placeholder="Ambito..." /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">Tutte le sottocategorie</SelectItem>
                            {subcategoriesForActiveCategory.map((sub, i) => <SelectItem key={i} value={sub}>{sub}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Servizio</Label>
                        <Select onValueChange={handleAddServiceToList}>
                          <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none"><SelectValue placeholder="Seleziona e aggiungi..." /></SelectTrigger>
                          <SelectContent>
                            {filteredCatalogServices.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </Card>
                </div>
              )}

              {scheduledItems.length > 0 && (
                <div className="space-y-6 animate-in fade-in duration-500">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="h-6 w-6 rounded-full bg-primary text-white flex items-center justify-center text-[10px] font-black">3</div>
                    <Label className="text-[11px] uppercase font-black text-slate-500 tracking-wider">Pianificazione Temporale e Costi Individuali</Label>
                  </div>

                  <div className="grid gap-6">
                    {scheduledItems.map((item) => {
                      const serviceInfo = catalogServices.find(s => s.id === item.serviceId);
                      const isTraining = serviceInfo?.type === 'formazione';
                      return (
                        <Card key={item.id} className="overflow-hidden border-none shadow-lg bg-white rounded-3xl group">
                          <div className="p-6">
                            <div className="flex items-center justify-between mb-6">
                              <div className="flex items-center gap-4">
                                <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm">
                                  {item.type === 'campionamento' ? <FlaskConical className="h-6 w-6" /> : isTraining ? <GraduationCap className="h-6 w-6" /> : <ShieldCheck className="h-6 w-6" />}
                                </div>
                                <div>
                                  <h4 className="font-black text-slate-800 leading-tight">{item.name}</h4>
                                  <Badge variant="outline" className="mt-1 uppercase text-[8px] font-black border-primary/20 text-primary">
                                    {item.type}
                                  </Badge>
                                </div>
                              </div>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive rounded-full" onClick={() => handleRemoveScheduledItem(item.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pt-6 border-t border-slate-50">
                              <div className="space-y-2">
                                <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Prima Scadenza</Label>
                                <Input 
                                  type="date" 
                                  value={item.date} 
                                  onChange={e => updateScheduledItem(item.id, { date: e.target.value })} 
                                  className="h-10 rounded-xl bg-slate-50 border-none shadow-inner font-bold"
                                />
                              </div>
                              <div className="space-y-2">
                                <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Prezzo Un. (€)</Label>
                                <Input 
                                  type="number" 
                                  value={item.price} 
                                  onChange={e => updateScheduledItem(item.id, { price: parseFloat(e.target.value) })} 
                                  className="h-10 rounded-xl bg-slate-50 border-none shadow-inner font-black text-primary"
                                />
                              </div>
                              <div className="space-y-2">
                                <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Ricorrenze (N.)</Label>
                                <Input 
                                  type="number" 
                                  value={item.repetitions} 
                                  onChange={e => updateScheduledItem(item.id, { repetitions: parseInt(e.target.value) })} 
                                  className="h-10 rounded-xl bg-slate-50 border-none shadow-inner"
                                />
                              </div>
                              <div className="space-y-2">
                                <div className="flex justify-between items-center ml-1">
                                  <Label className="text-[10px] uppercase font-black text-slate-400">Intervallo (Mesi)</Label>
                                  <span className="text-[8px] font-black text-primary uppercase">Default: {item.defaultDuration}m</span>
                                </div>
                                <Input 
                                  type="number" 
                                  value={item.interval} 
                                  onChange={e => updateScheduledItem(item.id, { interval: parseInt(e.target.value) })} 
                                  className="h-10 rounded-xl bg-slate-50 border-none shadow-inner"
                                />
                              </div>
                            </div>

                            {isTraining && (
                              <div className="mt-8 space-y-4 pt-6 border-t border-dashed border-slate-200">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <Users className="h-4 w-4 text-primary" />
                                    <Label className="text-[10px] uppercase font-black text-primary tracking-widest">Nominativi Partecipanti ({item.trainees.length})</Label>
                                  </div>
                                  <div className="flex gap-2">
                                    <Button 
                                      variant="outline" 
                                      size="sm" 
                                      className="h-8 rounded-lg font-black text-[9px] uppercase border-primary/20 text-primary gap-1.5"
                                      onClick={() => { setActiveItemForExtraction(item.id); traineeFileInputRef.current?.click(); }}
                                      disabled={isExtractingTrainees}
                                    >
                                      {isExtractingTrainees ? <Loader2 className="h-3 w-3 animate-spin" /> : <Scan className="h-3 w-3" />} AI Scan
                                    </Button>
                                    <Button 
                                      variant="outline" 
                                      size="sm" 
                                      className="h-8 rounded-lg font-black text-[9px] uppercase border-primary/20 text-primary gap-1.5"
                                      onClick={() => updateScheduledItem(item.id, { trainees: [...item.trainees, { name: "", birthPlace: "", birthDate: "", jobRole: "", email: "", phone: "" }] })}
                                    >
                                      <Plus className="h-3 w-3" /> Aggiungi
                                    </Button>
                                  </div>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                  {item.trainees.map((t, tIdx) => (
                                    <div key={tIdx} className="bg-slate-50/50 p-3 rounded-xl border border-slate-100 shadow-sm space-y-2 relative group/trainee transition-all hover:bg-white">
                                      <div className="flex flex-col gap-1.5">
                                        <Input 
                                          placeholder="Nome e Cognome..." 
                                          value={t.name} 
                                          onChange={(e) => {
                                            const nt = [...item.trainees];
                                            nt[tIdx].name = e.target.value;
                                            updateScheduledItem(item.id, { trainees: nt });
                                          }}
                                          className="h-8 text-xs font-bold border-none bg-white shadow-none focus-visible:ring-1 ring-primary/20"
                                        />
                                        <div className="flex gap-2">
                                          <Input 
                                            placeholder="Luogo nascita..." 
                                            value={t.birthPlace} 
                                            onChange={(e) => {
                                              const nt = [...item.trainees];
                                              nt[tIdx].birthPlace = e.target.value;
                                              updateScheduledItem(item.id, { trainees: nt });
                                            }}
                                            className="h-7 text-[9px] font-medium border-none bg-white/50"
                                          />
                                          <Input 
                                            type="date"
                                            value={t.birthDate} 
                                            onChange={(e) => {
                                              const nt = [...item.trainees];
                                              nt[tIdx].birthDate = e.target.value;
                                              updateScheduledItem(item.id, { trainees: nt });
                                            }}
                                            className="h-7 text-[9px] font-medium border-none bg-white/50"
                                          />
                                        </div>
                                        <Input 
                                          placeholder="Mansione..." 
                                          value={t.jobRole} 
                                          onChange={(e) => {
                                            const nt = [...item.trainees];
                                            nt[tIdx].jobRole = e.target.value;
                                            updateScheduledItem(item.id, { trainees: nt });
                                          }}
                                          className="h-7 text-[9px] font-medium border-none bg-white/50"
                                        />
                                        <div className="flex gap-2">
                                          <Input 
                                            placeholder="Email..." 
                                            value={t.email} 
                                            onChange={(e) => {
                                              const nt = [...item.trainees];
                                              nt[tIdx].email = e.target.value;
                                              updateScheduledItem(item.id, { trainees: nt });
                                            }}
                                            className="h-7 text-[9px] font-medium border-none bg-white/50"
                                          />
                                          <Input 
                                            placeholder="Telefono..." 
                                            value={t.phone} 
                                            onChange={(e) => {
                                              const nt = [...item.trainees];
                                              nt[tIdx].phone = e.target.value;
                                              updateScheduledItem(item.id, { trainees: nt });
                                            }}
                                            className="h-7 text-[9px] font-medium border-none bg-white/50"
                                          />
                                        </div>
                                      </div>
                                      <Button 
                                        variant="ghost" 
                                        size="icon" 
                                        className="absolute -top-2 -right-2 h-6 w-6 bg-red-100 text-red-600 rounded-full opacity-0 group-hover/trainee:opacity-100 transition-opacity shadow-sm"
                                        onClick={() => {
                                          updateScheduledItem(item.id, { trainees: item.trainees.filter((_, i) => i !== tIdx) });
                                        }}
                                      >
                                        <X className="h-3 w-3" />
                                      </Button>
                                    </div>
                                  ))}
                                  {item.trainees.length === 0 && (
                                    <div className="col-span-full py-6 flex flex-col items-center justify-center text-muted-foreground italic bg-slate-50 border border-dashed rounded-xl">
                                      <Users className="h-6 w-6 mb-2 opacity-10" />
                                      <p className="text-[10px] font-bold uppercase tracking-widest">Nessun partecipante inserito.</p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}

                            <div className="mt-6 pt-4 border-t border-dashed">
                              <p className="text-[9px] font-black uppercase text-slate-400 mb-2 flex items-center gap-2">
                                <Clock className="h-3 w-3" /> Prospetto Ricorrenze per questa voce
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {Array.from({ length: item.repetitions }).map((_, i) => {
                                  let occDate = '—';
                                  try {
                                    const base = parseISO(item.date);
                                    if (isValid(base)) {
                                      occDate = format(addMonths(base, i * item.interval), 'dd/MM/yyyy');
                                    }
                                  } catch (e) {}
                                  return (
                                    <Badge key={i} variant="secondary" className="bg-white border text-[8px] font-bold px-2 py-1 h-6">
                                      #{i+1}: {occDate}
                                    </Badge>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-10" onClick={()=>setIsNewDeadlineOpen(false)}>Annulla</Button>
              <div className="flex items-center gap-6">
                <Button 
                  onClick={handleSaveManualDeadline} 
                  className="bg-primary hover:bg-primary/90 text-white font-black px-12 rounded-2xl shadow-xl shadow-primary/20 h-14" 
                  disabled={!selectedClientId || scheduledItems.length === 0}
                >
                  Conferma Tutte le Scadenze <CheckCircle2 className="h-5 w-5 ml-2" />
                </Button>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Dettaglio Scadenza */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => { !open && setViewingContractId(null); setRequestMessage(""); }}>
          <DialogContent className="sm:max-w-[900px] h-[85vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary/10 text-primary rounded-2xl">
                  <Info className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black">Dettaglio Attività Programmata</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">Informazioni complete sulla scadenza</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-10 bg-slate-100/30">
              {(() => {
                const contract = jobs.find(j => j.id === viewingContractId);
                const client = clients.find(c => c.id === contract?.clientId);
                if (!contract) return null;

                return (
                  <div className="space-y-10">
                    {/* Admin Controls - Only for Superadmin/Ufficio */}
                    {isAdminOrOffice ? (
                      <Card className="border-none shadow-sm bg-white overflow-hidden ring-4 ring-primary/5">
                        <CardHeader className="bg-slate-50/50 border-b pb-4">
                          <CardTitle className="text-xs font-black uppercase text-primary tracking-widest flex items-center gap-2">
                            <Settings2 className="h-4 w-4" /> Gestione Amministrativa Scadenza
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="p-6">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                            <div className="space-y-2">
                              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Data Scadenza</Label>
                              <Input 
                                type="date" 
                                className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold"
                                value={editingDetailDate}
                                onChange={(e) => setEditingDeadlineDate(e.target.value)}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Stato Operativo</Label>
                              <Select value={editingDetailStatus} onValueChange={setEditingDeadlineStatus}>
                                <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none shadow-inner">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="pending">In Attesa</SelectItem>
                                  <SelectItem value="in_progress">In Corso</SelectItem>
                                  <SelectItem value="completed">Completato</SelectItem>
                                  <SelectItem value="not_renewed">Non Rinnovato</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2 col-span-1 md:col-span-2">
                              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Note Operative / Commenti</Label>
                              <Textarea 
                                className="min-h-[100px] rounded-xl bg-slate-50 border-none shadow-inner text-sm font-medium p-4 focus-visible:ring-1 ring-primary/20"
                                value={editingDetailNotes}
                                onChange={(e) => setEditingDeadlineNotes(e.target.value)}
                                placeholder="Inserisci note aggiuntive per questa attività..."
                              />
                            </div>
                          </div>
                          
                          <div className="mt-6 pt-6 border-t flex items-center justify-between">
                            <p className="text-[10px] text-muted-foreground italic max-w-[350px]">
                              Nota: spostando la data, anche le eventuali ricorrenze future verranno ricalcolate.
                            </p>
                            
                            {editingDetailStatus === 'not_renewed' ? (
                              <AlertDialog open={isNonRenewalAlertOpen} onOpenChange={setIsNonRenewalAlertOpen}>
                                <AlertDialogTrigger asChild>
                                  <Button className="bg-red-600 hover:bg-red-700 text-white font-black rounded-xl h-11 px-8 shadow-lg shadow-red-100 gap-2">
                                    Conferma Chiusura Serie <AlertTriangle className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                  <AlertDialogHeader>
                                    <div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4">
                                      <AlertCircle className="h-8 w-8" />
                                    </div>
                                    <AlertDialogTitle className="text-2xl font-black">Interruzione Serie Scadenze</AlertDialogTitle>
                                    <AlertDialogDescription className="text-sm font-medium text-slate-600 leading-relaxed">
                                      Hai impostato lo stato su <strong className="text-red-600">"Non Rinnovato"</strong>. <br /><br />
                                      Questa azione rimuoverà <strong>TUTTE le date successive</strong> di questo servizio dallo scadenzario. 
                                      <br /><br />
                                      <span className="font-bold text-slate-900">Sei sicuro di procedere?</span>
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2">
                                    <AlertDialogCancel className="rounded-xl font-bold border-none shadow-none">Annulla</AlertDialogCancel>
                                    <AlertDialogAction 
                                      className="rounded-xl font-black bg-red-600 hover:bg-red-700 px-8"
                                      onClick={handleUpdateDeadlineDetail}
                                      disabled={isUpdating}
                                    >
                                      {isUpdating ? <Loader2 className="h-4 w-4 animate-spin" /> : "Conferma e Rimuovi Future"}
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            ) : (
                              <Button 
                                onClick={handleUpdateDeadlineDetail} 
                                disabled={isUpdating}
                                className="bg-primary hover:bg-primary/90 text-white font-black rounded-xl h-11 px-10 shadow-lg shadow-primary/20 gap-2"
                              >
                                {isUpdating ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Save className="h-4 w-4" /> Salva Modifiche</>}
                              </Button>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ) : (
                      /* Request Variation - For Consultants/Area Managers */
                      <Card className="border-none shadow-sm bg-white overflow-hidden ring-4 ring-primary/5">
                        <CardHeader className="bg-slate-50/50 border-b pb-4">
                          <CardTitle className="text-xs font-black uppercase text-primary tracking-widest flex items-center gap-2">
                            <MessageSquare className="h-4 w-4" /> Richiedi Variazione Operativa
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="p-6 space-y-4">
                          <Alert className="bg-blue-50 border-none rounded-2xl">
                            <Info className="h-4 w-4 text-blue-600" />
                            <AlertDescription className="text-[11px] text-blue-800 font-bold leading-relaxed ml-2">
                              In qualità di Consulente/Capo Area, puoi richiedere modifiche a questa scadenza (es. rinvio, non rinnovo, dettagli corsisti). La richiesta sarà notificata all'Ufficio.
                            </AlertDescription>
                          </Alert>
                          <div className="space-y-2">
                            <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Messaggio per l'Ufficio</Label>
                            <Textarea 
                              placeholder="Specifica cosa deve essere modificato e il motivo..." 
                              className="min-h-[100px] rounded-xl bg-slate-50 border-none shadow-inner text-sm font-medium p-4 focus-visible:ring-1 ring-primary/20"
                              value={requestMessage}
                              onChange={(e) => setRequestMessage(e.target.value)}
                            />
                          </div>
                          <div className="flex justify-end pt-2">
                            <Button 
                              className="bg-primary text-white font-black rounded-xl h-11 px-10 shadow-lg shadow-primary/20 gap-2 transition-all hover:scale-105"
                              onClick={handleSendRequest}
                              disabled={!requestMessage.trim() || isSendingRequest}
                            >
                              {isSendingRequest ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Send className="h-4 w-4" /> Invia Richiesta</>}
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    <Card className="border-none shadow-sm bg-white overflow-hidden">
                      <div className="p-8 flex flex-col md:flex-row md:items-center justify-between gap-8">
                        <div className="space-y-2">
                          <Label className="text-[10px] uppercase font-black text-primary tracking-widest">Committente</Label>
                          <p className="text-2xl font-black text-slate-800 tracking-tight">{client?.name}</p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
                            <MapPin className="h-3.5 w-3.5" /> {client?.address}, {client?.city}
                          </div>
                        </div>
                        <div className="text-right p-4 bg-slate-50 rounded-2xl border">
                          <Label className="text-[10px] uppercase font-black text-muted-foreground">Protocollo Sistema</Label>
                          <p className="font-mono text-sm font-black text-slate-700 uppercase mt-1">{contract?.id}</p>
                        </div>
                      </div>
                    </Card>

                    <div className="space-y-6">
                      <h3 className="font-black text-xs uppercase text-slate-400 tracking-widest px-2">Dettaglio Prestazioni Incluse</h3>
                      {contract?.items?.map((item, idx) => {
                        const isTraining = catalogServices.find(s => s.id === item.serviceId)?.type === 'formazione';
                        return (
                          <Card key={idx} className="border-none shadow-md bg-white overflow-hidden">
                            <div className="p-8 space-y-8">
                              <div className="flex justify-between items-start">
                                <div className="flex items-center gap-4">
                                  <div className="p-3 bg-primary text-white rounded-2xl shadow-lg">
                                    {isTraining ? <GraduationCap className="h-6 w-6" /> : <Briefcase className="h-6 w-6" />}
                                  </div>
                                  <div>
                                    <h4 className="text-xl font-black text-slate-800 leading-tight uppercase tracking-tighter">{item.name}</h4>
                                    <Badge variant="outline" className={cn(
                                      "mt-2 uppercase text-[9px] font-black border-primary/20 text-primary bg-primary/5",
                                      item.status === 'not_renewed' && "text-red-600 bg-red-50 border-red-100"
                                    )}>
                                      Stato: {item.status || 'pending'}
                                    </Badge>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <p className="text-[10px] font-black uppercase text-slate-400 mb-1">Data Pianificata</p>
                                  <p className="text-lg font-black text-slate-700">{contract.endDate ? format(parseISO(contract.endDate), 'dd/MM/yyyy') : '—'}</p>
                                </div>
                              </div>

                              {item.assignmentNotes && (
                                <div className="p-4 bg-slate-50 rounded-xl border border-dashed text-xs text-slate-600 font-medium italic">
                                  <Label className="text-[9px] uppercase font-black text-slate-400 block mb-1 not-italic">Note Operative Salvate:</Label>
                                  "{item.assignmentNotes}"
                                </div>
                              )}

                              {isTraining && item.trainees && item.trainees.length > 0 && (
                                <div className="space-y-4 pt-6 border-t">
                                  <Label className="text-[10px] uppercase font-black text-primary flex items-center gap-2">
                                    <Users className="h-3.5 w-3.5" /> Partecipanti Registrati ({item.trainees.length})
                                  </Label>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {item.trainees.map((t, tIdx) => (
                                      <div key={tIdx} className={cn(
                                        "p-4 rounded-2xl border flex flex-col gap-3 group transition-all",
                                        t.isNotRenewed ? "bg-red-50/30 border-red-100 grayscale-[0.5]" : "bg-slate-50/50 border-slate-100 hover:bg-white hover:ring-2 ring-primary/5"
                                      )}>
                                        <div className="flex items-center justify-between">
                                          <div className="flex items-center gap-2">
                                            <span className={cn("font-black text-sm uppercase tracking-tight", t.isNotRenewed ? "text-red-700" : "text-slate-700")}>
                                              {t.name}
                                            </span>
                                            {t.isNotRenewed && <Badge variant="destructive" className="text-[7px] h-3 px-1 font-black uppercase">NON RINNOVATO</Badge>}
                                          </div>
                                          
                                          {isAdminOrOffice && (
                                            <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                                              {t.isNotRenewed ? (
                                                <Button 
                                                  variant="ghost" 
                                                  size="sm" 
                                                  className="h-7 text-[9px] font-black text-green-600 uppercase bg-green-50"
                                                  onClick={() => handleRevertTraineeNonRenewal(idx, tIdx)}
                                                >
                                                  <RefreshCw className="h-3 w-3 mr-1" /> Ripristina
                                                </Button>
                                              ) : (
                                                <Button 
                                                  variant="ghost" 
                                                  size="sm" 
                                                  className="h-7 text-[9px] font-black text-red-600 uppercase bg-red-50"
                                                  onClick={() => {
                                                    setActiveTraineeForNonRenewal({ itemIdx: idx, traineeIdx: tIdx });
                                                    setIsTraineeNonRenewalModalOpen(true);
                                                  }}
                                                >
                                                  <UserX className="h-3 w-3 mr-1" /> Non Rinnovare
                                                </Button>
                                              )}
                                            </div>
                                          )}
                                        </div>

                                        {t.isNotRenewed && t.nonRenewalReason && (
                                          <div className="bg-white/50 p-2 rounded-lg border border-red-100">
                                            <p className="text-[9px] font-black uppercase text-red-600 mb-0.5">Motivo:</p>
                                            <p className="text-[10px] font-medium text-slate-600 italic">"{t.nonRenewalReason}"</p>
                                          </div>
                                        )}

                                        <div className="grid grid-cols-2 gap-3 text-[10px] text-muted-foreground border-t pt-3 font-medium">
                                          <div className="flex items-center gap-1.5"><Calendar className="h-3 w-3 text-primary" /> {t.birthDate ? format(parseISO(t.birthDate), 'dd/MM/yyyy') : '—'}</div>
                                          <div className="flex items-center gap-1.5"><MapPin className="h-3 w-3 text-primary" /> {t.birthPlace || '—'}</div>
                                          {t.email && <div className="flex items-center gap-1.5 truncate"><Mail className="h-3 w-3 text-primary" /> {t.email}</div>}
                                          {t.phone && <div className="flex items-center gap-1.5 truncate"><Phone className="h-3 w-3 text-primary" /> {t.phone}</div>}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50">
              <Button onClick={()=>setViewingContractId(null)} className="px-12 font-black rounded-2xl h-12 uppercase text-xs tracking-widest">Chiudi Dettaglio</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Non Rinnovo Singolo Corsista */}
        <Dialog open={isTraineeNonRenewalModalOpen} onOpenChange={setIsTraineeNonRenewalModalOpen}>
          <DialogContent className="sm:max-w-[450px] rounded-3xl">
            <DialogHeader>
              <div className="p-3 bg-red-100 text-red-600 rounded-xl w-fit mb-4">
                <UserX className="h-6 w-6" />
              </div>
              <DialogTitle className="text-xl font-black">Escludi dal Rinnovo</DialogTitle>
              <DialogDescription>
                Stai segnando questo partecipante come non più idoneo al rinnovo del servizio. Inserisci la motivazione.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4 space-y-4">
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Motivazione Esclusione</Label>
                <Select value={traineeNonRenewalReason} onValueChange={setTraineeNonRenewalReason}>
                  <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none">
                    <SelectValue placeholder="Scegli un motivo..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Non più in forza presso l'azienda">Non più in forza presso l'azienda</SelectItem>
                    <SelectItem value="Cambio mansione - non richiesto">Cambio mansione - non richiesto</SelectItem>
                    <SelectItem value="Richiesta esplicita del committente">Richiesta esplicita del committente</SelectItem>
                    <SelectItem value="Altro">Altro (specifica nelle note)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              {traineeNonRenewalReason === 'Altro' && (
                <div className="space-y-2 animate-in slide-in-from-top-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Specifica Motivo</Label>
                  <Input 
                    placeholder="Scrivi qui..." 
                    className="h-11 rounded-xl"
                    onChange={(e) => setTraineeNonRenewalReason(e.target.value)}
                  />
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="ghost" className="rounded-xl font-bold" onClick={() => setIsTraineeNonRenewalModalOpen(false)}>Annulla</Button>
              <Button 
                className="bg-red-600 hover:bg-red-700 text-white font-black rounded-xl h-11 px-8 shadow-lg shadow-red-100"
                disabled={!traineeNonRenewalReason}
                onClick={() => {
                  if (activeTraineeForNonRenewal) {
                    handleTraineeNonRenewal(activeTraineeForNonRenewal.itemIdx, activeTraineeForNonRenewal.traineeIdx, traineeNonRenewalReason);
                  }
                }}
              >
                Conferma Esclusione
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Importa da Contratto (Sub-dialog) */}
        <Dialog open={isImportSelectorOpen} onOpenChange={setIsImportModalOpen}>
          <DialogContent className="sm:max-w-[700px] h-[70vh] flex flex-col p-0 overflow-hidden rounded-[2rem] border-none shadow-2xl">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary text-white rounded-xl shadow-sm">
                  <FileText className="h-6 w-6" />
                </div>
                <div>
                  <DialogTitle className="text-xl font-black">Importa Dati da Contratto</DialogTitle>
                  <DialogDescription className="text-[10px] font-bold uppercase text-muted-foreground">Seleziona una prestazione già contrattualizzata</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden">
              <ScrollArea className="h-full p-6">
                <div className="space-y-6">
                  {contractsOfSelectedClient.map(contract => {
                    const unpostedItems = (contract.items || []).filter(item => {
                      return !allPendingItems.some(scheduled => 
                        scheduled.clientId === selectedClientId && 
                        scheduled.serviceId === item.serviceId &&
                        scheduled.jobStatus === 'scheduled'
                      );
                    });

                    if (unpostedItems.length === 0) return null;

                    return (
                      <div key={contract.id} className="space-y-3">
                        <div className="flex items-center gap-2 border-b pb-1">
                          <Badge variant="outline" className="font-mono text-[9px] uppercase bg-slate-50">{contract.id}</Badge>
                          <span className="text-[10px] font-black text-muted-foreground uppercase">{contract.startDate}</span>
                        </div>
                        <div className="grid gap-2">
                          {unpostedItems.map((item, idx) => (
                            <div 
                              key={`${contract.id}-${idx}`} 
                              className="p-4 bg-white border rounded-2xl flex items-center justify-between hover:ring-2 ring-primary/20 cursor-pointer transition-all shadow-sm"
                              onClick={() => handleImportFromContract(contract.id, contract.items!.indexOf(item))}
                            >
                              <div className="flex items-center gap-4">
                                <div className="p-2 bg-slate-50 rounded-xl text-primary border shadow-sm">
                                  {catalogServices.find(s=>s.id===item.serviceId)?.type === 'formazione' ? <GraduationCap className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
                                </div>
                                <div className="flex flex-col">
                                  <span className="font-bold text-sm text-slate-700">{item.name}</span>
                                  <span className="text-[9px] font-black text-primary uppercase">€{item.price.toLocaleString('it-IT')}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                {item.trainees && item.trainees.length > 0 && (
                                  <Badge variant="secondary" className="text-[8px] font-black h-4 px-1.5">{item.trainees.length} CORSISTI</Badge>
                                )}
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-primary">
                                  <Plus className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                  {contractsOfSelectedClient.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-16 text-muted-foreground italic">
                      <Info className="h-10 w-10 opacity-10 mb-2" />
                      <p className="text-sm">Nessun contratto attivo trovato per questo cliente.</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-4 border-t bg-slate-50/50">
              <Button variant="ghost" className="rounded-xl font-bold" onClick={() => setIsImportModalOpen(false)}>Chiudi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*" onChange={handleExtractTrainees} />
      </div>
    </DashboardLayout>
  );
}
