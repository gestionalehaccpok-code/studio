
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  CalendarRange, 
  Plus, 
  Trash2, 
  ChevronRight, 
  ChevronLeft, 
  Search, 
  Filter, 
  X, 
  CheckCircle2, 
  Clock, 
  Building2, 
  MapPin, 
  Calendar,
  History,
  Info,
  Loader2,
  ChevronUp,
  ChevronDown,
  ArrowRight,
  ArrowLeft,
  Briefcase,
  Check,
  UserCheck,
  ClipboardCheck,
  Layers,
  Beaker,
  Settings2,
  Eye,
  CheckCircle,
  Mail,
  Phone,
  ArrowUpRight,
  Users,
  Printer,
  FileText,
  EyeOff,
  RefreshCw,
  Banknote,
  Euro,
  Receipt,
  Scan,
  FileSpreadsheet,
  Globe,
  Archive,
  RotateCcw,
  GripVertical,
  User,
  ListTodo,
  Pencil,
  ChevronsLeft,
  ChevronsRight
} from "lucide-react";
import { useWorkPlans } from "@/lib/contexts/WorkPlansContext";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUser } from "@/firebase";
import { useMemo, useState, useEffect, useRef } from "react";
import { format, parseISO, isValid, startOfDay, endOfDay, isWithinInterval, addMonths, parse, startOfMonth, endOfMonth } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { WorkPlan, Installment, ContractLineItem, Contract, TraineeInfo, OperationalChecklistItem, ChecklistTemplate } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useRouter } from "next/navigation";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import * as XLSX from 'xlsx';
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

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

