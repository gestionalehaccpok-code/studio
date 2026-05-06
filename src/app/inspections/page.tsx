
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
  Pencil
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState, useMemo, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useInspections } from "@/lib/contexts/InspectionsContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useUser } from "@/firebase";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { format, parse, isWithinInterval, startOfDay, endOfDay, parseISO } from "date-fns";
import { InspectionReport, InspectionData, ChecklistItem } from "@/lib/types";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { downloadPdf } from "@/lib/pdf-export";
import { populateInspectionReport } from "@/ai/flows/ai-inspection-report-populator";
import { sendOtpEmail } from "@/app/lib/mail-actions";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { PlaceHolderImages } from "@/lib/placeholder-images";

const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { label: "Rispetto delle procedure di autocontrollo e di sanificazione di attrezzature e locali", status: 'conforme', notes: "" },
  { label: "Rispetto delle condizioni igieniche degli operatori compreso il vestiario", status: 'conforme', notes: "" },
  { label: "Ordine e pulizia di spogliatoi e servizi igienici", status: 'conforme', notes: "" },
  { label: "Corretta disposizione e conservazione degli alimenti", status: 'conforme', notes: "" },
  { label: "Verifica della corretta tenuta della documentazione aziendale", status: 'conforme', notes: "" },
  { label: "Verifica azioni di monitoraggio contro agenti infestanti", status: 'conforme', notes: "" },
];

