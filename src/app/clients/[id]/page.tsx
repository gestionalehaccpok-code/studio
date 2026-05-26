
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
  X,
  Plus,
  Edit2,
  Percent,
  FileSpreadsheet,
  Scan,
  Import,
  StickyNote,
  Paperclip,
  ChevronUp,
  ChevronDown,
  CalendarDays,
  CalendarRange,
  Copy,
  UserPlus,
  ShieldCheck,
  LayoutGrid,
  Info,
  Printer,
  FileDown,
  Download,
  PlayCircle,
  FileEdit,
  CalendarPlus,
  Save,
  MessageSquare,
  ListChecks,
  RotateCcw,
  Ban,
  FolderPlus
} from "lucide-react";
import { useState, useMemo, useEffect, useRef, use } from "react";
import { useRouter } from "next/navigation";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useInspections } from "@/lib/contexts/InspectionsContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useWorkPlans } from "@/lib/contexts/WorkPlansContext";
import { useUser, useStorage, useMemoFirebase } from "@/firebase";
import { useToast } from "@/hooks/use-toast";
import { Client, ClientDocument, InspectionReport, Contract, ContractLineItem, InspectionData, ChecklistItem, TraineeInfo, Installment, OperationalChecklistItem, Service, IntegrationEntry } from "@/lib/types";
import ClientForm from "@/components/clients/ClientForm";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { format, parseISO, startOfMonth, endOfMonth, addMonths, isWithinInterval, startOfDay, endOfDay, parse, isBefore, isValid } from "date-fns";
import { cn } from "@/lib/utils";
import { uploadFileToStorage, deleteFileFromStorage } from "@/lib/storage-utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { populateInspectionReport } from "@/ai/flows/ai-inspection-report-populator";
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { sendOtpEmail, sendDocumentNotificationEmail } from "@/app/lib/mail-actions";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { downloadPdf } from "@/lib/pdf-export";
import * as XLSX from 'xlsx';

