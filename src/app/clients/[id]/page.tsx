
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { 
  Building2, 
  ChevronLeft, 
  Loader2, 
  Briefcase, 
  ClipboardCheck, 
  Clock, 
  Calendar, 
  FlaskConical, 
  Droplets, 
  Pizza, 
  MapPin, 
  FileText, 
  Upload, 
  Eye, 
  Trash2, 
  Check, 
  ArrowLeft,
  Settings2,
  Euro,
  FileBadge,
  History,
  ListFilter,
  Search,
  Users,
  Mail,
  Phone,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  PlusCircle,
  CheckCircle2,
  ChevronRight,
  PenTool,
  Wand2,
  Smartphone,
  Send,
  Layers,
  X
} from "lucide-react";
import { useState, useMemo, useEffect, useRef, use } from "react";
import { useRouter } from "next/navigation";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useInspections } from "@/lib/contexts/InspectionsContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useUser, useStorage } from "@/firebase";
import { useToast } from "@/hooks/use-toast";
import { Client, ClientDocument, InspectionReport, Contract, ContractLineItem, InspectionData, ChecklistItem } from "@/lib/types";
import ClientForm from "@/components/clients/ClientForm";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { format, parseISO, startOfMonth, endOfMonth, addMonths, isWithinInterval, startOfDay, endOfDay, isValid } from "date-fns";
import { cn } from "@/lib/utils";
import { uploadFileToStorage, deleteFileFromStorage } from "@/lib/storage-utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { populateInspectionReport } from "@/ai/flows/ai-inspection-report-populator";
import { sendOtpEmail } from "@/app/lib/mail-actions";

const HACCP_CATEGORIES = ["Documenti", "Formazione", "Tamponi/Prelievi"];
const SAFETY_CATEGORIES = ["Documenti", "Formazione", "Altro"];
const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { label: "Rispetto delle procedure di autocontrollo e di sanificazione di attrezzature e locali", status: 'conforme', notes: "" },
  { label: "Rispetto delle condizioni igieniche degli operatori compreso il vestiario", status: 'conforme', notes: "" },
  { label: "Ordine e pulizia di spogliatoi e servizi igienici", status: 'conforme', notes: "" },
  { label: "Corretta disposizione e conservazione degli alimenti", status: 'conforme', notes: "" },
  { label: "Verifica della corretta tenuta della documentazione aziendale", status: 'conforme', notes: "" },
  { label: "Verifica azioni di monitoraggio contro agenti infestanti", status: 'conforme', notes: "" },
];

