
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

export default function ScadenzarioPage() {
  const { jobs, addJob, updateJob, deleteJob, isLoading: isLoadingJobs } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices, categories: catalogCategories } = useServices();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  
  const [isMounted, setIsMounted] = useState(false);

  // Filter States
  const [searchClient, setSearchClient] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [isNewDeadlineOpen, setIsNewDeadlineOpen] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [clientSearch, setClientSearch] = useState("");

  useEffect(() => {
    setIsMounted(true);
    setDateFrom(format(new Date(), 'yyyy-MM-dd'));
    setDateTo(format(addMonths(new Date(), 3), 'yyyy-MM-dd'));
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio', [currentUserProfile]);

  const formatDisplayDate = (dateStr?: string) => {
    if (!dateStr || dateStr.trim() === '') return '—';
    try {
      if (dateStr.includes('-')) return format(parseISO(dateStr), 'dd/MM/yyyy');
      return dateStr;
    } catch (e) {
      return dateStr;
    }
  };

  const accessibleClients = useMemo(() => {
    if (!currentUserProfile) return [];
    const role = currentUserProfile.role;
    const myId = currentUserProfile.id;
    const managedIds = currentUserProfile.managedConsultantIds || [];

    if (role === 'superadmin' || role === 'ufficio') return clients;
    if (role === 'capo area') {
      const myTeamIds = [myId, ...managedIds];
      return clients.filter(c => (c.assignedUserIds || []).some(id => myTeamIds.includes(id)));
    }
    return clients.filter(c => (c.assignedUserIds || []).includes(myId));
  }, [clients, currentUserProfile]);

  const allPendingItems = useMemo(() => {
    if (!currentUserProfile || !isMounted) return [];
    const items: any[] = [];
    const scheduledJobs = jobs.filter(job => job.status === 'scheduled');

    scheduledJobs.forEach(job => {
      const client = accessibleClients.find(c => c.id === job.clientId);
      if (!client) return;

      if (job.items) {
        job.items.forEach((item, index) => {
          items.push({
            uniqueId: `${job.id}-${index}`,
            jobId: job.id, 
            itemIndex: index,
            clientId: job.clientId,
            clientName: client?.name || "N/D",
            clientProvince: client?.province || "",
            clientCity: client?.city || "",
            serviceName: item.name, 
            serviceId: item.serviceId,
            deadline: item.plannedDeadline || job.endDate, 
            status: item.status || 'pending',
            createdBy: job.createdBy
          });
        });
      }
    });
    return items;
  }, [jobs, accessibleClients, currentUserProfile, isMounted]);

  const filteredItems = useMemo(() => {
    return allPendingItems.filter(item => {
      const matchesClient = item.clientName.toLowerCase().includes(searchClient.toLowerCase());
      const matchesStatus = statusFilter === "all" || item.status === statusFilter;
      let matchesDate = true;
      try {
        const itemDate = parseISO(item.deadline);
        const start = startOfDay(parseISO(dateFrom || "1970-01-01"));
        const end = endOfDay(parseISO(dateTo || "2100-01-01"));
        matchesDate = isWithinInterval(itemDate, { start, end });
      } catch (e) { matchesDate = true; }
      return matchesClient && matchesStatus && matchesDate;
    }).sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [allPendingItems, searchClient, statusFilter, dateFrom, dateTo]);

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tighter mb-2">Scadenzario Centrale</h1><p className="text-muted-foreground font-medium">Monitoraggio delle scadenze operative per i clienti assegnati.</p></div>
          {isAdminOrOffice && (
            <Button className="rounded-xl shadow-lg h-11 px-6 gap-2" onClick={() => setIsNewDeadlineOpen(true)}>
              <PlusCircle className="h-5 w-5" /> Nuova Scadenza
            </Button>
          )}
        </div>

        {/* Barra Filtri Avanzata */}
        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 items-end">
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black">Ragione Sociale</Label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Filtra Cliente..." className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs" value={searchClient} onChange={e=>setSearchClient(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black">Andamento</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutti" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutte le scadenze</SelectItem>
                  <SelectItem value="pending">In Attesa</SelectItem>
                  <SelectItem value="in_progress">In Corso</SelectItem>
                  <SelectItem value="completed">Eseguito</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black">Dal</Label>
              <Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black">Al</Label>
              <Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs" />
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => { setSearchClient(""); setStatusFilter("all"); setDateFrom(format(new Date(), 'yyyy-MM-dd')); setDateTo(format(addMonths(new Date(), 3), 'yyyy-MM-dd')); }} className="text-[10px] font-black uppercase gap-2 h-10 px-4">
                <X className="h-3 w-3" /> Reset
              </Button>
            </div>
          </div>
        </Card>

        <Card className="shadow-sm border-none bg-white overflow-hidden">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50">
                  <TableHead className="font-bold uppercase text-[10px] pl-6">Scadenza</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Stato</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Cliente</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Prestazione</TableHead>
                  <TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((item) => (
                  <TableRow key={item.uniqueId} className="hover:bg-slate-50/50 group">
                    <TableCell className="pl-6">
                      <div className="flex flex-col">
                        <span className="font-black text-sm text-primary">{formatDisplayDate(item.deadline)}</span>
                        <span className="text-[9px] uppercase font-bold text-slate-400">Protocollo {item.jobId}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {item.status === 'completed' ? <Badge className="bg-green-600 uppercase text-[9px] font-black">Eseguito</Badge> : 
                       item.status === 'in_progress' ? <Badge variant="outline" className="text-blue-600 border-blue-200 bg-blue-50 uppercase text-[9px] font-black">In Corso</Badge> : 
                       <Badge variant="outline" className="text-slate-500 uppercase text-[9px] font-black">In Attesa</Badge>}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-bold text-sm text-slate-700">{item.clientName}</span>
                        <span className="text-[9px] font-black text-muted-foreground uppercase">{item.clientCity} ({item.clientProvince})</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs font-bold text-slate-600">{item.serviceName}</TableCell>
                    <TableCell className="text-right pr-6">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => router.push(`/contracts?id=${item.jobId}`)} title="Vai al contratto">
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredItems.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="h-48 text-center text-muted-foreground italic">Nessuna scadenza trovata per i criteri selezionati.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        
        {/* Modal Nuova Scadenza */}
        <Dialog open={isNewDeadlineOpen} onOpenChange={setIsNewDeadlineOpen}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 relative">
              <DialogTitle className="text-2xl font-black">Programmazione Scadenza</DialogTitle>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-10 bg-slate-50/30">
              <div className="space-y-6">
                <Label className="text-[11px] uppercase font-black text-slate-500">Identificazione Committente</Label>
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input placeholder="Cerca tra i tuoi clienti..." className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" value={clientSearch} onChange={e => setClientSearch(e.target.value)} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {accessibleClients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (
                    <div key={c.id} className={cn("p-6 rounded-3xl border-2 transition-all flex items-center justify-between bg-white cursor-pointer", selectedClientId === c.id ? "border-primary shadow-xl" : "border-transparent shadow-sm")} onClick={() => setSelectedClientId(c.id)}>
                      <div className="flex items-center gap-4"><Building2 className="h-6 w-6 text-slate-400" /><div><p className="font-black text-slate-800">{c.name}</p><p className="text-[10px] font-bold text-muted-foreground uppercase">{c.city}</p></div></div>
                      {selectedClientId === c.id && <Check className="h-4 w-4 text-primary" />}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="ghost" onClick={()=>setIsNewDeadlineOpen(false)}>Annulla</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