export default function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { clients, updateClient } = useClients();
  const { jobs, updateJob, addJob } = useJobs();
  const { reports, addReport } = useInspections();
  const { workPlans, updateWorkPlan } = useWorkPlans();
  const { addNotification } = useNotifications();
  const { services: catalogServices, categories: catalogCategories, mailSettings, companySettings, inspectionSettings, checklistTemplates } = useServices();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const storage = useStorage();
  const { toast } = useToast();

  const [isMounted, setIsMounted] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [formData, setFormData] = useState<Partial<Client>>({});
  const [activeTab, setActiveTab] = useState("info");
  
  useEffect(() => { setIsMounted(true); }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser || !users.length) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => {
    if (!currentUserProfile) return false;
    return currentUserProfile.role === 'superadmin' || currentUserProfile.role === 'ufficio' || currentUserProfile.email === 'vinsystem@chemichal.net';
  }, [currentUserProfile]);

  const safeFormatDate = (dateStr: string) => {
    if (!dateStr) return "—";
    try {
      if (dateStr.includes('-')) {
        const parts = dateStr.split('-');
        if (parts[0].length === 4) {
          const d = parseISO(dateStr);
          if (isValid(d)) return format(d, "dd-MM-yyyy");
        }
      }
      return dateStr;
    } catch (e) { return dateStr; }
  };

  const selectedClient = useMemo(() => clients.find(c => c.id === id), [clients, id]);
  const clientContracts = useMemo(() => jobs.filter(j => j.clientId === id && j.status !== 'scheduled'), [jobs, id]);
  const clientReports = useMemo(() => reports.filter(r => r.clientId === id), [reports, id]);

  useEffect(() => { if (selectedClient) setFormData({ ...selectedClient }); }, [selectedClient]);

  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const selectedViewContract = useMemo(() => jobs.find(j => j.id === viewingContractId), [jobs, viewingContractId]);
  const selectedViewClient = useMemo(() => clients.find(c => c.id === selectedViewContract?.clientId), [clients, selectedViewContract]);
  const currentLogo = companySettings.logoUrl || PlaceHolderImages.find(img => img.id === 'chemichal-logo')?.imageUrl;

  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [targetTemplateContractId, setTargetTemplateContractId] = useState<string | null>(null);
  const [targetTemplateItemIdx, setTargetTemplateItemIdx] = useState<number | 'global' | null>(null);
  const [newCheckLabels, setNewCheckLabels] = useState<Record<string, string>>({});
  const [detailOfficeNotes, setDetailOfficeNotes] = useState("");
  const [detailTechnicalDeadline, setDetailTechnicalDeadline] = useState("");
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const detailAttachmentInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (selectedViewContract) { setDetailOfficeNotes(selectedViewContract.officeNotes || ""); setDetailTechnicalDeadline(selectedViewContract.technicalDeadline || ""); }
  }, [selectedViewContract]);

  const handleToggleChecklistItem = (contractId: string, itemIdx: number | 'global', checklistId: string) => {
    const job = jobs.find(j => j.id === contractId); if (!job || !currentUserProfile) return;
    let updatedItems = job.items ? JSON.parse(JSON.stringify(job.items)) : [];
    let updatedGlobalChecklist = job.globalChecklist ? JSON.parse(JSON.stringify(job.globalChecklist)) : [];
    if (itemIdx === 'global') {
      updatedGlobalChecklist = updatedGlobalChecklist.map((chk: any) => {
        if (chk.id === checklistId) {
          const isDone = !chk.completed;
          return { ...chk, completed: isDone, completedAt: isDone ? format(new Date(), 'dd-MM-yyyy HH:mm') : null, completedBy: isDone ? currentUserProfile.name : null };
        }
        return chk;
      });
    }
    updateJob(contractId, { items: updatedItems, globalChecklist: updatedGlobalChecklist });
  };

  const handleSaveDetailNotes = () => {
    if (!selectedViewContract) return;
    setIsSavingNotes(true); updateJob(selectedViewContract.id, { officeNotes: detailOfficeNotes, technicalDeadline: detailTechnicalDeadline });
    setTimeout(() => { setIsSavingNotes(false); toast({ title: "Dati salvati" }); }, 500);
  };

  const handleUploadDetailAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file || !selectedViewContract) return;
    setIsUploadingAttachment(true);
    try {
      const path = `attachments/${selectedViewContract.id}/${Date.now()}_${file.name}`;
      const url = await uploadFileToStorage(storage, file, path);
      const next = [...(selectedViewContract.attachments || []), { name: file.name, size: (file.size / 1024).toFixed(1) + " KB", url }];
      updateJob(selectedViewContract.id, { attachments: next });
      toast({ title: "Allegato caricato" });
    } catch (err) { toast({ title: "Errore caricamento", variant: "destructive" }); }
    finally { setIsUploadingAttachment(false); if (detailAttachmentInputRef.current) detailAttachmentInputRef.current.value = ""; }
  };

  const handleImportChecklistTemplate = (template: ChecklistTemplate) => {
    if (!targetTemplateContractId || targetTemplateItemIdx === null) return;
    const job = jobs.find(j => j.id === targetTemplateContractId); if (!job) return;
    const newItems = template.items.map(l => ({ id: `CHK-TPL-${Math.random()}`, label: l, completed: false }));
    if (targetTemplateItemIdx === 'global') updateJob(targetTemplateContractId, { globalChecklist: [...(job.globalChecklist || []), ...newItems] });
    setIsTemplateModalOpen(false); toast({ title: "Template Importato" });
  };

  if (!isMounted || !selectedClient) return <DashboardLayout><div className="flex items-center justify-center h-64"><Loader2 className="animate-spin" /></div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4"><Button variant="ghost" size="icon" className="h-12 w-12 rounded-2xl bg-white shadow-sm" onClick={() => router.push('/clients')}><ArrowLeft className="h-6 w-6" /></Button><div><div className="flex items-center gap-3"><h1 className="text-3xl font-black tracking-tighter uppercase">{selectedClient.name}</h1><Badge className="bg-primary/5 text-primary">{selectedClient.id}</Badge></div><p className="text-muted-foreground font-medium text-sm flex items-center gap-2 mt-1"><MapPin className="h-3.5 w-3.5" /> {selectedClient.address}, {selectedClient.city}</p></div></div>
          <Button onClick={() => updateClient(selectedClient.id, formData)} className="gap-2 rounded-xl h-11 px-8 font-black shadow-lg shadow-primary/20"><Check className="h-4 w-4" /> Salva Modifiche</Button>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
          <Card className="bg-white border-none shadow-sm rounded-[2rem] overflow-hidden">
            <TabsList className="bg-transparent h-16 p-0 border-b w-full justify-start px-8">
              <TabsTrigger value="info" className="h-16 px-8 font-black uppercase text-[11px] tracking-widest">Anagrafica</TabsTrigger>
              <TabsTrigger value="contratti" className="h-16 px-8 font-black uppercase text-[11px] tracking-widest">Contratti</TabsTrigger>
              <TabsTrigger value="verbali" className="h-16 px-8 font-black uppercase text-[11px] tracking-widest">Verbali</TabsTrigger>
            </TabsList>
          </Card>

          <TabsContent value="info"><Card className="border-none shadow-sm bg-white rounded-[3rem] p-12"><ClientForm formData={formData} setFormData={setFormData} isEdit /></Card></TabsContent>
          
          <TabsContent value="contratti">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">{clientContracts.map(c => (
              <Card key={c.id} className="p-6 border-none shadow-sm bg-white hover:ring-2 ring-primary/5 rounded-[2rem] flex flex-col gap-6">
                <div className="flex items-center justify-between"><div className="p-3 bg-slate-50 text-primary rounded-2xl border"><FileBadge className="h-6 w-6" /></div><Badge variant="outline" className="text-[8px] font-black uppercase">{c.status}</Badge></div>
                <div className="space-y-2"><p className="font-black text-sm text-slate-800 uppercase">{c.id}</p><p className="text-sm font-black text-slate-700">€{c.value.toLocaleString('it-IT')}</p></div>
                <div className="grid grid-cols-2 gap-2 mt-2"><Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 border-primary text-primary" onClick={() => setViewingContractId(c.id)}><Eye className="h-4 w-4" /> Anteprima</Button></div>
              </Card>
            ))}</div>
          </TabsContent>
        </Tabs>

        {/* Modal Dettaglio Pratica Sincronizzata */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div>
                  <div><DialogTitle className="text-2xl font-black tracking-tight">{selectedViewContract?.id}</DialogTitle><DialogDescription className="font-bold text-[10px] uppercase text-primary mt-1 tracking-widest">Dettaglio Pratica Contrattuale</DialogDescription></div>
                </div>
                <div className="flex gap-3"><Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={() => {}}><Printer className="h-4 w-4" /> Stampa</Button><Badge className="bg-green-600 text-white text-[10px] uppercase">{selectedViewContract?.status}</Badge></div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col">
              <Tabs defaultValue="info" className="flex-1 flex flex-col min-h-0">
                <div className="px-8 border-b bg-white"><TabsList className="bg-transparent border-none p-0 h-14"><TabsTrigger value="info" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px]">Dettagli Tecnici</TabsTrigger>{isAdminOrOffice && <TabsTrigger value="management" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px]">Lavorazione Ufficio</TabsTrigger>}<TabsTrigger value="preview" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px]">Anteprima Documento</TabsTrigger></TabsList></div>
                <TabsContent value="info" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col min-h-0">
                  <ScrollArea className="flex-1 p-10"><div className="max-w-5xl mx-auto space-y-10 pb-20"><div className="grid grid-cols-1 md:grid-cols-2 gap-8"><Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4"><h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><Building2 className="h-3 w-3" /> Anagrafica Cliente</h4><div><p className="font-black text-lg text-slate-800 uppercase">{selectedViewClient?.name}</p><p className="text-[10px] font-bold text-slate-500 uppercase">{selectedViewClient?.address}, {selectedViewClient?.city}</p></div></Card><Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4"><h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><History className="h-3 w-3" /> Timeline Pratica</h4><div className="grid grid-cols-2 gap-4"><div><p className="text-[9px] font-black text-slate-400 uppercase">Sottoscrizione</p><p className="font-bold text-xs">{safeFormatDate(selectedViewContract?.startDate || "")}</p></div><div><p className="text-[9px] font-black text-primary uppercase">Scadenza Tecnica</p><p className="font-black text-xs text-primary">{safeFormatDate(selectedViewContract?.technicalDeadline || "")}</p></div></div></Card></div><div className="grid grid-cols-1 md:grid-cols-2 gap-8"><Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4"><h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><MessageSquare className="h-3 w-3" /> Note Comunicazioni Ufficio</h4><div className="p-4 bg-slate-50 rounded-2xl border border-dashed text-xs font-medium text-slate-600 italic whitespace-pre-wrap">{selectedViewContract?.officeNotes || "Nessuna nota acquisita."}</div></Card><Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4"><div className="flex items-center justify-between border-b pb-2"><h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><Paperclip className="h-3 w-3" /> Allegati Pratica</h4>{isAdminOrOffice && (<Button variant="outline" size="sm" className="h-6 rounded-lg font-black text-[8px] uppercase gap-1 border-primary text-primary" onClick={() => detailAttachmentInputRef.current?.click()} disabled={isUploadingAttachment}><Upload className="h-2.5 w-2.5" /> Aggiungi</Button>)}<input type="file" className="hidden" ref={detailAttachmentInputRef} onChange={handleUploadDetailAttachment} /></div><div className="space-y-2">{selectedViewContract?.attachments?.map((file: any, i: number) => (<div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl group"><div className="flex items-center gap-3 cursor-pointer flex-1" onClick={() => file.url && window.open(file.url, '_blank')}><FileText className="h-4 w-4 text-primary" /><div className="flex flex-col"><span className="text-xs font-bold text-slate-700 truncate max-w-[180px]">{file.name}</span><span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span></div></div></div>))}</div></Card></div></div></ScrollArea>
                </TabsContent>
                <TabsContent value="management" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col min-h-0"><ScrollArea className="flex-1 p-10"><div className="max-w-5xl mx-auto space-y-12"><Card className="border-none shadow-md bg-white rounded-[2rem] overflow-hidden"><CardHeader className="bg-slate-50/80 border-b py-4"><div className="flex items-center gap-3"><div className="p-2 bg-blue-600 text-white rounded-xl shadow-sm"><Users className="h-5 w-5" /></div><div><CardTitle className="text-sm font-black uppercase tracking-tight">Assegnazione Team Operativo</CardTitle></div></div></CardHeader><CardContent className="p-6"><div className="grid grid-cols-2 md:grid-cols-4 gap-4">{users.filter(u => u.role === 'ufficio' || u.role === 'superadmin').map(u => (<div key={u.id} className={cn("flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer hover:bg-slate-50", (selectedViewContract?.globalAssignedToIds || []).includes(u.id) ? "border-blue-600 bg-blue-50" : "border-slate-100")} onClick={() => {}}><Checkbox checked={(selectedViewContract?.globalAssignedToIds || []).includes(u.id)} /><div className="flex flex-col min-w-0"><span className="text-xs font-black text-slate-700 uppercase truncate">{u.name}</span><span className="text-[8px] font-bold text-muted-foreground uppercase">{u.role}</span></div></div>))}</div></CardContent></Card>
                  <div className="space-y-6"><div className="flex items-center justify-between border-b pb-3"><h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><ShieldCheck className="h-4 w-4" /> Checklist Amministrativa Globale</h4><Button variant="ghost" size="sm" className="h-7 text-[9px] font-black uppercase text-primary" onClick={() => { setTargetTemplateContractId(selectedViewContract!.id); setTargetTemplateItemIdx('global'); setIsTemplateModalOpen(true); }}><FolderPlus className="h-3 w-3 mr-1" /> Importa Template</Button></div><div className="space-y-3"><div className="flex gap-2 max-w-2xl"><Input placeholder="Nuovo compito..." className="h-10 text-xs shadow-inner" value={newCheckLabels[`${selectedViewContract?.id}-global`] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [`${selectedViewContract?.id}-global`]: e.target.value })} /><Button size="sm" className="h-10 w-10 p-0 font-black"><Plus className="h-4 w-4" /></Button></div><div className="grid grid-cols-1 md:grid-cols-2 gap-4">{selectedViewContract?.globalChecklist?.map((item, cIdx) => (<div key={item.id} className={cn("flex items-center gap-4 p-4 rounded-2xl border transition-all shadow-sm group", item.completed ? "bg-green-50/50 border-green-100" : "bg-white border-slate-100")}><Checkbox checked={item.completed} onCheckedChange={() => handleToggleChecklistItem(selectedViewContract!.id, 'global', item.id)} /><div className="flex-1"><p className={cn("text-xs font-bold uppercase", item.completed && "line-through text-slate-400")}>{item.label}</p></div></div>))}</div></div></div>
                </div></ScrollArea></TabsContent>
                <TabsContent value="preview" className="flex-1 overflow-hidden m-0 p-0 bg-slate-200/50 data-[state=active]:flex data-[state=active]:flex-col min-h-0"><ScrollArea className="flex-1 w-full"><div className="p-10 flex flex-col items-center pb-20"><div id="contract-graphical-view" className="w-full max-w-[210mm] bg-white shadow-2xl p-[15mm] min-h-[297mm] text-slate-800 flex flex-col font-serif relative box-border rounded-lg"><div className="flex justify-between items-start border-b-2 border-primary pb-8 mb-10"><div className="space-y-2">{currentLogo && <img src={currentLogo} alt="Logo" width="160" className="mb-4 object-contain" />}<h2 className="text-2xl font-black text-primary uppercase leading-tight">{companySettings.name}</h2><div className="text-[9px] font-medium leading-relaxed text-slate-500 max-w-[300px]">Sede Legale: {companySettings.legalAddress}, {companySettings.city} ({companySettings.province})<br />P.IVA {companySettings.vatNumber} - Numero Verde {companySettings.phone}<br />Email: {companySettings.email} - Web: {companySettings.website}</div></div><div className="text-right space-y-1"><h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900 leading-none">Contratto Servizi</h1><p className="text-sm font-black text-primary uppercase tracking-widest">Protocollo: {selectedViewContract?.id}</p><p className="text-[10px] font-bold text-slate-400">Data Sottoscrizione: {safeFormatDate(selectedViewContract?.startDate || "")}</p></div></div><div className="grid grid-cols-2 gap-12 mb-12"><div className="space-y-3"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Committente</h3><div className="space-y-1"><p className="text-lg font-black text-slate-800 uppercase">{selectedViewClient?.name}</p><p className="text-[10px] font-medium text-slate-600">Sede Operativa: {selectedViewClient?.address}, {selectedViewClient?.city}</p><p className="text-[10px] font-medium text-slate-600">P.IVA / C.F.: {selectedViewClient?.vatNumber}</p><p className="text-[10px] font-medium text-slate-600">Email: {selectedViewClient?.email}</p></div></div><div className="space-y-3 text-right"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Incaricato</h3><p className="text-sm font-black text-slate-800 uppercase">{users.find(u => u.id === selectedViewContract?.createdBy)?.name}</p><p className="text-[10px] font-medium text-slate-500 mt-1">{companySettings.name}</p></div></div></div></div></ScrollArea></TabsContent>
              </Tabs>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal Template Checklist */}
        <Dialog open={isTemplateModalOpen} onOpenChange={setIsTemplateModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden"><DialogHeader className="p-8 border-b bg-slate-50/50"><DialogTitle className="text-2xl font-black uppercase flex items-center gap-3"><ListChecks className="h-8 w-8 text-primary" /> Seleziona Template</DialogTitle></DialogHeader><div className="p-8 space-y-4 max-h-[60vh] overflow-y-auto">{checklistTemplates.map(tpl => (<Card key={tpl.id} className="p-5 rounded-2xl border-2 border-transparent bg-slate-50/50 hover:bg-white hover:border-primary/20 hover:shadow-md transition-all cursor-pointer group" onClick={() => handleImportChecklistTemplate(tpl)}><div className="flex items-center justify-between"><div><h4 className="font-black uppercase text-sm text-slate-800">{tpl.name}</h4><p className="text-[10px] font-bold text-muted-foreground uppercase">{tpl.items.length} voci</p></div><Plus className="h-5 w-5 text-slate-300 group-hover:text-primary" /></div></Card>))}</div></DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
