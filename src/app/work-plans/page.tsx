"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  CalendarRange, 
  Plus, 
  Trash2, 
  ChevronRight, 
  Search, 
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
  Briefcase,
  Check,
  Settings2,
  Eye,
  Users,
  Printer,
  FileText,
  RefreshCw,
  Banknote,
  Euro,
  FileSpreadsheet,
  Scan,
  Globe,
  Archive,
  RotateCcw,
  User,
  ListTodo,
  FileEdit,
  Mail,
  Phone,
  MessageSquare,
  Beaker,
  Droplets,
  Pizza,
  FlaskConical,
  Filter,
  ArrowUpDown,
  AlertTriangle,
  Receipt,
  Wallet,
  Zap,
  Sparkles,
  PenTool
} from "lucide-react";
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
import { useWorkPlans } from "@/lib/contexts/WorkPlansContext";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useUser } from "@/firebase";
import { useMemo, useState, useEffect, useRef } from "react";
import { format, parseISO, isValid, startOfDay, endOfDay, isWithinInterval, addMonths, differenceInDays } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { WorkPlan, ContractLineItem, Contract, ManualWorkPlanItem, TraineeInfo, Service } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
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

function FilterX(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 4h16l-6.58 6.58a2 2 0 0 0-.58 1.42V17L9 21v-8a2 2 0 0 0-.58-1.42L2 4z"/>
      <line x1="18" y1="13" x2="22" y2="17"/><line x1="22" y1="13" x2="18" y2="17"/>
    </svg>
  );
}