export default function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { clients, updateClient } = useClients();
  const { jobs, updateJob, addJob } = useJobs();
  const { reports, addReport } = useInspections();
  const { addNotification } = useNotifications();
  const { services: catalogServices, categories: catalogCategories, mailSettings, companySettings } = useServices();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const storage = useStorage();
  const { toast } = useToast();

  const [isMounted, setIsMounted] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [formData, setFormData] = useState<Partial<Client>>({});
  
  // Selection State for Bulk Actions
  const [selectedMovementIds, setSelectedMovementIds] = useState<string[]>([]);
  
  // Wizards state
  const [isContractWizardOpen, setIsContractWizardOpen] = useState(false);
  const [isReportWizardOpen, setIsReportWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  
  // Scadenzario States
  const [upcomingFrom, setUpcomingFrom] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [upcomingTo, setUpcomingTo] = useState(format(endOfMonth(addMonths(new Date(), 3)), 'yyyy-MM-dd'));
  
  // Storico States
  const [historyFrom, setHistoryFrom] = useState(format(startOfMonth(addMonths(new Date(), -6)), 'yyyy-MM-dd'));
  const [historyTo, setHistoryTo] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [historyCategory, setHistoryCategory] = useState("all");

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

  // Common Wizard States (Signature/OTP)
  const [signatureMethod, setSignatureMethod] = useState<'grafica' | 'otp' | 'email_otp'>('grafica');
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [randomOtp, setRandomOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState("");
  const [isSendingMail, setIsSendingMail] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Wizard Creation Data
  const [wizardItems, setWizardItems] = useState<ContractLineItem[]>([]);
  const [reportContent, setReportNotes] = useState("");
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [inspectionData, setInspectionData] = useState<InspectionData>({
    tamponi: [], prelieviAcqua: [], prelieviAlimenti: [], checklist: [...DEFAULT_CHECKLIST]
  });

  const haccpDocInputRef = useRef<HTMLInputElement>(null);
  const safetyDocInputRef = useRef<HTMLInputElement>(null);
  const [newHaccpCategory, setNewHaccpCategory] = useState(HACCP_CATEGORIES[0]);
  const [newSafetyCategory, setNewSafetyCategory] = useState(SAFETY_CATEGORIES[0]);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const selectedClient = useMemo(() => clients.find(c => c.id === id), [clients, id]);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => {
    if (!currentUserProfile) return false;
    return currentUserProfile.role === 'superadmin' || currentUserProfile.role === 'ufficio' || currentUserProfile.email === 'vinsystem@chemichal.net';
  }, [currentUserProfile]);

  const clientContracts = useMemo(() => {
    return jobs.filter(j => j.clientId === id && j.status !== 'scheduled');
  }, [jobs, id]);

  const clientReports = useMemo(() => {
    return reports.filter(r => r.clientId === id);
  }, [reports, id]);

  useEffect(() => {
    if (selectedClient) setFormData({ ...selectedClient });
  }, [selectedClient]);

  const handleSaveClient = () => {
    if (!formData.name || !selectedClient) return;
    updateClient(selectedClient.id, JSON.parse(JSON.stringify(formData)));
    toast({ title: "Anagrafica Aggiornata" });
  };

  const getPaymentBadge = (status?: string) => {
    switch (status) {
      case 'saldato': return <Badge className="bg-green-600 text-[8px] h-4 uppercase font-black">Saldato</Badge>;
      case 'parziale': return <Badge className="bg-blue-500 text-[8px] h-4 uppercase font-black">Parziale</Badge>;
      case 'pagamento_rateale': return <Badge className="bg-purple-600 text-[8px] h-4 uppercase font-black">Rateale</Badge>;
      case 'da_incassare': return <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50 text-[8px] h-4 uppercase font-black">Da Incassare</Badge>;
      case 'insoluto': return <Badge variant="destructive" className="text-[8px] h-4 uppercase font-black">Insoluto</Badge>;
      default: return <Badge variant="secondary" className="text-[8px] h-4 uppercase font-black">N/D</Badge>;
    }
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
    if (!selectedManageItem) return;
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

  // Wizard Generation Handlers
  const handleStartContractWizard = () => {
    if (!selectedClient) return;
    const clientScheduledJobs = jobs.filter(j => j.clientId === selectedClient.id && j.status === 'scheduled');
    const allMovements = clientScheduledJobs.flatMap(j => (j.items || []).map((it, idx) => ({ ...it, uniqueId: `${j.id}-${idx}` })));
    const selectedMovements = allMovements.filter(m => selectedMovementIds.includes(m.uniqueId));
    
    setWizardItems(selectedMovements.map(m => ({ ...m, status: 'pending' as const })));
    setWizardStep(1);
    setIsContractWizardOpen(true);
  };

  const handleStartReportWizard = () => {
    if (!selectedClient) return;
    const clientScheduledJobs = jobs.filter(j => j.clientId === selectedClient.id && j.status === 'scheduled');
    const allMovements = clientScheduledJobs.flatMap(j => (j.items || []).map((it, idx) => ({ ...it, uniqueId: `${j.id}-${idx}` })));
    const selectedMovements = allMovements.filter(m => selectedMovementIds.includes(m.uniqueId));

    const initialInspectionData: InspectionData = {
      tamponi: [], prelieviAcqua: [], prelieviAlimenti: [], checklist: [...DEFAULT_CHECKLIST]
    };

    selectedMovements.forEach(m => {
      if (m.serviceId === 'TAMPONI') initialInspectionData.tamponi.push({ id: `T-${Date.now()}`, analysisId: "", analysisName: m.name, time: "09:00", description: "", pointDescription: m.suggestedPoint || "" });
      else if (m.serviceId === 'ACQUA') initialInspectionData.prelieviAcqua.push({ id: `W-${Date.now()}`, analysisId: "", analysisName: m.name, time: "09:00", temperature: "", description: "", pointDescription: m.suggestedPoint || "" });
      else if (m.serviceId === 'ALIMENTI') initialInspectionData.prelieviAlimenti.push({ id: `A-${Date.now()}`, analysisId: "", analysisName: m.name, time: "09:00", description: "", pointDescription: m.suggestedPoint || "" });
    });

    setInspectionData(initialInspectionData);
    setWizardStep(1);
    setIsReportWizardOpen(true);
  };

  const handleFinalizeContract = async () => {
    if (!selectedClient || !currentUserProfile) return;
    let finalSignature: any = null;
    if (signatureMethod === 'grafica' && hasSignature) finalSignature = { method: 'grafica', data: canvasRef.current?.toDataURL() };
    else if ((signatureMethod === 'otp' || signatureMethod === 'email_otp') && enteredOtp === randomOtp) finalSignature = { method: signatureMethod, otpDetails: { code: randomOtp, timestamp: new Date().toISOString() } };

    const totalValue = wizardItems.reduce((acc, it) => acc + (it.price * (it.trainees?.length || 1)), 0);
    const newContract: Contract = {
      id: `PRT-${format(new Date(), 'yyyyMMdd-HHmmss')}`,
      clientId: selectedClient.id,
      title: "Contratto da Scadenzario",
      status: 'active',
      type: 'consulenza',
      startDate: format(new Date(), 'yyyy-MM-dd'),
      value: totalValue,
      items: wizardItems,
      clauses: [],
      createdBy: currentUserProfile.id,
      signature: finalSignature,
      paymentStatus: 'da_incassare'
    } as Contract;

    addJob(newContract);
    addNotification({
      title: "Nuovo Contratto Acquisito",
      message: `È stata acquisita una nuova pratica per ${selectedClient.name} originata dallo scadenzario.`,
      type: 'system',
      metadata: { contractId: newContract.id, clientName: selectedClient.name }
    });

    setIsContractWizardOpen(false);
    setSelectedMovementIds([]);
    toast({ title: "Contratto Acquisito con Successo" });
  };

  const handleFinalizeReport = async () => {
    if (!selectedClient || !currentUserProfile) return;
    let finalSignature: any = null;
    if (signatureMethod === 'grafica' && hasSignature) finalSignature = { method: 'grafica', data: canvasRef.current?.toDataURL() };
    else if ((signatureMethod === 'otp' || signatureMethod === 'email_otp') && enteredOtp === randomOtp) finalSignature = { method: signatureMethod, otpDetails: { code: randomOtp, timestamp: new Date().toISOString() } };

    const reportId = `VRB-${format(new Date(), 'yyyyMMdd-HHmmss')}`;
    const newReport: InspectionReport = {
      id: reportId,
      clientId: selectedClient.id,
      contractId: "GENERIC",
      date: format(new Date(), 'dd-MM-yyyy'),
      inspectorId: currentUserProfile.id,
      content: reportContent,
      status: 'finalized',
      inspectionData,
      signature: finalSignature
    } as InspectionReport;

    addReport(newReport);
    addNotification({
      title: "Nuovo Verbale Ispezione",
      message: `È stato finalizzato un nuovo verbale per ${selectedClient.name}.`,
      type: 'system',
      metadata: { contractId: reportId, clientName: selectedClient.name }
    });

    setIsReportWizardOpen(false);
    setSelectedMovementIds([]);
    toast({ title: "Verbale Finalizzato con Successo" });
  };

  const handleSendOtp = async (method: 'otp' | 'email_otp') => {
    if (!selectedClient) return;
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setRandomOtp(code); setOtpSent(true);
    const msg = `Gentile cliente, il codice per la validazione digitale e': ${code}. Lo comunichi al consulente Chemichal per chiudere la pratica.`;
    if (method === 'otp' && selectedClient.phone) window.open(`https://wa.me/${selectedClient.phone.replace(/\s/g,'')}?text=${encodeURIComponent(msg)}`, '_blank');
    else if (method === 'email_otp' && selectedClient.email) {
      if (mailSettings?.enabled) {
        setIsSendingMail(true);
        try { await sendOtpEmail(mailSettings, selectedClient.email, code, 'contratto'); toast({ title: "Email Inviata" }); }
        catch (err) { window.location.href = `mailto:${selectedClient.email}?subject=Codice Validazione&body=${encodeURIComponent(msg)}`; }
        finally { setIsSendingMail(false); }
      } else window.location.href = `mailto:${selectedClient.email}?subject=Codice Validazione&body=${encodeURIComponent(msg)}`;
    }
  };

  const startDrawing = (e: any) => { setIsDrawing(true); draw(e); };
  const stopDrawing = () => { setIsDrawing(false); };
  const draw = (e: any) => {
    if (!isDrawing || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX || e.touches[0].clientX) - rect.left;
    const y = (e.clientY || e.touches[0].clientY) - rect.top;
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = '#000';
    ctx.lineTo(x, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y); setHasSignature(true);
  };

  if (!isMounted) return null;
  if (!selectedClient) return <DashboardLayout><div className="flex flex-col items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /><p className="mt-4 font-black uppercase text-xs text-slate-400">Caricamento Cliente...</p></div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="h-12 w-12 rounded-2xl bg-white shadow-sm" onClick={() => router.push('/clients')}><ArrowLeft className="h-6 w-6" /></Button>
            <div>
              <div className="flex items-center gap-3"><h1 className="text-3xl font-black tracking-tighter uppercase">{selectedClient.name}</h1><Badge className="bg-primary/5 text-primary border-primary/20 font-black uppercase text-[10px]">{selectedClient.id}</Badge></div>
              <p className="text-muted-foreground font-medium text-sm flex items-center gap-2 mt-1"><MapPin className="h-3.5 w-3.5" /> {selectedClient.address}, {selectedClient.city} ({selectedClient.province})</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleSaveClient} className="gap-2 rounded-xl h-11 px-8 font-black shadow-lg shadow-primary/20"><Check className="h-4 w-4" /> Salva Modifiche</Button>
          </div>
        </div>

        <Tabs defaultValue="info" className="space-y-8">
          <Card className="bg-white border-none shadow-sm rounded-[2rem] overflow-hidden">
            <TabsList className="bg-transparent h-16 p-0 border-b w-full justify-start px-8 overflow-x-auto overflow-y-hidden">
              <TabsTrigger value="info" className="data-[state=active]:border-b-4 border-primary rounded-none h-16 px-8 font-black uppercase text-[11px] tracking-widest whitespace-nowrap">Anagrafica</TabsTrigger>
              <TabsTrigger value="scadenzario" className="data-[state=active]:border-b-4 border-primary rounded-none h-16 px-8 font-black uppercase text-[11px] tracking-widest whitespace-nowrap">Scadenzario</TabsTrigger>
              <TabsTrigger value="contratti" className="data-[state=active]:border-b-4 border-primary rounded-none h-16 px-8 font-black uppercase text-[11px] tracking-widest whitespace-nowrap">Contratti</TabsTrigger>
              <TabsTrigger value="verbali" className="data-[state=active]:border-b-4 border-primary rounded-none h-16 px-8 font-black uppercase text-[11px] tracking-widest whitespace-nowrap">Verbali</TabsTrigger>
              <TabsTrigger value="haccp" className="data-[state=active]:border-b-4 border-primary rounded-none h-16 px-8 font-black uppercase text-[11px] tracking-widest whitespace-nowrap">HACCP</TabsTrigger>
              <TabsTrigger value="sicurezza" className="data-[state=active]:border-b-4 border-primary rounded-none h-16 px-8 font-black uppercase text-[11px] tracking-widest whitespace-nowrap">Sicurezza</TabsTrigger>
            </TabsList>
          </Card>

          <div className="min-h-[60vh]">
            <TabsContent value="info" className="m-0 focus-visible:ring-0">
              <Card className="border-none shadow-sm bg-white rounded-[3rem] p-12">
                <ClientForm formData={formData} setFormData={setFormData} isEdit />
              </Card>
            </TabsContent>

            <TabsContent value="scadenzario" className="m-0 focus-visible:ring-0">
              <div className="space-y-12">
                {/* ACTIONS BAR FOR SELECTION */}
                {selectedMovementIds.length > 0 && (
                  <Card className="p-6 border-none bg-primary text-white shadow-xl rounded-[2.5rem] animate-in slide-in-from-top-4">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-white/20 rounded-2xl shadow-inner"><Layers className="h-6 w-6" /></div>
                        <div>
                          <p className="text-xl font-black">{selectedMovementIds.length} Scadenze Selezionate</p>
                          <p className="text-[10px] font-bold uppercase opacity-70">Azioni rapide per la generazione documenti</p>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <Button variant="ghost" onClick={() => setSelectedMovementIds([])} className="text-white hover:bg-white/10 font-bold px-6 h-12 rounded-xl border border-white/20">Annulla</Button>
                        <Button onClick={handleStartReportWizard} className="bg-orange-500 hover:bg-orange-600 text-white font-black px-8 h-14 rounded-xl shadow-lg gap-2"><ClipboardCheck className="h-5 w-5" /> Crea Verbale</Button>
                        <Button onClick={handleStartContractWizard} className="bg-white text-primary hover:bg-slate-100 font-black px-10 h-14 rounded-xl shadow-lg gap-2"><FileBadge className="h-5 w-5" /> Crea Contratto</Button>
                      </div>
                    </div>
                  </Card>
                )}

                <Card className="p-6 border-none bg-white shadow-sm rounded-3xl">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/10 text-primary rounded-lg"><Calendar className="h-5 w-5" /></div>
                      <h3 className="text-sm font-black uppercase tracking-widest text-slate-800">Filtro Scadenzario Attivo</h3>
                    </div>
                    <div className="flex items-end gap-4">
                      <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Dal</Label><Input type="date" value={upcomingFrom} onChange={e=>setUpcomingFrom(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner w-40" /></div>
                      <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Al</Label><Input type="date" value={upcomingTo} onChange={e=>setUpcomingTo(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner w-40" /></div>
                    </div>
                  </div>
                </Card>

                {(() => {
                  const clientScheduledJobs = jobs.filter(j => j.clientId === selectedClient.id && j.status === 'scheduled');
                  const allMovements = clientScheduledJobs.flatMap(j => (j.items || []).map((it, idx) => ({ 
                    ...it, uniqueId: `${j.id}-${idx}`, jobId: j.id, itemIndex: idx, deadline: it.plannedDeadline || ""
                  })));

                  const filteredMovements = allMovements.filter(m => {
                    if (!m.deadline || m.status === 'completed' || m.status === 'not_renewed') return false;
                    const d = parseISO(m.deadline);
                    return isWithinInterval(d, { start: startOfDay(parseISO(upcomingFrom)), end: endOfDay(parseISO(upcomingTo)) });
                  }).sort((a, b) => a.deadline.localeCompare(b.deadline));

                  const isSampling = (serviceId: string) => ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(serviceId);
                  const standardServices = filteredMovements.filter(m => !isSampling(m.serviceId));
                  const technicalSamplings = filteredMovements.filter(m => isSampling(m.serviceId));

                  const RenderList = ({ items, title, icon: Icon, color }: { items: any[], title: string, icon: any, color: string }) => (
                    <div className="space-y-4">
                      <div className="flex items-center gap-3 px-2">
                        <div className={cn("p-2 rounded-lg", color)}><Icon className="h-5 w-5" /></div>
                        <h3 className="text-lg font-black uppercase tracking-tight">{title} ({items.length})</h3>
                      </div>
                      <div className="grid grid-cols-1 gap-3">
                        {items.map(m => (
                          <Card key={m.uniqueId} className="p-5 border-none shadow-sm bg-white hover:ring-2 ring-primary/5 transition-all rounded-2xl flex items-center justify-between group">
                            <div className="flex items-center gap-6 flex-1">
                              <Checkbox 
                                checked={selectedMovementIds.includes(m.uniqueId)} 
                                onCheckedChange={(v) => setSelectedMovementIds(v ? [...selectedMovementIds, m.uniqueId] : selectedMovementIds.filter(id => id !== m.uniqueId))}
                                className="h-6 w-6 rounded-lg border-2"
                              />
                              <div className="flex-1">
                                <p className="font-black text-xs text-slate-800 uppercase leading-tight">{m.name}</p>
                                <div className="flex items-center gap-4 mt-2">
                                  <p className="text-[10px] text-primary font-black flex items-center gap-1.5 uppercase"><Calendar className="h-3 w-3" /> Scadenza: {format(parseISO(m.deadline), 'dd-MM-yyyy')}</p>
                                  <span className="text-[10px] font-black text-slate-400 uppercase">Valore: €{m.price?.toLocaleString('it-IT')}</span>
                                </div>
                              </div>
                            </div>
                            <Button variant="ghost" size="icon" className="h-10 w-10 text-primary opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => openManageModal(m)}>
                              <Eye className="h-5 w-5" />
                            </Button>
                          </Card>
                        ))}
                      </div>
                    </div>
                  );

                  return (
                    <div className="space-y-12">
                      <RenderList items={standardServices} title="Servizi Professionali" icon={Briefcase} color="bg-primary/10 text-primary" />
                      <RenderList items={technicalSamplings} title="Campionamenti Tecnici" icon={FlaskConical} color="bg-orange-50 text-orange-600" />
                    </div>
                  );
                })()}

                <Separator />

                <div className="space-y-8 pb-10">
                  <Card className="p-6 border-none bg-slate-50 shadow-inner rounded-3xl">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg"><History className="h-5 w-5" /></div>
                        <h3 className="text-sm font-black uppercase tracking-widest text-slate-800">Archivio Lavorazioni Completate</h3>
                      </div>
                      <div className="flex flex-wrap items-end gap-4">
                        <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Matrice/Area</Label>
                          <Select value={historyCategory} onValueChange={setHistoryCategory}>
                            <SelectTrigger className="h-10 rounded-xl bg-white border-none shadow-sm w-44 text-xs font-bold uppercase"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="all">Tutte le categorie</SelectItem>
                              {catalogCategories.map(c => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
                              <SelectItem value="sampling">Campionamenti</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Dal</Label><Input type="date" value={historyFrom} onChange={e=>setHistoryFrom(e.target.value)} className="h-10 rounded-xl bg-white border-none shadow-sm w-40" /></div>
                        <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Al</Label><Input type="date" value={historyTo} onChange={e=>setHistoryTo(e.target.value)} className="h-10 rounded-xl bg-white border-none shadow-sm w-40" /></div>
                      </div>
                    </div>
                  </Card>

                  {(() => {
                    const clientScheduledJobs = jobs.filter(j => j.clientId === selectedClient.id && j.status === 'scheduled');
                    const allMovements = clientScheduledJobs.flatMap(j => (j.items || []).map((it, idx) => ({ 
                      ...it, uniqueId: `${j.id}-${idx}`, jobId: j.id, itemIndex: idx, deadline: it.plannedDeadline || "", category: ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(it.serviceId) ? 'sampling' : (catalogServices.find(s=>s.id===it.serviceId)?.category || 'Altro')
                    })));

                    const completedItems = allMovements.filter(m => {
                      if (m.status !== 'completed' && m.status !== 'not_renewed') return false;
                      if (!m.deadline) return false;
                      const d = parseISO(m.deadline);
                      const matchesDate = isWithinInterval(d, { start: startOfDay(parseISO(historyFrom)), end: endOfDay(parseISO(historyTo)) });
                      const matchesCategory = historyCategory === 'all' || m.category === historyCategory;
                      return matchesDate && matchesCategory;
                    }).sort((a, b) => b.deadline.localeCompare(a.deadline));

                    return (
                      <div className="grid grid-cols-1 gap-3">
                        {completedItems.map(m => (
                          <Card key={m.uniqueId} className="p-5 border-none shadow-sm bg-white/60 rounded-2xl flex items-center justify-between group hover:bg-white transition-all">
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <p className="font-bold text-xs text-slate-500 uppercase leading-tight line-through">{m.name}</p>
                                <Badge variant="outline" className={cn("text-[8px] font-black uppercase px-2 h-4 border-none", m.status === 'completed' ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600")}>{m.status === 'completed' ? 'ESEGUITO' : 'NON RINNOVATO'}</Badge>
                              </div>
                              <div className="flex items-center gap-4 mt-2">
                                <p className="text-[10px] text-slate-400 font-bold flex items-center gap-1.5 uppercase"><CheckCircle className="h-3 w-3" /> Evaso il: {format(parseISO(m.deadline), 'dd-MM-yyyy')}</p>
                                <span className="text-[10px] font-black text-slate-400 uppercase">Prezzo: €{m.price?.toLocaleString('it-IT')}</span>
                              </div>
                            </div>
                            <Button variant="ghost" size="icon" className="h-10 w-10 text-primary opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => openManageModal(m)}>
                              <Eye className="h-5 w-5" />
                            </Button>
                          </Card>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="contratti" className="m-0 focus-visible:ring-0">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {clientContracts.map(contract => (
                  <Card key={contract.id} className="p-6 border-none shadow-sm bg-white hover:ring-2 ring-primary/5 transition-all rounded-[2rem] flex flex-col gap-6">
                    <div className="flex items-center justify-between"><div className="p-3 bg-slate-50 text-primary rounded-2xl border"><FileBadge className="h-6 w-6" /></div><Badge variant="outline" className={cn("text-[8px] font-black uppercase", contract.status === 'active' ? "bg-green-50 text-green-700 border-green-200" : "bg-slate-50 text-slate-500")}>{contract.status}</Badge></div>
                    <div className="space-y-2"><p className="font-black text-sm text-slate-800 uppercase tracking-tighter">{contract.id}</p><div className="flex items-center justify-between"><div><p className="text-[9px] font-black text-slate-400 uppercase">Valore Totale</p><p className="text-sm font-black text-slate-700">€{(contract.value * 1.22).toLocaleString('it-IT')}</p></div><div className="text-right"><p className="text-[9px] font-black text-slate-400 uppercase">Incasso</p>{getPaymentBadge(contract.paymentStatus)}</div></div></div>
                    <Button variant="outline" className="w-full mt-2 rounded-xl font-black text-[10px] uppercase gap-2 h-10 shadow-sm" onClick={() => router.push(`/contracts?client=${encodeURIComponent(selectedClient.name)}`)}><Eye className="h-4 w-4" /> Gestione Contratti</Button>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="verbali" className="m-0 focus-visible:ring-0">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {clientReports.map(report => (
                  <Card key={report.id} className="p-6 border-none shadow-sm bg-white hover:ring-2 ring-primary/5 transition-all rounded-[2rem] group flex flex-col gap-6">
                    <div className="flex items-center justify-between"><div className="p-3 bg-slate-50 text-primary rounded-2xl border"><ClipboardCheck className="h-6 w-6" /></div><Badge variant="outline" className="text-[8px] font-black uppercase">{report.status}</Badge></div>
                    <div className="space-y-1"><p className="font-black text-sm text-slate-800 uppercase tracking-tighter">{report.id}</p><p className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1.5"><Calendar className="h-3 w-3" /> Eseguito il {report.date}</p></div>
                    <Button variant="outline" className="w-full mt-4 rounded-xl font-black text-[10px] uppercase gap-2 h-10 shadow-sm" onClick={() => router.push(`/inspections?client=${encodeURIComponent(selectedClient.name)}`)}><Eye className="h-4 w-4" /> Apri in Verbali</Button>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="haccp" className="m-0 focus-visible:ring-0">
              <DocumentSection section="haccp" formData={formData} selectedClient={selectedClient} isUploading={isUploading} setIsUploading={setIsUploading} handleInputChange={(f:any, v:any)=>setFormData(prev=>({...prev, [f]:v}))} updateClient={updateClient} toast={toast} newHaccpCategory={newHaccpCategory} setNewHaccpCategory={setNewHaccpCategory} newSafetyCategory={newSafetyCategory} setNewSafetyCategory={setNewSafetyCategory} haccpDocInputRef={haccpDocInputRef} safetyDocInputRef={safetyDocInputRef} storage={storage} />
            </TabsContent>
            
            <TabsContent value="sicurezza" className="m-0 focus-visible:ring-0">
              <DocumentSection section="sicurezza" formData={formData} selectedClient={selectedClient} isUploading={isUploading} setIsUploading={setIsUploading} handleInputChange={(f:any, v:any)=>setFormData(prev=>({...prev, [f]:v}))} updateClient={updateClient} toast={toast} newHaccpCategory={newHaccpCategory} setNewHaccpCategory={setNewHaccpCategory} newSafetyCategory={newSafetyCategory} setNewSafetyCategory={setNewSafetyCategory} haccpDocInputRef={haccpDocInputRef} safetyDocInputRef={safetyDocInputRef} storage={storage} />
            </TabsContent>
          </div>
        </Tabs>

        {/* MODALE GESTIONE SCADENZA */}
        <Dialog open={isManageModalOpen} onOpenChange={(open) => !open && setIsManageModalOpen(false)}>
          <DialogContent className="sm:max-w-[750px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-4"><div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Settings2 className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">Gestione Tecnica Scadenza</DialogTitle><p className="text-[10px] font-black uppercase text-primary mt-1">{selectedManageItem?.jobId} • {selectedManageItem?.clientName}</p></div></div>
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
                        </>
                      ) : <div className="space-y-1"><Label className="text-[10px] uppercase">Data Prevista</Label><p className="font-black text-primary text-sm">{selectedManageItem?.deadline}</p></div>}
                    </div>
                  </div>
                  <div className="space-y-6">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 border-b pb-2 tracking-widest">Stato e Note</h4>
                    <div className="space-y-4">
                      <div className="space-y-2"><Label className="text-[10px] uppercase text-slate-400">Stato Operativo</Label><Select value={newStatus} onValueChange={setNewStatus} disabled={!isAdminOrOffice}><SelectTrigger className="h-11 rounded-xl font-bold"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="pending" className="font-bold uppercase text-xs">In Attesa</SelectItem><SelectItem value="in_progress" className="font-bold uppercase text-xs">In Lavorazione</SelectItem><SelectItem value="completed" className="font-bold uppercase text-xs text-emerald-600">Eseguito</SelectItem><SelectItem value="not_renewed" className="font-bold uppercase text-xs text-destructive">Non Rinnovato</SelectItem></SelectContent></Select></div>
                      <div className="space-y-2"><Label className="text-[10px] uppercase font-black text-slate-400">Note / Istruzioni</Label><Textarea disabled={!isAdminOrOffice} value={editNotes} onChange={e=>setEditNotes(e.target.value)} placeholder="Annotazioni..." className="min-h-[120px] bg-slate-50 border-none shadow-inner rounded-xl" /></div>
                    </div>
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0"><Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={()=>setIsManageModalOpen(false)}>Chiudi</Button>{isAdminOrOffice && <Button onClick={handleSaveManagement} className="font-black px-12 rounded-xl h-14 bg-primary text-white shadow-lg">Salva Modifiche</Button>}</DialogFooter>
          </DialogContent>
        </Dialog>

        {/* WIZARD CONTRATTO SEMPLIFICATO */}
        <Dialog open={isContractWizardOpen} onOpenChange={setIsContractWizardOpen}>
          <DialogContent className="sm:max-w-[800px] rounded-[2.5rem] p-0 border-none shadow-2xl overflow-hidden" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4"><div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><FileBadge className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">Acquisizione Contratto</DialogTitle><p className="text-xs text-primary font-bold uppercase">Step {wizardStep} di 2</p></div></div>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh] bg-white">
              <div className="p-8 space-y-8">
                {wizardStep === 1 ? (
                  <div className="space-y-6">
                    <h3 className="text-sm font-black uppercase text-slate-400 border-b pb-2">Riepilogo Prestazioni Selezionate</h3>
                    {wizardItems.map((item, idx) => (
                      <div key={idx} className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between">
                        <div><p className="font-black text-xs uppercase text-slate-800">{item.name}</p><p className="text-[9px] font-bold text-muted-foreground uppercase">Prevista: {item.plannedDeadline}</p></div>
                        <div className="text-right"><p className="text-[10px] font-black uppercase text-slate-400">Prezzo Un.</p><p className="font-black text-primary">€{item.price.toLocaleString('it-IT')}</p></div>
                      </div>
                    ))}
                    <div className="p-6 bg-primary text-white rounded-3xl flex justify-between items-center"><span className="font-black uppercase text-sm">Totale Imponibile</span><span className="text-2xl font-black">€{wizardItems.reduce((acc, it) => acc + (it.price * (it.trainees?.length || 1)), 0).toLocaleString('it-IT')}</span></div>
                  </div>
                ) : (
                  <div className="space-y-8 text-center py-6">
                    <div className="inline-flex p-4 bg-primary/10 text-primary rounded-3xl mb-4"><PenTool className="h-10 w-10" /></div>
                    <h3 className="text-2xl font-black">Sottoscrizione Digitale</h3>
                    <Tabs value={signatureMethod} onValueChange={(v:any)=>setSignatureMethod(v)}>
                      <TabsList className="bg-slate-100 p-1 rounded-xl w-full"><TabsTrigger value="grafica" className="flex-1 font-black text-[10px] uppercase">Grafica</TabsTrigger><TabsTrigger value="otp" className="flex-1 font-black text-[10px] uppercase">WhatsApp</TabsTrigger></TabsList>
                    </Tabs>
                    {signatureMethod === 'grafica' ? (
                      <div className="space-y-4 flex flex-col items-center">
                        <div className="bg-slate-50 border-2 border-dashed rounded-3xl w-full h-[200px] overflow-hidden"><canvas ref={canvasRef} width={500} height={200} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} onMouseLeave={stopDrawing} onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={stopDrawing} className="w-full h-full cursor-crosshair touch-none" /></div>
                        <Button variant="ghost" onClick={()=>{const ctx=canvasRef.current?.getContext('2d');ctx?.clearRect(0,0,500,200);setHasSignature(false);}} className="text-[10px] font-black uppercase text-destructive">Pulisci Firma</Button>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {!otpSent ? <Button className="w-full h-14 bg-primary font-black rounded-2xl shadow-lg" onClick={()=>handleSendOtp('otp')}>Invia Codice WhatsApp</Button> : <div className="space-y-4"><Label className="text-[10px] uppercase font-black">Inserisci Codice Ricevuto</Label><Input placeholder="••••••" className="h-16 text-center text-3xl font-black rounded-2xl tracking-[0.5em] bg-slate-50 border-none" value={enteredOtp} onChange={e=>setEnteredOtp(e.target.value)} maxLength={6} /></div>}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between">
              <Button variant="ghost" className="font-bold" onClick={() => wizardStep > 1 ? setWizardStep(1) : setIsContractWizardOpen(false)}>{wizardStep === 1 ? "Annulla" : "Indietro"}</Button>
              <Button onClick={() => wizardStep === 1 ? setWizardStep(2) : handleFinalizeContract()} disabled={wizardStep === 2 && (signatureMethod === 'grafica' ? !hasSignature : enteredOtp !== randomOtp)} className="font-black px-12 h-14 rounded-2xl bg-primary text-white shadow-lg">{wizardStep === 1 ? "Prosegui" : "Acquisisci Contratto"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* WIZARD VERBALE SEMPLIFICATO */}
        <Dialog open={isReportWizardOpen} onOpenChange={setIsReportWizardOpen}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 border-none shadow-2xl overflow-hidden" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4"><div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><ClipboardCheck className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">Finalizzazione Verbale</DialogTitle><p className="text-xs text-primary font-bold uppercase">Step {wizardStep} di 3</p></div></div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-white">
              <div className="p-8 space-y-10">
                {wizardStep === 1 ? (
                  <div className="space-y-8">
                    <h3 className="text-sm font-black uppercase text-slate-400 border-b pb-2">Dati Ispezione Tecnica</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-4">
                        <Label className="text-[10px] font-black uppercase tracking-widest text-primary flex items-center gap-2"><ListFilter className="h-4 w-4" /> Checklist Conformance</Label>
                        {inspectionData.checklist.map((item, idx) => (
                          <div key={idx} className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between gap-4">
                            <span className="text-[10px] font-black uppercase text-slate-700 leading-tight">{item.label}</span>
                            <RadioGroup value={item.status} onValueChange={(v:any)=>{const nl=[...inspectionData.checklist];nl[idx].status=v;setInspectionData({...inspectionData, checklist:nl})}} className="flex gap-2"><div className={cn("px-3 py-1.5 rounded-lg border-2 text-[8px] font-black uppercase cursor-pointer", item.status==='conforme'?"bg-green-600 border-green-600 text-white":"bg-white border-slate-100 text-slate-300")} onClick={()=>item.status!=='conforme'&&(item.status='conforme')}>OK</div><div className={cn("px-3 py-1.5 rounded-lg border-2 text-[8px] font-black uppercase cursor-pointer", item.status==='non_conforme'?"bg-red-600 border-red-600 text-white":"bg-white border-slate-100 text-slate-300")} onClick={()=>item.status!=='non_conforme'&&(item.status='non_conforme')}>NO</div></RadioGroup>
                          </div>
                        ))}
                      </div>
                      <div className="space-y-6">
                        {inspectionData.tamponi.length > 0 && <div className="space-y-3"><p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Tamponi ({inspectionData.tamponi.length})</p>{inspectionData.tamponi.map((t,i)=>(<div key={i} className="p-4 bg-slate-50 border rounded-2xl flex items-center justify-between"><div><p className="text-[10px] font-black text-slate-800 uppercase">{t.analysisName}</p><p className="text-[8px] font-bold text-muted-foreground uppercase">{t.pointDescription}</p></div><FlaskConical className="h-4 w-4 text-primary" /></div>))}</div>}
                        {inspectionData.prelieviAcqua.length > 0 && <div className="space-y-3"><p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Acqua ({inspectionData.prelieviAcqua.length})</p>{inspectionData.prelieviAcqua.map((w,i)=>(<div key={i} className="p-4 bg-slate-50 border rounded-2xl flex items-center justify-between"><div><p className="text-[10px] font-black text-slate-800 uppercase">{w.analysisName}</p><p className="text-[8px] font-bold text-muted-foreground uppercase">{w.pointDescription}</p></div><Droplets className="h-4 w-4 text-blue-500" /></div>))}</div>}
                      </div>
                    </div>
                  </div>
                ) : wizardStep === 2 ? (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between"><h3 className="text-sm font-black uppercase text-slate-400 border-b pb-2">Relazione Tecnica</h3><Button variant="outline" className="rounded-xl font-bold h-10 gap-2" onClick={()=>handleAiPopulate(reportContent)} disabled={isSuggesting}>{isSuggesting?<Loader2 className="h-4 w-4 animate-spin"/>:<Wand2 className="h-4 w-4"/>} Ottimizza AI</Button></div>
                    <Textarea placeholder="Appunti del sopralluogo..." className="min-h-[400px] p-8 rounded-[2rem] border-none bg-slate-50 shadow-inner font-medium text-lg" value={reportContent} onChange={e=>setReportNotes(e.target.value)} />
                  </div>
                ) : (
                  <div className="space-y-8 text-center py-10">
                    <div className="inline-flex p-4 bg-primary/10 text-primary rounded-3xl mb-4"><PenTool className="h-10 w-10" /></div>
                    <h3 className="text-2xl font-black">Sottoscrizione Verbale</h3>
                    <div className="max-w-md mx-auto space-y-8">
                      <Tabs value={signatureMethod} onValueChange={(v:any)=>setSignatureMethod(v)}>
                        <TabsList className="bg-slate-100 p-1 rounded-xl w-full"><TabsTrigger value="grafica" className="flex-1 font-black text-[10px] uppercase">Grafica</TabsTrigger><TabsTrigger value="otp" className="flex-1 font-black text-[10px] uppercase">WhatsApp</TabsTrigger></TabsList>
                      </Tabs>
                      {signatureMethod === 'grafica' ? (
                        <div className="space-y-4 flex flex-col items-center">
                          <div className="bg-slate-50 border-2 border-dashed rounded-3xl w-full h-[250px] overflow-hidden"><canvas ref={canvasRef} width={500} height={250} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} onMouseLeave={stopDrawing} onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={stopDrawing} className="w-full h-full cursor-crosshair touch-none" /></div>
                          <Button variant="ghost" onClick={()=>{const ctx=canvasRef.current?.getContext('2d');ctx?.clearRect(0,0,500,250);setHasSignature(false);}} className="text-[10px] font-black uppercase text-destructive">Pulisci Firma</Button>
                        </div>
                      ) : (
                        <div className="space-y-6">
                          {!otpSent ? <Button className="w-full h-14 bg-primary font-black rounded-2xl shadow-lg" onClick={()=>handleSendOtp('otp')}>Invia Codice WhatsApp</Button> : <div className="space-y-4"><Label className="text-[10px] uppercase font-black">Inserisci Codice Ricevuto</Label><Input placeholder="••••••" className="h-16 text-center text-3xl font-black rounded-2xl tracking-[0.5em] bg-slate-50 border-none" value={enteredOtp} onChange={e=>setEnteredOtp(e.target.value)} maxLength={6} /></div>}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between">
              <Button variant="ghost" className="font-bold" onClick={() => wizardStep > 1 ? setWizardStep(wizardStep - 1) : setIsReportWizardOpen(false)}>{wizardStep === 1 ? "Annulla" : "Indietro"}</Button>
              <Button onClick={() => wizardStep < 3 ? setWizardStep(wizardStep + 1) : handleFinalizeReport()} disabled={wizardStep === 3 && (signatureMethod === 'grafica' ? !hasSignature : enteredOtp !== randomOtp)} className="font-black px-12 h-14 rounded-2xl bg-primary text-white shadow-lg">{wizardStep < 3 ? "Prosegui" : "Finalizza Verbale"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );

  async function handleAiPopulate(notes: string) {
    if (!notes) return;
    setIsSuggesting(true);
    try { const res = await populateInspectionReport({ reportDetails: notes }); setReportNotes(res.populatedReport); }
    catch (e) { toast({ title: "Errore AI", variant: "destructive" }); }
    finally { setIsSuggesting(false); }
  }
}

function DocumentSection({ section, formData, selectedClient, isUploading, setIsUploading, handleInputChange, updateClient, toast, newHaccpCategory, setNewHaccpCategory, newSafetyCategory, setNewSafetyCategory, haccpDocInputRef, safetyDocInputRef, storage }: any) {
  const isHaccp = section === 'haccp';
  const categoriesList = isHaccp ? HACCP_CATEGORIES : SAFETY_CATEGORIES;
  const currentCategory = isHaccp ? newHaccpCategory : newSafetyCategory;
  const setCategory = isHaccp ? setNewHaccpCategory : setNewSafetyCategory;
  const inputRef = isHaccp ? haccpDocInputRef : safetyDocInputRef;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedClient) return;
    setIsUploading(true);
    try {
      const category = isHaccp ? newHaccpCategory : newSafetyCategory;
      const path = `clients/${selectedClient.id}/${section}/${Date.now()}_${file.name}`;
      const url = await uploadFileToStorage(storage, file, path);
      const newDoc: ClientDocument = { id: `DOC-${Date.now()}`, name: file.name, size: (file.size / 1024).toFixed(1) + " KB", url, uploadedAt: format(new Date(), 'dd-MM-yyyy HH:mm'), category, section };
      const updatedDocs = [...(formData.documents || []), newDoc];
      handleInputChange('documents', updatedDocs);
      updateClient(selectedClient.id, { documents: updatedDocs });
      toast({ title: "Documento Caricato" });
    } catch (err) { toast({ title: "Errore Caricamento", variant: "destructive" }); }
    finally { setIsUploading(false); }
  };

  return (
    <div className="space-y-8">
      <Card className="p-6 border-none bg-white shadow-sm rounded-3xl">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
          <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Tipo Documento</Label><Select value={currentCategory} onValueChange={setCategory}><SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold uppercase text-[10px]"><SelectValue /></SelectTrigger><SelectContent>{categoriesList.map(cat => <SelectItem key={cat} value={cat} className="font-bold uppercase text-[10px]">{cat}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">File PDF</Label><Button variant="outline" className="w-full h-11 border-dashed rounded-xl gap-2 font-black text-[11px] uppercase border-primary/30 text-primary" onClick={() => inputRef.current?.click()} disabled={isUploading}>{isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Carica Documento</Button><input type="file" className="hidden" ref={inputRef} accept=".pdf" onChange={handleUpload} /></div>
        </div>
      </Card>
      <div className="space-y-10">
        {categoriesList.map(category => {
          const docs = (formData.documents || []).filter((d: any) => d.section === section && d.category === category);
          if (docs.length === 0) return null;
          return (
            <div key={category} className="space-y-4">
              <h4 className="text-xs font-black uppercase text-slate-400 tracking-widest px-2">{category}</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {docs.map((doc: any) => (
                  <Card key={doc.id} className="p-4 border-none shadow-sm bg-white flex items-center justify-between group rounded-2xl">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-slate-50 rounded-lg text-primary"><FileText className="h-5 w-5" /></div>
                      <div><p className="text-xs font-bold text-slate-700 uppercase">{doc.name}</p><p className="text-[9px] font-black text-slate-400 uppercase">{doc.size} • {doc.uploadedAt}</p></div>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity"><Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => window.open(doc.url, '_blank')}><Eye className="h-4 w-4" /></Button><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => { const next = formData.documents?.filter((d:any) => d.id !== doc.id); handleInputChange('documents', next); updateClient(selectedClient!.id, { documents: next }); toast({ title: "Documento Rimosso" }); }}><Trash2 className="h-4 w-4" /></Button></div>
                  </Card>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
