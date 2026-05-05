
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Bell, 
  Check, 
  Archive, 
  Trash2, 
  Calendar, 
  User, 
  Building2, 
  AlertTriangle, 
  Clock,
  ExternalLink,
  ChevronRight,
  Info,
  CheckCircle2,
  X,
  Search,
  Filter,
  Users,
  Briefcase,
  Send,
  MessageCircle,
  CornerDownRight,
  CalendarClock,
  Settings2,
  Euro,
  RefreshCw,
  PlayCircle,
  Upload,
  FileText,
  Loader2,
  Paperclip,
  Phone,
  Mail
} from "lucide-react";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useUser, useStorage } from "@/firebase";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useMemo, useState, useRef } from "react";
import { cn } from "@/lib/utils";
import { Notification, Installment, PaymentStatus, OperationalChecklistItem, ResolutionEntry } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { format, parseISO, addMonths, isValid } from "date-fns";
import { uploadFileToStorage } from "@/lib/storage-utils";

export default function NotificationsPage() {
  const { notifications, updateStatus, deleteNotification, markAsRead, markAllAsRead, clearAll, addReply } = useNotifications();
  const { user: authUser } = useUser();
  const { users } = useUsers();
  const { jobs, updateJob } = useJobs();
  const { clients } = useClients();
  const { services: catalogServices } = useServices();
  const storage = useStorage();
  const { toast } = useToast();
  
  const [activeTab, setActiveTab] = useState<'pending' | 'completed' | 'archived'>('pending');
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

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

  // Resolution Modal State
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
  const [targetResolveNotif, setTargetResolveNotif] = useState<Notification | null>(null);
  const [resolveMessage, setResolveMessage] = useState("");
  const [resolveFiles, setResolveFiles] = useState<Array<{ name: string, size: string, file: File }>>([]);
  const [isResolving, setIsResolving] = useState(false);
  const resolutionFileInputRef = useRef<HTMLInputElement>(null);

  const FREQUENCY_OPTIONS = useMemo(() => Array.from({ length: 60 }, (_, i) => i + 1), []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio';

  const filteredNotifications = useMemo(() => {
    return notifications
      .filter(n => {
        const matchesTab = n.status === activeTab;
        const matchesSearch = n.message.toLowerCase().includes(searchQuery.toLowerCase()) || 
                             n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                             (n.metadata?.clientName || "").toLowerCase().includes(searchQuery.toLowerCase());
        const matchesType = typeFilter === "all" || n.type === typeFilter;
        return matchesTab && matchesSearch && matchesType;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [notifications, activeTab, searchQuery, typeFilter]);

  const getIcon = (type: string) => {
    switch (type) {
      case 'rectification': return <AlertTriangle className="h-5 w-5 text-amber-600" />;
      case 'suspension': return <X className="h-5 w-5 text-red-600" />;
      case 'status_change': return <CheckCircle2 className="h-5 w-5 text-green-600" />;
      case 'system': return <Send className="h-5 w-5 text-blue-600" />;
      default: return <Info className="h-5 w-5 text-blue-600" />;
    }
  };

  const handleSendReply = (notifId: string) => {
    if (!replyText.trim() || !currentUserProfile) return;
    
    addReply(notifId, replyText.trim(), currentUserProfile.id, currentUserProfile.name);
    setReplyText("");
    setReplyingTo(null);
    toast({ title: "Risposta Inviata", description: "La comunicazione è stata aggiornata." });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newList = [...resolveFiles];
    for (let i = 0; i < files.length; i++) {
      newList.push({
        name: files[i].name,
        size: (files[i].size / 1024).toFixed(1) + " KB",
        file: files[i]
      });
    }
    setResolveFiles(newList);
  };

  const handleConfirmResolution = async () => {
    if (!targetResolveNotif || !resolveMessage.trim() || !currentUserProfile) return;
    const contractId = targetResolveNotif.metadata?.contractId;
    if (!contractId) return;

    setIsResolving(true);
    try {
      const job = jobs.find(j => j.id === contractId);
      if (!job) throw new Error("Contratto non trovato");

      // 1. Upload files
      const uploadedFiles = [];
      for (const item of resolveFiles) {
        const path = `resolutions/${contractId}/${Date.now()}_${item.name}`;
        const url = await uploadFileToStorage(storage, item.file, path);
        uploadedFiles.push({ name: item.name, size: item.size, url });
      }

      // 2. Create resolution entry
      const resolution: ResolutionEntry = {
        id: `RES-${Date.now()}`,
        message: resolveMessage.trim(),
        files: uploadedFiles,
        authorId: currentUserProfile.id,
        authorName: currentUserProfile.name,
        createdAt: format(new Date(), 'dd-MM-yyyy HH:mm')
      };

      // 3. Update contract items from suspended to in_progress
      const nextItems = (job.items || []).map(it => {
        if (it.status === 'suspended') return { ...it, status: 'in_progress' as const };
        return it;
      });

      const nextResolutions = [...(job.resolutions || []), resolution];

      updateJob(contractId, { 
        items: nextItems, 
        resolutions: nextResolutions,
        globalStatus: job.globalStatus === 'pending' ? 'in_progress' : job.globalStatus
      });

      // 4. Update notification
      updateStatus(targetResolveNotif.id, 'completed');
      markAsRead(targetResolveNotif.id);

      toast({ title: "Sospensione Risolta", description: "La pratica è stata riportata in lavorazione." });
      setIsResolveModalOpen(false);
      setResolveMessage("");
      setResolveFiles([]);
    } catch (err) {
      toast({ title: "Errore", description: "Impossibile risolvere la sospensione.", variant: "destructive" });
    } finally {
      setIsResolving(false);
    }
  };

  const openManageModal = (n: Notification) => {
    const contractId = n.metadata?.contractId;
    if (!contractId) return;

    const job = jobs.find(j => j.id === contractId);
    if (!job || !job.items) {
      toast({ title: "Errore", description: "Pratica non trovata o non più disponibile.", variant: "destructive" });
      return;
    }

    const itemIdx = job.items.findIndex(it => 
      it.name === n.metadata?.serviceName && 
      it.plannedDeadline === n.metadata?.deadline
    );

    if (itemIdx === -1) {
      toast({ title: "Attenzione", description: "Scadenza specifica non individuata nella pratica. Potrebbe essere già stata modificata.", variant: "destructive" });
      return;
    }

    const item = job.items[itemIdx];
    const client = clients.find(c => c.id === job.clientId);
    const consultantId = client?.assignedUserIds?.find(id => {
      const u = users.find(x => x.id === id);
      return u && (u.role === 'consulente' || u.role === 'capo area');
    });
    const consultant = users.find(u => u.id === consultantId);
    const service = catalogServices.find(s => s.id === item.serviceId);
    const trainee = item.trainees && item.trainees.length > 0 ? item.trainees[0] : null;

    const manageItem = {
      uniqueId: `${job.id}-${itemIdx}`,
      jobId: job.id, 
      itemIndex: itemIdx,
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
      assignmentNotes: item.assignmentNotes || "",
      suggestedPoint: item.suggestedPoint || "",
      originalItem: item
    };

    setSelectedManageItem(manageItem);
    setNewStatus(manageItem.status);
    setEditDeadline(manageItem.deadline);
    setEditPrice(manageItem.price.toString());
    const movementDuration = item.duration?.toString() || (service?.duration && service.duration !== 'none' ? service.duration : "12");
    setEditDuration(movementDuration);
    setEditNotes(manageItem.assignmentNotes || "");
    setEditSuggestedPoint(manageItem.suggestedPoint || "");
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
    toast({ title: "Scadenza Aggiornata", description: "Le modifiche sono state applicate correttamente." });
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Centro Notifiche</h1>
            <p className="text-muted-foreground font-medium">
              {isAdminOrOffice 
                ? "Gestione centrale delle richieste e comunicazioni operative." 
                : "Monitoraggio delle tue segnalazioni e aggiornamenti sulle lavorazioni."}
            </p>
          </div>
          <div className="flex bg-white p-1 rounded-xl shadow-sm border">
            <Button 
              variant={activeTab === 'pending' ? 'default' : 'ghost'} 
              size="sm" 
              className="rounded-lg font-black text-[10px] uppercase"
              onClick={() => setActiveTab('pending')}
            >
              Pendenti ({notifications.filter(n => n.status === 'pending').length})
            </Button>
            <Button 
              variant={activeTab === 'completed' ? 'default' : 'ghost'} 
              size="sm" 
              className="rounded-lg font-black text-[10px] uppercase"
              onClick={() => setActiveTab('completed')}
            >
              Gestite
            </Button>
            <Button 
              variant={activeTab === 'archived' ? 'default' : 'ghost'} 
              size="sm" 
              className="rounded-lg font-black text-[10px] uppercase"
              onClick={() => setActiveTab('archived')}
            >
              Archivio
            </Button>
          </div>
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="flex flex-col md:flex-row gap-4 items-end">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Cerca per cliente, servizio o contenuto..." 
                className="pl-9 h-12 border-none bg-slate-50 shadow-inner rounded-xl text-sm font-bold"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="w-full md:w-[220px] space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Filtra per Tipo</Label>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner text-xs font-bold">
                  <SelectValue placeholder="Tutti i tipi" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutte le notifiche</SelectItem>
                  <SelectItem value="system">Nuove Acquisizioni</SelectItem>
                  <SelectItem value="suspension">Sospensioni</SelectItem>
                  <SelectItem value="rectification">Rettifiche</SelectItem>
                  <SelectItem value="status_change">Aggiornamenti Stato</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 gap-4">
          {filteredNotifications.map((n) => (
            <Card 
              key={n.id} 
              className={cn(
                "border-none shadow-sm overflow-hidden transition-all hover:ring-2 ring-primary/5",
                !n.read ? "bg-blue-50/30" : "bg-white"
              )}
            >
              <div className="p-6 flex flex-col md:flex-row items-start gap-6">
                <div className={cn(
                  "p-3 rounded-2xl shrink-0",
                  n.type === 'rectification' ? "bg-amber-100 text-amber-600" :
                  n.type === 'suspension' ? "bg-red-100 text-red-600" :
                  n.type === 'status_change' ? "bg-green-100 text-green-600" :
                  n.type === 'system' ? "bg-blue-100 text-blue-600" :
                  "bg-blue-100 text-blue-600"
                )}>
                  {getIcon(n.type)}
                </div>
                
                <div className="flex-1 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[8px] font-black uppercase bg-white border-slate-200">
                          {n.type === 'rectification' ? 'Richiesta Rettifica' : 
                           n.type === 'suspension' ? 'Sospensione Lavorazione' : 
                           n.type === 'status_change' ? 'Aggiornamento Stato' : 
                           n.type === 'system' ? 'Nuova Acquisizione' :
                           'Notifica Sistema'}
                        </Badge>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{n.createdAt}</span>
                      </div>
                      <h3 className="text-lg font-black tracking-tight uppercase text-slate-800">{n.title}</h3>
                    </div>
                    
                    <div className="flex gap-2">
                      {n.type === 'rectification' && isAdminOrOffice && (
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="h-8 rounded-lg font-black text-[9px] uppercase border-primary text-primary hover:bg-primary/5"
                          onClick={() => openManageModal(n)}
                        >
                          <CalendarClock className="h-3 w-3 mr-1" /> Gestisci Scadenza
                        </Button>
                      )}

                      {n.type === 'suspension' && n.status === 'pending' && (
                        <Button 
                          size="sm" 
                          variant="default" 
                          className="h-8 rounded-lg font-black text-[9px] uppercase shadow-md shadow-primary/20"
                          onClick={() => { setTargetResolveNotif(n); setIsResolveModalOpen(true); }}
                        >
                          <PlayCircle className="h-3 w-3 mr-1" /> Risolvi Sospensione
                        </Button>
                      )}

                      {!n.read && (
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          className="h-8 rounded-lg font-black text-[9px] uppercase text-primary hover:bg-primary/5"
                          onClick={() => markAsRead(n.id)}
                        >
                          Segna come letto
                        </Button>
                      )}

                      {isAdminOrOffice && (
                        <>
                          {n.status === 'pending' && (
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="h-8 rounded-lg font-black text-[9px] uppercase border-green-200 text-green-600 hover:bg-green-50"
                              onClick={() => { updateStatus(n.id, 'completed'); markAsRead(n.id); }}
                            >
                              <Check className="h-3 w-3 mr-1" /> Completa
                            </Button>
                          )}
                          {n.status !== 'archived' && (
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="h-8 rounded-lg font-black text-[9px] uppercase border-slate-200 text-slate-500 hover:bg-slate-50"
                              onClick={() => { updateStatus(n.id, 'archived'); markAsRead(n.id); }}
                            >
                              <Archive className="h-3 w-3 mr-1" /> Archivia
                            </Button>
                          )}
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            className="h-8 w-8 p-0 rounded-lg text-destructive hover:bg-red-50"
                            onClick={() => deleteNotification(n.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-sm text-slate-600 font-medium leading-relaxed whitespace-pre-wrap">
                    {n.message}
                  </div>

                  {n.metadata?.traineeName && (
                    <div className="px-4 py-2 bg-blue-50 border border-blue-100 rounded-xl w-fit flex items-center gap-2">
                      <Users className="h-3.5 w-3.5 text-primary" />
                      <span className="text-[10px] font-black uppercase text-primary">Corsista: {n.metadata.traineeName}</span>
                    </div>
                  )}

                  {n.metadata?.reply && (
                    <div className="mt-4 p-4 bg-primary/[0.03] border border-primary/10 rounded-2xl relative animate-in slide-in-from-top-2">
                      <div className="absolute -top-3 left-6 px-2 bg-white text-[9px] font-black uppercase text-primary border rounded-full flex items-center gap-1.5 shadow-sm">
                        <CornerDownRight className="h-2.5 w-2.5" /> Risposta del Consulente
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase text-slate-500">{n.metadata.reply.authorName}</span>
                          <span className="text-[9px] font-bold text-slate-400">{n.metadata.reply.createdAt}</span>
                        </div>
                        <p className="text-sm font-medium text-slate-700 italic">"{n.metadata.reply.message}"</p>
                      </div>
                    </div>
                  )}

                  {replyingTo === n.id && (
                    <div className="mt-4 space-y-3 animate-in slide-in-from-top-4 duration-300">
                      <Label className="text-[10px] font-black uppercase text-primary ml-1">Tua Risposta / Chiarimento</Label>
                      <Textarea 
                        placeholder="Inserisci qui i chiarimenti richiesti o conferma l'integrazione dei dati..."
                        className="min-h-[100px] rounded-2xl border-primary/20 bg-slate-50 shadow-inner"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                      />
                      <div className="flex justify-end">
                        <Button 
                          className="rounded-xl font-black text-xs uppercase h-10 gap-2 shadow-lg shadow-primary/20"
                          onClick={() => handleSendReply(n.id)}
                          disabled={!replyText.trim()}
                        >
                          Invia Risposta <Send className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  )}

                  {n.metadata && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                      {n.metadata.clientName && (
                        <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase">
                          <Building2 className="h-3 w-3 text-primary" />
                          <span>{n.metadata.clientName}</span>
                        </div>
                      )}
                      {n.metadata.serviceName && (
                        <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase">
                          <Briefcase className="h-3 w-3 text-primary" />
                          <span>{n.metadata.serviceName}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase">
                        <User className="h-3.5 w-3.5 text-primary" />
                        <span>{n.metadata.authorName ? `Segnalata da: ${n.metadata.authorName}` : 'Sistema'}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ))}

          {filteredNotifications.length === 0 && (
            <div className="flex flex-col items-center justify-center h-64 text-center bg-white rounded-[2.5rem] shadow-sm border border-dashed">
              <div className="p-6 bg-slate-50 rounded-full mb-4">
                <Bell className="h-12 w-12 opacity-10" />
              </div>
              <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Nessuna notifica presente</p>
              <p className="text-xs text-muted-foreground italic">Non ci sono aggiornamenti per questa sezione.</p>
            </div>
          )}
        </div>

        {/* MODALE GESTIONE SCADENZA */}
        <Dialog open={isManageModalOpen} onOpenChange={setIsManageModalOpen}>
          <DialogContent className="sm:max-w-[750px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Settings2 className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black">Gestione Scadenza Oggetto di Rettifica</DialogTitle>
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
                      <div className="space-y-2">
                        <Label className="text-[10px] uppercase text-slate-400">Data Scadenza Rettificata</Label>
                        <Input type="date" value={editDeadline} onChange={e=>setEditDeadline(e.target.value)} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-[10px] uppercase text-slate-400">Costo (€)</Label>
                        <Input type="number" value={editPrice} onChange={e=>setEditPrice(e.target.value)} className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-black text-primary" />
                      </div>
                      {selectedManageItem?.serviceId && ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(selectedManageItem.serviceId) && (
                        <div className="space-y-2">
                          <Label className="text-[10px] uppercase text-blue-600">Punto Suggerito</Label>
                          <Input value={editSuggestedPoint} onChange={e=>setEditSuggestedPoint(e.target.value)} className="h-11 rounded-xl bg-blue-50/50 border-none shadow-inner font-medium" />
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="space-y-6">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 border-b pb-2 tracking-widest">Stato e Note</h4>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-[10px] uppercase text-slate-400">Stato Operativo</Label>
                        <Select value={newStatus} onValueChange={setNewStatus}>
                          <SelectTrigger className="h-11 rounded-xl font-bold"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending" className="font-bold uppercase text-xs">In Attesa</SelectItem>
                            <SelectItem value="in_progress" className="font-bold uppercase text-xs">In Lavorazione</SelectItem>
                            <SelectItem value="completed" className="font-bold uppercase text-xs text-emerald-600">Eseguito</SelectItem>
                            <SelectItem value="not_renewed" className="font-bold uppercase text-xs text-destructive">Non Rinnovato</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      {newStatus === 'not_renewed' && (
                        <div className="space-y-4 animate-in slide-in-from-top-2">
                          <Label className="text-[10px] font-black uppercase text-red-600">Motivo Mancato Rinnovo *</Label>
                          <Textarea value={nonRenewalReason} onChange={e => setNonRenewalReason(e.target.value)} placeholder="Motivazione obbligatoria..." className="min-h-[100px] border-red-100 bg-red-50/30 rounded-xl" />
                        </div>
                      )}

                      <div className="space-y-2">
                        <Label className="text-[10px] uppercase text-slate-400">Note / Istruzioni Ufficio</Label>
                        <Textarea value={editNotes} onChange={e=>setEditNotes(e.target.value)} placeholder="Annotazioni per la lavorazione..." className="min-h-[120px] bg-slate-50 border-none shadow-inner rounded-xl" />
                      </div>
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
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={()=>setIsManageModalOpen(false)}>Annulla</Button>
              <Button onClick={handleSaveManagement} className="font-black px-12 rounded-2xl h-14 bg-primary text-white shadow-lg shadow-primary/20">Conferma Rettifica</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODALE RISOLUZIONE SOSPENSIONE */}
        <Dialog open={isResolveModalOpen} onOpenChange={setIsResolveModalOpen}>
          <DialogContent className="sm:max-w-[650px] rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-green-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-600 text-white rounded-2xl shadow-lg">
                  <PlayCircle className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black">Risolvi Sospensione</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-green-600 mt-1">
                    Protocollo: {targetResolveNotif?.metadata?.contractId} • Cliente: {targetResolveNotif?.metadata?.clientName}
                  </p>
                </div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6 bg-white">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Relazione di Sblocco e Comunicazioni Ufficio *</Label>
                <Textarea 
                  placeholder="Descrivi come è stata risolta la sospensione e fornisci indicazioni per la ripresa dei lavori..."
                  className="min-h-[150px] rounded-2xl border-none bg-slate-50 shadow-inner p-4 font-medium"
                  value={resolveMessage}
                  onChange={e => setResolveMessage(e.target.value)}
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Documentazione Integrativa</Label>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="h-8 rounded-lg font-black text-[9px] uppercase border-primary text-primary gap-2"
                    onClick={() => resolutionFileInputRef.current?.click()}
                  >
                    <Upload className="h-3 w-3" /> Aggiungi File
                  </Button>
                  <input 
                    type="file" 
                    multiple 
                    className="hidden" 
                    ref={resolutionFileInputRef} 
                    onChange={handleFileChange}
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
                  />
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {resolveFiles.map((f, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="flex items-center gap-3">
                        <FileText className="h-4 w-4 text-primary" />
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-slate-700 truncate max-w-[200px]">{f.name}</span>
                          <span className="text-[9px] font-black text-slate-400 uppercase">{f.size}</span>
                        </div>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-7 w-7 text-destructive"
                        onClick={() => setResolveFiles(prev => prev.filter((_, idx) => idx !== i))}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                  {resolveFiles.length === 0 && (
                    <div className="p-6 border-2 border-dashed rounded-2xl text-center bg-slate-50/50">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Nessun file allegato</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={() => setIsResolveModalOpen(false)} className="font-bold rounded-xl h-12 px-8">Annulla</Button>
              <Button 
                onClick={handleConfirmResolution} 
                disabled={!resolveMessage.trim() || isResolving}
                className="font-black px-12 rounded-xl h-14 bg-green-600 text-white shadow-lg shadow-green-200 gap-2"
              >
                {isResolving ? <Loader2 className="h-5 w-5 animate-spin" /> : <PlayCircle className="h-5 w-5" />}
                Conferma Risoluzione
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