export default function WorkPlansPage() {
  const { workPlans, addWorkPlan, updateWorkPlan, deleteWorkPlan, isLoading: isPlansLoading } = useWorkPlans();
  const { jobs, updateJob, isLoading: isJobsLoading } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices, categories, inspectionSettings } = useServices();
  const { user: authUser } = useUser();
  const { toast } = useToast();

  const [isMounted, setIsMounted] = useState(false);
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [viewPlanId, setViewPlanId] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [activeListTab, setActiveListTab] = useState<'active' | 'archived'>('active');
  
  const traineeFileInputRef = useRef<HTMLInputElement>(null);
  const traineeExcelInputRef = useRef<HTMLInputElement>(null);

  const [newPlan, setNewPlan] = useState({
    title: "",
    startDate: format(new Date(), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd')
  });

  // Drag & Drop State
  const [draggedItemIndex, setDraggedItemIndex] = useState<number | null>(null);

  // Filters for Piani di Lavoro
  const [planSearchQuery, setPlanSearchQuery] = useState("");
  const [planConsultantFilter, setPlanConsultantFilter] = useState("all");

  // Browser Filters (for Composition)
  const [browserSearch, setBrowserSearch] = useState("");
  const [browserDateFrom, setBrowserDateFrom] = useState("");
  const [browserDateTo, setBrowserDateTo] = useState("");
  const [browserTypeFilter, setBrowserTypeFilter] = useState("all");
  const [browserRegionFilter, setBrowserRegionFilter] = useState("all");
  const [browserProvinceFilter, setBrowserProvinceFilter] = useState("all");
  const [browserCityFilter, setBrowserCityFilter] = useState("all");
  const [browserCategoryFilter, setBrowserCategoryFilter] = useState("all");
  const [browserSubcategoryFilter, setBrowserSubcategoryFilter] = useState("all");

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

  // Trainee Forms State
  const [traineeForm, setTraineeForm] = useState<TraineeInfo>({
    name: "", jobRole: "", birthPlace: "", birthDate: "", email: "", phone: "", isFree: false
  });
  const [editingTraineeId, setEditingTraineeId] = useState<{ itemId: string, traineeId: string } | null>(null);
  const [isScanningTrainees, setIsScanningTrainees] = useState(false);
  const [targetTraineeItemId, setTargetTraineeItemId] = useState<string | null>(null);

  useEffect(() => {
    setIsMounted(true);
    const now = new Date();
    setBrowserDateFrom(format(startOfMonth(now), 'yyyy-MM-dd'));
    setBrowserDateTo(format(endOfMonth(now), 'yyyy-MM-dd'));
  }, []);

  const safeFormatDate = (dateStr: string) => {
    if (!dateStr) return "—";
    try {
      if (dateStr.includes('-')) {
        const parts = dateStr.split('-');
        if (parts[0].length === 4) {
          const d = parseISO(dateStr);
          if (isValid(d)) return format(d, "dd-MM-yyyy");
        } else if (parts[2].length === 4) {
          return dateStr;
        }
      }
      return dateStr;
    } catch (e) {
      return dateStr;
    }
  };

  const currentUserProfile = useMemo(() => {
    if (!authUser || !users.length) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => {
    if (!currentUserProfile) return false;
    return currentUserProfile.role === 'superadmin' || currentUserProfile.role === 'ufficio' || currentUserProfile.email === 'vinsystem@chemichal.net';
  }, [currentUserProfile]);

  const myIdentityAliases = useMemo(() => {
    if (!authUser || !users.length) return [];
    const email = authUser.email?.toLowerCase();
    return users
      .filter(u => u.email.toLowerCase() === email || u.id === authUser.uid)
      .map(u => u.id);
  }, [authUser, users]);

  const activePlan = useMemo(() => {
    if (!activePlanId) return null;
    return workPlans.find(p => p.id === activePlanId);
  }, [workPlans, activePlanId]);

  const viewingPlan = useMemo(() => {
    if (!viewPlanId) return null;
    return workPlans.find(p => p.id === viewPlanId);
  }, [workPlans, viewPlanId]);

  const accessiblePlans = useMemo(() => {
    if (!currentUserProfile) return [];
    
    let base = workPlans;
    if (!isAdminOrOffice) {
      base = workPlans.filter(p => p.createdBy === currentUserProfile.id);
    }

    const currentTabPlans = activeListTab === 'active' 
      ? base.filter(p => p.status !== 'archived') 
      : base.filter(p => p.status === 'archived');

    return currentTabPlans.filter(p => {
      const matchesSearch = p.title.toLowerCase().includes(planSearchQuery.toLowerCase());
      const matchesConsultant = planConsultantFilter === "all" || p.createdBy === planConsultantFilter;
      return matchesSearch && matchesConsultant;
    }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [workPlans, currentUserProfile, isAdminOrOffice, activeListTab, planSearchQuery, planConsultantFilter]);

  const availableMovements = useMemo(() => {
    if (!isMounted || isJobsLoading) return [];
    const items: any[] = [];
    
    const myIds = myIdentityAliases;
    const managedConsultantIds = currentUserProfile?.managedConsultantIds || [];
    const teamEmails = users.filter(u => managedConsultantIds.includes(u.id)).map(u => u.email.toLowerCase());
    const teamAliases = users.filter(u => teamEmails.includes(u.email.toLowerCase()) || managedConsultantIds.includes(u.id)).map(u => u.id);
    const fullTeamIds = Array.from(new Set([...myIds, ...teamAliases]));

    const scheduledJobs = jobs.filter(job => job.status === 'scheduled');
    scheduledJobs.forEach(job => {
      const client = clients.find(c => c.id === job.clientId);
      if (!client || client.isArchived) return;
      const isMyPortfolio = (client.assignedUserIds || []).some(id => fullTeamIds.includes(id));
      const isMyCreation = fullTeamIds.includes(job.createdBy || "");
      if (!isAdminOrOffice && !isMyPortfolio && !isMyCreation) return;

      job.items?.forEach((item, index) => {
        if (!item.plannedDeadline || item.status === 'completed' || item.status === 'not_renewed') return;
        const uniqueId = `${job.id}-${index}`;
        if (activePlan?.itemIds?.includes(uniqueId)) return;

        const isSampling = ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(item.serviceId);
        const service = catalogServices.find(s => s.id === item.serviceId);
        const cat = service?.category || "Altro";
        const sub = service?.subcategory || "Altra";

        if (browserTypeFilter === 'sampling' && !isSampling) return;
        if (browserTypeFilter === 'service' && isSampling) return;
        if (browserTypeFilter === 'incasso') return;

        if (browserCategoryFilter !== 'all' && cat !== browserCategoryFilter) return;
        if (browserSubcategoryFilter !== 'all' && sub !== browserSubcategoryFilter) return;

        if (browserRegionFilter !== 'all' && (PROVINCE_TO_REGION[client.province?.toUpperCase() || ""] || "") !== browserRegionFilter) return;
        if (browserProvinceFilter !== 'all' && client.province?.toUpperCase() !== browserProvinceFilter) return;
        if (browserCityFilter !== 'all' && client.city !== browserCityFilter) return;

        if (browserSearch && !client.name.toLowerCase().includes(browserSearch.toLowerCase()) && !item.name.toLowerCase().includes(browserSearch.toLowerCase())) return;

        let matchesDate = true;
        if (browserDateFrom || browserDateTo) {
          try {
            const itemDate = parseISO(item.plannedDeadline);
            const start = browserDateFrom ? startOfDay(parseISO(browserDateFrom)) : new Date(0);
            const end = browserDateTo ? endOfDay(parseISO(browserDateTo)) : new Date(8640000000000000);
            matchesDate = isWithinInterval(itemDate, { start, end });
          } catch (e) { matchesDate = true; }
        }

        if (matchesDate) {
          items.push({
            uniqueId, jobId: job.id, itemIndex: index, clientName: client.name,
            serviceName: item.name, deadline: item.plannedDeadline, status: item.status,
            city: client.city, province: client.province, isSampling, price: item.price || 0, type: 'service'
          });
        }
      });
    });

    const activeOrArchivedJobs = jobs.filter(j => j.status === 'active' || j.status === 'archived');
    activeOrArchivedJobs.forEach(job => {
      const client = clients.find(c => c.id === job.clientId);
      if (!client || client.isArchived) return;
      const isMyPortfolio = (client.assignedUserIds || []).some(id => fullTeamIds.includes(id));
      const isMyCreation = fullTeamIds.includes(job.createdBy || "");
      if (!isAdminOrOffice && !isMyPortfolio && !isMyCreation) return;

      job.installments?.forEach((inst, idx) => {
        if (inst.paid) return;
        const uniqueId = `${job.id}-inst-${idx}`;
        if (activePlan?.itemIds?.includes(uniqueId)) return;

        if (browserTypeFilter !== 'all' && browserTypeFilter !== 'incasso') return;
        
        if (browserRegionFilter !== 'all' && (PROVINCE_TO_REGION[client.province?.toUpperCase() || ""] || "") !== browserRegionFilter) return;
        if (browserProvinceFilter !== 'all' && client.province?.toUpperCase() !== browserProvinceFilter) return;
        if (browserCityFilter !== 'all' && client.city !== browserCityFilter) return;

        if (browserSearch && !client.name.toLowerCase().includes(browserSearch.toLowerCase())) return;

        let matchesDate = true;
        if (browserDateFrom || browserDateTo) {
          try {
            const instDate = parse(inst.date, 'dd-MM-yyyy', new Date());
            const start = browserDateFrom ? startOfDay(parseISO(browserDateFrom)) : new Date(0);
            const end = browserDateTo ? endOfDay(parseISO(browserDateTo)) : new Date(8640000000000000);
            matchesDate = isWithinInterval(instDate, { start, end });
          } catch (e) { matchesDate = true; }
        }

        if (matchesDate) {
          const normalizedDeadline = format(parse(inst.date, 'dd-MM-yyyy', new Date()), 'yyyy-MM-dd');
          items.push({
            uniqueId, jobId: job.id, instIndex: idx, clientName: client.name,
            serviceName: `INCASSO: Rata ${idx + 1}`, deadline: normalizedDeadline, status: 'pending',
            city: client.city, province: client.province, price: inst.amount, type: 'incasso'
          });
        }
      });
    });

    return items.sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [jobs, clients, isMounted, users, isAdminOrOffice, currentUserProfile, myIdentityAliases, activePlan, browserSearch, browserDateFrom, browserDateTo, browserTypeFilter, browserRegionFilter, browserProvinceFilter, browserCityFilter, browserCategoryFilter, browserSubcategoryFilter, catalogServices, isJobsLoading]);

  const viewingPlanItems = useMemo(() => {
    if (!viewingPlan || !viewingPlan.itemIds) return [];
    const resolvedItems: any[] = [];
    viewingPlan.itemIds.forEach(uniqueId => {
      const isInst = uniqueId.includes('-inst-');
      if (isInst) {
        const jobId = uniqueId.split('-inst-')[0];
        const instIdx = parseInt(uniqueId.split('-inst-')[1]);
        const job = jobs.find(j => j.id === jobId);
        const inst = job?.installments?.[instIdx];
        if (job && inst) {
          const client = clients.find(c => c.id === job.clientId);
          resolvedItems.push({
            uniqueId, jobId: job.id, instIndex: instIdx,
            clientName: client?.name || "N/D",
            serviceName: `INCASSO: Rata ${instIdx + 1}`,
            deadline: format(parse(inst.date, 'dd-MM-yyyy', new Date()), 'yyyy-MM-dd'),
            status: 'pending', city: client?.city || "", address: client?.address || "",
            phone: client?.phone || "", email: client?.email || "",
            price: inst.amount, type: 'incasso',
            isCompletedInPlan: viewingPlan.completedItemIds?.includes(uniqueId)
          });
        }
      } else {
        const lastDashIndex = uniqueId.lastIndexOf('-');
        if (lastDashIndex === -1) return;
        const jobId = uniqueId.substring(0, lastDashIndex);
        const itemIdx = parseInt(uniqueId.substring(lastDashIndex + 1));
        const job = jobs.find(j => j.id === jobId);
        const item = job?.items?.[itemIdx];
        if (job && item) {
          const client = clients.find(c => c.id === job.clientId);
          resolvedItems.push({
            uniqueId, jobId: job.id, itemIndex: itemIdx,
            clientName: client?.name || "N/D",
            serviceName: item.name, serviceId: item.serviceId,
            deadline: item.plannedDeadline || "", status: item.status,
            city: client?.city || "", address: client?.address || "", province: client?.province || "",
            phone: client?.phone || "", email: client?.email || "",
            price: item.price || 0, type: 'service',
            traineeName: item.trainees?.[0]?.name, traineeDetails: item.trainees?.[0],
            assignmentNotes: item.assignmentNotes || "", suggestedPoint: item.suggestedPoint || "",
            originalItem: item, isCompletedInPlan: viewingPlan.completedItemIds?.includes(uniqueId)
          });
        }
      }
    });
    return resolvedItems;
  }, [viewingPlan, jobs, clients, catalogServices]);

  const totalValueCompleted = useMemo(() => {
    return viewingPlanItems.filter(item => item.isCompletedInPlan).reduce((acc, item) => acc + (item.price || 0), 0);
  }, [viewingPlanItems]);

  const handleCreatePlan = () => {
    if (!newPlan.title || !currentUserProfile) return;
    const plan: WorkPlan = {
      id: `PLAN-${Date.now()}`,
      title: newPlan.title, startDate: newPlan.startDate, endDate: newPlan.endDate,
      createdBy: currentUserProfile.id, createdAt: new Date().toISOString(),
      itemIds: [], completedItemIds: [], status: 'active'
    };
    addWorkPlan(plan);
    setIsCreateModalOpen(false);
    setNewPlan({ title: "", startDate: format(new Date(), 'yyyy-MM-dd'), endDate: format(new Date(), 'yyyy-MM-dd') });
    setActivePlanId(plan.id);
    toast({ title: "Piano creato" });
  };

  const addItemToPlan = (uniqueId: string) => {
    if (!activePlan) return;
    const currentIds = activePlan.itemIds || [];
    if (currentIds.includes(uniqueId)) return;
    updateWorkPlan(activePlan.id, { itemIds: [...currentIds, uniqueId] });
    toast({ title: "Scadenza inserita nel piano" });
  };

  const removeItemFromPlan = (uniqueId: string) => {
    const planId = activePlanId || viewPlanId;
    if (!planId) return;
    const plan = workPlans.find(p => p.id === planId);
    if (!plan) return;
    const nextIds = (plan.itemIds || []).filter(id => id !== uniqueId);
    const nextCompleted = (plan.completedItemIds || []).filter(id => id !== uniqueId);
    updateWorkPlan(plan.id, { itemIds: nextIds, completedItemIds: nextCompleted });
  };

  const moveItem = (index: number, direction: 'up' | 'down') => {
    const planId = activePlanId || viewPlanId;
    if (!planId) return;
    const plan = workPlans.find(p => p.id === planId);
    if (!plan) return;
    const nextIds = [...(plan.itemIds || [])];
    if (direction === 'up' && index > 0) [nextIds[index], nextIds[index - 1]] = [nextIds[index - 1], nextIds[index]];
    else if (direction === 'down' && index < nextIds.length - 1) [nextIds[index], nextIds[index + 1]] = [nextIds[index + 1], nextIds[index]];
    updateWorkPlan(plan.id, { itemIds: nextIds });
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedItemIndex(index);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", index.toString());
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedItemIndex === null || draggedItemIndex === targetIndex || !viewingPlan) return;

    const nextIds = [...(viewingPlan.itemIds || [])];
    const draggedItemId = nextIds[draggedItemIndex];
    
    nextIds.splice(draggedItemIndex, 1);
    nextIds.splice(targetIndex, 0, draggedItemId);

    updateWorkPlan(viewingPlan.id, { itemIds: nextIds });
    setDraggedItemIndex(null);
  };

  const toggleItemCompletionInPlan = (uniqueId: string) => {
    if (!viewingPlan) return;
    const currentCompleted = viewingPlan.completedItemIds || [];
    const nextCompleted = currentCompleted.includes(uniqueId) 
      ? currentCompleted.filter(id => id !== uniqueId) 
      : [...currentCompleted, uniqueId];
    updateWorkPlan(viewingPlan.id, { completedItemIds: nextCompleted });
  };

  const handleSaveManagement = () => {
    if (!selectedManageItem || !currentUserProfile) return;
    const job = jobs.find(j => j.id === selectedManageItem.jobId);
    if (!job || !job.items) return;

    let nextItems = JSON.parse(JSON.stringify(job.items));
    const itemIdx = selectedManageItem.itemIndex;
    const currentItem = nextItems[itemIdx];
    
    const traineeId = currentItem.trainees?.[0]?.id;
    const currentDeadlineStr = currentItem.plannedDeadline;

    if (newStatus === 'not_renewed') {
      if (!nonRenewalReason.trim()) return;
      currentItem.status = 'not_renewed';
      currentItem.nonRenewalReason = nonRenewalReason.trim();
      nextItems = nextItems.filter((it: any, idx: number) => {
        if (idx === itemIdx) return true;
        const isSameService = it.serviceId === currentItem.serviceId;
        const isSameTrainee = (!traineeId && (!it.trainees || it.trainees.length === 0)) || (traineeId && it.trainees?.[0]?.id === traineeId);
        const isFuture = it.plannedDeadline > currentDeadlineStr;
        return !(isSameService && isSameTrainee && isFuture && it.status === 'pending');
      });
    } else {
      currentItem.status = newStatus as any;
    }

    currentItem.assignmentNotes = editNotes;
    currentItem.suggestedPoint = editSuggestedPoint;
    currentItem.duration = parseInt(editDuration) || 12;

    if (newStatus === 'completed' && selectedManageItem.status !== 'completed') {
      const nextDate = addMonths(parseISO(currentItem.plannedDeadline!), currentItem.duration || 12);
      const hasExistingPending = jobs.filter(j => j.clientId === selectedManageItem.clientId && j.status === 'scheduled').some(j => (j.id === job.id ? nextItems : (j.items || [])).some(it => it.status === 'pending' && it.serviceId === currentItem.serviceId && ((!traineeId && (!it.trainees || it.trainees.length === 0)) || (traineeId && it.trainees?.[0]?.id === traineeId))));
      if (!hasExistingPending) nextItems.push({ ...currentItem, status: 'pending', plannedDeadline: format(nextDate, 'yyyy-MM-dd'), completionNotes: null, completionAttachments: null, suspensionInfo: null });
    }

    if (isAdminOrOffice) {
      currentItem.plannedDeadline = editDeadline;
      currentItem.price = parseFloat(editPrice) || 0;
      if (syncFuture && job.status === 'scheduled' && newStatus !== 'not_renewed') {
        const duration = parseInt(editDuration) || 12;
        const newBaseDate = parseISO(editDeadline);
        let occurrenceCount = 1;
        for (let i = 0; i < nextItems.length; i++) {
          if (i <= itemIdx) continue;
          if (nextItems[i].serviceId === currentItem.serviceId && (!traineeId || nextItems[i].trainees?.[0]?.id === traineeId) && nextItems[i].status === 'pending') {
            nextItems[i] = { ...nextItems[i], plannedDeadline: format(addMonths(newBaseDate, duration * occurrenceCount), 'yyyy-MM-dd'), duration: duration };
            occurrenceCount++;
          }
        }
      }
    }
    
    updateJob(job.id, { items: nextItems });
    setIsManageModalOpen(false);
    toast({ title: "Scadenza Aggiornata" });
  };

  const handlePrintPlan = () => {
    if (!viewingPlan) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const logoImg = PlaceHolderImages.find(img => img.id === 'chemichal-logo');
    const itemsHtml = viewingPlanItems.map((item, idx) => `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 12px; font-size: 10px; font-weight: bold;">#${idx + 1}</td>
        <td style="padding: 12px;"><div style="font-weight: 900; font-size: 11px; text-transform: uppercase;">${item.clientName}</div><div style="font-size: 9px; color: #64748b; text-transform: uppercase;">${item.address}, ${item.city}</div></td>
        <td style="padding: 12px;"><div style="font-weight: bold; font-size: 10px; text-transform: uppercase; color: #456BB8;">${item.serviceName}</div>${item.traineeName ? `<div style="font-size: 9px; color: #64748b;">Corsista: ${item.traineeName}</div>` : ''}</td>
        <td style="padding: 12px; font-size: 10px; font-weight: bold; text-align: center;">${safeFormatDate(item.deadline)}</td>
        <td style="padding: 12px; font-size: 10px; font-weight: 900; text-align: right; color: #10b981;">€${item.price.toLocaleString('it-IT')}</td>
        <td style="padding: 12px; font-size: 9px; color: #64748b; font-style: italic;">${item.assignmentNotes || '—'}</td>
        <td style="padding: 12px; text-align: center; width: 40px;"><div style="width: 18px; height: 18px; border: 2px solid #cbd5e1; margin: 0 auto; border-radius: 4px;"></div></td>
      </tr>
    `).join('');

    printWindow.document.write(`
      <html><head><title>Stampa Piano - ${viewingPlan.title}</title><style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&family=PT+Sans:wght@400;700&display=swap');
        body { font-family: 'PT Sans', sans-serif; padding: 20px; color: #1e293b; background: white; }
        .header { display: flex; justify-content: space-between; align-items: start; border-bottom: 2px solid #456BB8; padding-bottom: 20px; margin-bottom: 30px; }
        .logo { height: 60px; }
        .title-box { text-align: right; }
        h1 { font-weight: 900; text-transform: uppercase; margin: 0; font-size: 24px; color: #0f172a; }
        .meta { font-size: 10px; font-weight: bold; color: #64748b; text-transform: uppercase; margin-top: 5px; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th { background: #f8fafc; text-align: left; padding: 12px; font-size: 10px; font-weight: 900; text-transform: uppercase; border-bottom: 2px solid #e2e8f0; }
        @page { size: A4 landscape; margin: 15mm; }
        .signature { width: 250px; border-top: 1px solid #000; text-align: center; padding-top: 5px; margin-top: 40px; }
      </style></head>
      <body onload="window.print()">
        <div class="header"><img src="${logoImg?.imageUrl}" class="logo" /><div class="title-box"><h1>Piano di Lavoro Tecnico</h1><div class="meta">${viewingPlan.title}</div><div class="meta">Periodo: ${viewingPlan.startDate} — ${viewingPlan.endDate}</div></div></div>
        <table><thead><tr><th>Ord.</th><th>Azienda / Ubicazione</th><th>Servizio</th><th style="text-align: center;">Scadenza</th><th style="text-align: right;">Valore</th><th>Note</th><th style="text-align: center;">OK</th></tr></thead><tbody>${itemsHtml}</tbody></table>
        <div style="margin-top: 50px; display: flex; justify-content: space-between; font-size: 10px;"><div>Generato il ${format(new Date(), 'dd-MM-yyyy HH:mm')} - Chemichal S.p.A.</div><div style="display: flex; gap: 50px;"><div class="signature">Firma dell'Incaricato</div><div class="signature">Firma per Presa Visione</div></div></div>
      </body></html>
    `);
    printWindow.document.close();
  };

  const handleArchivePlan = (id: string, archive: boolean) => {
    updateWorkPlan(id, { status: archive ? 'archived' : 'active' });
    toast({ 
      title: archive ? "Piano Archiviato" : "Piano Ripristinato",
      description: archive ? "Il piano è stato spostato nell'archivio storico." : "Il piano è tornato tra quelli attivi."
    });
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary text-white rounded-2xl shadow-lg shadow-primary/20"><CalendarRange className="h-6 w-6" /></div>
            <div><h1 className="text-3xl font-black tracking-tighter">Piani di Lavoro</h1><p className="text-muted-foreground font-medium text-sm">Organizza i tuoi compiti tecnici e gli incassi sul campo.</p></div>
          </div>
          <Button onClick={() => setIsCreateModalOpen(true)} className="rounded-xl shadow-lg h-11 px-8 gap-2 font-black"><Plus className="h-4 w-4" /> Nuovo Piano</Button>
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div className="space-y-1.5 lg:col-span-2">
              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Cerca Piano</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Nome del piano..." 
                  className="pl-9 h-11 border-none bg-slate-50 shadow-inner rounded-xl text-sm font-bold" 
                  value={planSearchQuery}
                  onChange={e => setPlanSearchQuery(e.target.value)}
                />
              </div>
            </div>

            {isAdminOrOffice && (
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Consulente / Creatore</Label>
                <Select value={planConsultantFilter} onValueChange={setPlanConsultantFilter}>
                  <SelectTrigger className="h-11 rounded-xl bg-slate-100 border-none text-xs font-bold"><SelectValue placeholder="Tutti" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti i consulenti</SelectItem>
                    {users.filter(u => u.role !== 'ufficio').map(u => (
                      <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="flex gap-2 h-11">
              <Button variant="ghost" className="flex-1 h-full uppercase font-black text-[10px] gap-2" onClick={() => { setPlanSearchQuery(""); setPlanConsultantFilter("all"); }}>
                <X className="h-3 w-3" /> Reset Filtri
              </Button>
            </div>
          </div>
        </Card>

        <Tabs value={activeListTab} onValueChange={(v: any) => setActiveListTab(v)} className="space-y-6 focus-visible:ring-0">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <CalendarRange className="h-4 w-4" /> Piani Attivi
            </TabsTrigger>
            <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <History className="h-4 w-4" /> Archivio Storico
            </TabsTrigger>
          </TabsList>

          <Card className="shadow-sm border-none bg-white overflow-hidden rounded-[2.5rem]">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/50 h-14">
                    <TableHead className="pl-8 font-black uppercase text-[10px] w-[150px]">Status / Progress</TableHead>
                    <TableHead className="font-black uppercase text-[10px]">Titolo Piano</TableHead>
                    <TableHead className="font-black uppercase text-[10px]">Periodo Operativo</TableHead>
                    <TableHead className="font-black uppercase text-[10px]">Creato Da</TableHead>
                    <TableHead className="font-black uppercase text-[10px] text-center">Lavorazioni</TableHead>
                    <TableHead className="text-right pr-8 font-black uppercase text-[10px]">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {accessiblePlans.map(plan => {
                    const total = plan.itemIds?.length || 0;
                    const completed = plan.completedItemIds?.length || 0;
                    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
                    const creator = users.find(u => u.id === plan.createdBy);
                    
                    return (
                      <TableRow key={plan.id} className="hover:bg-slate-50/50 h-20 transition-colors group">
                        <TableCell className="pl-8">
                          <div className="flex flex-col gap-1.5 w-24">
                            <div className="flex justify-between items-center text-[9px] font-black uppercase">
                              <span className="text-primary">{progress}%</span>
                            </div>
                            <Progress value={progress} className="h-1.5 shadow-inner" />
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-black text-sm uppercase text-slate-800 leading-tight">{plan.title}</span>
                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter mt-1">{plan.id}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
                            <Calendar className="h-3.5 w-3.5 text-primary opacity-50" />
                            <span>{plan.startDate}</span>
                            <ArrowRight className="h-3 w-3 opacity-20" />
                            <span>{plan.endDate}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="h-7 w-7 rounded-full bg-slate-100 flex items-center justify-center text-primary border shadow-sm">
                              <User className="h-3.5 w-3.5" />
                            </div>
                            <span className="text-[10px] font-black uppercase text-slate-600">{creator?.name || 'Sistema'}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className="font-black text-[10px] bg-slate-50 border-slate-200 text-slate-500 h-6 px-3">
                            {completed} / {total}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right pr-8">
                          <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            {plan.status !== 'archived' ? (
                              <>
                                <Button variant="ghost" size="icon" className="h-9 w-9 text-primary hover:bg-primary/10 rounded-xl" onClick={() => setViewPlanId(plan.id)} title="Esegui Piano">
                                  <Eye className="h-5 w-5" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-9 w-9 text-slate-600 hover:bg-slate-100 rounded-xl" onClick={() => setActivePlanId(plan.id)} title="Modifica Lista">
                                  <Settings2 className="h-5 w-5" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-9 w-9 text-slate-500 hover:bg-slate-100 rounded-xl" onClick={() => handleArchivePlan(plan.id, true)} title="Archivia">
                                  <Archive className="h-4 w-4" />
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button variant="ghost" size="icon" className="h-9 w-9 text-primary hover:bg-primary/10 rounded-xl" onClick={() => setViewPlanId(plan.id)} title="Visualizza Storico">
                                  <Eye className="h-5 w-5" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-9 w-9 text-green-600 hover:bg-green-50 rounded-xl" onClick={() => handleArchivePlan(plan.id, false)} title="Ripristina">
                                  <RotateCcw className="h-4 w-4" />
                                </Button>
                              </>
                            )}
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:bg-red-50 rounded-xl" title="Elimina">
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl">
                                <AlertDialogHeader>
                                  <div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div>
                                  <AlertDialogTitle className="text-2xl font-black uppercase">Elimina Piano</AlertDialogTitle>
                                  <AlertDialogDescription>Stai per eliminare definitivamente il piano <strong>{plan.title}</strong>. Le scadenze all'interno torneranno disponibili nello scadenzario.</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-[2.5rem] border-t flex gap-2">
                                  <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => deleteWorkPlan(plan.id)} className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8">Elimina Piano</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {accessiblePlans.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="h-64 text-center">
                        <div className="flex flex-col items-center justify-center gap-3 text-muted-foreground opacity-30">
                          <CalendarRange className="h-12 w-12" />
                          <p className="text-sm font-black uppercase tracking-widest">Nessun piano trovato</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
              <div className="p-6 border-t bg-slate-50/30 flex items-center justify-between">
                <div className="text-xs font-bold text-slate-500">Mostrati {accessiblePlans.length} piani</div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}><ChevronsLeft className="h-4 w-4" /></Button>
                  <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} disabled={currentPage === 1}><ChevronLeft className="h-4 w-4" /></Button>
                  <div className="flex items-center gap-1 mx-2">
                    <span className="text-xs font-black text-primary">{currentPage}</span>
                    <span className="text-xs font-bold text-slate-400">/</span>
                    <span className="text-xs font-bold text-slate-400">{totalPages || 1}</span>
                  </div>
                  <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} disabled={currentPage === totalPages || totalPages === 0}><ChevronRight className="h-4 w-4" /></Button>
                  <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || totalPages === 0}><ChevronsRight className="h-4 w-4" /></Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </Tabs>

        {/* Modal Gestione Composizione Piano */}
        <Dialog open={!!activePlanId} onOpenChange={(open) => !open && setActivePlanId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><Settings2 className="h-8 w-8" /></div>
                <div><DialogTitle className="text-2xl font-black">Componi Piano di Lavoro</DialogTitle><p className="text-[10px] font-black uppercase text-primary mt-1">Piano: {activePlan?.title}</p></div>
              </div>
            </DialogHeader>
            <div className="flex-1 flex flex-col bg-slate-50/30 overflow-hidden">
              <div className="p-6 bg-white border-b space-y-4 shadow-sm">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="relative col-span-1 md:col-span-2"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Cerca azienda o servizio..." className="pl-9 h-11 rounded-xl bg-slate-50 border-none shadow-inner" value={browserSearch} onChange={e=>setBrowserSearch(e.target.value)} /></div>
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Dal</Label><Input type="date" className="h-9 rounded-lg border-none bg-slate-50 shadow-inner" value={browserDateFrom} onChange={e=>setBrowserDateFrom(e.target.value)} /></div>
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Al</Label><Input type="date" className="h-9 rounded-lg border-none bg-slate-50 shadow-inner" value={browserDateTo} onChange={e=>setBrowserDateTo(e.target.value)} /></div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 pt-2">
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase">Tipo</Label><Select value={browserTypeFilter} onValueChange={setBrowserTypeFilter}><SelectTrigger className="h-9 text-[10px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutti</SelectItem><SelectItem value="service">Servizi</SelectItem><SelectItem value="sampling">Campioni</SelectItem><SelectItem value="incasso" className="text-green-600 font-bold">Incassi</SelectItem></SelectContent></Select></div>
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase">Categoria</Label><Select value={browserCategoryFilter} onValueChange={setBrowserCategoryFilter}><SelectTrigger className="h-9 text-[10px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutte</SelectItem>{categories.map(c=><SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}</SelectContent></Select></div>
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase">Regione</Label><Select value={browserRegionFilter} onValueChange={v=>{setBrowserRegionFilter(v); setBrowserProvinceFilter('all'); setBrowserCityFilter('all');}}><SelectTrigger className="h-9 text-[10px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutte</SelectItem>{REGIONS.map(r=><SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select></div>
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase">Provincia</Label><Select value={browserProvinceFilter} onValueChange={v=>{setBrowserProvinceFilter(v); setBrowserCityFilter('all');}} disabled={browserRegionFilter==='all'}><SelectTrigger className="h-9 text-[10px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutte</SelectItem>{Array.from(new Set(clients.filter(c=>browserRegionFilter==='all'||PROVINCE_TO_REGION[c.province?.toUpperCase()]===browserRegionFilter).map(c=>c.province?.toUpperCase()))).filter(Boolean).sort().map(p=><SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent></Select></div>
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase">Città</Label><Select value={browserCityFilter} onValueChange={setBrowserCityFilter} disabled={browserProvinceFilter==='all'}><SelectTrigger className="h-9 text-[10px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutte</SelectItem>{Array.from(new Set(clients.filter(c=>c.province?.toUpperCase()===browserProvinceFilter).map(c=>c.city))).filter(Boolean).sort().map(c=><SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
                  <div className="flex items-end"><Button variant="ghost" size="sm" onClick={()=>{setBrowserSearch(""); setBrowserTypeFilter("all"); setBrowserRegionFilter("all"); setBrowserCategoryFilter("all"); setBrowserProvinceFilter("all"); setBrowserCityFilter("all");}} className="h-9 w-full text-[9px] font-black uppercase gap-1.5"><FilterX className="h-3 w-3" /> Reset</Button></div>
                </div>
              </div>
              <ScrollArea className="flex-1 p-8">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {availableMovements.map(m => (
                    <Card key={m.uniqueId} className={cn("p-5 rounded-3xl hover:border-primary cursor-pointer transition-all bg-white group flex items-center justify-between border-2 border-transparent shadow-sm", m.type === 'incasso' && "border-l-4 border-l-green-500")} onClick={() => addItemToPlan(m.uniqueId)}>
                      <div className="min-w-0 pr-4">
                        <div className="flex items-center gap-2 mb-1">
                          {m.type === 'incasso' ? <div className="p-1 bg-green-100 text-green-600 rounded"><Banknote className="h-3 w-3" /></div> : <div className="p-1 bg-primary/10 text-primary rounded"><Briefcase className="h-3 w-3" /></div>}
                          <p className="font-black text-[11px] uppercase text-slate-800 leading-tight truncate">{m.clientName}</p>
                        </div>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase truncate leading-tight">{m.serviceName}</p>
                        <div className="flex flex-wrap items-center gap-2 mt-3">
                          <span className="text-[9px] font-black text-primary bg-primary/5 px-2 py-0.5 rounded-full">{safeFormatDate(m.deadline)}</span>
                          <span className="text-[9px] font-black text-slate-400 uppercase flex items-center gap-1"><MapPin className="h-2.5 w-2.5" /> {m.city} ({m.province})</span>
                          <span className="text-[10px] font-black text-slate-800 ml-auto">€{m.price.toLocaleString('it-IT')}</span>
                        </div>
                      </div>
                      <div className="h-10 w-10 rounded-xl bg-slate-50 border flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all shadow-sm shrink-0"><Plus className="h-5 w-5" /></div>
                    </Card>
                  ))}
                  {availableMovements.length === 0 && <div className="col-span-full py-20 text-center opacity-30 italic">Nessuna scadenza trovata per i filtri selezionati.</div>}
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between">
              <p className="text-xs font-bold text-muted-foreground uppercase">Seleziona le scadenze dal catalogo per inserirle nel piano.</p>
              <Button onClick={()=>setActivePlanId(null)} className="font-black px-12 h-12 rounded-xl bg-primary text-white shadow-lg shadow-primary/20">Salva e Chiudi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Vista Operativa Piano */}
        <Dialog open={!!viewPlanId} onOpenChange={(open) => !open && setViewPlanId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-primary text-white shrink-0 shadow-lg relative z-10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-white/20 text-white rounded-2xl shadow-inner"><Eye className="h-8 w-8" /></div>
                  <div><DialogTitle className="text-2xl font-black uppercase tracking-tight">{viewingPlan?.title}</DialogTitle><p className="text-[10px] font-bold uppercase opacity-70 tracking-[0.2em]">{viewingPlan?.startDate} — {viewingPlan?.endDate}</p></div>
                </div>
                <div className="flex items-center gap-8">
                  <div className="flex items-center gap-6 pr-6 border-r border-white/20">
                    <div className="text-right">
                      <p className="text-3xl font-black">{viewingPlan?.completedItemIds?.length || 0}<span className="text-lg opacity-40 mx-1">/</span>{viewingPlan?.itemIds?.length || 0}</p>
                      <p className="text-[9px] font-black uppercase opacity-60">Lavorazioni</p>
                    </div>
                    <div className="text-right">
                      <p className="text-3xl font-black">€{totalValueCompleted.toLocaleString('it-IT')}</p>
                      <p className="text-[9px] font-black uppercase text-green-300">Valore Completato</p>
                    </div>
                  </div>
                  <Button variant="outline" onClick={handlePrintPlan} className="bg-white/10 hover:bg-white/20 border-white/30 text-white font-black uppercase text-[10px] h-11 px-6 rounded-xl gap-2">
                    <Printer className="h-4 w-4" /> Stampa
                  </Button>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-slate-50/50">
              <div className="p-8 space-y-6">
                {viewingPlanItems.map((item, idx) => (
                  <div 
                    key={item.uniqueId}
                    draggable 
                    onDragStart={(e) => handleDragStart(e, idx)}
                    onDragOver={(e) => handleDragOver(e, idx)}
                    onDrop={(e) => handleDrop(e, idx)}
                  >
                    <Card className={cn(
                      "rounded-[2.5rem] border-none transition-all shadow-sm overflow-hidden",
                      item.isCompletedInPlan ? "opacity-60 bg-slate-50" : "bg-white", 
                      item.type === 'incasso' && "border-l-8 border-l-green-500",
                      draggedItemIndex === idx && "opacity-20 border-2 border-dashed border-primary"
                    )}>
                      <div className="p-8 flex flex-col md:flex-row gap-8 items-start">
                        <div className="hidden md:flex items-center self-stretch pr-4 cursor-grab active:cursor-grabbing text-slate-300 hover:text-primary transition-colors">
                          <GripVertical className="h-6 w-6" />
                        </div>
                        <div className="flex flex-col items-center gap-3 pt-1">
                          <Checkbox checked={item.isCompletedInPlan} onCheckedChange={() => toggleItemCompletionInPlan(item.uniqueId)} className="h-14 w-14 rounded-[1.25rem] border-2 shadow-sm" />
                          <div className="flex flex-col gap-1 mt-2">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-300 hover:text-primary" disabled={idx === 0} onClick={() => moveItem(idx, 'up')}><ChevronUp className="h-3 w-3" /></Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-300 hover:text-primary" disabled={idx === viewingPlanItems.length - 1} onClick={() => moveItem(idx, 'down')}><ChevronDown className="h-5 w-5" /></Button>
                          </div>
                        </div>
                        <div className="flex-1 space-y-6">
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="space-y-2">
                              <h4 className={cn("text-2xl font-black uppercase text-slate-800 tracking-tight", item.isCompletedInPlan && "line-through")}>{item.clientName}</h4>
                              <div className="flex flex-wrap gap-2">
                                <Badge variant="outline" className={cn("font-black text-[10px] uppercase h-7 px-4 shadow-sm", item.type === 'incasso' ? "bg-green-50 text-green-700 border-green-200" : "bg-primary/5 text-primary border-primary/10")}>
                                  {item.type === 'incasso' && <Banknote className="h-3.5 w-3.5 mr-1.5" />}
                                  {item.serviceName}
                                </Badge>
                                {item.traineeName && <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-100 font-black text-[10px] uppercase h-7 px-4 flex items-center gap-1.5"><Users className="h-3.5 w-3.5" /> {item.traineeName}</Badge>}
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-[10px] font-black uppercase text-slate-400 mb-1">Prezzo Scadenza</p>
                              <p className="text-2xl font-black text-slate-800">€{item.price.toLocaleString('it-IT')}</p>
                              <p className="text-[10px] font-bold text-primary uppercase mt-1">Prevista: {safeFormatDate(item.deadline)}</p>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pt-6 border-t border-slate-100">
                            <div className="space-y-1.5"><p className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Ubicazione</p><div className="flex items-start gap-2"><MapPin className="h-4 w-4 text-primary mt-0.5 shrink-0" /><p className="text-sm font-bold text-slate-600 uppercase leading-tight">{item.address}, {item.city} ({item.province})</p></div></div>
                            <div className="space-y-1.5"><p className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Contatti</p><div className="flex flex-col gap-1">{item.phone && <div className="flex items-center gap-2 text-sm font-bold text-slate-600"><Phone className="h-4 w-4 text-primary" /> {item.phone}</div>}{item.email && <div className="flex items-center gap-2 text-sm font-bold text-slate-600"><Mail className="h-4 w-4 text-primary" /> {item.email}</div>}</div></div>
                            <div className="flex items-end justify-end gap-2">
                              <Button variant="ghost" size="icon" className="h-11 w-11 text-destructive hover:bg-red-50 rounded-xl" onClick={() => removeItemFromPlan(item.uniqueId)} title="Rimuovi dal piano"><Trash2 className="h-5 w-5" /></Button>
                              {item.type === 'service' && (
                                <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase h-11 px-6 bg-slate-50 hover:bg-slate-100 gap-2 border-slate-200 shadow-sm" onClick={() => openManageModal(item)}>
                                  Dettaglio Scadenza <Settings2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </div>
                ))}
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0"><Button onClick={()=>setViewPlanId(null)} className="font-black px-12 h-12 rounded-xl bg-primary text-white shadow-lg shadow-primary/20">Chiudi Vista</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Gestione Scadenza */}
        <Dialog open={isManageModalOpen} onOpenChange={setIsManageModalOpen}>
          <DialogContent className="sm:max-w-[750px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Settings2 className="h-8 w-8" /></div>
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
                    <h4 className="text-[10px] font-black uppercase text-slate-400 border-b pb-2 tracking-widest">Informazioni Operative</h4>
                    <div className="space-y-4">
                      <div className="space-y-1"><Label className="text-[10px] uppercase">Prestazione</Label><p className="font-bold text-slate-800 uppercase text-sm leading-tight">{selectedManageItem?.serviceName}</p></div>
                      {isAdminOrOffice ? (
                        <>
                          <div className="space-y-2"><Label className="text-[10px] uppercase text-slate-400">Data Scadenza</Label><Input type="date" value={editDeadline} onChange={e=>setEditDeadline(e.target.value)} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" /></div>
                          <div className="space-y-2"><Label className="text-[10px] uppercase text-slate-400">Costo (€)</Label><Input type="number" value={editPrice} onChange={e=>setEditPrice(e.target.value)} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-black text-primary" /></div>
                          {selectedManageItem?.serviceId && ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(selectedManageItem.serviceId) && (
                            <div className="space-y-2">
                              <Label className="text-[10px] uppercase text-blue-600">Punto Suggerito</Label>
                              <Input value={editSuggestedPoint} onChange={e=>setEditSuggestedPoint(e.target.value)} className="h-11 rounded-xl bg-blue-50/50 border-none shadow-inner font-medium" />
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="space-y-1"><Label className="text-[10px] uppercase">Data Prevista</Label><p className="font-black text-primary text-sm">{safeFormatDate(selectedManageItem?.deadline)}</p></div>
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
                {isAdminOrOffice && newStatus !== 'not_renewed' && (
                  <div className="p-6 bg-primary/5 rounded-[2rem] border border-primary/10 space-y-4">
                    <div className="flex items-center justify-between"><div className="flex items-center gap-2 text-primary font-black uppercase text-[10px] tracking-widest"><RefreshCw className="h-4 w-4" /> Auto-Rinnovo Ricorsivo</div><Switch checked={syncFuture} onCheckedChange={setSyncFuture} disabled={!isAdminOrOffice} /></div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in">
                      <div className="space-y-2"><Label className="text-[9px] font-black uppercase text-slate-400">Prossimo Intervallo (Mesi)</Label>
                        <Select value={editDuration} onValueChange={setEditDuration} disabled={!isAdminOrOffice}>
                          <SelectTrigger className="h-10 rounded-xl bg-white"><SelectValue /></SelectTrigger>
                          <SelectContent><ScrollArea className="h-64">{FREQUENCY_OPTIONS.map(m => (<SelectItem key={m} value={m.toString()}>{m} Mesi</SelectItem>))}</ScrollArea></SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0"><Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={()=>setIsManageModalOpen(false)}>{isAdminOrOffice ? "Annulla" : "Chiudi"}</Button>{isAdminOrOffice && (<Button onClick={handleSaveManagement} className="font-black px-12 rounded-2xl h-14 bg-primary text-white shadow-lg shadow-primary/20">Applica Modifiche</Button>)}</DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Creazione Piano */}
        <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[3rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-10 border-b bg-slate-50/50">
              <div className="flex items-center gap-5">
                <div className="p-4 bg-primary text-white rounded-[1.5rem] shadow-xl shadow-primary/20"><Plus className="h-10 w-10" /></div>
                <div><DialogTitle className="text-3xl font-black tracking-tight">Nuovo Piano</DialogTitle><p className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mt-1">Configurazione Programma Operativo</p></div>
              </div>
            </DialogHeader>
            <div className="p-10 space-y-8 bg-white">
              <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-2 tracking-widest">Titolo del Programma</Label><Input placeholder="es. Sopralluoghi Settimana 42" className="h-14 rounded-2xl bg-slate-50 border-none shadow-inner font-black text-lg p-6" value={newPlan.title} onChange={e=>setNewPlan({...newPlan, title: e.target.value})} /></div>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-2 tracking-widest">Inizio</Label><Input type="date" className="h-12 rounded-2xl bg-slate-50 border-none shadow-inner font-black px-4" value={newPlan.startDate} onChange={e=>setNewPlan({...newPlan, startDate: e.target.value})} /></div>
                <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-2 tracking-widest">Fine</Label><Input type="date" className="h-12 rounded-2xl bg-slate-50 border-none shadow-inner font-black px-4" value={newPlan.endDate} onChange={e=>setNewPlan({...newPlan, endDate: e.target.value})} /></div>
              </div>
            </div>
            <DialogFooter className="p-10 border-t bg-slate-50/50 flex flex-row items-center justify-between"><Button variant="ghost" onClick={() => setIsCreateModalOpen(false)} className="font-black uppercase text-xs rounded-2xl h-12 px-8">Annulla</Button><Button onClick={handleCreatePlan} disabled={!newPlan.title} className="font-black px-12 rounded-2xl h-14 bg-primary text-white shadow-2xl shadow-primary/30 gap-2 transform hover:scale-105 transition-all">Crea Piano <ArrowRight className="h-5 w-5" /></Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <input 
          type="file" 
          className="hidden" 
          ref={traineeFileInputRef} 
          accept="image/*,.pdf" 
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

function FilterX(props: any) { return (<svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16l-6.58 6.58a2 2 0 0 0-.58 1.42V17L9 21v-8a2 2 0 0 0-.58-1.42L2 4z"/><line x1="18" y1="13" x2="22" y2="17"/><line x1="22" y1="13" x2="18" y2="17"/></svg>); }