export default function InspectionsPage() {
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
  const [reportDate, setReportDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [clientSearch, setClientSearch] = useState("");
  const [reportNotes, setReportNotes] = useState("");
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [signatureMethod, setSignatureMethod] = useState<'grafica' | 'otp' | 'email_otp'>('grafica');
  const canvasRef = useRef<HTMLCanvasElement>(null);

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
  }, []);

  // Leggi il parametro client dall'URL all'apertura
  useEffect(() => {
    if (isMounted) {
      const clientName = searchParams.get('client');
      if (clientName) {
        setClientFilter(clientName);
      }
    }
  }, [isMounted, searchParams]);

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
          const reportDate = parse(r.date, 'dd-MM-yyyy', new Date());
          const start = dateFrom ? startOfDay(parseISO(dateFrom)) : new Date(0);
          const end = dateTo ? endOfDay(parseISO(dateTo)) : new Date(8640000000000000);
          matchesDate = isWithinInterval(reportDate, { start, end });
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
      toast({ title: "Verbale Finalizzato" });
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
    setInspectionData({ tamponi: [], prelieviAcqua: [], prelieviAlimenti: [], checklist: [...DEFAULT_CHECKLIST] });
  };

  const startDrawing = (e: any) => { setIsDrawing(true); draw(e); };
  const stopDrawing = () => { setIsDrawing(false); };
  const draw = (e: any) => {
    if (!isDrawing || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX || (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
    const clientY = e.clientY || (e.touches && e.touches[0] ? e.touches[0].clientY : 0);
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = '#000';
    ctx.lineTo(clientX - rect.left, clientY - rect.top); ctx.stroke(); ctx.beginPath(); ctx.moveTo(clientX - rect.left, clientY - rect.top); setHasSignature(true);
  };

  const handlePrintReport = () => {
    const content = document.getElementById('inspection-report-pdf');
    if (!content) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]')).map(style => style.outerHTML).join('');
    printWindow.document.write(`<html><head><title>Stampa Verbale</title>${styles}<style>body { background: white !important; padding: 0 !important; margin: 0 !important; } #inspection-report-pdf { box-shadow: none !important; border: none !important; width: 210mm !important; padding: 10mm !important; box-sizing: border-box !important; } @page { size: A4; margin: 0; }</style></head><body>${content.outerHTML}<script>window.onload=()=>{setTimeout(()=>{window.print();window.close();},500);};</script></body></html>`);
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

        <Dialog open={isNewReportOpen} onOpenChange={(open) => { setIsNewReportOpen(open); if(!open) resetForm(); }}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4"><div className="p-4 bg-primary text-white rounded-2xl shadow-lg"><ClipboardCheck className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">{editingReportId ? 'Modifica Verbale' : 'Nuova Ispezione'}</DialogTitle><p className="text-[10px] font-black uppercase text-primary">Step {step} di 5</p></div></div>
            </DialogHeader>

            <div className="flex-1 overflow-hidden bg-slate-50/30">
              {step === 1 && (
                <ScrollArea className="h-full p-10">
                  <div className="max-w-4xl mx-auto space-y-10 pb-12">
                    <Card className="p-8 rounded-[2rem] bg-white border-none shadow-sm space-y-6">
                      <div className="space-y-4">
                        <Label className="text-[11px] font-black uppercase text-primary tracking-widest">Data del Sopralluogo</Label>
                        <Input type="date" value={reportDate} onChange={e=>setReportDate(e.target.value)} className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-black text-primary text-lg" />
                      </div>
                      <Separator />
                      <div className="space-y-4">
                        <Label className="text-[11px] font-black uppercase text-slate-500">Seleziona Cliente</Label>
                        <div className="relative">
                          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                          <Input placeholder="Cerca cliente..." className="h-12 pl-12 rounded-xl bg-white border-none shadow-md font-bold" value={clientSearch} onChange={e => setClientSearch(e.target.value)} disabled={!!editingReportId} />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {accessibleClients.filter(c => !clientSearch || c.name.toLowerCase().includes(clientSearch.toLowerCase())).slice(0, 6).map(c => (
                            <div key={c.id} className={cn("p-5 rounded-2xl border-2 transition-all flex items-center justify-between bg-white cursor-pointer", selectedClientId === c.id ? "border-primary ring-2 ring-primary/10" : "border-transparent shadow-sm")} onClick={() => !editingReportId && setSelectedClientId(c.id)}>
                              <div><p className="font-black text-xs uppercase text-slate-800">{c.name}</p><p className="text-[9px] font-bold text-muted-foreground uppercase">{c.address}, {c.city} ({c.province})</p></div>
                              {selectedClientId === c.id && <Check className="h-5 w-5 text-primary" />}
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
                  <div className="space-y-6 pb-12 max-w-5xl mx-auto">
                    {inspectionData.checklist.map((item, idx) => (
                      <Card key={idx} className="rounded-3xl border-none shadow-lg bg-white overflow-hidden group hover:ring-2 ring-primary/5 transition-all">
                        <CardContent className="p-6 flex items-center justify-between gap-6">
                          <div className="flex-1"><p className="text-sm font-black uppercase text-slate-700">{item.label}</p><Input placeholder="Osservazioni..." className="h-8 text-[10px] mt-2 bg-slate-50 border-none shadow-inner" value={item.notes || ""} onChange={(e) => { const nl = [...inspectionData.checklist]; nl[idx].notes = e.target.value; setInspectionData({...inspectionData, checklist: nl}); }} /></div>
                          <RadioGroup value={item.status} onValueChange={(v: any) => { const nl = [...inspectionData.checklist]; nl[idx].status = v; setInspectionData({...inspectionData, checklist: nl}); }} className="flex gap-2">
                            <div className={cn("px-4 py-2 rounded-xl cursor-pointer border-2 transition-all", item.status === 'conforme' ? "bg-green-600 border-green-600 text-white shadow-lg" : "bg-white border-slate-100 text-slate-400")} onClick={() => { const nl = [...inspectionData.checklist]; nl[idx].status = 'conforme'; setInspectionData({...inspectionData, checklist: nl}); }}><Label className="text-[9px] font-black uppercase cursor-pointer">Conforme</Label></div>
                            <div className={cn("px-4 py-2 rounded-xl cursor-pointer border-2 transition-all", item.status === 'non_conforme' ? "bg-red-600 border-red-600 text-white shadow-lg" : "bg-white border-slate-100 text-slate-400")} onClick={() => { const nl = [...inspectionData.checklist]; nl[idx].status = 'non_conforme'; setInspectionData({...inspectionData, checklist: nl}); }}><Label className="text-[9px] font-black uppercase cursor-pointer">Non Conforme</Label></div>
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
                      <div className="flex items-center justify-between"><h4 className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><FlaskConical className="h-4 w-4" /> Tamponi Ambientali</h4><Button variant="outline" size="sm" className="rounded-xl h-9 font-bold" onClick={() => setInspectionData({ ...inspectionData, tamponi: [...inspectionData.tamponi, { id: `T-${Date.now()}`, analysisId: "", analysisName: "", time: format(new Date(), 'HH:mm'), description: "", pointDescription: "" }] })}><Plus className="h-3 w-3 mr-1.5" /> Aggiungi</Button></div>
                      <div className="grid gap-4">{inspectionData.tamponi.map((t, i) => (
                        <Card key={t.id} className="p-6 rounded-3xl bg-white shadow-lg border-none relative group">
                          <Button variant="ghost" size="icon" className="absolute top-2 right-2 h-8 w-8 text-destructive opacity-0 group-hover:opacity-100" onClick={() => setInspectionData({ ...inspectionData, tamponi: inspectionData.tamponi.filter(item => item.id !== t.id) })}><Trash2 className="h-4 w-4" /></Button>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="space-y-1.5"><Label className="text-[9px] uppercase font-black">Analisi</Label><Select value={t.analysisId} onValueChange={(v) => { const name = inspectionSettings.tamponi.find(x => x.id === v)?.name || ""; const nl = [...inspectionData.tamponi]; nl[i] = { ...nl[i], analysisId: v, analysisName: name }; setInspectionData({ ...inspectionData, tamponi: nl }); }}><SelectTrigger className="rounded-xl bg-slate-50 border-none"><SelectValue placeholder="Seleziona..." /></SelectTrigger><SelectContent>{inspectionSettings.tamponi.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent></Select></div>
                            <div className="space-y-1.5"><Label className="text-[9px] uppercase font-black">Punto di Prelievo</Label><Input placeholder="es. Bancone..." value={t.pointDescription || ""} onChange={(e) => { const nl = [...inspectionData.tamponi]; nl[i].pointDescription = e.target.value; setInspectionData({ ...inspectionData, tamponi: nl }); }} className="rounded-xl bg-slate-50 border-none" /></div>
                            <div className="space-y-1.5"><Label className="text-[9px] uppercase font-black">Ora</Label><Input type="time" value={t.time || ""} onChange={(e) => { const nl = [...inspectionData.tamponi]; nl[i].time = e.target.value; setInspectionData({ ...inspectionData, tamponi: nl }); }} className="rounded-xl bg-slate-50 border-none" /></div>
                          </div>
                        </Card>
                      ))}</div>
                    </div>

                    <div className="space-y-6">
                      <div className="flex items-center justify-between"><h4 className="text-[10px] font-black uppercase text-blue-600 tracking-widest flex items-center gap-2"><Droplets className="h-4 w-4" /> Prelievi Acqua</h4><Button variant="outline" size="sm" className="rounded-xl h-9 font-bold border-blue-200 text-blue-600" onClick={() => setInspectionData({ ...inspectionData, prelieviAcqua: [...inspectionData.prelieviAcqua, { id: `W-${Date.now()}`, analysisId: "", analysisName: "", time: format(new Date(), 'HH:mm'), temperature: "", description: "", pointDescription: "" }] })}><Plus className="h-3 w-3 mr-1.5" /> Aggiungi</Button></div>
                      <div className="grid gap-4">{inspectionData.prelieviAcqua.map((w, i) => (
                        <Card key={w.id} className="p-6 rounded-3xl bg-white shadow-lg border-none relative group">
                          <Button variant="ghost" size="icon" className="absolute top-2 right-2 h-8 w-8 text-destructive opacity-0 group-hover:opacity-100" onClick={() => setInspectionData({ ...inspectionData, prelieviAcqua: inspectionData.prelieviAcqua.filter(item => item.id !== w.id) })}><Trash2 className="h-4 w-4" /></Button>
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div className="space-y-1.5"><Label className="text-[9px] uppercase font-black">Analisi</Label><Select value={w.analysisId} onValueChange={(v) => { const name = inspectionSettings.acqua.find(x => x.id === v)?.name || ""; const nl = [...inspectionData.prelieviAcqua]; nl[i] = { ...nl[i], analysisId: v, analysisName: name }; setInspectionData({ ...inspectionData, prelieviAcqua: nl }); }}><SelectTrigger className="rounded-xl bg-slate-50 border-none"><SelectValue placeholder="Seleziona..." /></SelectTrigger><SelectContent>{inspectionSettings.acqua.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent></Select></div>
                            <div className="space-y-1.5"><Label className="text-[9px] uppercase font-black">Punto di Prelievo</Label><Input placeholder="es. Cucina..." value={w.pointDescription || ""} onChange={(e) => { const nl = [...inspectionData.prelieviAcqua]; nl[i].pointDescription = e.target.value; setInspectionData({ ...inspectionData, prelieviAcqua: nl }); }} className="rounded-xl bg-slate-50 border-none" /></div>
                            <div className="space-y-1.5"><Label className="text-[9px] uppercase font-black">Temp. (&deg;C)</Label><Input type="number" step="0.1" placeholder="0.0" value={w.temperature || ""} onChange={(e) => { const nl = [...inspectionData.prelieviAcqua]; nl[i].temperature = e.target.value; setInspectionData({ ...inspectionData, prelieviAcqua: nl }); }} className="rounded-xl bg-slate-50 border-none" /></div>
                            <div className="space-y-1.5"><Label className="text-[9px] uppercase font-black">Ora</Label><Input type="time" value={w.time || ""} onChange={(e) => { const nl = [...inspectionData.prelieviAcqua]; nl[i].time = e.target.value; setInspectionData({ ...inspectionData, prelieviAcqua: nl }); }} className="rounded-xl bg-slate-50 border-none" /></div>
                          </div>
                        </Card>
                      ))}</div>
                    </div>

                    <div className="space-y-6">
                      <div className="flex items-center justify-between"><h4 className="text-[10px] font-black uppercase text-orange-600 tracking-widest flex items-center gap-2"><Pizza className="h-4 w-4" /> Prelievi Alimenti</h4><Button variant="outline" size="sm" className="rounded-xl h-9 font-bold border-orange-200 text-orange-600" onClick={() => setInspectionData({ ...inspectionData, prelieviAlimenti: [...inspectionData.prelieviAlimenti, { id: `A-${Date.now()}`, analysisId: "", analysisName: "", time: format(new Date(), 'HH:mm'), description: "", pointDescription: "" }] })}><Plus className="h-3 w-3 mr-1.5" /> Aggiungi</Button></div>
                      <div className="grid gap-4">{inspectionData.prelieviAlimenti.map((a, i) => (
                        <Card key={a.id} className="p-6 rounded-3xl bg-white shadow-lg border-none relative group">
                          <Button variant="ghost" size="icon" className="absolute top-2 right-2 h-8 w-8 text-destructive opacity-0 group-hover:opacity-100" onClick={() => setInspectionData({ ...inspectionData, prelieviAlimenti: inspectionData.prelieviAlimenti.filter(item => item.id !== a.id) })}><Trash2 className="h-4 w-4" /></Button>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="space-y-1.5"><Label className="text-[9px] uppercase font-black">Analisi</Label><Select value={a.analysisId} onValueChange={(v) => { const name = inspectionSettings.alimenti.find(x => x.id === v)?.name || ""; const nl = [...inspectionData.prelieviAlimenti]; nl[i] = { ...nl[i], analysisId: v, analysisName: name }; setInspectionData({ ...inspectionData, prelieviAlimenti: nl }); }}><SelectTrigger className="rounded-xl bg-slate-50 border-none"><SelectValue placeholder="Seleziona..." /></SelectTrigger><SelectContent>{inspectionSettings.alimenti.map(al => <SelectItem key={al.id} value={al.id}>{al.name}</SelectItem>)}</SelectContent></Select></div>
                            <div className="space-y-1.5"><Label className="text-[9px] uppercase font-black">Punto di Prelievo</Label><Input placeholder="es. Frigo..." value={a.pointDescription || ""} onChange={(e) => { const nl = [...inspectionData.prelieviAlimenti]; nl[i].pointDescription = e.target.value; setInspectionData({ ...inspectionData, prelieviAlimenti: nl }); }} className="rounded-xl bg-slate-50 border-none" /></div>
                            <div className="space-y-1.5"><Label className="text-[9px] uppercase font-black">Ora</Label><Input type="time" value={a.time || ""} onChange={(e) => { const nl = [...inspectionData.prelieviAlimenti]; nl[i].time = e.target.value; setInspectionData({ ...inspectionData, prelieviAlimenti: nl }); }} className="rounded-xl bg-slate-50 border-none" /></div>
                          </div>
                        </Card>
                      ))}</div>
                    </div>
                  </div>
                </ScrollArea>
              )}

              {step === 4 && (
                <div className="h-full p-10 flex flex-col gap-6">
                  <div className="flex items-center justify-between"><div><h3 className="text-xl font-black uppercase tracking-tight">Relazione e Note</h3><p className="text-xs text-muted-foreground">Usa l'IA per trasformare i tuoi appunti in un verbale formale.</p></div><Button variant="outline" className="rounded-xl font-bold gap-2 h-11 bg-white shadow-sm" onClick={() => handleAiPopulate(reportNotes)} disabled={isSuggesting}>{isSuggesting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />} Ottimizza con AI</Button></div>
                  <Textarea placeholder="Scrivi qui i tuoi appunti..." className="flex-1 text-lg p-8 border-none bg-white rounded-[2rem] shadow-xl resize-none font-medium" value={reportNotes} onChange={(e) => setReportNotes(e.target.value)} />
                </div>
              )}

              {step === 5 && (
                <ScrollArea className="h-full p-10 animate-in fade-in">
                  <div className="max-w-2xl mx-auto space-y-10 text-center pb-12">
                    <div className="inline-flex p-4 bg-primary/10 text-primary rounded-3xl mb-4"><PenTool className="h-12 w-12" /></div>
                    <h3 className="text-3xl font-black">Sottoscrizione</h3>
                    <p className="text-muted-foreground font-medium">Acquisisci la firma del committente.</p>
                    <Card className="p-8 rounded-[3rem] bg-white shadow-xl space-y-8 border-none">
                      <Tabs value={signatureMethod} onValueChange={(v:any)=>setSignatureMethod(v)}>
                        <TabsList className="bg-slate-100 p-1 rounded-xl w-full"><TabsTrigger value="grafica" className="flex-1 font-black text-[10px] uppercase">Grafica</TabsTrigger><TabsTrigger value="otp" className="flex-1 font-black text-[10px] uppercase">WhatsApp</TabsTrigger><TabsTrigger value="email_otp" className="flex-1 font-black text-[10px] uppercase">Email</TabsTrigger></TabsList>
                      </Tabs>
                      {signatureMethod === 'grafica' ? (
                        <div className="space-y-4 flex flex-col items-center">
                          <div className="bg-slate-50 border-2 border-dashed rounded-3xl w-full h-[250px] overflow-hidden shadow-inner"><canvas ref={canvasRef} width={500} height={250} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} onMouseLeave={stopDrawing} onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={stopDrawing} className="w-full cursor-crosshair touch-none" /></div>
                          <Button variant="ghost" onClick={()=>{const ctx=canvasRef.current?.getContext('2d');ctx?.clearRect(0,0,500,250);setHasSignature(false);}} className="text-[10px] font-black uppercase text-destructive">Pulisci Firma</Button>
                        </div>
                      ) : (
                        <div className="space-y-6">
                          {!otpSent ? (
                            <Button className="w-full h-14 bg-primary text-white font-black rounded-2xl shadow-lg" onClick={() => handleSendOtp(signatureMethod)} disabled={isSendingMail}>{isSendingMail ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : "Invia Codice"}</Button>
                          ) : (
                            <div className="space-y-4">
                              <Label className="text-[10px] uppercase font-black">Inserisci Codice</Label>
                              <Input placeholder="••••••" className="h-16 text-center text-3xl font-black rounded-2xl tracking-[0.5em] shadow-inner bg-slate-50" value={enteredOtp} onChange={e=>setEnteredOtp(e.target.value)} maxLength={6} />
                              <Button variant="link" size="sm" className="text-[10px] uppercase font-bold" onClick={() => setOtpSent(false)}>Invia di nuovo</Button>
                            </div>
                          )}
                        </div>
                      )}
                    </Card>
                  </div>
                </ScrollArea>
              )}
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between">
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => step > 1 ? setStep(step - 1) : setIsNewReportOpen(false)}>{step === 1 ? "Annulla" : "Indietro"}</Button>
              <Button onClick={() => step < 5 ? setStep(step + 1) : handleSaveReport()} disabled={(step === 5 && (signatureMethod === 'grafica' ? !hasSignature : enteredOtp !== randomOtp)) || (step === 1 && !selectedClientId)} className="bg-primary text-white font-black px-12 rounded-2xl h-14 shadow-lg gap-2">{step < 5 ? "Prosegui" : (editingReportId ? "Aggiorna Verbale" : "Finalizza Verbale")} <ChevronRight className="h-5 w-5" /></Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Preview Verbale */}
        <Dialog open={!!viewingReport} onOpenChange={(open) => !open && setViewingReport(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
              <div className="flex items-center gap-4"><div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><ClipboardCheck className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">{viewingReport?.id}</DialogTitle><p className="font-bold text-[10px] uppercase text-primary">Verbale Ispezione Tecnica</p></div></div>
              <div className="flex items-center gap-2"><Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={() => viewingReport && downloadPdf('inspection-report-pdf', `Verbale_${viewingReport.id}.pdf`)} disabled={isExporting}>{isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Esporta PDF</Button><Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={handlePrintReport}><Printer className="h-4 w-4" /> Stampa</Button></div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-slate-100/50">
              <div className="p-10 flex flex-col items-center pb-20">
                <div id="inspection-report-pdf" className="w-full max-w-[210mm] bg-white shadow-xl p-[15mm] min-h-[297mm] border border-slate-200 relative rounded-lg text-slate-800 box-border font-serif">
                  <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
                  <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
                    <div className="space-y-2">{currentLogo && <img src={currentLogo} alt="Logo" width="140" className="mb-4 object-contain" />}<h2 className="text-2xl font-black text-primary uppercase leading-tight">{companySettings.name}</h2><p className="text-[10px] font-bold leading-relaxed text-slate-500 max-w-[250px]">{companySettings.legalAddress} {companySettings.zip} {companySettings.city} ({companySettings.province})<br />P.IVA {companySettings.vatNumber} - Numero Verde {companySettings.phone}</p></div>
                    <div className="text-right space-y-1"><h1 className="text-4xl font-black tracking-tighter uppercase text-slate-900">Verbale Ispezione</h1><p className="text-sm font-black text-primary">ID: {viewingReport?.id}</p><p className="text-[10px] font-bold text-slate-400 uppercase">Data Sopralluogo: {formatDisplayDate(viewingReport?.date)}</p></div>
                  </div>
                  <div className="grid grid-cols-2 gap-12 mb-12"><div className="space-y-3"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Azienda Ispezionata</h3><p className="text-lg font-black text-slate-800 uppercase">{allClients.find(c=>c.id===viewingReport?.clientId)?.name}</p><p className="text-xs text-slate-500 font-medium">{allClients.find(c=>c.id===viewingReport?.clientId)?.address}, {allClients.find(c=>c.id===viewingReport?.clientId)?.city}</p></div><div className="space-y-3 text-right"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Incaricato Tecnico</h3><p className="text-sm font-black text-slate-800 uppercase">{users.find(u => u.id === viewingReport?.inspectorId)?.name}</p></div></div>
                  
                  <div className="space-y-8 mb-12">
                    <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Esiti della Verifica</h3>
                    <div className="grid gap-3">
                      {viewingReport?.inspectionData?.checklist.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                          <span className="text-xs font-bold text-slate-700 uppercase">{item.label}</span>
                          <Badge variant={item.status === 'conforme' ? 'default' : 'destructive'} className="uppercase text-[8px] font-black">{item.status.replace('_', ' ')}</Badge>
                        </div>
                      ))}
                    </div>
                  </div>

                  {viewingReport?.inspectionData && (
                    <div className="space-y-8 mb-12">
                      <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Campionamenti e Prelievi Tecnici</h3>
                      <div className="grid gap-6">
                        {viewingReport.inspectionData.tamponi?.length > 0 && (
                          <div className="space-y-3">
                            <p className="text-[9px] font-black uppercase text-slate-400 tracking-[0.1em] flex items-center gap-2"><FlaskConical className="h-3 w-3" /> Tamponi Ambientali</p>
                            <Table className="border rounded-xl overflow-hidden">
                              <TableHeader className="bg-slate-50">
                                <TableRow>
                                  <TableHead className="text-[9px] font-black uppercase">Analisi</TableHead>
                                  <TableHead className="text-[9px] font-black uppercase">Punto di Prelievo</TableHead>
                                  <TableHead className="text-[9px] font-black uppercase text-right">Ora</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {viewingReport.inspectionData.tamponi.map((t, i) => (
                                  <TableRow key={i} className="border-b border-slate-50">
                                    <TableCell className="text-[10px] font-bold text-primary uppercase">{t.analysisName}</TableCell>
                                    <TableCell className="text-[10px] font-medium uppercase text-slate-600">{t.pointDescription}</TableCell>
                                    <TableCell className="text-[10px] font-black text-right">{t.time}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        )}

                        {viewingReport.inspectionData.prelieviAcqua?.length > 0 && (
                          <div className="space-y-3">
                            <p className="text-[9px] font-black uppercase text-blue-400 tracking-[0.1em] flex items-center gap-2"><Droplets className="h-3 w-3" /> Prelievi Acqua</p>
                            <Table className="border rounded-xl overflow-hidden">
                              <TableHeader className="bg-blue-50/50">
                                <TableRow>
                                  <TableHead className="text-[9px] font-black uppercase">Analisi</TableHead>
                                  <TableHead className="text-[9px] font-black uppercase">Punto di Prelievo</TableHead>
                                  <TableHead className="text-[9px] font-black uppercase text-center">Temp. (&deg;C)</TableHead>
                                  <TableHead className="text-[9px] font-black uppercase text-right">Ora</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {viewingReport.inspectionData.prelieviAcqua.map((w, i) => (
                                  <TableRow key={i} className="border-b border-slate-50">
                                    <TableCell className="text-[10px] font-bold text-blue-700 uppercase">{w.analysisName}</TableCell>
                                    <TableCell className="text-[10px] font-medium uppercase text-slate-600">{w.pointDescription}</TableCell>
                                    <TableCell className="text-[10px] font-black text-center text-blue-600">{w.temperature}&deg;C</TableCell>
                                    <TableCell className="text-[10px] font-black text-right">{w.time}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        )}

                        {viewingReport.inspectionData.prelieviAlimenti?.length > 0 && (
                          <div className="space-y-3">
                            <p className="text-[9px] font-black uppercase text-orange-400 tracking-[0.1em] flex items-center gap-2"><Pizza className="h-3 w-3" /> Prelievi Alimenti</p>
                            <Table className="border rounded-xl overflow-hidden">
                              <TableHeader className="bg-orange-50/50">
                                <TableRow>
                                  <TableHead className="text-[9px] font-black uppercase">Analisi</TableHead>
                                  <TableHead className="text-[9px] font-black uppercase">Punto di Prelievo</TableHead>
                                  <TableHead className="text-[9px] font-black uppercase text-right">Ora</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {viewingReport.inspectionData.prelieviAlimenti.map((a, i) => (
                                  <TableRow key={i} className="border-b border-slate-50">
                                    <TableCell className="text-[10px] font-bold text-orange-700 uppercase">{a.analysisName}</TableCell>
                                    <TableCell className="text-[10px] font-medium uppercase text-slate-600">{a.pointDescription}</TableCell>
                                    <TableCell className="text-[10px] font-black text-right">{a.time}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="space-y-4 mb-12">
                    <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Relazione Tecnica e Prescrizioni</h3>
                    <div className="text-sm font-medium leading-relaxed text-slate-600 whitespace-pre-wrap p-6 bg-slate-50 rounded-2xl border border-slate-100 italic">{viewingReport?.content}</div>
                  </div>
                  
                  <div className="mt-16 pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200">
                    <div className="flex-1">
                      <p className="text-[9px] font-black uppercase text-slate-400 mb-12 text-center">Firma per presa visione del Committente</p>
                      {viewingReport?.signature?.data && <img src={viewingReport.signature.data} alt="Firma" className="h-16 object-contain" />}
                      {viewingReport?.signature?.method === 'otp' && (<div className="text-[9px] font-black text-green-600 italic p-3 bg-green-50 rounded-xl border border-green-100">Validato tramite OTP WhatsApp il {viewingReport.signature.otpDetails?.timestamp && format(parseISO(viewingReport.signature.otpDetails.timestamp), 'dd-MM-yyyy HH:mm')}</div>)}
                      {viewingReport?.signature?.method === 'email_otp' && (<div className="text-[9px] font-black text-green-600 italic p-3 bg-green-50 rounded-xl border border-green-100">Validato tramite OTP Email il {viewingReport.signature.otpDetails?.timestamp && format(parseISO(viewingReport.signature.otpDetails.timestamp), 'dd-MM-yyyy HH:mm')}</div>)}
                    </div>
                    <div className="flex-1 text-right">
                      <p className="text-[9px] font-black uppercase text-slate-400 mb-12">L'Incaricato {companySettings.name}</p>
                      <p className="text-sm font-black text-slate-800 uppercase">{users.find(u=>u.id===viewingReport?.inspectorId)?.name}</p>
                    </div>
                  </div>
                </div>
              </div>
            </ScrollArea>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
