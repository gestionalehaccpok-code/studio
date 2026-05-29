"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHeader, TableRow, TableHead } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Search, 
  Eye, 
  Calendar, 
  Building2, 
  ClipboardCheck, 
  Check, 
  PenTool, 
  ChevronRight, 
  ChevronLeft, 
  ChevronsLeft,
  ChevronsRight,
  FlaskConical, 
  Droplets, 
  Pizza, 
  Trash2, 
  MapPin, 
  Beaker, 
  Loader2, 
  FileDown, 
  MessageSquare, 
  Wand2, 
  Clock, 
  Thermometer, 
  ListChecks, 
  Info, 
  FileText, 
  ExternalLink, 
  Filter, 
  X, 
  User, 
  AlertTriangle, 
  Smartphone, 
  Send, 
  CheckCircle2, 
  Mail,
  CheckCircle,
  Phone,
  Printer,
  History,
  Archive,
  RotateCcw,
  Pencil,
  Sparkles,
  Zap
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState, useMemo, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useInspections } from "@/lib/contexts/InspectionsContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useUser } from "@/firebase";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { format, parse, isWithinInterval, startOfDay, endOfDay, parseISO, startOfMonth, endOfMonth, addMonths, isValid } from "date-fns";
import { InspectionReport, InspectionData, ChecklistItem } from "@/lib/types";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { downloadPdf } from "@/lib/pdf-export";
import { populateInspectionReport } from "@/ai/flows/ai-inspection-report-populator";
import { sendOtpEmail, sendDocumentNotificationEmail } from "@/app/lib/mail-actions";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";

const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { label: "Rispetto delle procedure di autocontrollo e di sanificazione di attrezzature e locali", status: 'conforme', notes: "" },
  { label: "Rispetto delle condizioni igieniche degli operatori compreso il vestiario", status: 'conforme', notes: "" },
  { label: "Ordine e pulizia di spogliatoi e servizi igienici", status: 'conforme', notes: "" },
  { label: "Corretta disposizione e conservazione degli alimenti", status: 'conforme', notes: "" },
  { label: "Verifica della corretta tenuta della documentazione aziendale", status: 'conforme', notes: "" },
  { label: "Verifica azioni di monitoraggio contro agenti infestanti", status: 'conforme', notes: "" },
];