export default function WorkPlansPage() {
  const { workPlans, addWorkPlan, updateWorkPlan, deleteWorkPlan, isLoading: isPlansLoading } = useWorkPlans();
  const { jobs, isLoading: isJobsLoading, updateJob } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices, categories, inspectionSettings, companySettings } = useServices();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  
  const [isMounted, setIsMounted] = useState(false);
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [viewPlanId, setViewPlanId] = useState<string | null>(null);
  const [detailItemId, setDetailItemId] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [activeListTab, setActiveListTab] = useState<'active' | 'archived'>('active');

  // Filtri Principali Lista Piani
  const [searchQuery, setSearchQuery] = useState("");
  const [creatorFilter, setCreatorFilter] = useState("all");

  // State per Nuovo Piano
  const [newPlan, setNewPlan] = useState({
    title: "",
    startDate: format(new Date(), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd')
  });

  // State per Inserimento Manuale
  const [manualItemForm, setManualItemForm] = useState<Partial<ManualWorkPlanItem>>({
    clientName: "", address: "", city: "", price: 0, notes: ""
  });

  // Filtri Browser Composizione Piano
  const [browserSearch, setBrowserSearch] = useState("");
  const [browserCombinedFilter, setBrowserCombinedFilter] = useState("all");
  const [browserRegionFilter, setBrowserRegionFilter] = useState("all");
  const [browserProvinceFilter, setBrowserProvinceFilter] = useState("all");
  const [browserCityFilter, setBrowserCityFilter] = useState("all");
  const [browserDateFrom, setBrowserDateFrom] = useState("");
  const [browserDateTo, setBrowserDateTo] = useState("");
  const [browserMinPrice, setBrowserMinPrice] = useState("");
  const [browserMaxPrice, setBrowserMaxPrice] = useState("");

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const calculateTotalLordoForContract = (contract: Contract) => {
    const items = contract.items || [];
    const adjType = contract.adjustmentType || 'none';
    const adjPerc = contract.adjustmentPercentage || 0;
    const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);
    let totalTaxable = 0;
    let totalVat = 0;
    items.forEach(item => {
      const billableCount = (item.trainees && item.trainees.length > 0) ? item.trainees.filter(t => !t.isFree).length : (item.qty || 1);
      const itemBase = item.price * billableCount;
      const itemAdjustedTaxable = itemBase * adjFactor;
      const itemVat = itemAdjustedTaxable * ((item.taxRate ?? 22) / 100);
      totalTaxable += itemAdjustedTaxable;
      totalVat += itemVat;
    });
    return totalTaxable + totalVat;
  };

  const clientFinancialStatus = useMemo(() => {
    if (!isMounted) return {};
    const statusMap: Record<string, { residual: number, overdue: number }> = {};
    const now = startOfDay(new Date());

    jobs.filter(j => j.status === 'active' || j.status === 'archived').forEach(j => {
      if (!j.clientId) return;
      if (!statusMap[j.clientId]) statusMap[j.clientId] = { residual: 0, overdue: 0 };

      const totalLordo = calculateTotalLordoForContract(j);
      const initial = j.initialPayment || 0;
      const extraPayments = (j.payments || []).reduce((acc, p) => acc + p.amount, 0);
      // CORREZIONE chirurgica ReferenceError i -> inst
      const paidInstallments = (j.installments || []).filter(i => i.paid).reduce((iAcc, inst) => iAcc + inst.amount, 0);
      const residual = Math.max(0, totalLordo - (initial + extraPayments + paidInstallments));

      if (residual > 0.01) {
        const jobDate = parseISO(j.startDate);
        const daysPassed = differenceInDays(now, jobDate);
        if (daysPassed > 60 && !(j.installments && j.installments.length > 0)) {
          statusMap[j.clientId].overdue += residual;
        } else {
          statusMap[j.clientId].residual += residual;
        }
      }
    });
    return statusMap;
  }, [jobs, isMounted]);

  const currentUserProfile = useMemo(() => {
    if (!authUser || !users.length) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => {
    if (!currentUserProfile) return false;
    return ['superadmin', 'ufficio'].includes(currentUserProfile.role) || currentUserProfile.email === 'vinsystem@chemichal.net';
  }, [currentUserProfile]);

  const isCapoArea = useMemo(() => currentUserProfile?.role === 'capo area', [currentUserProfile]);

  const teamIds = useMemo(() => {
    if (!currentUserProfile) return [];
    return [currentUserProfile.id, ...(currentUserProfile.managedConsultantIds || [])];
  }, [currentUserProfile]);

  const accessiblePlans = useMemo(() => {
    if (!currentUserProfile || !isMounted) return [];
    
    let base = workPlans;
    if (isCapoArea) {
      base = workPlans.filter(p => teamIds.includes(p.createdBy));
    } else if (!isAdminOrOffice) {
      base = workPlans.filter(p => p.createdBy === currentUserProfile.id);
    }

    const tabFiltered = activeListTab === 'active' 
      ? base.filter(p => p.status !== 'archived') 
      : base.filter(p => p.status === 'archived');

    return tabFiltered.filter(p => {
      const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCreator = creatorFilter === 'all' || p.createdBy === creatorFilter;
      return matchesSearch && matchesCreator;
    }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [workPlans, currentUserProfile, isCapoArea, isAdminOrOffice, teamIds, activeListTab, searchQuery, creatorFilter, isMounted]);

  const filterableUsers = useMemo(() => {
    if (isAdminOrOffice) return users.filter(u => ['consulente', 'capo area'].includes(u.role));
    if (isCapoArea) return users.filter(u => teamIds.includes(u.id));
    return [];
  }, [users, isAdminOrOffice, isCapoArea, teamIds]);

  const activePlan = useMemo(() => activePlanId ? workPlans.find(p => p.id === activePlanId) : null, [workPlans, activePlanId]);
  const viewingPlan = useMemo(() => viewPlanId ? workPlans.find(p => p.id === viewPlanId) : null, [workPlans, viewPlanId]);

  const availableMovements = useMemo(() => {
    if (!isMounted || isJobsLoading) return [];
    const items: any[] = [];
    
    const scheduledJobs = jobs.filter(job => job.status === 'scheduled');
    scheduledJobs.forEach(job => {
      const client = clients.find(c => c.id === job.clientId);
      if (!client || client.isArchived) return;
      
      if (!isAdminOrOffice && !teamIds.includes(job.createdBy || "")) {
        const isClientAssigned = (client.assignedUserIds || []).some(id => teamIds.includes(id));
        if (!isClientAssigned) return;
      }

      job.items?.forEach((item, index) => {
        if (!item.plannedDeadline || item.status === 'completed' || item.status === 'not_renewed') return;
        const uniqueId = `${job.id}-${index}`;
        if (activePlan?.itemIds?.includes(uniqueId)) return;

        const isSampling = ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(item.serviceId);
        const service = catalogServices.find(s => s.id === item.serviceId);
        const category = service?.category || "Altro";
        const finStatus = clientFinancialStatus[client.id] || { residual: 0, overdue: 0 };

        // FILTRO COMBINATO
        if (browserCombinedFilter !== 'all') {
          if (browserCombinedFilter === 'TAMPONI' || browserCombinedFilter === 'ACQUA' || browserCombinedFilter === 'ALIMENTI') {
            if (item.serviceId !== browserCombinedFilter) return;
          } else if (browserCombinedFilter === 'residui') {
            if (finStatus.residual <= 0.01) return;
          } else if (browserCombinedFilter === 'insoluti') {
            if (finStatus.overdue <= 0.01) return;
          } else {
            if (category !== browserCombinedFilter) return;
          }
        }

        if (browserRegionFilter !== 'all' && (PROVINCE_TO_REGION[client.province?.toUpperCase() || ""] || "") !== browserRegionFilter) return;
        if (browserProvinceFilter !== 'all' && client.province?.toUpperCase() !== browserProvinceFilter) return;
        if (browserCityFilter !== 'all' && client.city !== browserCityFilter) return;

        const itemPrice = item.price || 0;
        if (browserMinPrice && itemPrice < parseFloat(browserMinPrice)) return;
        if (browserMaxPrice && itemPrice > parseFloat(browserMaxPrice)) return;

        if (browserDateFrom || browserDateTo) {
          try {
            const itemDate = parseISO(item.plannedDeadline!);
            const start = browserDateFrom ? startOfDay(parseISO(browserDateFrom)) : new Date(0);
            const end = browserDateTo ? endOfDay(parseISO(browserDateTo)) : new Date(8640000000000000);
            if (!isWithinInterval(itemDate, { start, end })) return;
          } catch (e) { }
        }

        if (browserSearch && !client.name.toLowerCase().includes(browserSearch.toLowerCase()) && !item.name.toLowerCase().includes(browserSearch.toLowerCase())) return;

        items.push({
          uniqueId, jobId: job.id, itemIndex: index, clientName: client.name,
          serviceName: item.name, deadline: item.plannedDeadline, status: item.status,
          city: client.city, province: client.province, isSampling, price: item.price || 0, type: 'service',
          financials: finStatus
        });
      });
    });

    return items.sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [jobs, clients, isMounted, isAdminOrOffice, teamIds, activePlan, browserSearch, browserCombinedFilter, browserRegionFilter, browserProvinceFilter, browserCityFilter, browserDateFrom, browserDateTo, browserMinPrice, browserMaxPrice, isJobsLoading, catalogServices, clientFinancialStatus]);

  const viewingPlanItems = useMemo(() => {
    if (!viewingPlan || !viewingPlan.itemIds) return [];
    const resolvedItems: any[] = [];
    viewingPlan.itemIds.forEach(uniqueId => {
      if (uniqueId.startsWith('MAN-')) {
        const manual = viewingPlan.manualItems?.find(m => m.id === uniqueId);
        if (manual) resolvedItems.push({ 
          uniqueId, clientName: manual.clientName, serviceName: "Intervento Manuale", 
          deadline: "N/D", city: manual.city, province: "N/D", price: manual.price,
          isManual: true, isCompletedInPlan: viewingPlan.completedItemIds?.includes(uniqueId),
          notes: manual.notes, address: manual.address
        });
      } else {
        const lastDashIndex = uniqueId.lastIndexOf('-');
        const jobId = uniqueId.substring(0, lastDashIndex);
        const itemIdx = parseInt(uniqueId.substring(lastDashIndex + 1));
        const job = jobs.find(j => j.id === jobId);
        const item = job?.items?.[itemIdx];
        if (job && item) {
          const client = clients.find(c => c.id === job.clientId);
          resolvedItems.push({
            uniqueId, jobId: job.id, itemIndex: itemIdx,
            clientName: client?.name || "N/D",
            serviceName: item.name,
            deadline: item.plannedDeadline || "",
            city: client?.city || "", province: client?.province || "",
            price: item.price || 0,
            isCompletedInPlan: viewingPlan.completedItemIds?.includes(uniqueId),
            assignmentNotes: item.assignmentNotes,
            suggestedPoint: item.suggestedPoint,
            trainees: item.trainees,
            isFormazione: item.name.toLowerCase().includes('corso'),
            address: client?.address || ""
          });
        }
      }
    });
    return resolvedItems;
  }, [viewingPlan, jobs, clients]);

  const handleCreatePlan = () => {
    if (!newPlan.title || !currentUserProfile) return;
    const plan: WorkPlan = {
      id: `PLAN-${Date.now()}`, title: newPlan.title, startDate: newPlan.startDate,
      endDate: newPlan.endDate, createdBy: currentUserProfile.id, createdAt: new Date().toISOString(),
      itemIds: [], completedItemIds: [], status: 'active'
    };
    addWorkPlan(plan);
    setIsCreateModalOpen(false);
    setNewPlan({ title: "", startDate: format(new Date(), 'yyyy-MM-dd'), endDate: format(new Date(), 'yyyy-MM-dd') });
    setActivePlanId(plan.id);
    toast({ title: "Piano creato" });
  };

  const handleArchivePlan = (id: string, archive: boolean) => {
    updateWorkPlan(id, { status: archive ? 'archived' : 'active' });
    toast({ title: archive ? "Piano archiviato" : "Piano ripristinato" });
  };

  const moveItem = (listId: string, visualIdx: number, direction: 'up' | 'down') => {
    if (!viewingPlan || !viewingPlan.itemIds) return;
    
    const targetVisualIdx = direction === 'up' ? visualIdx - 1 : visualIdx + 1;
    if (targetVisualIdx < 0 || targetVisualIdx >= viewingPlanItems.length) return;

    const currentId = viewingPlanItems[visualIdx].uniqueId;
    const targetId = viewingPlanItems[targetVisualIdx].uniqueId;

    const nextItemIds = [...viewingPlan.itemIds];
    const currentPos = nextItemIds.indexOf(currentId);
    const targetPos = nextItemIds.indexOf(targetId);

    if (currentPos !== -1 && targetPos !== -1) {
      [nextItemIds[currentPos], nextItemIds[targetPos]] = [nextItemIds[targetPos], nextItemIds[currentPos]];
      updateWorkPlan(listId, { itemIds: nextItemIds });
    }
  };

  const handleAddManualItem = () => {
    const targetId = activePlanId || viewPlanId;
    if (!targetId || !manualItemForm.clientName) return;
    const plan = workPlans.find(p => p.id === targetId);
    if (!plan) return;

    const newItem: ManualWorkPlanItem = {
      id: `MAN-${Date.now()}`,
      clientName: manualItemForm.clientName,
      address: manualItemForm.address || "",
      city: manualItemForm.city || "",
      price: manualItemForm.price || 0,
      notes: manualItemForm.notes || ""
    };

    updateWorkPlan(targetId, { 
      itemIds: [...(plan.itemIds || []), newItem.id],
      manualItems: [...(plan.manualItems || []), newItem]
    });

    setIsManualModalOpen(false);
    setManualItemForm({ clientName: "", address: "", city: "", price: 0, notes: "" });
    toast({ title: "Intervento manuale aggiunto" });
  };

  const handlePrintPlan = () => {
    if (!viewingPlan) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const logoUrl = companySettings.logoUrl || PlaceHolderImages.find(img => img.id === 'chemichal-logo')?.imageUrl;
    const planDate = viewingPlan.startDate === viewingPlan.endDate 
      ? format(parseISO(viewingPlan.startDate), 'dd/MM/yyyy')
      : `${format(parseISO(viewingPlan.startDate), 'dd/MM/yyyy')} — ${format(parseISO(viewingPlan.endDate), 'dd/MM/yyyy')}`;

    const itemsHtml = viewingPlanItems.map((item, index) => `
      <tr style="border-bottom: 1px solid #eee;">
        <td style="padding: 12px; font-weight: bold; text-align: center; width: 40px;">${index + 1}</td>
        <td style="padding: 12px;">
          <div style="font-weight: 900; text-transform: uppercase;">${item.clientName}</div>
          <div style="font-size: 10px; color: #666; margin-top: 4px;">${item.address}, ${item.city}</div>
        </td>
        <td style="padding: 12px;">
          <div style="font-size: 11px; font-weight: bold; color: #456BB8; text-transform: uppercase;">${item.serviceName}</div>
          ${item.isManual ? '<div style="font-size: 9px; color: #888; font-style: italic;">Inserimento Manuale</div>' : `<div style="font-size: 10px; color: #888;">Scadenza Originale: ${item.deadline}</div>`}
        </td>
        <td style="padding: 12px; font-size: 10px; color: #555;">
          ${item.assignmentNotes || item.notes || '—'}
          ${item.suggestedPoint ? `<br/><strong style="color:#000">PUNTO:</strong> ${item.suggestedPoint}` : ''}
        </td>
      </tr>
    `).join('');

    const styles = `
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&family=PT+Sans:wght@400;700&display=swap');
      body { font-family: 'PT Sans', sans-serif; padding: 0; margin: 0; color: #333; }
      .container { padding: 20mm; }
      .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #456BB8; padding-bottom: 20px; margin-bottom: 30px; }
      .logo { max-width: 180px; }
      .company-info { text-align: right; font-size: 9px; color: #777; line-height: 1.4; }
      .plan-title { font-size: 24px; font-weight: 900; text-transform: uppercase; margin-bottom: 5px; color: #000; }
      .plan-date { font-size: 14px; font-weight: bold; color: #456BB8; margin-bottom: 40px; }
      table { width: 100%; border-collapse: collapse; margin-top: 20px; }
      th { background-color: #f8f9fa; color: #444; text-transform: uppercase; font-size: 10px; font-weight: 900; padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
      .footer { margin-top: 50px; border-top: 1px dashed #ccc; padding-top: 20px; display: flex; justify-content: space-between; font-size: 9px; color: #999; }
      @media print {
        .container { padding: 0; }
        button { display: none; }
      }
    `;

    printWindow.document.write(`
      <html>
        <head>
          <title>Piano di Lavoro - ${viewingPlan.title}</title>
          <style>${styles}</style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <img src="${logoUrl}" class="logo" />
              <div class="company-info">
                <strong>${companySettings.name}</strong><br/>
                ${companySettings.legalAddress}, ${companySettings.city} (${companySettings.province})<br/>
                P.IVA: ${companySettings.vatNumber} - Numero Verde: ${companySettings.phone}<br/>
                Email: ${companySettings.email}
              </div>
            </div>
            
            <div class="plan-title">${viewingPlan.title}</div>
            <div class="plan-date">Data di Esecuzione: ${planDate}</div>
            
            <table>
              <thead>
                <tr>
                  <th>Ord.</th>
                  <th>Committente / Località</th>
                  <th>Servizio Richiesto</th>
                  <th>Note e Prescrizioni</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
              </tbody>
            </table>
            
            <div class="footer">
              <div>Generato da Vinsystem 2.0 AI il ${format(new Date(), 'dd/MM/yyyy HH:mm')}</div>
              <div style="text-align: right;">Firmato: ___________________________</div>
            </div>
          </div>
          <script>window.onload = () => { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const currentDetailItem = useMemo(() => {
    return viewingPlanItems.find(it => it.uniqueId === detailItemId);
  }, [viewingPlanItems, detailItemId]);

  if (!isMounted || !currentUserProfile) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><CalendarRange className="h-6 w-6" /></div>
            <div>
              <h1 className="text-3xl font-black tracking-tighter">Piani di Lavoro</h1>
              <p className="text-muted-foreground font-medium text-sm">Organizza e monitora le scadenze sul campo.</p>
            </div>
          </div>
          <Button onClick={() => setIsCreateModalOpen(true)} className="rounded-xl shadow-lg h-11 px-8 gap-2 font-black">
            <Plus className="h-4 w-4" /> Nuovo Piano
          </Button>
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
            <div className="space-y-1.5 md:col-span-2">
              <Label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Cerca Piano (Titolo)</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Inserisci il titolo del piano..." className="pl-9 h-11 border-none bg-slate-50 shadow-inner rounded-xl" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
              </div>
            </div>
            {(isAdminOrOffice || isCapoArea) && (
              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Consulente / Creatore</Label>
                <Select value={creatorFilter} onValueChange={setCreatorFilter}>
                  <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none"><SelectValue placeholder="Tutti" /></SelectTrigger>
                  <SelectContent><SelectItem value="all">Tutti i consulenti</SelectItem>{filterableUsers.map(u => (<SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>))}</SelectContent>
                </Select>
              </div>
            )}
          </div>
        </Card>

        <Tabs value={activeListTab} onValueChange={(v: any) => setActiveListTab(v)} className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">Piani Attivi</TabsTrigger>
            <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">Archivio Storico</TabsTrigger>
          </TabsList>
          <Card className="shadow-sm border-none bg-white overflow-hidden">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/50 h-12">
                      <TableHead className="font-bold uppercase text-[10px] pl-6 w-[120px]">Avanzamento</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Titolo del Piano</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Periodo Operativo</TableHead>
                      {(isAdminOrOffice || isCapoArea) && (<TableHead className="font-bold uppercase text-[10px]">Creato Da</TableHead>)}
                      <TableHead className="font-bold uppercase text-[10px] text-center">Lavorazioni</TableHead>
                      <TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {accessiblePlans.map(plan => {
                      const progress = plan.itemIds?.length ? Math.round(((plan.completedItemIds?.length || 0) / plan.itemIds.length) * 100) : 0;
                      const creator = users.find(u => u.id === plan.createdBy);
                      return (
                        <TableRow key={plan.id} className="hover:bg-slate-50/50 transition-colors h-16 group">
                          <TableCell className="pl-6"><div className="flex flex-col gap-1.5 w-20"><span className="text-[10px] font-black text-primary">{progress}%</span><Progress value={progress} className="h-1.5" /></div></TableCell>
                          <TableCell><span className="font-black text-sm text-slate-800 uppercase tracking-tight">{plan.title}</span></TableCell>
                          <TableCell><div className="flex items-center gap-2 text-xs font-bold text-slate-500"><Calendar className="h-3.5 w-3.5" />{plan.startDate} — {plan.endDate}</div></TableCell>
                          {(isAdminOrOffice || isCapoArea) && (<TableCell><div className="flex items-center gap-2"><Badge variant="outline" className="bg-slate-50 text-[10px] font-black uppercase border-none px-0"><User className="h-3 w-3 mr-1.5 opacity-30" />{creator?.name || 'Sistema'}</Badge></div></TableCell>)}
                          <TableCell className="text-center"><span className="font-black text-xs text-slate-700">{plan.completedItemIds?.length || 0} / {plan.itemIds?.length || 0}</span></TableCell>
                          <TableCell className="text-right pr-6">
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewPlanId(plan.id)} title="Esegui/Visualizza"><Eye className="h-4 w-4" /></Button>
                              {plan.status !== 'archived' ? (
                                <><Button variant="ghost" size="icon" className="h-8 w-8 text-slate-600" onClick={() => setActivePlanId(plan.id)} title="Componi"><Settings2 className="h-4 w-4" /></Button><Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400" onClick={() => handleArchivePlan(plan.id, true)} title="Archivia"><Archive className="h-4 w-4" /></Button></>
                              ) : (<Button variant="ghost" size="icon" className="h-8 w-8 text-green-600" onClick={() => handleArchivePlan(plan.id, false)} title="Ripristina"><RotateCcw className="h-4 w-4" /></Button>)}
                              <AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="h-4 w-4" /></Button></AlertDialogTrigger><AlertDialogContent className="rounded-3xl border-none shadow-2xl"><AlertDialogHeader><AlertDialogTitle className="text-2xl font-black">Elimina Piano</AlertDialogTitle><AlertDialogDescription>Sei sicuro di voler eliminare definitivamente il piano "{plan.title}"? Questa azione non può essere annullata.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel><AlertDialogAction onClick={() => deleteWorkPlan(plan.id)} className="bg-red-600 hover:bg-red-700 rounded-xl font-black">Elimina</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </Tabs>

        {/* Modal Creazione Piano */}
        <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
          <DialogContent className="sm:max-w-[500px] max-h-[92vh] rounded-[3rem] border-none shadow-2xl p-0 overflow-hidden flex flex-col">
            <DialogHeader className="p-10 border-b bg-slate-50/50 shrink-0"><div className="flex items-center gap-5"><div className="p-4 bg-primary text-white rounded-[1.5rem] shadow-xl"><Plus className="h-8 w-8" /></div><div><DialogTitle className="text-3xl font-black tracking-tight">Nuovo Piano</DialogTitle></div></div></DialogHeader>
            <div className="flex-1 overflow-y-auto p-10 space-y-8 bg-white">
              <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-2">Titolo del Programma</Label><Input placeholder="es. Sopralluoghi Settimana 42" className="h-14 rounded-2xl bg-slate-50 border-none shadow-inner font-black text-lg p-6" value={newPlan.title} onChange={e => setNewPlan({...newPlan, title: e.target.value})} /></div>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-2">Inizio</Label><Input type="date" className="h-12 rounded-2xl bg-slate-50 border-none shadow-inner font-black px-4" value={newPlan.startDate} onChange={e=>setNewPlan({...newPlan, startDate: e.target.value})} /></div>
                <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-2">Fine</Label><Input type="date" className="h-12 rounded-2xl bg-slate-50 border-none shadow-inner font-black px-4" value={newPlan.endDate} onChange={e=>setNewPlan({...newPlan, endDate: e.target.value})} /></div>
              </div>
            </div>
            <DialogFooter className="p-10 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0"><Button variant="ghost" onClick={() => setIsCreateModalOpen(false)} className="font-black uppercase text-xs rounded-2xl h-12 px-8">Annulla</Button><Button onClick={handleCreatePlan} disabled={!newPlan.title} className="font-black px-12 rounded-xl h-14 bg-primary text-white shadow-2xl gap-2">Crea Piano</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Composizione Piano */}
        <Dialog open={!!activePlanId} onOpenChange={(open) => !open && setActivePlanId(null)}>
          <DialogContent className="sm:max-w-[1200px] h-[95vh] max-h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><Settings2 className="h-8 w-8" /></div>
                  <div><DialogTitle className="text-2xl font-black">Componi Piano: {activePlan?.title}</DialogTitle><p className="text-[10px] font-black uppercase text-primary mt-1">Seleziona le scadenze dal database centrale</p></div>
                </div>
                <Button onClick={()=>setIsManualModalOpen(true)} className="bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl gap-2 h-11 px-6 shadow-lg"><Plus className="h-4 w-4" /> Inserimento Manuale</Button>
              </div>
            </DialogHeader>
            <div className="flex-1 flex flex-col bg-slate-50/30 overflow-hidden">
              <div className="p-6 bg-white border-b space-y-6 shadow-sm shrink-0">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="relative col-span-1 md:col-span-2">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="Cerca azienda o servizio..." className="pl-9 h-11 rounded-xl bg-slate-50 border-none shadow-inner" value={browserSearch} onChange={e=>setBrowserSearch(e.target.value)} />
                  </div>
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Dal</Label><Input type="date" className="h-9 rounded-lg border-none bg-slate-50 shadow-inner" value={browserDateFrom} onChange={e=>setBrowserDateFrom(e.target.value)} /></div>
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Al</Label><Input type="date" className="h-9 rounded-lg border-none bg-slate-50 shadow-inner" value={browserDateTo} onChange={e=>setBrowserDateTo(e.target.value)} /></div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Regione</Label>
                    <Select value={browserRegionFilter} onValueChange={v=>{setBrowserRegionFilter(v); setBrowserProvinceFilter('all'); setBrowserCityFilter('all');}}>
                      <SelectTrigger className="h-9 text-[10px]"><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="all">Tutte</SelectItem>{REGIONS.map(r=><SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Provincia</Label>
                    <Select value={browserProvinceFilter} onValueChange={v=>{setBrowserProvinceFilter(v); setBrowserCityFilter('all');}} disabled={browserRegionFilter==='all'}>
                      <SelectTrigger className="h-9 text-[10px]"><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="all">Tutte</SelectItem>{Array.from(new Set(clients.map(c=>c.province?.toUpperCase()))).filter(Boolean).sort().map(p=><SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Città</Label>
                    <Select value={browserCityFilter} onValueChange={setBrowserCityFilter} disabled={browserProvinceFilter==='all'}>
                      <SelectTrigger className="h-9 text-[10px]"><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="all">Tutte</SelectItem>{Array.from(new Set(clients.map(c=>c.city))).filter(Boolean).sort().map(c=><SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Tipo Servizio / Area</Label>
                    <Select value={browserCombinedFilter} onValueChange={setBrowserCombinedFilter}>
                      <SelectTrigger className="h-9 text-[10px]"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all" className="font-bold">Tutti i Servizi</SelectItem>
                        <SelectGroup>
                          <SelectLabel className="text-[9px] uppercase opacity-50 px-2 pt-2">Categorie Standard</SelectLabel>
                          {categories.map(c => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
                        </SelectGroup>
                        <SelectGroup>
                          <SelectLabel className="text-[9px] uppercase opacity-50 px-2 pt-2">Campionamenti Tecnici</SelectLabel>
                          <SelectItem value="TAMPONI">Tamponi Ambientali</SelectItem>
                          <SelectItem value="ACQUA">Prelievi Acqua</SelectItem>
                          <SelectItem value="ALIMENTI">Prelievi Alimenti</SelectItem>
                        </SelectGroup>
                        <SelectGroup>
                          <SelectLabel className="text-[9px] uppercase opacity-50 px-2 pt-2">Gestione Incassi</SelectLabel>
                          <SelectItem value="residui" className="text-blue-600 font-bold">Clienti con Residuo</SelectItem>
                          <SelectItem value="insoluti" className="text-red-600 font-bold">Clienti con Insoluti</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-blue-600">Costo Min (€)</Label><Input type="number" className="h-9 text-[10px] bg-slate-50 border-none" value={browserMinPrice} onChange={e=>setBrowserMinPrice(e.target.value)} /></div>
                  <div className="flex items-end"><Button variant="ghost" size="sm" onClick={()=>{setBrowserSearch("");setBrowserCombinedFilter("all");setBrowserRegionFilter("all");setBrowserProvinceFilter("all");setBrowserCityFilter("all");setBrowserDateFrom("");setBrowserDateTo("");setBrowserMinPrice("");setBrowserMaxPrice("");}} className="h-9 w-full text-[9px] font-black uppercase gap-2"><FilterX className="h-3 w-3" /> Reset</Button></div>
                </div>
              </div>
              <ScrollArea className="flex-1 p-8">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {availableMovements.map(m => (
                    <Card key={m.uniqueId} className="p-5 rounded-3xl hover:border-primary cursor-pointer transition-all bg-white group flex items-center justify-between border-2 border-transparent shadow-md hover:shadow-xl" onClick={() => { if (!activePlan) return; const currentIds = activePlan.itemIds || []; if (currentIds.includes(m.uniqueId)) return; updateWorkPlan(activePlan.id, { itemIds: [...currentIds, m.uniqueId] }); toast({ title: "Movimento Aggiunto" }); }}>
                      <div className="min-w-0 pr-4">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-black text-xs uppercase text-slate-800 truncate">{m.clientName}</p>
                          {m.financials?.overdue > 0 && <Badge className="bg-red-500 text-[7px] h-3.5 px-1 font-black">INSOLUTO</Badge>}
                          {m.financials?.residual > 0 && m.financials?.overdue === 0 && <Badge className="bg-blue-500 text-[7px] h-3.5 px-1 font-black">RESIDUO</Badge>}
                        </div>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase truncate">{m.serviceName}</p>
                        <div className="flex flex-wrap items-center gap-2 mt-4">
                          <span className="text-[9px] font-black text-primary bg-primary/5 px-2 py-0.5 rounded-full flex items-center gap-1"><Calendar className="h-2 w-2" />{m.deadline}</span>
                          <span className="text-[9px] font-black text-slate-400 uppercase flex items-center gap-1"><MapPin className="h-2 w-2" />{m.city}</span>
                          <span className="text-[9px] font-black text-emerald-600 uppercase bg-emerald-50 px-2 py-0.5 rounded-full">€{m.price}</span>
                        </div>
                      </div>
                      <div className="h-10 w-10 rounded-2xl bg-slate-50 border flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all shadow-sm shrink-0"><Plus className="h-5 w-5" /></div>
                    </Card>
                  ))}
                  {availableMovements.length === 0 && (
                    <div className="col-span-full py-20 text-center opacity-30 italic flex flex-col items-center">
                      <Search className="h-12 w-12 mb-4" />
                      <p className="text-sm font-black uppercase">Nessuna scadenza trovata con questi filtri</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0"><Button onClick={()=>setActivePlanId(null)} className="font-black px-12 h-14 rounded-2xl bg-primary text-white shadow-lg shadow-primary/20">Salva e Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Esecuzione Piano (Visualizza Tabella) */}
        <Dialog open={!!viewPlanId} onOpenChange={(open) => !open && setViewPlanId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] max-h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-primary text-white shrink-0 shadow-lg">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-white/20 text-white rounded-2xl shadow-inner"><Eye className="h-8 w-8" /></div>
                  <div><DialogTitle className="text-2xl font-black uppercase tracking-tight">{viewingPlan?.title}</DialogTitle><p className="text-[10px] font-bold uppercase opacity-70 tracking-widest">{viewingPlan?.startDate} — {viewingPlan?.endDate}</p></div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button onClick={handlePrintPlan} className="bg-white/20 hover:bg-white/30 text-white border border-white/20 font-black rounded-xl gap-2 h-10 px-4 text-xs"><Printer className="h-4 w-4" /> Stampa</Button>
                  <Button onClick={()=>setIsManualModalOpen(true)} className="bg-white/20 hover:bg-white/30 text-white border border-white/20 font-black rounded-xl gap-2 h-10 px-4 text-xs"><Plus className="h-4 w-4" /> Intervento</Button>
                  <div className="h-10 w-px bg-white/20 mx-2 hidden md:block" />
                  <div className="text-right">
                    <p className="text-2xl font-black">{viewingPlan?.completedItemIds?.length || 0}<span className="text-lg opacity-40 mx-1">/</span>{viewingPlan?.itemIds?.length || 0}</p>
                    <p className="text-[8px] font-black uppercase opacity-60 tracking-[0.2em]">Completati</p>
                  </div>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden bg-slate-50/30">
              <ScrollArea className="h-full">
                <div className="p-4 md:p-10">
                  <div className="bg-white border-none rounded-[2rem] overflow-hidden shadow-xl">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-slate-100/50 border-none h-14">
                            <TableHead className="w-12"></TableHead>
                            <TableHead className="w-12"></TableHead>
                            <TableHead className="font-black uppercase text-[10px] pl-4 text-slate-500">Cliente / Località</TableHead>
                            <TableHead className="font-black uppercase text-[10px] text-slate-500">Prestazione</TableHead>
                            <TableHead className="font-black uppercase text-[10px] text-center text-slate-500">Data Scadenza</TableHead>
                            <TableHead className="font-black uppercase text-[10px] text-right text-slate-500">Costo</TableHead>
                            <TableHead className="text-right pr-10 uppercase text-[10px] text-slate-500">Azioni</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {viewingPlanItems.map((item, idx) => (
                            <TableRow key={item.uniqueId} className={cn("h-16 transition-all hover:bg-slate-50/50 group border-b border-slate-50", item.isCompletedInPlan && "opacity-50 grayscale bg-slate-50")}>
                              <TableCell className="pl-6">
                                <Checkbox checked={item.isCompletedInPlan} onCheckedChange={() => { if (!viewingPlan) return; const current = viewingPlan.completedItemIds || []; const next = current.includes(item.uniqueId) ? current.filter(id => id !== item.uniqueId) : [...current, item.uniqueId]; updateWorkPlan(viewingPlan.id, { completedItemIds: next }); }} />
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-col gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Button variant="ghost" size="icon" className="h-7 w-7 p-0 text-slate-400 hover:text-primary" onClick={()=>moveItem(viewingPlan!.id, idx, 'up')} disabled={idx===0}><ChevronUp className="h-4 w-4" /></Button>
                                  <Button variant="ghost" size="icon" className="h-7 w-7 p-0 text-slate-400 hover:text-primary" onClick={()=>moveItem(viewingPlan!.id, idx, 'down')} disabled={idx===viewingPlanItems.length-1}><ChevronDown className="h-4 w-4" /></Button>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-col">
                                  <span className="font-black text-[13px] text-slate-800 uppercase leading-tight">{item.clientName}</span>
                                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter flex items-center gap-1.5 mt-1"><MapPin className="h-3 w-3" />{item.city} ({item.province})</span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline" className={cn("bg-white text-[9px] font-black uppercase px-2 h-5 border-slate-200", item.isManual && "text-blue-600 border-blue-100 bg-blue-50")}>
                                  {item.serviceName}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-center">
                                <span className="font-black text-xs text-slate-600">{item.deadline}</span>
                              </TableCell>
                              <TableCell className="text-right">
                                <span className="font-black text-sm text-primary">€{item.price.toLocaleString('it-IT')}</span>
                              </TableCell>
                              <TableCell className="text-right pr-10">
                                <div className="flex justify-end gap-1.5">
                                  <Button variant="ghost" size="icon" className="h-9 w-9 text-primary hover:bg-primary/5 rounded-xl" onClick={()=>setDetailItemId(item.uniqueId)} title="Dettagli Scadenza"><Info className="h-5 w-5" /></Button>
                                  <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:bg-red-50 rounded-xl" onClick={()=>{ if (!viewingPlan) return; updateWorkPlan(viewingPlan.id, { itemIds: viewingPlan.itemIds.filter(id=>id!==item.uniqueId), completedItemIds: viewingPlan.completedItemIds?.filter(id=>id!==item.uniqueId) }); }} title="Rimuovi dal piano"><Trash2 className="h-5 w-5" /></Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0 flex flex-col md:flex-row items-center justify-between gap-4">
              <Button variant="outline" onClick={()=>setViewPlanId(null)} className="font-black px-10 h-12 rounded-xl w-full md:w-auto">Chiudi Vista</Button>
              <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                <span className="text-[10px] font-black uppercase text-slate-400 mr-2">Evasione:</span>
                <Badge className="bg-emerald-600 text-white font-black text-xs px-6 h-10 rounded-xl shadow-lg">
                  {viewingPlan?.completedItemIds?.length} / {viewingPlan?.itemIds?.length} COMPLETATI
                </Badge>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Inserimento Manuale */}
        <Dialog open={isManualModalOpen} onOpenChange={setIsManualModalOpen}>
          <DialogContent className="sm:max-w-[500px] max-h-[92vh] rounded-[2.5rem] p-0 border-none shadow-2xl overflow-hidden flex flex-col">
            <DialogHeader className="p-8 border-b bg-blue-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg"><Plus className="h-8 w-8" /></div>
                <DialogTitle className="text-2xl font-black uppercase">Intervento Manuale</DialogTitle>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-8 space-y-6 bg-white">
              <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Ragione Sociale <span className="text-destructive">*</span></Label><Input value={manualItemForm.clientName} onChange={e=>setManualItemForm({...manualItemForm, clientName: e.target.value})} placeholder="Nome Azienda / Cliente..." className="h-12 rounded-2xl bg-slate-50 border-none shadow-inner font-black text-lg p-6" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Città</Label><Input value={manualItemForm.city} onChange={e=>setManualItemForm({...manualItemForm, city: e.target.value})} className="h-11 rounded-xl bg-slate-50 border-none font-bold" /></div>
                <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Costo Stimato (€)</Label><Input type="number" value={manualItemForm.price} onChange={e=>setManualItemForm({...manualItemForm, price: parseFloat(e.target.value)||0})} className="h-11 rounded-xl bg-slate-50 border-none font-black text-blue-600" /></div>
              </div>
              <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Indirizzo / Località</Label><Input value={manualItemForm.address} onChange={e=>setManualItemForm({...manualItemForm, address: e.target.value})} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
              <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Note Pianificazione</Label><Textarea value={manualItemForm.notes} onChange={e=>setManualItemForm({...manualItemForm, notes: e.target.value})} placeholder="Specifica i dettagli dell'intervento..." className="min-h-[120px] rounded-2xl bg-slate-50 border-none shadow-inner p-4 font-medium" /></div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0"><Button variant="ghost" onClick={()=>setIsManualModalOpen(false)} className="font-black rounded-xl h-12 px-8">Annulla</Button><Button onClick={handleAddManualItem} disabled={!manualItemForm.clientName} className="bg-blue-600 text-white font-black px-12 rounded-xl h-14 shadow-lg shadow-blue-200">Aggiungi al Piano</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Dettaglio Item del Piano */}
        <Dialog open={!!detailItemId} onOpenChange={(v)=>!v && setDetailItemId(null)}>
          <DialogContent className="sm:max-w-[650px] max-h-[92vh] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden flex flex-col">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0"><div className="flex items-center gap-4"><div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><Info className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black uppercase tracking-tight">Dettaglio Scadenza</DialogTitle><p className="text-[10px] font-black uppercase text-primary mt-1">Informazioni operative per il tecnico</p></div></div></DialogHeader>
            <div className="flex-1 overflow-y-auto bg-white">
              <div className="p-10 space-y-10">
                <div className="space-y-4">
                  <div className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100 shadow-inner space-y-6">
                    <div className="flex items-start gap-5">
                      <div className="p-4 bg-white rounded-2xl shadow-sm border text-primary shrink-0"><Building2 className="h-8 w-8" /></div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] mb-1">Committente</p>
                        <p className="font-black uppercase text-2xl text-slate-800 leading-none">{currentDetailItem?.clientName}</p>
                        <div className="flex items-center gap-3 mt-4">
                          <span className="text-xs font-black text-slate-500 uppercase flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" />{currentDetailItem?.address || '—'}, {currentDetailItem?.city}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-[11px] font-black uppercase text-primary tracking-widest border-b pb-2 flex items-center gap-2"><ListTodo className="h-4 w-4" /> Informazioni Prestazione</h4>
                  <div className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100 space-y-8 shadow-inner">
                    <div className="space-y-1"><p className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Servizio da Erogare</p><p className="font-black text-xl text-slate-800 uppercase leading-tight">{currentDetailItem?.serviceName}</p></div>
                    {currentDetailItem?.isManual ? (
                      <div className="space-y-2"><p className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Note Pianificazione</p><div className="text-sm font-medium text-slate-600 italic whitespace-pre-wrap p-4 bg-white rounded-xl border">"{currentDetailItem?.notes || "Nessuna nota specifica"}"</div></div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-2"><p className="text-[9px] font-black uppercase text-blue-600 tracking-widest">Punto di Prelievo Suggerito</p><div className="text-xs font-black uppercase text-blue-700 p-3 bg-blue-50 rounded-xl border border-blue-100">{currentDetailItem?.suggestedPoint || 'Nessuna indicazione'}</div></div>
                        <div className="space-y-2"><p className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Istruzioni Operative Ufficio</p><div className="text-xs font-medium text-slate-600 italic p-3 bg-white rounded-xl border">{currentDetailItem?.assignmentNotes || 'Operatività standard'}</div></div>
                      </div>
                    )}
                  </div>
                </div>

                {currentDetailItem?.isFormazione && currentDetailItem.trainees && (
                  <div className="space-y-5">
                    <div className="flex items-center justify-between border-b pb-2">
                      <h4 className="text-[11px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><Users className="h-4 w-4" /> Elenco Corsisti ({currentDetailItem.trainees.length})</h4>
                      <Badge className="bg-primary text-white font-black text-[9px] uppercase">Formazione</Badge>
                    </div>
                    <div className="grid gap-3">
                      {currentDetailItem.trainees.map((t: any, i: number) => (
                        <Card key={i} className="p-5 rounded-2xl border border-slate-100 bg-slate-50/50 flex flex-col gap-3 transition-all hover:bg-white hover:shadow-md">
                          <div className="flex items-center justify-between">
                            <span className="font-black text-sm text-slate-800 uppercase tracking-tight">{t.name}</span>
                            <Badge variant="outline" className="text-[8px] font-black h-5 uppercase bg-white border-slate-200">
                              {t.trainingType === 'rinnovo' ? 'AGGIORNAMENTO' : 'NUOVO'}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-2 gap-4 text-[10px] font-bold text-slate-500 uppercase">
                            <div className="flex flex-col gap-0.5"><span className="text-[8px] font-black opacity-40">Luogo di Nascita</span><span>{t.birthPlace || '—'}</span></div>
                            <div className="flex flex-col gap-0.5 text-right"><span className="text-[8px] font-black opacity-40">Data di Nascita</span><span>{t.birthDate || '—'}</span></div>
                          </div>
                          <div className="flex gap-4 pt-3 mt-1 border-t border-slate-100">
                             {t.email && <span className="text-[10px] flex items-center gap-2 lowercase font-medium text-primary"><Mail className="h-3.5 w-3.5" />{t.email}</span>}
                             {t.phone && <span className="text-[10px] flex items-center gap-2 font-medium text-slate-600"><Phone className="h-3.5 w-3.5" />{t.phone}</span>}
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0 flex justify-end"><Button variant="outline" className="font-black rounded-2xl px-12 h-12 uppercase text-[10px] tracking-widest border-slate-300" onClick={()=>setDetailItemId(null)}>Chiudi Dettaglio</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
