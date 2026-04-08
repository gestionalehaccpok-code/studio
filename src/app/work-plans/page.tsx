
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
  ClipboardList,
  Layers,
  Beaker,
  FilterX,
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
  FileSpreadsheet
} from "lucide-react";
import { useWorkPlans } from "@/lib/contexts/WorkPlansContext";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUser } from "@/firebase";
import { useMemo, useState, useEffect, useRef } from "react";
import { format, parseISO, isValid, startOfDay, endOfDay, isWithinInterval, addMonths, parse } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { WorkPlan, Installment, ContractLineItem, Contract, TraineeInfo } from "@/lib/types";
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

export default function WorkPlansPage() {
  const { workPlans, addWorkPlan, updateWorkPlan, deleteWorkPlan, isLoading: isPlansLoading } = useWorkPlans();
  const { jobs, updateJob, isLoading: isJobsLoading } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices, categories, inspectionSettings } = useServices();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  const router = useRouter();

  const [isMounted, setIsMounted] = useState(false);
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [viewPlanId, setViewPlanId] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  
  // Refs per file upload
  const traineeFileInputRef = useRef<HTMLInputElement>(null);
  const traineeExcelInputRef = useRef<HTMLInputElement>(null);

  const [newPlan, setNewPlan] = useState({
    title: "",
    startDate: format(new Date(), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd')
  });

  const [browserSearch, setBrowserSearch] = useState("");
  const [browserDateFrom, setBrowserDateFrom] = useState("");
  const [browserDateTo, setBrowserDateTo] = useState("");
  const [browserTypeFilter, setBrowserTypeFilter] = useState("all");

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

  const FREQUENCY_OPTIONS = useMemo(() => Array.from({ length: 60 }, (_, i) => i + 1), []);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const safeFormatDate = (dateStr: string) => {
    if (!dateStr) return "—";
    try {
      if (dateStr.includes('-')) {
        const parts = dateStr.split('-');
        if (parts[0].length === 4) return format(parseISO(dateStr), "dd-MM-yyyy");
        return dateStr;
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
    if (isAdminOrOffice) return workPlans;
    return workPlans.filter(p => p.createdBy === currentUserProfile.id);
  }, [workPlans, currentUserProfile, isAdminOrOffice]);

  const availableMovements = useMemo(() => {
    if (!isMounted || isJobsLoading) return [];
    const items: any[] = [];
    
    const myIds = myIdentityAliases;
    const managedConsultantIds = currentUserProfile?.managedConsultantIds || [];
    const teamEmails = users.filter(u => managedConsultantIds.includes(u.id)).map(u => u.email.toLowerCase());
    const teamAliases = users.filter(u => teamEmails.includes(u.email.toLowerCase()) || managedConsultantIds.includes(u.id)).map(u => u.id);
    const fullTeamIds = Array.from(new Set([...myIds, ...teamAliases]));

    // 1. SCADENZE TECNICHE (scheduled)
    const scheduledJobs = jobs.filter(job => job.status === 'scheduled');
    scheduledJobs.forEach(job => {
      const client = clients.find(c => c.id === job.clientId);
      if (!client) return;
      const isMyPortfolio = (client.assignedUserIds || []).some(id => fullTeamIds.includes(id));
      const isMyCreation = fullTeamIds.includes(job.createdBy || "");
      if (!isAdminOrOffice && !isMyPortfolio && !isMyCreation) return;

      job.items?.forEach((item, index) => {
        if (!item.plannedDeadline || item.status === 'completed' || item.status === 'not_renewed') return;
        const uniqueId = `${job.id}-${index}`;
        if (activePlan?.itemIds?.includes(uniqueId)) return;

        const isSampling = ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(item.serviceId);
        if (browserTypeFilter === 'sampling' && !isSampling) return;
        if (browserTypeFilter === 'service' && isSampling) return;
        if (browserTypeFilter === 'incasso') return;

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
            city: client.city, isSampling, price: item.price || 0, type: 'service'
          });
        }
      });
    });

    // 2. INCASSI / RATE (active/archived)
    const activeOrArchivedJobs = jobs.filter(j => j.status === 'active' || j.status === 'archived');
    activeOrArchivedJobs.forEach(job => {
      const client = clients.find(c => c.id === job.clientId);
      if (!client) return;
      const isMyPortfolio = (client.assignedUserIds || []).some(id => fullTeamIds.includes(id));
      const isMyCreation = fullTeamIds.includes(job.createdBy || "");
      if (!isAdminOrOffice && !isMyPortfolio && !isMyCreation) return;

      job.installments?.forEach((inst, idx) => {
        if (inst.paid) return;
        const uniqueId = `${job.id}-inst-${idx}`;
        if (activePlan?.itemIds?.includes(uniqueId)) return;

        if (browserTypeFilter !== 'all' && browserTypeFilter !== 'incasso') return;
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
            city: client.city, price: inst.amount, type: 'incasso'
          });
        }
      });
    });

    return items.sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [jobs, clients, isMounted, users, isAdminOrOffice, currentUserProfile, myIdentityAliases, activePlan, browserSearch, browserDateFrom, browserDateTo, browserTypeFilter, isJobsLoading]);

  const activePlanItems = useMemo(() => {
    if (!activePlan || !activePlan.itemIds) return [];
    const resolvedItems: any[] = [];
    activePlan.itemIds.forEach(uniqueId => {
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
            status: 'pending',
            city: client?.city || "",
            type: 'incasso'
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
            serviceName: item.name,
            deadline: item.plannedDeadline || "",
            status: item.status,
            city: client?.city || "",
            type: 'service'
          });
        }
      }
    });
    return resolvedItems;
  }, [activePlan, jobs, clients]);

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
            status: 'pending',
            city: client?.city || "",
            address: client?.address || "",
            phone: client?.phone || "",
            email: client?.email || "",
            price: inst.amount,
            type: 'incasso',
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
          const consultantId = client?.assignedUserIds?.find(id => {
            const u = users.find(x => x.id === id);
            return u && (u.role === 'consulente' || u.role === 'capo area');
          });
          const consultant = users.find(u => u.id === consultantId);
          const service = catalogServices.find(s => s.id === item.serviceId);

          resolvedItems.push({
            uniqueId, jobId: job.id, itemIndex: itemIdx,
            clientName: client?.name || "N/D",
            serviceName: item.name,
            serviceId: item.serviceId,
            category: service?.category || "Altro",
            subcategory: service?.subcategory || "Altra",
            deadline: item.plannedDeadline || "",
            status: item.status,
            city: client?.city || "",
            address: client?.address || "",
            phone: client?.phone || "",
            email: client?.email || "",
            consultantName: consultant?.name || "N/D",
            price: item.price || 0,
            type: 'service',
            traineeName: item.trainees?.[0]?.name,
            traineeDetails: item.trainees?.[0],
            assignmentNotes: item.assignmentNotes || "",
            suggestedPoint: item.suggestedPoint || "",
            originalItem: item,
            isCompletedInPlan: viewingPlan.completedItemIds?.includes(uniqueId)
          });
        }
      }
    });
    return resolvedItems;
  }, [viewingPlan, jobs, clients, users, catalogServices]);

  const totalValueCompleted = useMemo(() => {
    return viewingPlanItems
      .filter(item => item.isCompletedInPlan)
      .reduce((acc, item) => acc + (item.price || 0), 0);
  }, [viewingPlanItems]);

  const handleCreatePlan = () => {
    if (!newPlan.title || !currentUserProfile) return;
    const plan: WorkPlan = {
      id: `PLAN-${Date.now()}`,
      title: newPlan.title,
      startDate: newPlan.startDate,
      endDate: newPlan.endDate,
      createdBy: currentUserProfile.id,
      createdAt: new Date().toISOString(),
      itemIds: [],
      completedItemIds: [],
      status: 'active'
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
  };

  const removeItemFromPlan = (uniqueId: string) => {
    if (!activePlan) return;
    const nextIds = (activePlan.itemIds || []).filter(id => id !== uniqueId);
    const nextCompleted = (activePlan.completedItemIds || []).filter(id => id !== uniqueId);
    updateWorkPlan(activePlan.id, { itemIds: nextIds, completedItemIds: nextCompleted });
  };

  const moveItem = (index: number, direction: 'up' | 'down') => {
    if (!activePlan) return;
    const nextIds = [...(activePlan.itemIds || [])];
    if (direction === 'up' && index > 0) [nextIds[index], nextIds[index - 1]] = [nextIds[index - 1], nextIds[index]];
    else if (direction === 'down' && index < nextIds.length - 1) [nextIds[index], nextIds[index + 1]] = [nextIds[index + 1], nextIds[index]];
    updateWorkPlan(activePlan.id, { itemIds: nextIds });
  };

  const toggleItemCompletionInPlan = (uniqueId: string) => {
    if (!viewingPlan) return;
    const currentCompleted = viewingPlan.completedItemIds || [];
    const nextCompleted = currentCompleted.includes(uniqueId) 
      ? currentCompleted.filter(id => id !== uniqueId) 
      : [...currentCompleted, uniqueId];
    
    updateWorkPlan(viewingPlan.id, { completedItemIds: nextCompleted });
    toast({ title: currentCompleted.includes(uniqueId) ? "Attività riaperta" : "Attività completata nel piano" });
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
    setNonRenewalReason("");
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
    
    const traineeId = currentItem.trainees?.[0]?.id;
    const serviceId = currentItem.serviceId;
    const currentDeadlineStr = currentItem.plannedDeadline;

    if (newStatus === 'not_renewed') {
      if (!nonRenewalReason.trim()) return;
      currentItem.status = 'not_renewed';
      currentItem.nonRenewalReason = nonRenewalReason.trim();
      
      nextItems = nextItems.filter((it: any, idx: number) => {
        if (idx === itemIdx) return true;
        const isSameService = it.serviceId === serviceId;
        const isSameTrainee = (!traineeId && (!it.trainees || it.trainees.length === 0)) || 
                             (traineeId && it.trainees?.[0]?.id === traineeId);
        const isFuture = it.plannedDeadline > currentDeadlineStr;
        const isPending = it.status === 'pending';
        return !(isSameService && isSameTrainee && isFuture && isPending);
      });
    } else {
      currentItem.status = newStatus as any;
    }

    currentItem.assignmentNotes = editNotes;
    currentItem.suggestedPoint = editSuggestedPoint;
    currentItem.duration = parseInt(editDuration) || 12;

    if (newStatus === 'completed' && selectedManageItem.status !== 'completed') {
      const duration = parseInt(editDuration) || 12;
      const nextDate = addMonths(parseISO(currentItem.plannedDeadline!), duration);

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
        nextItems.push({ 
          ...currentItem, 
          status: 'pending', 
          plannedDeadline: format(nextDate, 'yyyy-MM-dd'), 
          completionNotes: null, 
          completionAttachments: null, 
          suspensionInfo: null, 
          assignmentNotes: editNotes,
          suggestedPoint: editSuggestedPoint
        });
      }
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

  const handlePrintPlan = () => {
    if (!viewingPlan) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');
    const itemsHtml = viewingPlanItems.map((item, idx) => `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 12px; font-size: 10px; font-weight: bold;">#${idx + 1}</td>
        <td style="padding: 12px;">
          <div style="font-weight: 900; font-size: 11px; text-transform: uppercase;">${item.clientName}</div>
          <div style="font-size: 9px; color: #64748b; text-transform: uppercase;">${item.address}, ${item.city}</div>
        </td>
        <td style="padding: 12px;">
          <div style="font-weight: bold; font-size: 10px; text-transform: uppercase; color: #456BB8;">${item.serviceName}</div>
          ${item.traineeName ? `<div style="font-size: 9px; color: #64748b;">Corsista: ${item.traineeName}</div>` : ''}
        </td>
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
        th { background: #f8fafc; text-align: left; padding: 12px; font-size: 10px; font-weight: 900; text-transform: uppercase; border-bottom: 20px solid #e2e8f0; }
        @page { size: A4 landscape; margin: 15mm; }
        .signature { width: 250px; border-top: 1px solid #000; text-align: center; padding-top: 5px; margin-top: 40px; }
      </style></head>
      <body onload="window.print()">
        <div class="header"><img src="${logo?.imageUrl}" class="logo" /><div class="title-box"><h1>Piano di Lavoro Tecnico</h1><div class="meta">${viewingPlan.title}</div><div class="meta">Periodo: ${viewingPlan.startDate} — ${viewingPlan.endDate}</div></div></div>
        <table><thead><tr><th>Ord.</th><th>Azienda / Ubicazione</th><th>Servizio</th><th style="text-align: center;">Scadenza</th><th style="text-align: right;">Valore</th><th>Note</th><th style="text-align: center;">OK</th></tr></thead><tbody>${itemsHtml}</tbody></table>
        <div style="margin-top: 50px; display: flex; justify-content: space-between; font-size: 10px;">
          <div>Generato il ${format(new Date(), 'dd-MM-yyyy HH:mm')} - Chemichal S.p.A.</div>
          <div style="display: flex; gap: 50px;"><div class="signature">Firma dell'Incaricato</div><div class="signature">Firma per Presa Visione</div></div>
        </div>
      </body></html>
    `);
    printWindow.document.close();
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
        // Logica per aggiungere corsisti nel wizard se necessario
        // Nota: questa sezione è per i piani di lavoro, non per i contratti, ma la manteniamo per coerenza se usata nel wizard
      }
    };
    reader.readAsBinaryString(file);
    if (traineeExcelInputRef.current) traineeExcelInputRef.current.value = "";
  };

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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pb-12 animate-in fade-in">
          {accessiblePlans.map(plan => {
            const progress = plan.itemIds?.length ? Math.round(((plan.completedItemIds?.length || 0) / plan.itemIds.length) * 100) : 0;
            return (
              <Card key={plan.id} className="p-8 rounded-[3rem] bg-white border-none shadow-xl hover:shadow-2xl transition-all group flex flex-col gap-6 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1.5 bg-slate-100"><div className="h-full bg-primary transition-all duration-1000" style={{ width: `${progress}%` }} /></div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-slate-50 text-primary rounded-2xl border"><CalendarRange className="h-6 w-6" /></div>
                    <div className="flex flex-col">
                      <span className="text-2xl font-black text-primary leading-none">{progress}%</span>
                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Avanzamento</p>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-[9px] font-black uppercase border-primary/20 bg-primary/5 text-primary">{plan.status}</Badge>
                </div>
                <div className="space-y-1">
                  <h3 className="font-black uppercase text-xl text-slate-800 leading-tight line-clamp-2">{plan.title}</h3>
                  <p className="text-[10px] font-bold text-muted-foreground flex items-center gap-1.5 uppercase"><Calendar className="h-3 w-3" /> {plan.startDate} — {plan.endDate}</p>
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-dashed">
                  <div className="text-left">
                    <span className="text-2xl font-black text-slate-800">{plan.completedItemIds?.length || 0}</span>
                    <span className="text-sm font-bold text-slate-300 mx-1">/</span>
                    <span className="text-lg font-black text-slate-400">{plan.itemIds?.length || 0}</span>
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Lavorazioni</p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="icon" className="h-11 w-11 text-destructive rounded-2xl hover:bg-red-50" onClick={() => deleteWorkPlan(plan.id)}><Trash2 className="h-5 w-5" /></Button>
                    <Button variant="ghost" size="icon" className="h-11 w-11 text-primary rounded-2xl border border-primary/10 hover:bg-primary/5" onClick={() => setViewPlanId(plan.id)} title="Esegui Piano"><Eye className="h-5 w-5" /></Button>
                    <Button variant="outline" size="icon" className="h-11 w-11 rounded-2xl shadow-sm" onClick={() => setActivePlanId(plan.id)} title="Gestisci"><Settings2 className="h-5 w-5" /></Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Modal Gestione Composizione Piano */}
        <Dialog open={!!activePlanId} onOpenChange={(open) => !open && setActivePlanId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><Plus className="h-8 w-8" /></div>
                <div><DialogTitle className="text-2xl font-black">Composizione Piano di Lavoro</DialogTitle><p className="text-[10px] font-black uppercase text-primary mt-1">Piano: {activePlan?.title}</p></div>
              </div>
            </DialogHeader>
            <div className="flex-1 flex overflow-hidden">
              <div className="w-[450px] border-r bg-white flex flex-col">
                <div className="p-6 border-b bg-slate-50/30 flex justify-between items-center"><h4 className="text-xs font-black uppercase text-slate-500">Sequenza Operativa</h4><Badge className="bg-primary text-[10px]">{activePlanItems.length}</Badge></div>
                <ScrollArea className="flex-1">
                  <div className="p-6 space-y-3">
                    {activePlanItems.map((item, idx) => (
                      <div key={item.uniqueId} className="p-4 bg-white border-2 rounded-2xl flex items-center gap-4 group hover:ring-2 ring-primary/5 transition-all">
                        <div className="flex flex-col gap-0.5 shrink-0 bg-slate-50 p-1 rounded-lg border">
                          <Button variant="ghost" size="icon" className="h-6 w-6" disabled={idx === 0} onClick={() => moveItem(idx, 'up')}><ChevronUp className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" className="h-6 w-6" disabled={idx === activePlanItems.length - 1} onClick={() => moveItem(idx, 'down')}><ChevronDown className="h-4 w-4" /></Button>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            {item.type === 'incasso' && <Banknote className="h-3 w-3 text-green-600" />}
                            <p className="font-black text-xs text-slate-800 uppercase truncate">{item.clientName}</p>
                          </div>
                          <p className="text-[10px] font-bold text-muted-foreground uppercase truncate leading-tight">{item.serviceName}</p>
                          <div className="flex items-center gap-3 mt-2 text-[9px] font-black uppercase">
                            <span className="text-primary bg-primary/5 px-1.5 rounded">{safeFormatDate(item.deadline)}</span>
                            <span className="text-slate-400">{item.city}</span>
                          </div>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100" onClick={() => removeItemFromPlan(item.uniqueId)}><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
              <div className="flex-1 flex flex-col bg-slate-50/30">
                <div className="p-6 border-b bg-white space-y-4">
                  <div className="flex items-center justify-between"><h4 className="text-xs font-black uppercase text-slate-500">Aggiungi dallo Scadenzario</h4><Badge variant="outline" className="text-[10px] font-black">{availableMovements.length} Disponibili</Badge></div>
                  <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 text-muted-foreground" /><Input placeholder="Cerca azienda o servizio..." className="pl-9 h-11 rounded-xl bg-slate-50 border-none shadow-inner" value={browserSearch} onChange={e=>setBrowserSearch(e.target.value)} /></div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Dal</Label><Input type="date" className="h-9 rounded-lg" value={browserDateFrom} onChange={e=>setBrowserDateFrom(e.target.value)} /></div>
                    <div className="space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Al</Label><Input type="date" className="h-9 rounded-lg" value={browserDateTo} onChange={e=>setBrowserDateTo(e.target.value)} /></div>
                    <div className="md:col-span-2 space-y-1"><Label className="text-[9px] font-black uppercase text-slate-400">Filtra Tipologia</Label>
                      <Select value={browserTypeFilter} onValueChange={setBrowserTypeFilter}>
                        <SelectTrigger className="h-9 rounded-lg"><SelectValue /></SelectTrigger>
                        <SelectContent><SelectItem value="all">Tutte le prestazioni</SelectItem><SelectItem value="service">Servizi Standard</SelectItem><SelectItem value="sampling">Campionamenti</SelectItem><SelectItem value="incasso" className="text-green-600 font-bold">Incassi / Rate</SelectItem></SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
                <ScrollArea className="flex-1">
                  <div className="p-6 grid grid-cols-1 gap-3">
                    {availableMovements.map(m => (
                      <Card key={m.uniqueId} className={cn("p-5 rounded-3xl hover:border-primary cursor-pointer transition-all bg-white group flex items-center justify-between border-2 border-transparent shadow-sm", m.type === 'incasso' && "border-l-4 border-l-green-500")} onClick={() => addItemToPlan(m.uniqueId)}>
                        <div>
                          <div className="flex items-center gap-2">
                            {m.type === 'incasso' && <div className="p-1 bg-green-100 text-green-600 rounded"><Banknote className="h-3 w-3" /></div>}
                            <p className="font-black text-xs uppercase text-slate-800 leading-tight">{m.clientName}</p>
                          </div>
                          <p className="text-[10px] font-bold text-muted-foreground uppercase mt-1">{m.serviceName}</p>
                          <div className="flex items-center gap-3 mt-3">
                            <span className="text-[9px] font-black text-primary bg-primary/5 px-2 py-0.5 rounded-full">{safeFormatDate(m.deadline)}</span>
                            <span className="text-[9px] font-black text-slate-400 uppercase flex items-center gap-1"><MapPin className="h-3 w-3" /> {m.city}</span>
                            <span className="text-[10px] font-black text-slate-800 ml-2">€{m.price.toLocaleString('it-IT')}</span>
                          </div>
                        </div>
                        <div className="h-12 w-12 rounded-2xl bg-slate-50 border flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all shadow-sm"><Plus className="h-6 w-6" /></div>
                      </Card>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button onClick={()=>setActivePlanId(null)} className="font-black px-12 h-12 rounded-xl bg-primary text-white shadow-lg">Chiudi Configurazione</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Vista Operativa Piano */}
        <Dialog open={!!viewPlanId} onOpenChange={(open) => !open && setViewPlanId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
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
                      <p className="text-[9px] font-black uppercase opacity-60 tracking-widest">Lavorazioni</p>
                    </div>
                    <div className="text-right">
                      <p className="text-3xl font-black">€{totalValueCompleted.toLocaleString('it-IT')}</p>
                      <p className="text-[9px] font-black uppercase text-green-300 tracking-widest">Valore Completato</p>
                    </div>
                  </div>
                  <Button variant="outline" onClick={handlePrintPlan} className="bg-white/10 hover:bg-white/20 border-white/30 text-white font-black uppercase text-[10px] h-11 px-6 rounded-xl gap-2 transition-all">
                    <Printer className="h-4 w-4" /> Stampa Piano
                  </Button>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-slate-50/50">
              <div className="p-8 space-y-6">
                {viewingPlanItems.map((item, idx) => (
                  <Card key={item.uniqueId} className={cn("rounded-[2.5rem] border-none transition-all shadow-sm overflow-hidden", item.isCompletedInPlan ? "opacity-60 bg-slate-50" : "bg-white", item.type === 'incasso' && "border-l-8 border-l-green-500")}>
                    <div className="p-8 flex flex-col md:flex-row gap-8 items-start">
                      <div className="flex flex-col items-center gap-3 pt-1">
                        <span className="text-[10px] font-black text-slate-300 uppercase">#{(idx + 1).toString().padStart(2, '0')}</span>
                        <Checkbox checked={item.isCompletedInPlan} onCheckedChange={() => toggleItemCompletionInPlan(item.uniqueId)} className="h-12 w-12 rounded-2xl border-2 shadow-sm" />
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
                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">Valore Scadenza</p>
                            <p className="text-2xl font-black text-slate-800">€{item.price.toLocaleString('it-IT')}</p>
                            <p className="text-[10px] font-bold text-primary uppercase mt-1">{safeFormatDate(item.deadline)}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pt-6 border-t border-slate-100">
                          <div className="space-y-1.5"><p className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Ubicazione</p><div className="flex items-start gap-2"><MapPin className="h-4 w-4 text-primary mt-0.5 shrink-0" /><p className="text-sm font-bold text-slate-600 uppercase leading-tight">{item.address}, {item.city} ({item.province})</p></div></div>
                          <div className="space-y-1.5"><p className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Contatti</p><div className="flex flex-col gap-1">{item.phone && <div className="flex items-center gap-2 text-sm font-bold text-slate-600"><Phone className="h-4 w-4 text-primary" /> {item.phone}</div>}{item.email && <div className="flex items-center gap-2 text-sm font-bold text-slate-600"><Mail className="h-4 w-4 text-primary" /> {item.email}</div>}</div></div>
                          <div className="flex items-end justify-end">
                            {item.type === 'service' && (
                              <Button variant="outline" size="sm" className="rounded-xl font-black text-[10px] uppercase h-11 px-6 gap-2 bg-slate-50 hover:bg-slate-100 border-slate-200" onClick={() => openManageModal(item)}>
                                Dettaglio Scadenza <Settings2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0"><Button onClick={()=>setViewPlanId(null)} className="font-black px-12 h-12 rounded-xl border-slate-300">Chiudi Vista</Button></DialogFooter>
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

                      <div className="space-y-2"><Label className="text-[10px] uppercase text-slate-400">Note / Istruzioni</Label><Textarea disabled={!isAdminOrOffice} value={editNotes} onChange={e=>setEditNotes(e.target.value)} placeholder="Annotazioni..." className="min-h-[120px] bg-slate-50 border-none shadow-inner rounded-xl" /></div>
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
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={()=>setIsManageModalOpen(false)}>{isAdminOrOffice ? "Annulla" : "Chiudi"}</Button>
              {isAdminOrOffice && (
                <Button onClick={handleSaveManagement} className="font-black px-12 rounded-2xl h-14 bg-primary text-white shadow-lg shadow-primary/20">Applica Modifiche</Button>
              )}
            </DialogFooter>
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
            <DialogFooter className="p-10 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={() => setIsCreateModalOpen(false)} className="font-black uppercase text-xs rounded-2xl h-12 px-8">Annulla</Button>
              <Button onClick={handleCreatePlan} disabled={!newPlan.title} className="font-black px-12 rounded-2xl h-14 bg-primary text-white shadow-2xl shadow-primary/30 gap-2 transform hover:scale-105 transition-all">Crea Piano Lavoro <ArrowRight className="h-5 w-5" /></Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Hidden Inputs per Wizard (Coerenza con Scadenzario) */}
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