function InspectionsContent() {
  const { jobs: allJobs, updateJob } = useJobs();
  const { clients: allClients, isLoading: isClientsLoading } = useClients();
  const { users, isLoading: isUsersLoading } = useUsers();
  const { user: authUser } = useUser();
  const { reports, isLoading: isReportsLoading, addReport, updateReport, deleteReport } = useInspections();
  const { addNotification } = useNotifications();
  const { inspectionSettings, mailSettings, companySettings } = useServices();
  const { toast } = useToast();
  const searchParams = useSearchParams();
  
  // States
  const [activeListTab, setActiveListTab] = useState<"active" | "archived">("active");
  const [isNewReportOpen, setIsNewReportOpen] = useState(false);
  const [editingReportId, setEditingReportId] = useState<string | null>(null);
  const [viewingReport, setViewingReport] = useState<InspectionReport | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  
  // Advanced Filters State
  const [searchQuery, setSearchQuery] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [inspectorFilter, setInspectorFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Paginazione
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Wizard state
  const [step, setStep] = useState(1);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [selectedContractId, setSelectedContractId] = useState<string | null>(null);
  const [reportDate, setReportDate] = useState("");
  const [clientSearch, setClientSearch] = useState("");
  const [reportNotes, setReportNotes] = useState("");
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [signatureMethod, setSignatureMethod] = useState<'grafica' | 'otp' | 'email_otp'>('grafica');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // AI Proposals States
  const [isAiProposalOpen, setIsAiProposalOpen] = useState(false);
  const [proposedSamplings, setProposedSamplings] = useState<any[]>([]);
  const [selectedSamplingIds, setSelectedSamplingIds] = useState<string[]>([]);

  // OTP States
  const [randomOtp, setRandomOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpTimestamp, setOtpTimestamp] = useState<string | null>(null);
  const [isSendingMail, setIsSendingMail] = useState(false);

  const [inspectionData, setInspectionData] = useState<InspectionData>({
    tamponi: [], 
    prelieviAcqua: [], 
    prelieviAlimenti: [], 
    checklist: [...DEFAULT_CHECKLIST]
  });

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

  useEffect(() => {
    setIsMounted(true);
    setReportDate(format(new Date(), 'yyyy-MM-dd'));
  }, []);

  // Leggi i parametri dall'URL all'apertura
  useEffect(() => {
    if (isMounted) {
      const clientName = searchParams.get('client');
      if (clientName) setClientFilter(clientName);

      const docId = searchParams.get('id');
      if (docId) {
        const found = reports.find(r => r.id === docId);
        if (found) setViewingReport(found);
      }
    }
  }, [isMounted, searchParams, reports]);

  const isAdminOrOffice = useMemo(() => {
    if (!currentUserProfile) return false;
    return currentUserProfile.role === 'superadmin' || currentUserProfile.role === 'ufficio' || currentUserProfile.email === 'vinsystem@chemichal.net';
  }, [currentUserProfile]);

  const accessibleReports = useMemo(() => {
    if (!currentUserProfile || isReportsLoading || isUsersLoading || isClientsLoading) return [];
    
    if (isAdminOrOffice) {
      return activeListTab === 'active' ? reports.filter(r => r.status !== 'archiviata') : reports.filter(r => r.status === 'archiviata');
    }

    const myIds = myIdentityAliases;
    const managedIds = currentUserProfile.managedConsultantIds || [];
    const teamEmails = users.filter(u => managedIds.includes(u.id)).map(u => u.email.toLowerCase());
    const teamAliases = users.filter(u => teamEmails.includes(u.email.toLowerCase()) || managedIds.includes(u.id)).map(u => u.id);
    const fullTeamIds = Array.from(new Set([...myIds, ...teamAliases]));

    const base = reports.filter(r => {
      const client = allClients.find(c => c.id === r.clientId);
      const isMyPortfolio = (client?.assignedUserIds || []).some(id => fullTeamIds.includes(id));
      const isMyInspectorId = fullTeamIds.includes(r.inspectorId);
      return isMyPortfolio || isMyInspectorId;
    });

    return activeListTab === 'active' 
      ? base.filter(r => r.status !== 'archiviata') 
      : base.filter(r => r.status === 'archiviata');
  }, [reports, currentUserProfile, isAdminOrOffice, myIdentityAliases, users, activeListTab, allClients, isReportsLoading, isUsersLoading, isClientsLoading]);

  const accessibleClients = useMemo(() => {
    if (!currentUserProfile || isClientsLoading || isUsersLoading) return [];
    if (isAdminOrOffice) return allClients.filter(c => !c.isArchived);

    const myIds = myIdentityAliases;
    const managedIds = currentUserProfile.managedConsultantIds || [];
    const teamEmails = users.filter(u => managedIds.includes(u.id)).map(u => u.email.toLowerCase());
    const teamAliases = users.filter(u => teamEmails.includes(u.email.toLowerCase()) || managedIds.includes(u.id)).map(u => u.id);
    const fullTeamIds = Array.from(new Set([...myIds, ...teamAliases]));
    
    return allClients.filter(c => !c.isArchived && (c.assignedUserIds || []).some(uid => fullTeamIds.includes(uid)));
  }, [allClients, currentUserProfile, isAdminOrOffice, myIdentityAliases, users, isClientsLoading]);

  const checkScheduledSamplings = (clientId: string) => {
    const now = new Date();
    const startRange = startOfMonth(now);
    const endRange = endOfMonth(addMonths(now, 2));

    const foundItems: any[] = [];
    allJobs.filter(j => j.clientId === clientId && j.status === 'scheduled').forEach(job => {
      job.items?.forEach((item, index) => {
        const isSampling = ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(item.serviceId);
        if (isSampling && item.status === 'pending' && item.plannedDeadline) {
          try {
            const dDate = parseISO(item.plannedDeadline);
            if (isValid(dDate) && isWithinInterval(dDate, { start: startRange, end: endRange })) {
              foundItems.push({
                ...item,
                jobId: job.id,
                itemIndex: index,
                uniqueId: `${job.id}-${index}`
              });
            }
          } catch(e) {}
        }
      });
    });

    if (foundItems.length > 0) {
      setProposedSamplings(foundItems);
      setSelectedSamplingIds(foundItems.map(i => i.uniqueId));
      setIsAiProposalOpen(true);
    }
  };

  const handleAddProposedSamplings = () => {
    const selected = proposedSamplings.filter(i => selectedSamplingIds.includes(i.uniqueId));
    const nextData = { ...inspectionData };
    
    selected.forEach(p => {
      const aId = p.analysisId || "";
      let aName = p.analysisName || p.name;
      
      if (p.serviceId === 'TAMPONI') {
        const found = inspectionSettings.tamponi.find(opt => opt.id === aId);
        if (found) aName = found.name;
        if (!nextData.tamponi.some(t => t.id === p.id)) {
           nextData.tamponi.push({ id: p.id || `T-${Date.now()}-${Math.random()}`, analysisId: aId, analysisName: aName, time: format(new Date(), 'HH:mm'), description: "", pointDescription: p.suggestedPoint || "" });
        }
      } else if (p.serviceId === 'ACQUA') {
        const found = inspectionSettings.acqua.find(opt => opt.id === aId);
        if (found) aName = found.name;
        if (!nextData.prelieviAcqua.some(w => w.id === p.id)) {
          nextData.prelieviAcqua.push({ id: p.id || `W-${Date.now()}-${Math.random()}`, analysisId: aId, analysisName: aName, time: format(new Date(), 'HH:mm'), temperature: "", description: "", pointDescription: p.suggestedPoint || "" });
        }
      } else if (p.serviceId === 'ALIMENTI') {
        const found = inspectionSettings.alimenti.find(opt => opt.id === aId);
        if (found) aName = found.name;
        if (!nextData.prelieviAlimenti.some(a => a.id === p.id)) {
          nextData.prelieviAlimenti.push({ id: p.id || `A-${Date.now()}-${Math.random()}`, analysisId: aId, analysisName: aName, time: format(new Date(), 'HH:mm'), description: "", pointDescription: p.suggestedPoint || "" });
        }
      }
    });
    
    setInspectionData(nextData);
    setIsAiProposalOpen(false);
    toast({ title: "Campionamenti Inseriti", description: `${selected.length} scadenze aggiunte al verbale.` });
  };

  const formatDisplayDate = (dateStr?: string) => {
    if (!dateStr) return '—';
    try {
      if (dateStr.includes('-')) {
        const parts = dateStr.split('-');
        if (parts[0].length === 4) return format(parseISO(dateStr), 'dd-MM-yyyy');
        return dateStr;
      }
      return dateStr;
    } catch (e) { return dateStr; }
  };

  const filteredReportsList = useMemo(() => {
    return accessibleReports.filter(r => {
      const client = allClients.find(c => c.id === r.clientId);
      const matchesClient = !clientFilter || client?.name.toLowerCase().includes(clientFilter.toLowerCase());
      const matchesInspector = inspectorFilter === "all" || r.inspectorId === inspectorFilter;
      
      let matchesDate = true;
      if (dateFrom || dateTo) {
        try {
          const reportDateParsed = parse(r.date, 'dd-MM-yyyy', new Date());
          const start = dateFrom ? startOfDay(parseISO(dateFrom)) : new Date(0);
          const end = dateTo ? endOfDay(parseISO(dateTo)) : new Date(8640000000000000);
          matchesDate = isWithinInterval(reportDateParsed, { start, end });
        } catch (e) { matchesDate = true; }
      }

      const matchesSearch = !searchQuery || r.id.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesClient && matchesInspector && matchesDate && matchesSearch;
    }).sort((a, b) => {
      try {
        const da = parse(a.date, 'dd-MM-yyyy', new Date()).getTime();
        const db = parse(b.date, 'dd-MM-yyyy', new Date()).getTime();
        return db - da;
      } catch (e) {
        return b.id.localeCompare(a.id);
      }
    });
  }, [accessibleReports, clientFilter, inspectorFilter, dateFrom, dateTo, searchQuery, allClients]);

  const paginatedReports = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredReportsList.slice(startIndex, startIndex + pageSize);
  }, [filteredReportsList, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredReportsList.length / pageSize);

  const handleEditReport = (report: InspectionReport) => {
    setEditingReportId(report.id);
    setSelectedClientId(report.clientId);
    setSelectedContractId(report.contractId);
    setReportNotes(report.content || "");
    setReportDate(report.date.includes('-') && report.date.split('-')[0].length === 2 
      ? format(parse(report.date, 'dd-MM-yyyy', new Date()), 'yyyy-MM-dd') 
      : report.date);
    setInspectionData(report.inspectionData || { tamponi: [], prelieviAcqua: [], prelieviAlimenti: [], checklist: [...DEFAULT_CHECKLIST] });
    setSignatureMethod(report.signature?.method || 'grafica');
    setIsNewReportOpen(true);
    setStep(1);
  };

  const handleSaveReport = () => {
    if (!selectedClientId || !currentUserProfile) return;
    const client = allClients.find(c => c.id === selectedClientId);

    let finalSignature: any = null;
    if (signatureMethod === 'grafica') {
      finalSignature = hasSignature ? { method: 'grafica', data: canvasRef.current?.toDataURL() } : null;
    } else if (signatureMethod === 'otp' || signatureMethod === 'email_otp') {
      finalSignature = { 
        method: signatureMethod, 
        otpDetails: { 
          code: randomOtp, 
          timestamp: otpTimestamp || new Date().toISOString(),
          phone: signatureMethod === 'otp' ? client?.phone : undefined,
          email: signatureMethod === 'email_otp' ? client?.email : undefined
        } 
      };
    }

    const reportId = editingReportId || `VRB-${format(new Date(), 'yyyyMMdd-HHmmss')}`;
    const formattedDate = format(parseISO(reportDate), 'dd-MM-yyyy');

    const reportPayload: any = {
      id: reportId,
      clientId: selectedClientId,
      contractId: selectedContractId || "GENERIC",
      date: formattedDate,
      inspectorId: editingReportId ? (reports.find(r => r.id === editingReportId)?.inspectorId || currentUserProfile.id) : currentUserProfile.id,
      content: reportNotes,
      status: 'finalized',
      inspectionData: inspectionData,
    };

    if (finalSignature) reportPayload.signature = finalSignature;
    else if (editingReportId) {
      const existing = reports.find(r => r.id === editingReportId);
      if (existing?.signature) reportPayload.signature = existing.signature;
    }

    const cleanReport = JSON.parse(JSON.stringify(reportPayload));

    if (editingReportId) {
      updateReport(editingReportId, cleanReport);
      toast({ title: "Verbale Aggiornato" });
    } else {
      addReport(cleanReport as InspectionReport);
      addNotification({
        title: "Nuovo Verbale Ispezione",
        message: `Finalizzato nuovo verbale d'ispezione ${reportId} per il cliente ${client?.name || 'N/D'}.`,
        type: 'system',
        metadata: {
          contractId: reportId,
          clientId: selectedClientId,
          clientName: client?.name,
          authorId: currentUserProfile.id,
          authorName: currentUserProfile.name
        }
      });

      // Update original scheduled items status to in_progress
      if (selectedSamplingIds.length > 0) {
        const updatesByJob: Record<string, number[]> = {};
        proposedSamplings.filter(p => selectedSamplingIds.includes(p.uniqueId)).forEach(p => {
          if (!updatesByJob[p.jobId]) updatesByJob[p.jobId] = [];
          updatesByJob[p.jobId].push(p.itemIndex);
        });
        Object.entries(updatesByJob).forEach(([jobId, indices]) => {
          const originalJob = allJobs.find(j => j.id === jobId);
          if (originalJob && originalJob.items) {
            const nextItems = [...originalJob.items];
            indices.forEach(idx => {
              if (nextItems[idx]) nextItems[idx] = { ...nextItems[idx], status: 'in_progress' };
            });
            updateJob(jobId, { items: nextItems });
          }
        });
      }

      toast({ title: "Verbale Finalizzato" });
    }

    // Invio Email Notifica Link Documento
    if (mailSettings?.enabled && client?.email) {
      sendDocumentNotificationEmail(
        mailSettings, 
        client.email, 
        reportId, 
        'verbale', 
        client.name || "Cliente", 
        window.location.origin
      ).catch(e => console.error("Errore invio email verbale:", e));
    }

    setIsNewReportOpen(false);
    resetForm();
  };

  const handleAiPopulate = async (notes: string) => {
    if (!notes) {
      toast({ title: "Attenzione", description: "Inserisci qualche appunto nelle note.", variant: "destructive" });
      return;
    }
    setIsSuggesting(true);
    try {
      const result = await populateInspectionReport({ reportDetails: notes });
      setReportNotes(result.populatedReport);
      toast({ title: "Report Ottimizzato" });
    } catch (error) {
      toast({ title: "Errore AI", variant: "destructive" });
    } finally {
      setIsSuggesting(false);
    }
  };

  const handleSendOtp = async (method: 'otp' | 'email_otp') => {
    const client = allClients.find(c => c.id === selectedClientId);
    if (!client) return;

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setRandomOtp(code);
    setOtpSent(true);
    setOtpTimestamp(new Date().toISOString());

    const messageText = `gentile cliente il codice per la validazione della lavorazione verbale ispezione é: ${code} . lo comunichi al proprio consulente per validare l'accettazione.`;

    if (method === 'otp') {
      if (!client.phone) return;
      window.open(`https://wa.me/${client.phone.replace(/\s+/g, '')}?text=${encodeURIComponent(messageText)}`, '_blank');
    } else {
      if (!client.email) return;
      if (mailSettings?.enabled) {
        setIsSendingMail(true);
        try { await sendOtpEmail(mailSettings, client.email, code, 'verbale'); toast({ title: "Email inviata" }); }
        catch (error) { window.location.href = `mailto:${client.email}?subject=Codice Validazione Verbale&body=${encodeURIComponent(messageText)}`; }
        finally { setIsSendingMail(false); }
      } else {
        window.location.href = `mailto:${client.email}?subject=Codice Validazione Verbale&body=${encodeURIComponent(messageText)}`;
      }
    }
  };

  const resetForm = () => {
    setStep(1); 
    setSelectedClientId(null); 
    setEditingReportId(null);
    setReportNotes(""); 
    setReportDate(format(new Date(), 'yyyy-MM-dd'));
    setHasSignature(false); 
    setSignatureMethod("grafica");
    setRandomOtp(""); 
    setEnteredOtp(""); 
    setOtpSent(false);
    setProposedSamplings([]);
    setSelectedSamplingIds([]);
    setInspectionData({ tamponi: [], prelieviAcqua: [], prelieviAlimenti: [], checklist: [...DEFAULT_CHECKLIST] });
  };

  const startDrawing = (e: any) => { 
    setIsDrawing(true); 
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX;
    const clientY = (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY;
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = '#000';
    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
  };
  const stopDrawing = () => { setIsDrawing(false); };
  const draw = (e: any) => {
    if (!isDrawing || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX;
    const clientY = (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY;
    ctx.lineTo(clientX - rect.left, clientY - rect.top); ctx.stroke(); ctx.beginPath(); ctx.moveTo(clientX - rect.left, clientY - rect.top); setHasSignature(true);
  };

  const handlePrintReport = () => {
    const content = document.getElementById('inspection-report-pdf');
    if (!content) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]')).map(style => style.outerHTML).join('');
    printWindow.document.write(`<html><head><title>Stampa Verbale</title>${styles}<style>body { background: white !important; padding: 0 !important; margin: 0 !important; } #inspection-report-pdf { box-shadow: none !important; border: none !important; width: 210mm !important; padding: 15mm !important; box-sizing: border-box !important; } @page { size: A4; margin: 0; }</style></head><body>${content.outerHTML}<script>window.onload=()=>{setTimeout(()=>{window.print();window.close();},500);};</script></body></html>`);
    printWindow.document.close();
  };

  const currentLogo = companySettings.logoUrl || PlaceHolderImages.find(img => img.id === 'chemichal-logo')?.imageUrl;

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div><h1 className="text-3xl font-black tracking-tighter">Verbali Ispezione</h1><p className="text-muted-foreground font-medium">Gestione ed emissione verbali tecnici.</p></div>
          <Button onClick={() => setIsNewReportOpen(true)} className="gap-2 rounded-xl shadow-lg h-11 px-6"><Plus className="h-4 w-4" /> Nuovo Verbale</Button>
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 items-end">
            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">ID Verbale</Label><Input placeholder="VRB-..." className="h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs" value={searchQuery} onChange={e=>setSearchQuery(e.target.value)} /></div>
            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Ragione Sociale</Label><Input placeholder="Filtra Cliente..." className="h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs" value={clientFilter} onChange={e=>setClientFilter(e.target.value)} /></div>
            {isAdminOrOffice && (
              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase">Consulente / Ispettore</Label>
                <Select value={inspectorFilter} onValueChange={setInspectorFilter}>
                  <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none text-xs"><SelectValue placeholder="Tutti" /></SelectTrigger>
                  <SelectContent>{users.map(u => (<SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>))}</SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Dal</Label><Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none text-xs" /></div>
            <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Al</Label><Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none text-xs" /></div>
          </div>
        </Card>

        <Tabs value={activeListTab} onValueChange={(v: any) => setActiveListTab(v)} className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">Verbali Attivi</TabsTrigger>
            <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">Archivio Storico</TabsTrigger>
          </TabsList>

          <Card className="shadow-sm border-none bg-white overflow-hidden">
            <CardContent className="p-0">
              <Table>
                <TableHeader><TableRow className="bg-slate-50/50"><TableHead className="font-bold uppercase text-[10px] pl-6">ID Verbale</TableHead><TableHead className="font-bold uppercase text-[10px]">Data</TableHead><TableHead className="font-bold uppercase text-[10px]">Cliente</TableHead><TableHead className="font-bold uppercase text-[10px]">Ispettore</TableHead><TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead></TableRow></TableHeader>
                <TableBody>
                  {paginatedReports.map(r => (
                    <TableRow key={r.id} className="hover:bg-slate-50/50 group h-16">
                      <TableCell className="font-mono text-xs font-black text-primary uppercase pl-6">{r.id}</TableCell>
                      <TableCell className="text-xs font-bold text-slate-600">{formatDisplayDate(r.date)}</TableCell>
                      <TableCell className="font-bold text-sm text-slate-700 uppercase">{allClients.find(c=>c.id===r.clientId)?.name || 'N/D'}</TableCell>
                      <TableCell className="text-xs font-black text-slate-500 uppercase">{users.find(u=>u.id===r.inspectorId)?.name}</TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingReport(r)}><Eye className="h-4 w-4" /></Button>
                          
                          {isAdminOrOffice && activeListTab === 'active' && (
                            <>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => handleEditReport(r)}><Pencil className="h-4 w-4" /></Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500" title="Archivia Verbale"><Archive className="h-4 w-4" /></Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
                                  <AlertDialogHeader>
                                    <div className="p-4 bg-slate-100 text-slate-600 rounded-2xl w-fit mb-4"><Archive className="h-8 w-8" /></div>
                                    <AlertDialogTitle className="text-2xl font-black">Archivia Verbale</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Spostando il verbale <strong>{r.id}</strong> nell'archivio storico, non sarà più visibile nella lista principale. Potrai consultarlo nella sezione Archivio.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-[2.5rem] border-t flex gap-2">
                                    <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => { updateReport(r.id, { status: 'archiviata' }); toast({ title: "Verbale Archiviato" }); }} className="bg-primary hover:bg-primary/90 rounded-xl font-black px-8">Archivia</AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </>
                          )}

                          {isAdminOrOffice && activeListTab === 'archived' && (
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600" onClick={() => { updateReport(r.id, { status: 'finalized' }); toast({ title: "Verbale Ripristinato" }); }} title="Ripristina Verbale">
                              <RotateCcw className="h-4 w-4" />
                            </Button>
                          )}
                          
                          {isAdminOrOffice && (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4" /></Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
                                <AlertDialogHeader>
                                  <div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div>
                                  <AlertDialogTitle className="text-2xl font-black">Elimina Verbale</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Azione irreversibile. Sei sicuro di voler eliminare il verbale <strong>{r.id}</strong>?
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-[2.5rem] border-t flex gap-2">
                                  <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => deleteReport(r.id)} className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8">Elimina</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredReportsList.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="h-48 text-center text-muted-foreground italic">Nessun verbale trovato.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
              
              <div className="p-6 border-t bg-slate-50/30 flex items-center justify-between">
                <div className="text-xs font-bold text-slate-500">Mostrati {paginatedReports.length} di {filteredReportsList.length} verbali</div>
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

        {/* Modal Wizard Verbale Ispezione */}
        <Dialog open={isNewReportOpen} onOpenChange={(open) => { setIsNewReportOpen(open); if(!open) resetForm(); }}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary text-white rounded-2xl shadow-lg">
                    <ClipboardCheck className="h-8 w-8" />
                  </div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">{editingReportId ? 'Modifica Verbale Ispezione' : 'Emissione Verbale Ispezione'}</DialogTitle>
                    <p className="text-xs text-primary font-bold uppercase">Step {step} di 5</p>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  {[1,2,3,4,5].map(s => (
                    <div key={s} className={cn("h-2 w-10 rounded-full transition-all duration-500", s <= step ? "bg-primary" : "bg-slate-200")} />
                  ))}
                </div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-hidden bg-slate-50/30">
              {step === 1 && (
                <ScrollArea className="h-full p-10">
                  <div className="max-w-4xl mx-auto space-y-10 pb-12">
                    <Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-8">
                      <div className="space-y-4">
                        <Label className="text-[11px] font-black uppercase text-primary tracking-widest flex items-center gap-2">
                          <Calendar className="h-4 w-4" /> Data del Sopralluogo
                        </Label>
                        <Input type="date" value={reportDate} onChange={e=>setReportDate(e.target.value)} className="h-14 rounded-2xl bg-slate-50 border-none shadow-inner font-black text-primary text-xl px-6" />
                      </div>
                      
                      <Separator className="bg-slate-100" />
                      
                      <div className="space-y-6">
                        <Label className="text-[11px] font-black uppercase text-slate-500 tracking-widest flex items-center gap-2">
                          <Building2 className="h-4 w-4" /> Selezione Committente
                        </Label>
                        <div className="relative">
                          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                          <Input placeholder="Cerca cliente per ragione sociale o P.IVA..." className="h-14 pl-12 rounded-2xl bg-white border-none shadow-lg text-lg font-bold" value={clientSearch} onChange={e => setClientSearch(e.target.value)} disabled={!!editingReportId} />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {accessibleClients.filter(c => !clientSearch || c.name.toLowerCase().includes(clientSearch.toLowerCase()) || c.vatNumber?.includes(clientSearch)).slice(0, 6).map(c => (
                            <div key={c.id} className={cn("p-6 rounded-[2rem] border-2 transition-all flex items-center justify-between bg-white cursor-pointer hover:shadow-md", selectedClientId === c.id ? "border-primary ring-2 ring-primary/10" : "border-transparent shadow-sm")} onClick={() => { if (!editingReportId) { setSelectedClientId(c.id); checkScheduledSamplings(c.id); } }}>
                              <div className="min-w-0 pr-4">
                                <p className="font-black text-sm uppercase text-slate-800 truncate">{c.name}</p>
                                <p className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1.5 mt-1">
                                  <MapPin className="h-3.5 w-3.5" /> {c.address}, {c.city} ({c.province})
                                </p>
                              </div>
                              {selectedClientId === c.id && <CheckCircle2 className="h-6 w-6 text-primary" />}
                            </div>
                          ))}
                        </div>
                      </div>
                    </Card>
                  </div>
                </ScrollArea>
              )}

              {step === 2 && (
                <ScrollArea className="h-full p-10">
                  <div className="space-y-6 pb-12 max-w-4xl mx-auto">
                    <h3 className="text-xl font-black uppercase tracking-tight px-2 flex items-center gap-2 mb-4">
                      <ListChecks className="h-5 w-5 text-primary" /> Checklist di Conformità
                    </h3>
                    {inspectionData.checklist.map((item, idx) => (
                      <Card key={idx} className="rounded-[2rem] border-none shadow-lg bg-white overflow-hidden group hover:ring-2 ring-primary/5 transition-all">
                        <CardContent className="p-8 flex flex-col md:flex-row items-center justify-between gap-8">
                          <div className="flex-1 space-y-3 w-full">
                            <p className="text-base font-black uppercase text-slate-800 leading-tight">{item.label}</p>
                            <Input placeholder="Aggiungi osservazioni o prescrizioni tecniche..." className="h-10 text-[11px] font-medium bg-slate-50 border-none shadow-inner rounded-xl px-4" value={item.notes || ""} onChange={(e) => { const nl = [...inspectionData.checklist]; nl[idx].notes = e.target.value; setInspectionData({...inspectionData, checklist: nl}); }} />
                          </div>
                          <RadioGroup value={item.status} onValueChange={(v: any) => { const nl = [...inspectionData.checklist]; nl[idx].status = v; setInspectionData({...inspectionData, checklist: nl}); }} className="flex gap-3 shrink-0">
                            <div className={cn("px-6 py-3 rounded-2xl cursor-pointer border-2 transition-all text-center min-w-[120px]", item.status === 'conforme' ? "bg-green-600 border-green-600 text-white shadow-lg" : "bg-white border-slate-100 text-slate-400")} onClick={() => { const nl = [...inspectionData.checklist]; nl[idx].status = 'conforme'; setInspectionData({...inspectionData, checklist: nl}); }}>
                              <Label className="text-[10px] font-black uppercase cursor-pointer tracking-widest">Conforme</Label>
                            </div>
                            <div className={cn("px-6 py-3 rounded-2xl cursor-pointer border-2 transition-all text-center min-w-[120px]", item.status === 'non_conforme' ? "bg-red-600 border-red-600 text-white shadow-lg" : "bg-white border-slate-100 text-slate-400")} onClick={() => { const nl = [...inspectionData.checklist]; nl[idx].status = 'non_conforme'; setInspectionData({...inspectionData, checklist: nl}); }}>
                              <Label className="text-[10px] font-black uppercase cursor-pointer tracking-widest">Non Conf.</Label>
                            </div>
                          </RadioGroup>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </ScrollArea>
              )}

              {step === 3 && (
                <ScrollArea className="h-full p-10">
                  <div className="max-w-5xl mx-auto space-y-12 pb-20">
                    <div className="space-y-6">
                      <div className="flex items-center justify-between border-b pb-3">
                        <h4 className="text-sm font-black uppercase text-primary tracking-widest flex items-center gap-2">
                          <FlaskConical className="h-5 w-5" /> Tamponi Ambientali ({inspectionData.tamponi.length})
                        </h4>
                        <Button variant="outline" size="sm" className="rounded-xl h-10 px-6 font-black uppercase text-[10px] gap-2 border-primary text-primary" onClick={() => setInspectionData({ ...inspectionData, tamponi: [...inspectionData.tamponi, { id: `T-${Date.now()}`, analysisId: "", analysisName: "", time: format(new Date(), 'HH:mm'), description: "", pointDescription: "" }] })}>
                          <Plus className="h-4 w-4" /> Aggiungi Tampone
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {inspectionData.tamponi.map((t, i) => (
                          <Card key={t.id} className="p-8 rounded-[2rem] bg-white shadow-xl border-none relative group animate-in zoom-in-95">
                            <Button variant="ghost" size="icon" className="absolute top-4 right-4 h-10 w-10 text-destructive bg-red-50 hover:bg-red-100 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setInspectionData({ ...inspectionData, tamponi: inspectionData.tamponi.filter(item => item.id !== t.id) })}>
                              <Trash2 className="h-5 w-5" />
                            </Button>
                            <div className="space-y-6">
                              <div className="space-y-2">
                                <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Tipologia Analisi</Label>
                                <Select value={t.analysisId} onValueChange={(v) => { const name = inspectionSettings.tamponi.find(x => x.id === v)?.name || ""; const nl = [...inspectionData.tamponi]; nl[i] = { ...nl[i], analysisId: v, analysisName: name }; setInspectionData({ ...inspectionData, tamponi: nl }); }}>
                                  <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold text-xs"><SelectValue placeholder="Seleziona analisi..." /></SelectTrigger>
                                  <SelectContent>{inspectionSettings.tamponi.map(a => <SelectItem key={a.id} value={a.id} className="font-bold text-xs">{a.name}</SelectItem>)}</SelectContent>
                                </Select>
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Punto di Prelievo</Label>
                                  <Input placeholder="es. Bancone..." value={t.pointDescription || ""} onChange={(e) => { const nl = [...inspectionData.tamponi]; nl[i].pointDescription = e.target.value; setInspectionData({ ...inspectionData, tamponi: nl }); }} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-medium text-xs" />
                                </div>
                                <div className="space-y-2">
                                  <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Ora</Label>
                                  <Input type="time" value={t.time || ""} onChange={(e) => { const nl = [...inspectionData.tamponi]; nl[i].time = e.target.value; setInspectionData({ ...inspectionData, tamponi: nl }); }} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold text-xs" />
                                </div>
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="flex items-center justify-between border-b pb-3">
                        <h4 className="text-sm font-black uppercase text-blue-600 tracking-widest flex items-center gap-2">
                          <Droplets className="h-5 w-5" /> Prelievi Acqua ({inspectionData.prelieviAcqua.length})
                        </h4>
                        <Button variant="outline" size="sm" className="rounded-xl h-10 px-6 font-black uppercase text-[10px] gap-2 border-blue-200 text-blue-600" onClick={() => setInspectionData({ ...inspectionData, prelieviAcqua: [...inspectionData.prelieviAcqua, { id: `W-${Date.now()}`, analysisId: "", analysisName: "", time: format(new Date(), 'HH:mm'), temperature: "", description: "", pointDescription: "" }] })}>
                          <Plus className="h-4 w-4" /> Aggiungi Acqua
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {inspectionData.prelieviAcqua.map((w, i) => (
                          <Card key={w.id} className="p-8 rounded-[2rem] bg-white shadow-xl border-none relative group animate-in zoom-in-95">
                            <Button variant="ghost" size="icon" className="absolute top-4 right-4 h-10 w-10 text-destructive bg-red-50 hover:bg-red-100 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setInspectionData({ ...inspectionData, prelieviAcqua: inspectionData.prelieviAcqua.filter(item => item.id !== w.id) })}>
                              <Trash2 className="h-5 w-5" />
                            </Button>
                            <div className="space-y-6">
                              <div className="space-y-2">
                                <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Tipologia Analisi</Label>
                                <Select value={w.analysisId} onValueChange={(v) => { const name = inspectionSettings.acqua.find(x => x.id === v)?.name || ""; const nl = [...inspectionData.prelieviAcqua]; nl[i] = { ...nl[i], analysisId: v, analysisName: name }; setInspectionData({ ...inspectionData, prelieviAcqua: nl }); }}>
                                  <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold text-xs"><SelectValue placeholder="Seleziona analisi..." /></SelectTrigger>
                                  <SelectContent>{inspectionSettings.acqua.map(a => <SelectItem key={a.id} value={a.id} className="font-bold text-xs">{a.name}</SelectItem>)}</SelectContent>
                                </Select>
                              </div>
                              <div className="grid grid-cols-3 gap-4">
                                <div className="col-span-1 space-y-2">
                                  <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Punto</Label>
                                  <Input placeholder="es. Cucina..." value={w.pointDescription || ""} onChange={(e) => { const nl = [...inspectionData.prelieviAcqua]; nl[i].pointDescription = e.target.value; setInspectionData({ ...inspectionData, prelieviAcqua: nl }); }} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-medium text-xs" />
                                </div>
                                <div className="space-y-2">
                                  <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Temp. (&deg;C)</Label>
                                  <Input type="number" step="0.1" placeholder="0.0" value={w.temperature || ""} onChange={(e) => { const nl = [...inspectionData.prelieviAcqua]; nl[i].temperature = e.target.value; setInspectionData({ ...inspectionData, prelieviAcqua: nl }); }} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-black text-blue-600 text-xs" />
                                </div>
                                <div className="space-y-2">
                                  <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Ora</Label>
                                  <Input type="time" value={w.time || ""} onChange={(e) => { const nl = [...inspectionData.prelieviAcqua]; nl[i].time = e.target.value; setInspectionData({ ...inspectionData, prelieviAcqua: nl }); }} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold text-xs" />
                                </div>
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="flex items-center justify-between border-b pb-3">
                        <h4 className="text-sm font-black uppercase text-orange-600 tracking-widest flex items-center gap-2">
                          <Pizza className="h-5 w-5" /> Prelievi Alimenti ({inspectionData.prelieviAlimenti.length})
                        </h4>
                        <Button variant="outline" size="sm" className="rounded-xl h-10 px-6 font-black uppercase text-[10px] gap-2 border-orange-200 text-orange-600" onClick={() => setInspectionData({ ...inspectionData, prelieviAlimenti: [...inspectionData.prelieviAlimenti, { id: `A-${Date.now()}`, analysisId: "", analysisName: "", time: format(new Date(), 'HH:mm'), description: "", pointDescription: "" }] })}>
                          <Plus className="h-4 w-4" /> Aggiungi Alimento
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {inspectionData.prelieviAlimenti.map((a, i) => (
                          <Card key={a.id} className="p-8 rounded-[2rem] bg-white shadow-xl border-none relative group animate-in zoom-in-95">
                            <Button variant="ghost" size="icon" className="absolute top-4 right-4 h-10 w-10 text-destructive bg-red-50 hover:bg-red-100 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setInspectionData({ ...inspectionData, prelieviAlimenti: inspectionData.prelieviAlimenti.filter(item => item.id !== a.id) })}>
                              <Trash2 className="h-5 w-5" />
                            </Button>
                            <div className="space-y-6">
                              <div className="space-y-2">
                                <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Tipologia Analisi</Label>
                                <Select value={a.analysisId} onValueChange={(v) => { const name = inspectionSettings.alimenti.find(x => x.id === v)?.name || ""; const nl = [...inspectionData.prelieviAlimenti]; nl[i] = { ...nl[i], analysisId: v, analysisName: name }; setInspectionData({ ...inspectionData, prelieviAlimenti: nl }); }}>
                                  <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold text-xs"><SelectValue placeholder="Seleziona analisi..." /></SelectTrigger>
                                  <SelectContent>{inspectionSettings.alimenti.map(al => <SelectItem key={al.id} value={al.id} className="font-bold text-xs">{al.name}</SelectItem>)}</SelectContent>
                                </Select>
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Punto di Prelievo</Label>
                                  <Input placeholder="es. Frigo n.1..." value={a.pointDescription || ""} onChange={(e) => { const nl = [...inspectionData.prelieviAlimenti]; nl[i].pointDescription = e.target.value; setInspectionData({ ...inspectionData, prelieviAlimenti: nl }); }} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-medium text-xs" />
                                </div>
                                <div className="space-y-2">
                                  <Label className="text-[10px] uppercase font-black text-slate-400 ml-1">Ora</Label>
                                  <Input type="time" value={a.time || ""} onChange={(e) => { const nl = [...inspectionData.prelieviAlimenti]; nl[i].time = e.target.value; setInspectionData({ ...inspectionData, prelieviAlimenti: nl }); }} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold text-xs" />
                                </div>
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  </div>
                </ScrollArea>
              )}

              {step === 4 && (
                <div className="h-full p-10 flex flex-col gap-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-2xl font-black uppercase tracking-tight text-slate-800">Relazione Tecnica e Note</h3>
                      <p className="text-xs text-muted-foreground font-medium uppercase mt-1">Usa l'IA per trasformare i tuoi appunti in un verbale professionale.</p>
                    </div>
                    <Button variant="outline" className="rounded-2xl font-black uppercase text-[11px] gap-2 h-12 px-6 bg-white shadow-lg hover:bg-primary/5 transition-all" onClick={() => handleAiPopulate(reportNotes)} disabled={isSuggesting}>
                      {isSuggesting ? <Loader2 className="h-4 w-4 animate-spin text-primary" /> : <Wand2 className="h-4 w-4 text-primary" />} 
                      Ottimizza con AI Assistant
                    </Button>
                  </div>
                  <Textarea placeholder="Scrivi qui i tuoi appunti, le prescrizioni tecniche o i chiarimenti forniti al cliente durante il sopralluogo..." className="flex-1 text-lg p-10 border-none bg-white rounded-[3rem] shadow-2xl resize-none font-medium italic leading-relaxed" value={reportNotes} onChange={(e) => setReportNotes(e.target.value)} />
                </div>
              )}

              {step === 5 && (
                <ScrollArea className="h-full p-10 animate-in fade-in duration-500">
                  <div className="max-w-2xl mx-auto space-y-10 text-center pb-12">
                    <div className="inline-flex p-5 bg-primary/10 text-primary rounded-[2rem] mb-4 shadow-inner">
                      <PenTool className="h-14 w-14" />
                    </div>
                    <div>
                      <h3 className="text-3xl font-black tracking-tight text-slate-900">Sottoscrizione Verbale</h3>
                      <p className="text-muted-foreground font-medium mt-2">Scegli la modalità di firma per validare il sopralluogo tecnico.</p>
                    </div>

                    <Card className="p-10 rounded-[3rem] bg-white shadow-2xl space-y-10 border-none">
                      <Tabs value={signatureMethod} onValueChange={(v:any)=>setSignatureMethod(v)}>
                        <TabsList className="bg-slate-100 p-1.5 rounded-2xl w-full h-14">
                          <TabsTrigger value="grafica" className="flex-1 font-black text-xs uppercase rounded-xl">Firma Grafica</TabsTrigger>
                          <TabsTrigger value="otp" className="flex-1 font-black text-xs uppercase rounded-xl">OTP WhatsApp</TabsTrigger>
                          <TabsTrigger value="email_otp" className="flex-1 font-black text-xs uppercase rounded-xl">OTP Email</TabsTrigger>
                        </TabsList>
                      </Tabs>

                      {signatureMethod === 'grafica' ? (
                        <div className="space-y-6 flex flex-col items-center animate-in slide-in-from-bottom-2">
                          <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2.5rem] w-full h-[280px] overflow-hidden shadow-inner relative">
                            <canvas 
                              ref={canvasRef} 
                              width={500} 
                              height={280} 
                              onMouseDown={startDrawing} 
                              onMouseMove={draw} 
                              onMouseUp={stopDrawing}
                              onMouseLeave={stopDrawing}
                              onTouchStart={startDrawing}
                              onTouchMove={draw}
                              onTouchEnd={stopDrawing}
                              className="w-full h-full cursor-crosshair touch-none" 
                            />
                            {!hasSignature && (
                              <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20 flex-col gap-2">
                                <PenTool className="h-10 w-10" />
                                <span className="text-[10px] font-black uppercase tracking-widest">Firma qui</span>
                              </div>
                            )}
                          </div>
                          <Button variant="ghost" onClick={()=>{const ctx=canvasRef.current?.getContext('2d');ctx?.clearRect(0,0,500,280);setHasSignature(false);}} className="text-[10px] font-black uppercase text-destructive tracking-widest hover:bg-red-50">
                            Pulisci Area Firma
                          </Button>
                        </div>
                      ) : (
                        <div className="space-y-8 animate-in slide-in-from-bottom-2">
                          {!otpSent ? (
                            <div className="space-y-6">
                              <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 flex items-start gap-4 text-left">
                                <Info className="h-5 w-5 text-primary mt-0.5" />
                                <p className="text-xs font-medium text-slate-600 leading-relaxed">
                                  Verrà inviato un codice di 6 cifre al {signatureMethod === 'otp' ? 'numero WhatsApp' : 'indirizzo email'} del cliente per confermare l'identità e la presa visione.
                                </p>
                              </div>
                              <Button className="w-full h-16 bg-primary text-white font-black rounded-2xl shadow-xl shadow-primary/20 text-lg uppercase tracking-tight" onClick={() => handleSendOtp(signatureMethod)} disabled={isSendingMail}>
                                {isSendingMail ? <Loader2 className="h-6 w-6 animate-spin mr-3" /> : null}
                                Invia Codice di Validazione
                              </Button>
                            </div>
                          ) : (
                            <div className="space-y-6">
                              <div className="space-y-3">
                                <Label className="text-[10px] uppercase font-black text-slate-400 tracking-widest">Inserisci Codice Ricevuto</Label>
                                <Input placeholder="••••••" className="h-20 text-center text-5xl font-black rounded-[2rem] tracking-[0.5em] shadow-inner bg-slate-50 border-none text-primary" value={enteredOtp} onChange={e=>setEnteredOtp(e.target.value)} maxLength={6} />
                              </div>
                              {enteredOtp === randomOtp && (
                                <div className="text-green-600 font-black text-sm uppercase flex items-center justify-center gap-2 animate-in zoom-in">
                                  <CheckCircle2 className="h-5 w-5" /> Firma Validata Correttamente
                                </div>
                              )}
                              <Button variant="link" size="sm" className="text-[11px] uppercase font-black text-slate-400" onClick={() => setOtpSent(false)}>
                                <RotateCcw className="h-3 w-3 mr-1.5" /> Invia un nuovo codice
                              </Button>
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
              <Button variant="ghost" className="font-bold rounded-[1.5rem] h-12 px-10" onClick={() => step > 1 ? setStep(step - 1) : setIsNewReportOpen(false)}>
                {step === 1 ? "Annulla" : "Indietro"}
              </Button>
              <Button 
                onClick={() => step < 5 ? setStep(step + 1) : handleSaveReport()} 
                disabled={(step === 5 && (signatureMethod === 'grafica' ? !hasSignature : enteredOtp !== randomOtp)) || (step === 1 && !selectedClientId)} 
                className="bg-primary text-white font-black px-14 rounded-[1.5rem] h-14 shadow-xl shadow-primary/20 gap-2 hover:scale-105 transition-all text-lg"
              >
                {step < 5 ? "Prosegui" : (editingReportId ? "Aggiorna Verbale" : "Finalizza Verbale")} <ChevronRight className="h-6 w-6" />
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal AI Proposal Scheduled Samplings */}
        <Dialog open={isAiProposalOpen} onOpenChange={setIsAiProposalOpen}>
          <DialogContent className="sm:max-w-[700px] max-h-[90vh] flex flex-col rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-primary/5 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg animate-pulse">
                  <Sparkles className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black uppercase tracking-tight">AI Assistant: Campionamenti Rilevati</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-primary mt-1 tracking-widest">Pianificazione Periodo: {format(new Date(), 'MMMM')} — {format(addMonths(new Date(), 2), 'MMMM')}</p>
                </div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white flex-1 overflow-hidden flex flex-col">
              <Alert className="bg-blue-50 border-blue-100 rounded-2xl shrink-0">
                <Info className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-xs font-medium text-blue-800">
                  L'AI ha rilevato <strong>{proposedSamplings.length} campionamenti tecnici in attesa</strong> nello scadenzario per questo cliente. Desideri inserirli nel verbale d'ispezione corrente?
                </AlertDescription>
              </Alert>
              <ScrollArea className="flex-1 pr-4">
                <div className="grid gap-3 pb-2">
                  {proposedSamplings.map((item) => (
                    <div key={item.uniqueId} className={cn("flex items-center gap-4 p-4 rounded-2xl border transition-all cursor-pointer group", selectedSamplingIds.includes(item.uniqueId) ? "border-primary bg-primary/5" : "border-slate-100")} onClick={() => setSelectedSamplingIds(prev => prev.includes(item.uniqueId) ? prev.filter(id => id !== item.uniqueId) : [...prev, item.uniqueId])}>
                      <Checkbox checked={selectedSamplingIds.includes(item.uniqueId)} onCheckedChange={() => {}} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-black text-xs uppercase text-slate-800 truncate">{item.name}</p>
                          <Badge variant="outline" className="text-[8px] font-black uppercase border-primary/20 text-primary">{item.serviceId}</Badge>
                        </div>
                        <div className="flex items-center gap-3 mt-1.5">
                          <span className="text-[9px] font-black text-slate-400 uppercase flex items-center gap-1"><Calendar className="h-2.5 w-2.5" /> Scadenza: {format(parseISO(item.plannedDeadline), 'dd/MM/yyyy')}</span>
                          {item.suggestedPoint && <span className="text-[9px] font-black text-blue-600 uppercase flex items-center gap-1"><MapPin className="h-2.5 w-2.5" /> Punto: {item.suggestedPoint}</span>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
              <Button variant="ghost" onClick={() => setIsAiProposalOpen(false)} className="font-bold">Salta</Button>
              <Button onClick={handleAddProposedSamplings} disabled={selectedSamplingIds.length === 0} className="font-black px-10 h-12 rounded-xl bg-primary text-white shadow-lg gap-2">
                <Zap className="h-4 w-4" /> Aggiungi Selezionate ({selectedSamplingIds.length})
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Preview Verbale */}
        <Dialog open={!!viewingReport} onOpenChange={(open) => !open && setViewingReport(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><ClipboardCheck className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">{viewingReport?.id}</DialogTitle>
                  <p className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">Verbale Ispezione Tecnica</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={() => viewingReport && downloadPdf('inspection-report-pdf', `Verbale_${viewingReport.id}.pdf`)} disabled={isExporting}>
                  {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Esporta PDF
                </Button>
                <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={handlePrintReport}>
                  <Printer className="h-4 w-4" /> Stampa
                </Button>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-slate-100/50">
              <div className="p-10 flex flex-col items-center pb-20">
                <div id="inspection-report-pdf" className="w-full max-w-[210mm] bg-white shadow-2xl p-[15mm] min-h-[297mm] border border-slate-200 relative rounded-lg text-slate-800 box-border font-serif mx-auto">
                  <div className="absolute top-0 left-0 w-full h-2 bg-primary rounded-t-lg" />
                  <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
                    <div className="space-y-2">
                      {currentLogo && <img src={currentLogo} alt="Logo" width="140" className="mb-4 object-contain" />}
                      <h2 className="text-2xl font-black text-primary uppercase leading-tight">{companySettings.name}</h2>
                      <p className="text-[10px] font-bold leading-relaxed text-slate-500 max-w-[250px]">
                        {companySettings.legalAddress} {companySettings.zip} {companySettings.city} ({companySettings.province})<br />
                        P.IVA {companySettings.vatNumber} - Numero Verde {companySettings.phone}
                      </p>
                    </div>
                    <div className="text-right space-y-1">
                      <h1 className="text-4xl font-black tracking-tighter uppercase text-slate-900 leading-none">Verbale Ispezione</h1>
                      <p className="text-sm font-black text-primary mt-4">Protocollo: {viewingReport?.id}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Data Sopralluogo: {viewingReport?.date}</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-12 mb-12">
                    <div className="space-y-3">
                      <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Azienda Ispezionata</h3>
                      <div>
                        <p className="text-lg font-black text-slate-800 uppercase leading-tight">{allClients.find(c=>c.id===viewingReport?.clientId)?.name}</p>
                        <p className="text-xs text-slate-500 font-medium uppercase mt-1">{allClients.find(c=>c.id===viewingReport?.clientId)?.address}, {allClients.find(c=>c.id===viewingReport?.clientId)?.city} ({allClients.find(c=>c.id===viewingReport?.clientId)?.province})</p>
                      </div>
                    </div>
                    <div className="space-y-3 text-right">
                      <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Incaricato Tecnico</h3>
                      <p className="text-sm font-black text-slate-800 uppercase">{users.find(u => u.id === viewingReport?.inspectorId)?.name}</p>
                      <p className="text-[10px] font-medium text-slate-400 uppercase">{companySettings.name}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-8 mb-12">
                    <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Esiti della Verifica Ispettiva</h3>
                    <div className="grid gap-3">
                      {viewingReport?.inspectionData?.checklist.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100" style={{pageBreakInside: 'avoid'}}>
                          <div className="flex-1 pr-4">
                            <span className="text-xs font-bold text-slate-700 uppercase leading-tight">{item.label}</span>
                            {item.notes && <p className="text-[10px] text-slate-400 mt-1 italic">"{item.notes}"</p>}
                          </div>
                          <Badge variant={item.status === 'conforme' ? 'default' : 'destructive'} className="uppercase text-[8px] font-black h-5 px-2">
                            {item.status === 'conforme' ? 'CONFORME' : 'NON CONFORME'}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>

                  {viewingReport?.inspectionData && (
                    <div className="space-y-8 mb-12">
                      <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Campionamenti Effettuati</h3>
                      <div className="grid gap-8">
                        {viewingReport.inspectionData.tamponi?.length > 0 && (
                          <div className="space-y-3" style={{pageBreakInside: 'avoid'}}>
                            <p className="text-[9px] font-black uppercase text-slate-400 flex items-center gap-2">
                              <FlaskConical className="h-3.5 w-3.5" /> Tamponi Ambientali
                            </p>
                            <Table className="border rounded-xl">
                              <TableHeader className="bg-slate-50">
                                <TableRow>
                                  <TableHead className="text-[9px] font-black uppercase py-3">Protocollo Analisi</TableHead>
                                  <TableHead className="text-[9px] font-black uppercase">Punto di Prelievo</TableHead>
                                  <TableHead className="text-[9px] font-black uppercase text-right pr-6">Ora</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {viewingReport.inspectionData.tamponi.map((t, i) => (
                                  <TableRow key={i} className="border-b border-slate-50">
                                    <TableCell className="text-[10px] font-bold text-primary uppercase py-3">{t.analysisName}</TableCell>
                                    <TableCell className="text-[10px] font-medium uppercase text-slate-600">{t.pointDescription}</TableCell>
                                    <TableCell className="text-[10px] font-black text-right pr-6">{t.time}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        )}

                        {viewingReport.inspectionData.prelieviAcqua?.length > 0 && (
                          <div className="space-y-3" style={{pageBreakInside: 'avoid'}}>
                            <p className="text-[9px] font-black uppercase text-blue-500 flex items-center gap-2">
                              <Droplets className="h-3.5 w-3.5" /> Prelievi Acqua
                            </p>
                            <Table className="border rounded-xl">
                              <TableHeader className="bg-blue-50/50">
                                <TableRow>
                                  <TableHead className="text-[9px] font-black uppercase py-3">Protocollo Analisi</TableHead>
                                  <TableHead className="text-[9px] font-black uppercase">Punto di Prelievo</TableHead>
                                  <TableHead className="text-[9px] font-black uppercase text-center">Temp.</TableHead>
                                  <TableHead className="text-[9px] font-black uppercase text-right pr-6">Ora</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {viewingReport.inspectionData.prelieviAcqua.map((w, i) => (
                                  <TableRow key={i} className="border-b border-slate-50">
                                    <TableCell className="text-[10px] font-bold text-blue-700 uppercase py-3">{w.analysisName}</TableCell>
                                    <TableCell className="text-[10px] font-medium uppercase text-slate-600">{w.pointDescription}</TableCell>
                                    <TableCell className="text-[10px] font-black text-center text-blue-600">{w.temperature}&deg;C</TableCell>
                                    <TableCell className="text-[10px] font-black text-right pr-6">{w.time}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="space-y-4 mb-12" style={{pageBreakInside: 'avoid'}}>
                    <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Relazione Tecnica e Prescrizioni</h3>
                    <div className="text-xs font-medium leading-relaxed text-slate-600 whitespace-pre-wrap p-8 bg-slate-50 rounded-2xl border border-slate-100 italic">
                      {viewingReport?.content || "Nessuna nota tecnica inserita nel verbale."}
                    </div>
                  </div>
                  
                  <div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200" style={{pageBreakInside: 'avoid'}}>
                    <div className="flex-1 text-center">
                      <p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest">Firma del Committente</p>
                      {viewingReport?.signature?.data && <img src={viewingReport.signature.data} alt="Firma" className="h-20 mx-auto object-contain" />}
                      {viewingReport?.signature?.method === 'otp' && <p className="text-[9px] font-black text-green-600 uppercase">Validato tramite OTP WhatsApp</p>}
                      {viewingReport?.signature?.method === 'email_otp' && <p className="text-[9px] font-black text-green-600 uppercase">Validato tramite OTP Email</p>}
                    </div>
                    <div className="flex-1 text-right">
                      <p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest">L'Incaricato Tecnico {companySettings.name}</p>
                      <p className="text-sm font-black text-slate-800 uppercase">{users.find(u => u.id === viewingReport?.inspectorId)?.name}</p>
                    </div>
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0 flex justify-end">
              <Button variant="outline" className="font-black rounded-2xl px-12 h-12 uppercase text-[10px] tracking-widest shadow-sm bg-white" onClick={() => setViewingReport(null)}>Chiudi Anteprima</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}

export default function InspectionsPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-screen"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
      <InspectionsContent />
    </Suspense>
  );
}
