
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
import { useWorkPlans } from "@/lib/contexts/WorkPlansContext";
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
  ChevronsLeft,
  ChevronsRight,
  Check, 
  Briefcase, 
  Loader2, 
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
  Edit2,
  FileEdit,
  Euro,
  RefreshCw,
  Info,
  Tag,
  Layers,
  ChevronDown,
  MapPin,
  Globe,
  Calendar,
  CalendarDays,
  FileDown,
  Clock,
  Ban,
  Send,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Scan,
  ArrowRight,
  ClipboardCheck,
  CalendarPlus,
  Sparkles,
  Zap,
  BellRing,
  Link2,
  Import,
  PlayCircle
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select";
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
import { Contract, ContractLineItem, Service, TraineeInfo } from "@/lib/types";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import * as XLSX from 'xlsx';
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { reconcileSchedule, type ScheduleReconcilerOutput } from "@/ai/flows/ai-schedule-reconciler";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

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

const FREQUENCY_OPTIONS = Array.from({ length: 60 }, (_, i) => i + 1);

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
}

export default function ScadenzarioPage() {
  const { jobs, isLoading: isJobsLoading, addJob, updateJob } = useJobs();
  const { clients, isLoading: isClientsLoading } = useClients();
  const { users, isLoading: isUsersLoading } = useUsers();
  const { workPlans, updateWorkPlan } = useWorkPlans();
  const { addNotification } = useNotifications();
  const { services: catalogServices, categories, inspectionSettings } = useServices();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  
  const [isMounted, setIsMounted] = useState(false);

  // File Refs
  const traineeFileInputRef = useRef<HTMLInputElement>(null);
  const traineeExcelInputRef = useRef<HTMLInputElement>(null);

  // Filter States
  const [searchClient, setSearchClient] = useState("");
  const [searchGroup, setSearchGroup] = useState("all");
  const [searchTrainee, setSearchTrainee] = useState("");
  const [cityFilter, setCityFilter] = useState("all");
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
  const [isSamplingModalOpen, setIsSamplingModalOpen] = useState(false);

  // AI Reconciliation States
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiRecommendations, setAiRecommendations] = useState<ScheduleReconcilerOutput | null>(null);
  const [proposalCount, setProposalCount] = useState(0);
  const [suppressProposals, setSuppressProposals] = useState(false);

  // Selection State
  const [selectedWizardCategory, setSelectedWizardCategory] = useState<string>("all");
  const [selectedWizardSubcategory, setSelectedWizardSubcategory] = useState<string>("all");
  const [plannedItems, setPlannedItems] = useState<PlannedItem[]>([]);
  const [serviceSearch, setServiceSearch] = useState("");

  // Sampling Choice State
  const [samplingType, setSamplingType] = useState<'tamponi' | 'acqua' | 'alimenti'>('tamponi');
  const [samplingAnalysisId, setSamplingAnalysisId] = useState<string>("");

  // Management Modal State
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [selectedManageItem, setSelectedManageItem] = useState<any>(null);
  const [newStatus, setNewStatus] = useState<string>("");
  const [nonRenewalReason, setNonRenewalReason] = useState<string>("");
  const [editDeadline, setEditDeadline] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editDuration, setEditDuration] = useState("12");
  const [editNotes, setEditNotes] = useState("");
  const [editSuggestedPoint, setEditSuggestedPoint] = useState("");
  const [syncFuture, setSyncFuture] = useState(true);

  // Plan Selection State
  const [itemToPlan, setItemToPlan] = useState<any>(null);

  // Trainee Selection State (Copy)
  const [isTraineeSelectionModalOpen, setIsTraineeSelectionModalOpen] = useState(false);
  const [targetSelectionItemId, setTargetSelectionItemId] = useState<string | null>(null);
  const [selectedTraineesForImport, setSelectedTraineesForImport] = useState<Array<{ id: string, source: string, trainee: TraineeInfo }>>([]);

  // Trainee Forms State (Wizard)
  const [traineeForm, setTraineeForm] = useState<TraineeInfo>({
    name: "",
    jobRole: "",
    birthPlace: "",
    birthDate: "",
    email: "",
    phone: "",
    isFree: false
  });
  const [editingTraineeId, setEditingTraineeId] = useState<{ itemId: string, traineeId: string } | null>(null);
  const [isScanningTrainees, setIsScanningTrainees] = useState(false);
  const [targetTraineeItemId, setTargetTraineeItemId] = useState<string | null>(null);

  // Rectification Modal State
  const [isRectifyModalOpen, setIsRectifyModalOpen] = useState(false);
  const [rectifyReason, setRectifyReason] = useState("");
  const [targetRectifyItem, setTargetRectifyItem] = useState<any>(null);
  const [isSendingRectify, setIsSendingRectify] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    const now = new Date();
    setDateFrom(format(startOfMonth(now), 'yyyy-MM-dd'));
    setDateTo(format(endOfMonth(now), 'yyyy-MM-dd'));

    // Load AI preferences
    const count = parseInt(localStorage.getItem('schedule_ai_proposals_count') || '0');
    const suppressed = localStorage.getItem('schedule_ai_suppressed') === 'true';
    setProposalCount(count);
    setSuppressProposals(suppressed);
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

  const isConsultantOrCapo = useMemo(() => {
    if (!currentUserProfile) return false;
    return currentUserProfile.role === 'consulente' || currentUserProfile.role === 'capo area';
  }, [currentUserProfile]);

  // Set of uniqueIds present in any active work plan
  const plannedItemIdsSet = useMemo(() => {
    const set = new Set<string>();
    workPlans.filter(p => p.status !== 'completed').forEach(plan => {
      plan.itemIds?.forEach(id => set.add(id));
    });
    return set;
  }, [workPlans]);

  const allPendingItems = useMemo(() => {
    if (!currentUserProfile || !isMounted || isJobsLoading || isClientsLoading || isUsersLoading) return [];
    const items: any[] = [];
    
    const myIds = myIdentityAliases;
    const managedConsultantIds = currentUserProfile.managedConsultantIds || [];
    const teamEmails = users.filter(u => managedConsultantIds.includes(u.id)).map(u => u.email.toLowerCase());
    const teamAliases = users.filter(u => teamEmails.includes(u.email.toLowerCase()) || managedConsultantIds.includes(u.id)).map(u => u.id);
    const fullTeamIds = Array.from(new Set([...myIds, ...teamAliases]));

    const scheduledJobs = jobs.filter(job => job.status === 'scheduled');

    scheduledJobs.forEach(job => {
      const client = clients.find(c => c.id === job.clientId);
      if (!client || client.isArchived) return;

      const isMyPortfolio = (client.assignedUserIds || []).some(id => fullTeamIds.includes(id));
      const isMyCreation = fullTeamIds.includes(job.createdBy || "");
      
      const hasVisibility = isAdminOrOffice || isMyPortfolio || isMyCreation;
      if (!hasVisibility) return;

      if (job.items) {
        job.items.forEach((item, index) => {
          if (!item.plannedDeadline) return;
          
          const isItemAssignedToMe = (item.assignedToIds || []).some(id => fullTeamIds.includes(id));
          if (!isAdminOrOffice && !isMyPortfolio && !isMyCreation && !isItemAssignedToMe) return;

          const consultantId = client.assignedUserIds?.find(id => {
            const u = users.find(x => x.id === id);
            return u && (u.role === 'consulente' || u.role === 'capo area');
          });
          const consultant = users.find(u => u.id === consultantId);
          const service = catalogServices.find(s => s.id === item.serviceId);
          const isSampling = ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(item.serviceId);
          
          let itemCategory = service?.category || "Altro";
          if (isSampling) {
            if (item.serviceId === 'TAMPONI') itemCategory = "Tamponi";
            else if (item.serviceId === 'ACQUA') itemCategory = "Acqua";
            else if (item.serviceId === 'ALIMENTI') itemCategory = "Alimenti";
          }

          const trainee = item.trainees && item.trainees.length > 0 ? item.trainees[0] : null;

          const uniqueId = `${job.id}-${index}`;

          items.push({
            uniqueId,
            jobId: job.id, 
            itemIndex: index,
            clientId: job.clientId,
            clientName: client?.name || "N/D",
            clientProvince: client?.province || "",
            clientCity: client?.city || "",
            clientAddress: client?.address || "",
            clientGroupName: client?.groupName || "",
            consultantId: consultantId,
            consultantName: consultant?.name || "Non assegnato",
            serviceName: item.name, 
            serviceId: item.serviceId,
            category: itemCategory,
            subcategory: item.subcategory || service?.subcategory || "Altra",
            deadline: item.plannedDeadline, 
            status: item.status || 'pending',
            createdBy: job.createdBy,
            price: item.price || 0,
            traineeName: trainee?.name || null,
            traineeDetails: trainee,
            assignmentNotes: item.assignmentNotes || "",
            suggestedPoint: item.suggestedPoint || "",
            nonRenewalReason: item.nonRenewalReason || "",
            originalItem: item,
            isPlannedInWorkPlan: plannedItemIdsSet.has(uniqueId)
          });
        });
      }
    });
    return items;
  }, [jobs, clients, isMounted, users, catalogServices, isAdminOrOffice, currentUserProfile, myIdentityAliases, isJobsLoading, isClientsLoading, isUsersLoading, plannedItemIdsSet]);

  const categoriesInType = useMemo(() => {
    if (!catalogServices) return [];
    if (typeFilter === "all") return Array.from(new Set(catalogServices.map(s => s.category).filter(Boolean))).sort();
    if (typeFilter === "sampling") return ["Tamponi", "Acqua", "Alimenti"];
    return Array.from(new Set(catalogServices.filter(s => !['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(s.id)).map(s => s.category).filter(Boolean))).sort();
  }, [catalogServices, typeFilter]);

  const availableGroups = useMemo(() => {
    const groups = new Set<string>();
    clients.forEach(c => {
      if (c.groupName?.trim()) groups.add(c.groupName.trim());
    });
    return Array.from(groups).sort();
  }, [clients]);

  const activePlans = useMemo(() => {
    return workPlans.filter(p => p.status !== 'completed' && p.createdBy === currentUserProfile?.id);
  }, [workPlans, currentUserProfile]);

  const filteredItems = useMemo(() => {
    return allPendingItems.filter(item => {
      const matchesClient = item.clientName.toLowerCase().includes(searchClient.toLowerCase());
      const matchesGroup = searchGroup === "all" || !searchGroup || item.clientGroupName === searchGroup;
      const matchesTrainee = !searchTrainee || (item.traineeName || "").toLowerCase().includes(searchTrainee.toLowerCase());
      const matchesCity = cityFilter === "all" || item.clientCity === cityFilter;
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
      
      return matchesClient && matchesGroup && matchesTrainee && matchesCity && matchesStatus && matchesConsultant && matchesRegion && matchesProvince && matchesDate && matchesCategory && matchesSubcategory && matchesType && matchesSamplingType;
    }).sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [allPendingItems, searchClient, searchGroup, searchTrainee, cityFilter, statusFilter, consultantFilter, regionFilter, provinceFilter, dateFrom, dateTo, categoryFilter, subcategoryFilter, typeFilter, samplingTypeFilter]);

  const financialStats = useMemo(() => {
    const stats = { pending: 0, completed: 0, not_renewed: 0 };
    filteredItems.forEach(item => {
      if (item.status === 'pending') stats.pending += item.price;
      else if (item.status === 'completed') stats.completed += item.price;
      else if (item.status === 'not_renewed') stats.not_renewed += item.price;
    });
    return stats;
  }, [filteredItems]);

  const paginatedItems = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredItems.slice(startIndex, startIndex + pageSize);
  }, [filteredItems, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredItems.length / pageSize);

  const handleSelectClient = async (clientId: string) => {
    setSelectedClientId(clientId);
    const clientContracts = jobs.filter(j => j.clientId === clientId && j.status === 'active');
    const contractItems = clientContracts.flatMap(c => c.items || []);
    const scheduledJobs = jobs.filter(j => j.clientId === clientId && j.status === 'scheduled');
    const existingScheduledServiceIds = new Set(scheduledJobs.flatMap(j => (j.items || []).map(item => item.serviceId)));

    const newPlannedItems: PlannedItem[] = [];
    contractItems.forEach(item => {
      if (!existingScheduledServiceIds.has(item.serviceId)) {
        const service = catalogServices.find(s => s.id === item.serviceId);
        const duration = service?.duration && service.duration !== 'none' ? parseInt(service.duration) : 12;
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
          description: "" 
        });
      }
    });

    setPlannedItems(newPlannedItems);
    setStep(2);

    if (!suppressProposals) {
      setIsAiLoading(true);
      try {
        const existingSchedulesForClient = allPendingItems.filter(i => i.clientId === clientId);
        const result = await reconcileSchedule({
          contractItems: contractItems.map(it => ({ id: it.serviceId, name: it.name })),
          existingSchedules: existingSchedulesForClient.map(it => ({ id: it.serviceId, name: it.serviceName, deadline: it.deadline }))
        });
        
        if (result.recommendations?.length > 0) {
          setAiRecommendations(result);
          const nextCount = proposalCount + 1;
          setProposalCount(nextCount);
          localStorage.setItem('schedule_ai_proposals_count', nextCount.toString());
        }
      } catch (err) {
        console.error("AI Reconciliation error:", err);
      } finally {
        setIsAiLoading(false);
      }
    }
  };

  const handleApplyAiRecommendation = (rec: any) => {
    const service = catalogServices.find(s => s.id === rec.serviceId);
    if (!service) return;

    const duration = service.duration && service.duration !== 'none' ? parseInt(service.duration) : 12;
    const newItem: PlannedItem = { 
      id: `ITEM-AI-${Date.now()}-${Math.random()}`, 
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
    setAiRecommendations(prev => prev ? { ...prev, recommendations: prev.recommendations.filter(r => r.serviceId !== rec.serviceId) } : null);
    toast({ title: "Riconciliazione Applicata", description: `Aggiunto ${service.name} alla pianificazione.` });
  };

  const handleToggleAiSuppression = (val: boolean) => {
    setSuppressProposals(val);
    localStorage.setItem('schedule_ai_suppressed', val.toString());
    toast({ title: val ? "Avvisi disattivati" : "Avvisi riattivati" });
  };

  const handleAddService = (service: Service) => {
    const duration = service.duration && service.duration !== 'none' ? parseInt(service.duration) : 12;
    const newItem: PlannedItem = { 
      id: `ITEM-${Date.now()}-${Math.random()}`, 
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
      id: `SAMP-${Date.now()}-${Math.random()}`, 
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
      description: "", 
      suggestedPoint: "" 
    };
    setPlannedItems([...plannedItems, newItem]);
    setIsSamplingModalOpen(false);
    setSamplingAnalysisId("");
  };

  const handleUpdatePlannedItem = (id: string, updates: Partial<PlannedItem>) => {
    setPlannedItems(plannedItems.map(item => item.id === id ? { ...item, ...updates } : item));
  };

  const handleUpdatePlannedItemPrice = (id: string, val: string) => {
    const num = parseFloat(val) || 0;
    handleUpdatePlannedItem(id, { price: num });
  };

  const handleRemovePlannedItem = (id: string) => {
    setPlannedItems(plannedItems.filter(item => item.id !== id));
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
          toast({ title: "Dati Estratti con AI", description: "Verifica e aggiungi il corsista." });
        }
      } catch (err) {
        console.error(err);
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
        setPlannedItems(prev => prev.map(it => 
          it.id === itemId ? { ...it, trainees: [...(it.trainees || []), ...importedTrainees] } : it
        ));
        toast({ title: "Importazione Completata", description: `Caricati ${importedTrainees.length} corsisti.` });
      }
    };
    reader.readAsBinaryString(file);
    if (traineeExcelInputRef.current) traineeExcelInputRef.current.value = "";
  };

  const availableSelectionTrainees = useMemo(() => {
    const list: Array<{ id: string, source: string, trainee: TraineeInfo }> = [];
    const client = clients.find(c => c.id === selectedClientId);
    if (client?.orgChart) {
      client.orgChart.forEach((m, idx) => {
        list.push({ id: `ORG-${idx}-${m.name}`, source: 'Organigramma Cliente', trainee: { name: m.name, jobRole: m.role, email: m.email || "", phone: m.phone || "", birthPlace: "", birthDate: "", isFree: false, trainingType: 'nuova' } });
      });
    }
    plannedItems.forEach((item) => {
      if (item.id === targetSelectionItemId) return;
      item.trainees?.forEach((t, tIdx) => {
        list.push({ id: `PLANNED-${item.id}-${tIdx}-${t.name}`, source: `Voce: ${item.name}`, trainee: { ...t, id: undefined } });
      });
    });
    return list;
  }, [selectedClientId, plannedItems, targetSelectionItemId, clients]);

  const handleConfirmTraineeSelection = () => {
    if (targetSelectionItemId === null || selectedTraineesForImport.length === 0) return;
    
    setPlannedItems(prev => prev.map(it => {
      if (it.id !== targetSelectionItemId) return it;
      const currentTrainees = [...(it.trainees || [])];
      const currentNames = new Set(currentTrainees.map(t => t.name.toLowerCase().trim()));
      const traineesToAdd = selectedTraineesForImport
        .filter(entry => !currentNames.has(entry.trainee.name.toLowerCase().trim()))
        .map(entry => ({ ...entry.trainee, id: `T-IMPORT-${Date.now()}-${Math.random()}` }));
      
      return { ...it, trainees: [...currentTrainees, ...traineesToAdd] };
    }));

    toast({ title: "Corsisti Importati" });
    setIsTraineeSelectionModalOpen(false); 
    setTargetSelectionItemId(null); 
    setSelectedTraineesForImport([]);
  };

  const handleAddOrUpdateTrainee = (itemId: string) => {
    if (!traineeForm.name) return;
    setPlannedItems(prev => prev.map(it => {
      if (it.id !== itemId) return it;
      let nextTrainees = it.trainees || [];
      if (editingTraineeId && editingTraineeId.itemId === itemId) {
        nextTrainees = nextTrainees.map(t => t.id === editingTraineeId.traineeId ? { ...traineeForm, id: t.id } : t);
        setEditingTraineeId(null);
      } else {
        nextTrainees = [...nextTrainees, { ...traineeForm, id: `T-${Date.now()}` }];
      }
      return { ...it, trainees: nextTrainees };
    }));
    setTraineeForm({ name: "", birthPlace: "", birthDate: "", jobRole: "", email: "", phone: "", isFree: false });
  };

  const startEditTrainee = (itemId: string, trainee: TraineeInfo) => {
    setTraineeForm({ ...trainee });
    setEditingTraineeId({ itemId, traineeId: trainee.id! });
  };

  const handleFinalizeSchedule = () => {
    if (!selectedClientId || !currentUserProfile) return;
    const allMovements: ContractLineItem[] = [];
    plannedItems.forEach(item => {
      let currentDeadline = parseISO(item.startDate);
      for (let i = 0; i < item.repetitions; i++) {
        const baseItem: any = { 
          serviceId: item.serviceId, 
          name: item.name, 
          qty: 1, 
          price: item.price, 
          taxRate: 22, 
          status: 'pending', 
          plannedDeadline: format(currentDeadline, 'yyyy-MM-dd'), 
          suggestedPoint: item.suggestedPoint || "",
          duration: item.duration,
          analysisId: item.analysisId
        };
        if (item.trainees && item.trainees.length > 0) {
          item.trainees.forEach(trainee => { 
            allMovements.push({ ...baseItem, trainees: [trainee] }); 
          });
        } else {
          allMovements.push({ ...baseItem, trainees: [] });
        }
        currentDeadline = addMonths(currentDeadline, item.duration);
      }
    });
    if (allMovements.length > 0) {
      addJob({ 
        id: `SCD-${Date.now()}-${Math.floor(Math.random() * 1000)}`, 
        clientId: selectedClientId, 
        title: `Pianificazione Ricorrente`, 
        status: 'scheduled', 
        type: 'manutenzione', 
        startDate: format(new Date(), 'yyyy-MM-dd'), 
        value: 0, 
        clauses: [], 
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
    const movementDuration = item.originalItem?.duration?.toString() || (service?.duration && service.duration !== 'none' ? service.duration : "12");
    setEditDuration(movementDuration);
    setEditNotes(item.assignmentNotes || "");
    setEditSuggestedPoint(item.suggestedPoint || "");
    setNonRenewalReason(item.originalItem?.nonRenewalReason || "");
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
    
    // Riferimenti originali per la logica di sincronizzazione
    const oldPoint = currentItem.suggestedPoint || "";
    const oldDeadline = currentItem.plannedDeadline || "";
    const traineeId = currentItem.trainees?.[0]?.id;
    const serviceId = currentItem.serviceId;

    if (newStatus === 'not_renewed') {
      if (!nonRenewalReason.trim()) return;
      currentItem.status = 'not_renewed';
      currentItem.nonRenewalReason = nonRenewalReason.trim();
      nextItems = nextItems.filter((it: any, idx: number) => {
        if (idx === itemIdx) return true;
        const isSameService = it.serviceId === serviceId;
        const isSameTrainee = (!traineeId && (!it.trainees || it.trainees.length === 0)) || (traineeId && it.trainees?.[0]?.id === traineeId);
        const isSamePoint = (it.suggestedPoint || "") === oldPoint;
        const isFuture = it.plannedDeadline > oldDeadline;
        const isPending = it.status === 'pending';
        return !(isSameService && isSameTrainee && isSamePoint && isFuture && isPending);
      });
    } else {
      currentItem.status = newStatus as any;
    }

    currentItem.assignmentNotes = editNotes;
    currentItem.suggestedPoint = editSuggestedPoint;
    currentItem.duration = parseInt(editDuration) || 12;

    // Logica Ricorsiva: genera il PROSSIMO movimento quando uno viene marcato 'completed'
    if (newStatus === 'completed' && selectedManageItem.status !== 'completed' && syncFuture) {
      const duration = parseInt(editDuration) || 12;
      const nextDate = addMonths(parseISO(oldDeadline), duration);
      
      // Controllo se esistono movimenti FUTURI (rispetto alla scadenza attuale) in stato pending
      // Cerchiamo in TUTTI i job 'scheduled' del cliente
      const hasFuturePending = jobs
        .filter(j => j.clientId === selectedManageItem.clientId && j.status === 'scheduled')
        .some(j => {
          const itemsToSearch = j.id === job.id ? nextItems : (j.items || []);
          return itemsToSearch.some(it => 
            it.status === 'pending' && 
            it.serviceId === serviceId && 
            (it.analysisId === currentItem.analysisId) && 
            ((!traineeId && (!it.trainees || it.trainees.length === 0)) || (traineeId && it.trainees?.[0]?.id === traineeId)) &&
            (it.suggestedPoint || "") === oldPoint &&
            it.plannedDeadline > oldDeadline
          );
        });

      if (!hasFuturePending) {
        // Creazione nuovo movimento futuro basato sull'intervallo stabilito
        nextItems.push({ 
          ...currentItem, 
          status: 'pending', 
          plannedDeadline: format(nextDate, 'yyyy-MM-dd'), 
          completionNotes: null, 
          completionAttachments: null, 
          suspensionInfo: null, 
          assignmentNotes: editNotes, 
          suggestedPoint: editSuggestedPoint,
          duration: duration 
        });
      }
    }

    if (isAdminOrOffice) {
      currentItem.plannedDeadline = editDeadline;
      currentItem.price = parseFloat(editPrice) || 0;
      
      // CASCADE UPDATE: sincronizza le date delle catene future PENDENTI solo se riprogrammiamo un item ancora PENDING
      if (syncFuture && job.status === 'scheduled' && newStatus === 'pending') {
        const duration = parseInt(editDuration) || 12;
        const newBaseDate = parseISO(editDeadline);
        let occurrenceCount = 1;
        for (let i = 0; i < nextItems.length; i++) {
          if (i === itemIdx) continue;
          if (nextItems[i].serviceId === serviceId && 
             (!traineeId || nextItems[i].trainees?.[0]?.id === traineeId) && 
             nextItems[i].status === 'pending' &&
             (nextItems[i].suggestedPoint || "") === oldPoint &&
             nextItems[i].plannedDeadline > oldDeadline) {
            
            nextItems[i] = { 
              ...nextItems[i], 
              plannedDeadline: format(addMonths(newBaseDate, duration * occurrenceCount), 'yyyy-MM-dd'), 
              suggestedPoint: editSuggestedPoint, 
              duration: duration 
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

  const handleSendRectification = async () => {
    if (!rectifyReason.trim() || !targetRectifyItem || !currentUserProfile) return;
    setIsSendingRectify(true);
    try {
      const msgText = `RICHIESTA RETTIFICA SCADENZA:\nProtocollo: ${targetRectifyItem.jobId}\nCliente: ${targetRectifyItem.clientName}\nServizio: ${targetRectifyItem.serviceName}\nData Attuale: ${safeFormatDate(targetRectifyItem.deadline)}\n\nMotivazione: ${rectifyReason.trim()}`;
      addNotification({ title: "Richiesta Rettifica Scadenza", message: msgText, type: 'rectification', metadata: { contractId: targetRectifyItem.jobId, clientId: targetRectifyItem.clientId, clientName: targetRectifyItem.clientName, serviceName: targetRectifyItem.serviceName, deadline: targetRectifyItem.deadline, reason: rectifyReason.trim(), authorId: currentUserProfile.id, authorName: currentUserProfile.name } });
      setIsRectifyModalOpen(false); setRectifyReason(""); setTargetRectifyItem(null);
      toast({ title: "Richiesta Inviata" });
    } catch (err) { toast({ title: "Errore Invio", variant: "destructive" }); }
    finally { setIsSendingRectify(false); }
  };

  const handleAddToPlan = (planId: string) => {
    if (!itemToPlan) return;
    const plan = workPlans.find(p => p.id === planId);
    if (!plan) return;
    const currentIds = plan.itemIds || [];
    if (currentIds.includes(itemToPlan.uniqueId)) {
      toast({ title: "Già presente", description: "Questa scadenza è già inserita nel piano selezionato.", variant: "destructive" });
      return;
    }
    updateWorkPlan(planId, { itemIds: [...currentIds, itemToPlan.uniqueId] });
    setItemToPlan(null);
    toast({ title: "Scadenza Aggiornata", description: `Inserita nel piano: ${plan.title}` });
  };

  const handleDeleteItem = (jobId: string, itemIndex: number) => {
    const job = jobs.find(j => j.id === jobId);
    if (!job || !job.items) return;
    const nextItems = [...job.items];
    nextItems.splice(itemIndex, 1);
    updateJob(jobId, { items: nextItems });
    toast({ title: "Movimento eliminato" });
  };

  const handleExportExcel = () => {
    if (filteredItems.length === 0) return;
    const dataToExport = filteredItems.map(item => ({ 
      'Data Scadenza': safeFormatDate(item.deadline), 
      'Stato': item.status.replace('_', ' ').toUpperCase(), 
      'Cliente': item.clientName, 
      'Città': item.clientCity, 
      'Indirizzo': item.clientAddress, 
      'Gruppo': item.clientGroupName, 
      'Categoria': item.category, 
      'Servizio': item.serviceName, 
      'Consulente': item.consultantName, 
      'Nominativo Corsista': item.traineeName || "",
      'Luogo Nascita': item.traineeDetails?.birthPlace || "",
      'Data Nascita': item.traineeDetails?.birthDate ? safeFormatDate(item.traineeDetails.birthDate) : "",
      'Importo (€)': item.price 
    }));
    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Scadenze");
    XLSX.writeFile(workbook, `Scadenzario_${format(new Date(), 'dd-MM-yyyy')}.xlsx`);
  };

  const resetWizard = () => {
    setStep(1); setSelectedClientId(""); setClientSearch(""); setPlannedItems([]); setServiceSearch("");
    setSelectedWizardCategory("all"); setSelectedWizardSubcategory("all");
    setTraineeForm({ name: "", birthPlace: "", birthDate: "", jobRole: "", email: "", phone: "", isFree: false });
    setEditingTraineeId(null); setAiRecommendations(null);
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout fullWidth>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tighter mb-2">Scadenzario Centrale</h1><p className="text-muted-foreground font-medium text-sm">Pianificazione ciclica delle prestazioni.</p></div>
          <div className="flex gap-2">
            <Button variant="outline" className="rounded-xl h-11 px-6 gap-2" onClick={handleExportExcel}><FileDown className="h-5 w-5" /> Esporta Excel</Button>
            {isAdminOrOffice && (<Button className="rounded-xl shadow-lg h-11 px-6 gap-2" onClick={() => { resetWizard(); setIsNewDeadlineOpen(true); }}><PlusCircle className="h-4 w-4" /> Nuova Pianificazione</Button>)}
          </div>
        </div>

        {isJobsLoading || isClientsLoading || isUsersLoading ? (
          <div className="flex items-center justify-center h-64 bg-white rounded-3xl shadow-sm"><div className="flex flex-col items-center gap-4"><Loader2 className="h-8 w-8 animate-spin text-primary" /><p className="text-xs font-black uppercase text-slate-400 tracking-widest">Sincronizzazione scadenze in corso...</p></div></div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in">
              <Card className="bg-white border-none shadow-sm overflow-hidden group"><div className="p-6 flex items-center justify-between"><div className="space-y-1"><p className="text-[10px] font-black uppercase text-orange-500 tracking-widest">Valore in Attesa</p><p className="text-3xl font-black text-slate-800">€{financialStats.pending.toLocaleString('it-IT')}</p></div><div className="p-4 bg-orange-50 text-orange-500 rounded-2xl"><Clock className="h-8 w-8" /></div></div></Card>
              <Card className="bg-white border-none shadow-sm overflow-hidden group"><div className="p-6 flex items-center justify-between"><div className="space-y-1"><p className="text-[10px] font-black uppercase text-emerald-600 tracking-widest">Valore Eseguito</p><p className="text-3xl font-black text-slate-800">€{financialStats.completed.toLocaleString('it-IT')}</p></div><div className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl"><CheckCircle2 className="h-8 w-8" /></div></div></Card>
              <Card className="bg-white border-none shadow-sm overflow-hidden group"><div className="p-6 flex items-center justify-between"><div className="space-y-1"><p className="text-[10px] font-black uppercase text-red-600 tracking-widest">Valore Non Rinnovato</p><p className="text-3xl font-black text-slate-800">€{financialStats.not_renewed.toLocaleString('it-IT')}</p></div><div className="p-4 bg-red-50 text-red-600 rounded-2xl"><Ban className="h-8 w-8" /></div></div></Card>
            </div>

            <Card className="shadow-sm border-none bg-white p-6">
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-end">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black ml-1">Cliente</Label>
                    <div className="relative">
                      <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                      <Input placeholder="Ragione sociale..." value={searchClient} onChange={e=>setSearchClient(e.target.value)} className="h-10 pl-9 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black ml-1">Corsista</Label>
                    <div className="relative">
                      <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                      <Input placeholder="Nome corsista..." value={searchTrainee} onChange={e=>setSearchTrainee(e.target.value)} className="h-10 pl-9 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black ml-1">Gruppo / Holding Aziendale</Label>
                    <Select value={searchGroup} onValueChange={setSearchGroup}>
                      <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold"><SelectValue placeholder="Tutti i gruppi" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tutti i gruppi</SelectItem>
                        {Array.from(new Set(clients.map(c=>c.groupName?.trim()).filter(Boolean))).sort().map(g => (<SelectItem key={g} value={g!}>{g}</SelectItem>))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black ml-1">Consulente</Label>
                    <Select value={consultantFilter} onValueChange={setConsultantFilter}>
                      <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold"><SelectValue placeholder="Tutti i consulenti" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tutti i consulenti</SelectItem>
                        {users.filter(u => ['consulente', 'capo area'].includes(u.role)).map(u=>(<SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black ml-1">Macro Tipologia</Label>
                    <Select value={typeFilter} onValueChange={(v) => { setTypeFilter(v); setCategoryFilter("all"); setSubcategoryFilter("all"); setSamplingTypeFilter("all"); }}>
                      <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold"><SelectValue placeholder="Tutte" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tutte le prestazioni</SelectItem>
                        <SelectItem value="service">Servizi Standard</SelectItem>
                        <SelectItem value="sampling">Campionamenti Tecnici</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black ml-1">Categoria</Label>
                    <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setSubcategoryFilter("all"); }}>
                      <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold"><SelectValue placeholder="Tutte le categorie" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tutte le categorie</SelectItem>
                        {categoriesInType.map(c=>(<SelectItem key={c} value={c}>{c}</SelectItem>))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black ml-1">Stato Scadenza</Label>
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold"><SelectValue placeholder="Tutti gli stati" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tutti gli stati</SelectItem>
                        <SelectItem value="pending">In Attesa</SelectItem>
                        <SelectItem value="in_progress" className="text-blue-600 font-bold">In Lavorazione</SelectItem>
                        <SelectItem value="completed" className="text-emerald-600 font-bold">Eseguito</SelectItem>
                        <SelectItem value="not_renewed" className="text-red-600 font-bold">Non Rinnovato</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black ml-1">Scadenza Dal</Label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                      <Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="h-10 pl-9 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black ml-1">Scadenza Al</Label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                      <Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-10 pl-9 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold" />
                    </div>
                  </div>
                  <div className="flex justify-end h-10">
                    <Button variant="ghost" onClick={() => { setSearchClient(""); setSearchTrainee(""); setSearchGroup("all"); setCityFilter("all"); setStatusFilter("all"); setCategoryFilter("all"); setSubcategoryFilter("all"); setConsultantFilter("all"); setRegionFilter("all"); setProvinceFilter("all"); setTypeFilter("all"); setDateFrom(""); setDateTo(""); }} className="h-full uppercase font-black text-[10px] gap-2 px-6">
                      <X className="h-3 w-3" /> Reset Filtri
                    </Button>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="shadow-sm border-none bg-white overflow-hidden">
              <CardContent className="p-0">
                <Table>
                  <TableHeader><TableRow className="bg-slate-50/50 h-12"><TableHead className="font-bold uppercase text-[10px] pl-6">Scadenza</TableHead><TableHead className="font-bold uppercase text-[10px]">Stato</TableHead><TableHead className="font-bold uppercase text-[10px]">Cliente / Località / Indirizzo</TableHead><TableHead className="font-bold uppercase text-[10px]">Prestazione</TableHead><TableHead className="font-bold uppercase text-[10px]">Consulente</TableHead><TableHead className="font-bold uppercase text-[10px]">Costo</TableHead><TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {paginatedItems.map((item) => (
                      <TableRow key={item.uniqueId} className="hover:bg-slate-50/50 transition-colors h-16 group">
                        <TableCell className="pl-6"><span className="font-black text-primary text-sm">{safeFormatDate(item.deadline)}</span></TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <Badge variant="outline" className={cn("uppercase text-[9px] font-black px-2 py-0.5 border-none", item.status === 'completed' ? "bg-green-50 text-green-700" : item.status === 'in_progress' ? "bg-blue-50 text-blue-700" : item.status === 'not_renewed' ? "bg-red-50 text-red-700" : "bg-orange-50 text-orange-700")}>{item.status.replace('_', ' ')}</Badge>
                            {item.isPlannedInWorkPlan && (<Badge variant="secondary" className="bg-purple-50 text-purple-700 text-[8px] font-black uppercase px-1.5 h-4 flex items-center gap-1"><ClipboardCheck className="h-2 w-2" /> Pianificato</Badge>)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-700 uppercase text-xs truncate max-w-[250px]">{item.clientName}</span>
                            <span className="text-[9px] font-black text-muted-foreground uppercase truncate max-w-[250px] flex items-center gap-1">
                              <MapPin className="h-2.5 w-2.5 opacity-50" /> {item.clientAddress}, {item.clientCity} ({item.clientProvince})
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="text-xs font-bold uppercase text-slate-600">{item.serviceName}</span>
                            {item.suggestedPoint && (
                              <span className="text-[9px] font-black text-blue-600 uppercase flex items-center gap-1 mt-0.5">
                                <MapPin className="h-2.5 w-2.5" /> Punto: {item.suggestedPoint}
                              </span>
                            )}
                            {item.traineeName && (<span className="text-[10px] font-black text-primary uppercase mt-0.5 flex items-center gap-1"><Users className="h-2.5 w-2.5" /> {item.traineeName}</span>)}
                          </div>
                        </TableCell>
                        <TableCell><span className="text-[10px] font-black uppercase text-slate-500">{item.consultantName}</span></TableCell>
                        <TableCell><span className="text-xs font-black text-slate-700">€{item.price.toLocaleString('it-IT')}</span></TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex justify-end gap-1.5">
                            {item.status === 'pending' && (<Button variant="ghost" size="icon" className="h-8 w-8 text-purple-600 hover:bg-purple-50" onClick={() => setItemToPlan(item)} title="Pianifica Intervento"><CalendarPlus className="h-4 w-4" /></Button>)}
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => openManageModal(item)} title="Gestisci"><Settings2 className="h-4 w-4" /></Button>
                            {isConsultantOrCapo && <Button variant="ghost" size="icon" className="h-8 w-8 text-amber-600" onClick={() => { setTargetRectifyItem(item); setIsRectifyModalOpen(true); }} title="Rettifica"><FileEdit className="h-4 w-4" /></Button>}
                            {isAdminOrOffice && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" title="Elimina Movimento">
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                  <AlertDialogHeader>
                                    <div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div>
                                    <AlertDialogTitle className="text-2xl font-black">Elimina Scadenza</AlertDialogTitle>
                                    <AlertDialogDescription>Sei sicuro di voler eliminare questo movimento dallo scadenzario? Questa operazione rimuoverà definitivamente la pianificazione per il cliente <strong>{item.clientName}</strong>.</AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2">
                                    <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => { handleDeleteItem(item.jobId, item.itemIndex); toast({title:"Eliminato"}); }} className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8">Elimina</AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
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
          </>
        )}

        {/* MODALE NUOVA PIANIFICAZIONE (Wizard) */}
        <Dialog open={isNewDeadlineOpen} onOpenChange={(open) => { setIsNewDeadlineOpen(open); if(!open) resetWizard(); }}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50"><div className="flex items-center gap-4"><div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><CalendarRange className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">Pianificazione Scadenze</DialogTitle><p className="text-[10px] font-black uppercase text-primary">Step {wizardStep} di 3</p></div></div></DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col bg-slate-50/30">
              {wizardStep === 1 && (
                <div className="flex-1 overflow-y-auto p-10 space-y-8">
                  <div className="space-y-4">
                    <Label className="text-[11px] uppercase font-black text-slate-500">1. Seleziona Committente</Label>
                    <div className="relative">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                      <Input placeholder="Cerca cliente (min. 2 lettere)..." className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" value={clientSearch} onChange={e => setClientSearch(e.target.value)} />
                    </div>
                    {clientSearch.trim().length >= 2 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in slide-in-from-top-4">
                        {clients.filter(c => !c.isArchived && c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (
                          <Card key={c.id} className="p-6 border-2 cursor-pointer transition-all hover:border-primary flex items-center justify-between group rounded-3xl" onClick={() => handleSelectClient(c.id)}>
                            <div><p className="font-black uppercase text-slate-800">{c.name}</p><p className="text-[10px] font-bold text-muted-foreground">{c.address}, {c.city}</p></div><ChevronRight className="h-5 w-5 text-slate-300 group-hover:text-primary transition-colors" />
                          </Card>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-20 opacity-20"><Search className="h-12 w-12 mx-auto" /><p className="text-sm font-black uppercase mt-2">Digita almeno 2 lettere</p></div>
                    )}
                  </div>
                </div>
              )}
              {wizardStep === 2 && (
                <div className="flex-1 flex overflow-hidden flex-col">
                  {(isAiLoading || (aiRecommendations && aiRecommendations.recommendations.length > 0)) && (
                    <div className="bg-primary/5 border-b border-primary/10 p-6 flex flex-col gap-4 animate-in slide-in-from-top-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-primary text-white rounded-xl shadow-md animate-pulse"><Sparkles className="h-5 w-5" /></div>
                          <div>
                            <h4 className="text-sm font-black uppercase tracking-tight text-primary">AI Assistant: Riconciliazione Contratti</h4>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase">{isAiLoading ? 'Analisi discrepanze in corso...' : aiRecommendations?.summary}</p>
                          </div>
                        </div>
                      </div>
                      {!isAiLoading && aiRecommendations && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          {aiRecommendations.recommendations.map((rec, i) => (
                            <Card key={i} className="p-4 bg-white border-2 border-primary/20 shadow-sm flex items-center justify-between group hover:border-primary transition-all">
                              <div className="min-w-0 pr-4">
                                <p className="text-xs font-black uppercase text-slate-800 truncate">{rec.name}</p>
                                <p className="text-[9px] font-medium text-primary leading-tight mt-1 line-clamp-2 italic">"{rec.reason}"</p>
                              </div>
                              <Button size="sm" onClick={() => handleApplyAiRecommendation(rec)} className="h-8 rounded-lg bg-primary text-white font-black text-[9px] uppercase gap-1.5 px-3"><Zap className="h-3 w-3" /> Riconcilia</Button>
                            </Card>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  <div className="flex-1 flex overflow-hidden">
                    <div className="w-72 border-r bg-white p-6 space-y-4 shrink-0">
                      <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Filtra Catalogo</Label>
                      <ScrollArea className="h-full">
                        <div className="space-y-1 pr-4">
                          <Button variant={selectedWizardCategory === 'all' ? 'default' : 'ghost'} className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left leading-tight whitespace-normal" onClick={() => { setSelectedWizardCategory('all'); setSelectedWizardSubcategory('all'); }}>Tutte le categorie</Button>
                          {categories.map(cat => (
                            <Button key={cat.id} variant={selectedWizardCategory === cat.name ? 'default' : 'ghost'} className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left leading-tight whitespace-normal" onClick={() => { setSelectedWizardCategory(cat.name); setSelectedWizardSubcategory('all'); }}>{cat.name}</Button>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>
                    <div className="flex-1 flex flex-col min-h-0 bg-white">
                      <div className="p-6 border-b flex flex-col gap-4">
                        <div className="flex items-center gap-4">
                          <Button onClick={() => setIsSamplingModalOpen(true)} variant="outline" className="rounded-xl font-bold h-11 px-6 border-blue-200 text-blue-600 bg-blue-50/30 gap-2 shrink-0"><Beaker className="h-4 w-4" /> Campionamento Tecnico</Button>
                          <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input placeholder="Cerca prestazione o servizio..." className="pl-9 h-11 rounded-xl bg-slate-50 border-none shadow-inner font-medium" value={serviceSearch} onChange={e=>setServiceSearch(e.target.value)} />
                          </div>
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
                          {catalogServices.filter(s => (selectedWizardCategory === 'all' || s.category === selectedWizardCategory) && (selectedWizardSubcategory === 'all' || s.subcategory === selectedWizardSubcategory) && s.name.toLowerCase().includes(serviceSearch.toLowerCase())).map(service => (
                            <Card key={service.id} className="p-5 cursor-pointer hover:border-primary transition-all shadow-sm bg-white group flex items-center justify-between rounded-3xl" onClick={() => handleAddService(service)}>
                              <div className="space-y-1"><p className="font-black uppercase text-xs text-slate-800 leading-tight">{service.name}</p><div className="flex items-center gap-2"><Badge variant="outline" className="text-[8px] font-black uppercase bg-primary/5 text-primary border-primary/10">{service.category}</Badge></div></div><Plus className="h-4 w-4 text-slate-300 group-hover:text-primary transition-colors" />
                            </Card>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>
                  </div>
                </div>
              )}
              {wizardStep === 3 && (
                <div className="flex-1 overflow-y-auto p-10 space-y-6">
                  {plannedItems.map(item => {
                    const serviceInfo = catalogServices.find(s => s.id === item.serviceId);
                    const isFormazione = serviceInfo?.type === 'formazione';
                    return (
                      <Card key={item.id} className="p-8 rounded-[2rem] bg-white space-y-6 relative overflow-hidden shadow-sm group">
                        <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
                        <div className="flex items-center justify-between gap-4">
                          <div><h4 className="font-black uppercase text-slate-800">{item.name}</h4><p className="text-[10px] font-bold text-primary uppercase mt-1 tracking-widest">{item.category}</p></div>
                          <Button variant="ghost" size="icon" className="text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={()=>handleRemovePlannedItem(item.id)}><Trash2 className="h-4 w-4" /></Button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 pt-6 border-t border-dashed">
                          <div className="space-y-2"><Label className="text-[9px] font-black uppercase text-slate-400">Inizio Ciclo</Label><Input type="date" value={item.startDate} onChange={e => handleUpdatePlannedItem(item.id, { startDate: e.target.value })} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                          <div className="space-y-2"><Label className="text-[9px] font-black uppercase text-slate-400">Frequenza (Mesi)</Label>
                            <Select value={item.duration.toString()} onValueChange={v => handleUpdatePlannedItem(item.id, { duration: parseInt(v) })}>
                              <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none shadow-inner"><SelectValue /></SelectTrigger>
                              <SelectContent><ScrollArea className="h-64">{FREQUENCY_OPTIONS.map(m => (<SelectItem key={m} value={m.toString()}>{m} Mesi</SelectItem>))}</ScrollArea></SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2"><Label className="text-[9px] font-black uppercase text-slate-400">N. Ripetizioni</Label><Input type="number" min={1} value={item.repetitions} onChange={e => handleUpdatePlannedItem(item.id, { repetitions: parseInt(e.target.value) || 1 })} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                          <div className="space-y-2"><Label className="text-[9px] font-black uppercase text-slate-400">Prezzo Un. (€)</Label><Input type="number" value={item.price} onChange={e => handleUpdatePlannedItemPrice(item.id, e.target.value)} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner text-primary font-black" /></div>
                        </div>
                        {isFormazione && (
                          <div className="pt-6 border-t border-dashed space-y-6">
                            <div className="flex items-center justify-between"><h5 className="text-[10px] font-black uppercase text-primary flex items-center gap-2"><Users className="h-4 w-4" /> Gestione Partecipanti ({item.trainees?.length || 0})</h5><div className="flex gap-2"><Button variant="outline" size="sm" className="h-8 rounded-lg font-bold text-[10px] uppercase gap-2 border-green-600 text-green-600" onClick={() => { setTargetTraineeItemId(item.id); traineeExcelInputRef.current?.click(); }}><FileSpreadsheet className="h-3 w-3" /> Importa Excel</Button><Button variant="outline" size="sm" className="h-8 rounded-lg font-bold text-[10px] uppercase gap-2 border-primary text-primary" onClick={() => { setTargetTraineeItemId(item.id); traineeFileInputRef.current?.click(); }} disabled={isScanningTrainees}>{isScanningTrainees ? <Loader2 className="h-3 w-3 animate-spin" /> : <Scan className="h-3 w-3" />} Scan AI</Button><Button variant="outline" size="sm" className="h-8 rounded-bold text-[10px] uppercase gap-2 border-blue-600 text-blue-600" onClick={() => { setTargetSelectionItemId(item.id); setIsTraineeSelectionModalOpen(true); }}><Import className="h-3 w-3" /> Copia</Button></div></div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {item.trainees?.map((t, tIdx) => (
                                <div key={t.id || tIdx} className="p-4 bg-slate-50 rounded-2xl flex flex-col gap-2 border group/t transition-all hover:ring-2 ring-primary/10">
                                  <div className="flex items-center justify-between">
                                    <p className="text-xs font-black uppercase truncate">{t.name}</p>
                                    <div className="flex gap-1 opacity-0 group-hover/t:opacity-100"><Button variant="ghost" size="icon" className="h-7 w-7 text-primary" onClick={() => startEditTrainee(item.id, t)}><Edit2 className="h-3.5 w-3.5" /></Button><Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => { const nextTrainees = item.trainees?.filter((_, ti)=>ti!==tIdx); handleUpdatePlannedItem(item.id, { trainees: nextTrainees }); }}><X className="h-4 w-4" /></Button></div>
                                  </div>
                                  <div className="grid grid-cols-2 gap-2 text-[8px] font-bold text-slate-500 uppercase">
                                    <span>Mansione: {t.jobRole || '—'}</span>
                                    <span>Nato: {t.birthPlace || '—'} ({t.birthDate || '—'})</span>
                                    <span className="col-span-2 truncate">Contatti: {t.email || t.phone || '—'}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                            <div className="p-6 rounded-3xl border border-dashed space-y-4 bg-slate-50/50">
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Nominativo</Label><Input className="h-9 text-xs" value={traineeForm.name} onChange={e=>setTraineeForm({...traineeForm, name:e.target.value})} /></div>
                                <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Luogo di Nascita</Label><Input className="h-9 text-xs" value={traineeForm.birthPlace} onChange={e=>setTraineeForm({...traineeForm, birthPlace:e.target.value})} /></div>
                                <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Data di Nascita</Label><Input type="date" className="h-9 text-xs" value={traineeForm.birthDate} onChange={e=>setTraineeForm({...traineeForm, birthDate:e.target.value})} /></div>
                                <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Mansione</Label><Input className="h-9 text-xs" value={traineeForm.jobRole} onChange={e=>setTraineeForm({...traineeForm, jobRole:e.target.value})} /></div>
                                <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Email</Label><Input type="email" className="h-9 text-xs" value={traineeForm.email} onChange={e=>setTraineeForm({...traineeForm, email:e.target.value})} /></div>
                                <div className="space-y-1"><Label className="text-[9px] uppercase font-black">Telefono</Label><Input className="h-9 text-xs" value={traineeForm.phone} onChange={e=>setTraineeForm({...traineeForm, phone:e.target.value})} /></div>
                              </div>
                              <Button variant="outline" className="w-full h-10 font-black uppercase text-[10px] gap-2" onClick={() => handleAddOrUpdateTrainee(item.id)}>{editingTraineeId?.itemId === item.id ? "Salva Modifica" : "Aggiungi Corsista"}</Button>
                            </div>
                          </div>
                        )}
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0"><Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => wizardStep > 1 ? setStep(wizardStep - 1) : setIsNewDeadlineOpen(false)}>{wizardStep === 1 ? "Annulla" : "Indietro"}</Button><Button onClick={() => wizardStep < 3 ? setStep(wizardStep + 1) : handleFinalizeSchedule()} disabled={(wizardStep === 1 && !selectedClientId) || (wizardStep === 2 && plannedItems.length === 0)} className="font-black px-12 rounded-2xl h-14 bg-primary text-white shadow-lg shadow-primary/20 gap-2">{wizardStep === 3 ? "Conferma" : "Prosegui"} <ChevronRight className="h-5 w-5" /></Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isTraineeSelectionModalOpen} onOpenChange={setIsTraineeSelectionModalOpen}>
          <DialogContent className="sm:max-w-[600px] h-[80vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0"><div className="flex items-center gap-4"><div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg"><Import className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">Copia Partecipanti</DialogTitle></div></div></DialogHeader>
            <div className="flex-1 overflow-y-auto p-8"><div className="space-y-4">
              {availableSelectionTrainees.map((entry) => (
                <div key={entry.id} className={cn("flex items-center space-x-3 p-3 rounded-xl border cursor-pointer", selectedTraineesForImport.some(st => st.trainee.name === entry.trainee.name) ? "border-blue-600 bg-blue-50" : "bg-white")} onClick={() => { const isSelected = selectedTraineesForImport.some(st => st.trainee.name === entry.trainee.name); if (isSelected) setSelectedTraineesForImport(prev => prev.filter(st => st.trainee.name !== entry.trainee.name)); else setSelectedTraineesForImport(prev => [...prev, entry]); }}>
                  <Checkbox checked={selectedTraineesForImport.some(st => st.trainee.name === entry.trainee.name)} /><div className="flex flex-col"><span className="text-xs font-black uppercase">{entry.trainee.name}</span><span className="text-[9px] font-bold text-muted-foreground uppercase">{entry.source}</span></div>
                </div>
              ))}
            </div></div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between shrink-0"><Button variant="ghost" onClick={() => setIsTraineeSelectionModalOpen(false)} className="rounded-xl font-bold">Annulla</Button><Button onClick={handleConfirmTraineeSelection} className="bg-blue-600 text-white font-black px-10 h-12 rounded-xl">Conferma Selezione</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isSamplingModalOpen} onOpenChange={setIsSamplingModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-blue-50/50"><DialogTitle className="text-2xl font-black uppercase flex items-center gap-3"><Beaker className="h-8 w-8 text-blue-600" /> Campionamento Tecnico</DialogTitle></DialogHeader>
            <div className="p-8 space-y-8 bg-white">
              <div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400">Matrice</Label><Tabs value={samplingType} onValueChange={(v:any)=>setSamplingType(v)}><TabsList className="grid grid-cols-3 bg-slate-100 p-1 rounded-xl h-12"><TabsTrigger value="tamponi" className="font-bold text-[10px] uppercase">Tamponi</TabsTrigger><TabsTrigger value="acqua" className="font-bold text-[10px] uppercase">Acqua</TabsTrigger><TabsTrigger value="alimenti" className="font-bold text-[10px] uppercase">Alimenti</TabsTrigger></TabsList></Tabs></div>
              <div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400">Analisi</Label><Select value={samplingAnalysisId} onValueChange={setSamplingAnalysisId}><SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold"><SelectValue placeholder="Scegli..." /></SelectTrigger><SelectContent><ScrollArea className="h-[250px]">{(inspectionSettings[samplingType] || []).map(a => (<SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>))}</ScrollArea></SelectContent></Select></div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between shrink-0"><Button variant="ghost" onClick={()=>setIsSamplingModalOpen(false)} className="font-bold">Chiudi</Button><Button onClick={handleAddSampling} disabled={!samplingAnalysisId} className="bg-blue-600 hover:bg-blue-700 text-white font-black px-10 rounded-xl h-12">Aggiungi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isManageModalOpen} onOpenChange={setIsManageModalOpen}>
          <DialogContent className="sm:max-w-[750px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0"><div className="flex items-center gap-4"><div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><FileEdit className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">Gestione Scadenza</DialogTitle><p className="text-[10px] font-black uppercase text-primary mt-1">{selectedManageItem?.jobId} • {selectedManageItem?.clientName}</p></div></div></DialogHeader>
            <ScrollArea className="max-h-[70vh]">
              <div className="p-8 space-y-8 bg-white">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 border-b pb-2 tracking-widest">Informazioni Operative</h4>
                    <div className="space-y-4">
                      <div className="space-y-1"><Label className="text-[10px] uppercase">Prestazione</Label><p className="font-bold text-slate-800 uppercase text-sm leading-tight">{selectedManageItem?.serviceName}</p></div>
                      {isAdminOrOffice ? (
                        <>
                          <div className="space-y-2"><Label className="text-[10px] uppercase text-slate-400">Data Scadenza</Label><Input type="date" value={editDeadline} onChange={e=>setEditDeadline(e.target.value)} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" /></div>
                          <div className="space-y-2"><Label className="text-[10px] uppercase text-slate-400">Costo (€)</Label><Input type="number" value={editPrice} onChange={e=>setEditPrice(e.target.value)} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-black text-primary" /></div>
                          {selectedManageItem?.serviceId && ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(selectedManageItem.serviceId) && (
                            <div className="space-y-2">
                              <Label className="text-[10px] uppercase text-blue-600 font-black">Punto di Prelievo</Label>
                              <Input value={editSuggestedPoint} onChange={e=>setEditSuggestedPoint(e.target.value)} className="h-11 rounded-xl bg-blue-50/50 border-none shadow-inner font-bold" />
                            </div>
                          )}
                        </>
                      ) : (
                        <>
                          <div className="space-y-1"><Label className="text-[10px] uppercase">Data Prevista</Label><p className="font-black text-primary text-sm">{safeFormatDate(selectedManageItem?.deadline)}</p></div>
                          {selectedManageItem?.suggestedPoint && (
                             <div className="space-y-1"><Label className="text-[10px] uppercase">Punto di Prelievo</Label><p className="font-black text-blue-600 text-sm uppercase">{selectedManageItem.suggestedPoint}</p></div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                  <div className="space-y-6">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 border-b pb-2 tracking-widest">Stato e Note</h4>
                    <div className="space-y-4">
                      <div className="space-y-2"><Label className="text-[10px] uppercase text-slate-400">Stato Operativo</Label><Select value={newStatus} onValueChange={setNewStatus} disabled={!isAdminOrOffice}><SelectTrigger className="h-11 rounded-xl font-bold"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="pending" className="font-bold uppercase text-xs">In Attesa</SelectItem><SelectItem value="in_progress" className="font-bold uppercase text-xs">In Lavorazione</SelectItem><SelectItem value="completed" className="font-bold uppercase text-xs text-emerald-600">Eseguito</SelectItem><SelectItem value="not_renewed" className="font-bold uppercase text-xs text-destructive">Non Rinnovato</SelectItem></SelectContent></Select></div>
                      {newStatus === 'not_renewed' && (
                        <div className="space-y-4 animate-in slide-in-from-top-2">
                          <Label className="text-[10px] font-black uppercase text-red-600">Motivo Mancato Rinnovo *</Label>
                          <Textarea disabled={!isAdminOrOffice} value={nonRenewalReason} onChange={e => setNonRenewalReason(e.target.value)} placeholder="Motivazione obbligatoria..." className="min-h-[100px] border-red-100 bg-red-50/30 rounded-xl" />
                        </div>
                      )}
                      <div className="space-y-2"><Label className="text-[10px] uppercase font-black text-slate-400">Note / Istruzioni</Label><Textarea disabled={!isAdminOrOffice} value={editNotes} onChange={e=>setEditNotes(e.target.value)} placeholder="Annotazioni aggiuntive..." className="min-h-[120px] bg-slate-50 border-none shadow-inner rounded-xl" /></div>
                    </div>
                  </div>
                </div>

                {selectedManageItem?.traineeDetails && (
                  <div className="space-y-4 pt-4 border-t border-dashed">
                    <h4 className="text-[10px] font-black uppercase text-primary flex items-center gap-2 tracking-widest">
                      <Users className="h-3 w-3" /> Dati Anagrafici Corsista
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-6 rounded-[2rem] border border-slate-100 shadow-inner">
                      <div className="space-y-1">
                        <Label className="text-[9px] uppercase text-muted-foreground font-black tracking-widest">Nominativo</Label>
                        <p className="text-sm font-black uppercase text-slate-800">{selectedManageItem.traineeDetails.name}</p>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[9px] uppercase text-muted-foreground font-black tracking-widest">Mansione</Label>
                        <p className="text-xs font-bold uppercase text-slate-600">{selectedManageItem.traineeDetails.jobRole || 'N/D'}</p>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[9px] uppercase text-muted-foreground font-black tracking-widest">Luogo e Data Nascita</Label>
                        <p className="text-xs font-medium uppercase text-slate-600">
                          {selectedManageItem.traineeDetails.birthPlace || 'N/D'} • {selectedManageItem.traineeDetails.birthDate ? format(parseISO(selectedManageItem.traineeDetails.birthDate), 'dd-MM-yyyy') : 'N/D'}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[9px] uppercase text-muted-foreground font-black tracking-widest">Contatti</Label>
                        <div className="flex flex-col gap-1 mt-1">
                          {selectedManageItem.traineeDetails.email && (
                            <span className="text-[10px] font-medium flex items-center gap-1.5 text-primary lowercase">
                              <Mail className="h-3 w-3" /> {selectedManageItem.traineeDetails.email}
                            </span>
                          )}
                          {selectedManageItem.traineeDetails.phone && (
                            <span className="text-[10px] font-medium flex items-center gap-1.5 text-slate-600">
                              <Phone className="h-3 w-3" /> {selectedManageItem.traineeDetails.phone}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="p-6 bg-primary/5 rounded-[2rem] border border-primary/10 space-y-4">
                  <div className="flex items-center justify-between"><div className="flex items-center gap-2 text-primary font-black uppercase text-[10px] tracking-widest"><RefreshCw className="h-4 w-4" /> Auto-Rinnovo Ricorsivo</div><Switch checked={syncFuture} onCheckedChange={setSyncFuture} /></div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in">
                    <div className="space-y-2"><Label className="text-[9px] font-black uppercase text-slate-400">Prossimo Intervallo (Mesi)</Label>
                      <Select value={editDuration} onValueChange={setEditDuration}>
                        <SelectTrigger className="h-10 rounded-xl bg-white"><SelectValue /></SelectTrigger>
                        <SelectContent><ScrollArea className="h-64">{FREQUENCY_OPTIONS.map(m => (<SelectItem key={m} value={m.toString()}>{m} Mesi</SelectItem>))}</ScrollArea></SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0"><Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={()=>setIsManageModalOpen(false)}>{isAdminOrOffice ? "Annulla" : "Chiudi"}</Button>{isAdminOrOffice && (<Button onClick={handleSaveManagement} className="font-black px-12 rounded-2xl h-14 bg-primary text-white shadow-lg shadow-primary/20">Applica Modifiche</Button>)}</DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isRectifyModalOpen} onOpenChange={setIsRectifyModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-amber-50/50 shrink-0"><DialogTitle className="text-2xl font-black uppercase tracking-tight flex items-center gap-3"><Edit2 className="h-8 w-8 text-amber-600" /> Richiedi Rettifica Scadenza</DialogTitle></DialogHeader>
            <div className="p-8 space-y-6 bg-white"><div className="space-y-3"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Motivazione della Variazione *</Label><Textarea placeholder="Descrivi qui il motivo dello spostamento data o della modifica prezzo..." className="min-h-[150px] border-none bg-slate-50 shadow-inner rounded-xl p-4 font-medium" value={rectifyReason} onChange={e=>setRectifyReason(e.target.value)} /></div></div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0"><Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={()=>setIsRectifyModalOpen(false)}>Annulla</Button><Button onClick={handleSendRectification} disabled={!rectifyReason.trim() || isSendingRectify} className="bg-amber-600 hover:bg-amber-700 text-white font-black px-10 rounded-xl h-12 shadow-lg shadow-amber-200">{isSendingRectify ? <Loader2 className="h-4 w-4 animate-spin" /> : "Invia Richiesta"}</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={!!itemToPlan} onOpenChange={(open) => !open && setItemToPlan(null)}>
          <DialogContent className="sm:max-w-[450px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-purple-50/50"><div className="flex items-center gap-4"><div className="p-3 bg-purple-600 text-white rounded-2xl shadow-lg"><CalendarPlus className="h-8 w-8" /></div><div><DialogTitle className="text-xl font-black">Pianifica Intervento</DialogTitle><p className="text-[10px] font-bold uppercase text-purple-600 mt-1">Seleziona il piano di destinazione</p></div></div></DialogHeader>
            <div className="p-8 space-y-4 bg-white max-h-[60vh] overflow-y-auto">
              {activePlans.length > 0 ? (
                <div className="grid gap-3">{activePlans.map(plan => (<Button key={plan.id} variant="outline" className="justify-between h-auto py-4 rounded-2xl px-5 border-slate-100 hover:border-purple-600 hover:bg-purple-50 group text-left" onClick={() => handleAddToPlan(plan.id)}><div className="flex flex-col min-w-0 pr-4"><span className="font-black text-xs uppercase text-slate-800 group-hover:text-purple-700 truncate">{plan.title}</span><span className="text-[9px] font-bold text-muted-foreground uppercase mt-1">{plan.startDate} — {plan.endDate}</span></div><ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-purple-600 transition-all shrink-0" /></Button>))}</div>
              ) : (<div className="text-center py-10 space-y-4"><div className="p-4 bg-slate-50 rounded-full w-fit mx-auto"><CalendarRange className="h-8 w-8 text-slate-200" /></div><p className="text-xs font-bold text-slate-400 uppercase px-6 leading-relaxed">Nessun piano di lavoro attivo trovato.</p></div>)}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-center shrink-0"><Button variant="ghost" onClick={() => setItemToPlan(null)} className="font-black text-xs uppercase rounded-xl h-10 px-8">Annulla</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <input type="file" className="hidden" ref={traineeFileInputRef} accept="image/*,.pdf" onChange={handleTraineeAiScan} />
        <input type="file" className="hidden" ref={traineeExcelInputRef} accept=".xlsx,.xls" onChange={(e) => targetTraineeItemId && handleTraineeExcelImport(e, targetTraineeItemId)} />
      </div>
    </DashboardLayout>
  );
}
