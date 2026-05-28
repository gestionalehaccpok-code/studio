"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  Search, 
  Plus, 
  Building2, 
  Eye, 
  Trash2, 
  UserPlus, 
  ChevronLeft, 
  ChevronRight, 
  ChevronsLeft, 
  ChevronsRight, 
  X,
  Loader2,
  Archive,
  ArchiveRestore,
  MapPin,
  Copy,
  Check,
  Calendar,
  Layers,
  Filter,
  Globe,
  UserX
} from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useInspections } from "@/lib/contexts/InspectionsContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useUser } from "@/firebase";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Client } from "@/lib/types";
import ClientForm from "@/components/clients/ClientForm";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { format, parseISO, isWithinInterval, startOfDay, endOfDay } from "date-fns";
import { cn } from "@/lib/utils";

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

export default function ClientsPage() {
  const { clients, isLoading: isClientsLoading, addClient, updateClient, deleteClient } = useClients();
  const { jobs, deleteJobs } = useJobs();
  const { users, isLoading: isUsersLoading } = useUsers();
  const { services: catalogServices } = useServices();
  const { reports, deleteReports } = useInspections();
  const { notifications, deleteNotification } = useNotifications();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  const router = useRouter();
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<"active" | "archived">("active");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [searchQuery, setSearchQuery] = useState("");
  const [userFilter, setUserFilter] = useState("all");
  const [regionFilter, setRegionFilter] = useState("all");
  const [provinceFilter, setProvinceFilter] = useState("all");
  const [cityFilter, setCityFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [formData, setFormData] = useState<Partial<Client>>({
    name: "", vatNumber: "", email: "", assignedUserIds: [], orgChart: [], documents: [],
  });

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser || !users.length) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => {
    if (!currentUserProfile) return false;
    return currentUserProfile.role === 'superadmin' || currentUserProfile.role === 'ufficio' || currentUserProfile.email === 'vinsystem@chemichal.net';
  }, [currentUserProfile]);

  const baseAccessibleClients = useMemo(() => {
    if (!currentUserProfile || isClientsLoading || isUsersLoading) return [];
    if (isAdminOrOffice) return clients;
    
    const myId = currentUserProfile.id;
    const managedIds = currentUserProfile.managedConsultantIds || [];
    const teamIds = [myId, ...managedIds];
    
    return clients.filter(c => (c.assignedUserIds || []).some(id => teamIds.includes(id)));
  }, [clients, currentUserProfile, isAdminOrOffice, isClientsLoading, isUsersLoading]);

  const availableProvinces = useMemo(() => {
    const list = baseAccessibleClients;
    if (regionFilter === "all") return Array.from(new Set(list.map(c => c.province?.toUpperCase()).filter(Boolean))).sort();
    return Array.from(new Set(list.filter(c => PROVINCE_TO_REGION[c.province?.toUpperCase() || ""] === regionFilter).map(c => c.province?.toUpperCase()).filter(Boolean))).sort();
  }, [baseAccessibleClients, regionFilter]);

  const availableCities = useMemo(() => {
    const list = baseAccessibleClients;
    let filtered = list;
    if (regionFilter !== "all") {
      filtered = filtered.filter(c => PROVINCE_TO_REGION[c.province?.toUpperCase() || ""] === regionFilter);
    }
    if (provinceFilter !== "all") {
      filtered = filtered.filter(c => c.province?.toUpperCase() === provinceFilter);
    }

    const citySet = new Set<string>();
    filtered.forEach(c => {
      if (c.city) {
        // Normalizzazione: " Roma ", "roma", "ROMA" -> "Roma"
        const normalized = c.city.trim().toLowerCase().split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
        citySet.add(normalized);
      }
    });
    return Array.from(citySet).sort();
  }, [baseAccessibleClients, regionFilter, provinceFilter]);

  const filteredClientsList = useMemo(() => {
    const listByTab = activeTab === 'active' 
      ? baseAccessibleClients.filter(c => !c.isArchived)
      : baseAccessibleClients.filter(c => c.isArchived);

    const term = searchQuery.toLowerCase().trim();

    return listByTab.filter(c => {
      const matchesSearch = !term || c.name.toLowerCase().includes(term) || (c.vatNumber || "").includes(term);
      const matchesRegion = regionFilter === "all" || (PROVINCE_TO_REGION[c.province?.toUpperCase()] || "") === regionFilter;
      const matchesProvince = provinceFilter === "all" || c.province?.toUpperCase() === provinceFilter;
      
      let matchesCity = true;
      if (cityFilter !== "all") {
        const normalizedItemCity = c.city?.trim().toLowerCase();
        const normalizedFilterCity = cityFilter.toLowerCase();
        matchesCity = normalizedItemCity === normalizedFilterCity;
      }

      let matchesUser = true;
      if (userFilter === "unassigned") {
        matchesUser = !c.assignedUserIds || c.assignedUserIds.length === 0;
      } else if (userFilter !== "all") {
        matchesUser = (c.assignedUserIds || []).includes(userFilter);
      }
      
      let matchesDate = true;
      if (dateFrom || dateTo) {
        const clientDate = c.createdAt ? parseISO(c.createdAt) : null;
        if (clientDate) {
          const start = dateFrom ? startOfDay(parseISO(dateFrom)) : new Date(0);
          const end = dateTo ? endOfDay(parseISO(dateTo)) : new Date(8640000000000000);
          matchesDate = isWithinInterval(clientDate, { start, end });
        } else matchesDate = false;
      }
      return matchesSearch && matchesRegion && matchesProvince && matchesCity && matchesUser && matchesDate;
    }).sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }, [baseAccessibleClients, activeTab, searchQuery, regionFilter, provinceFilter, cityFilter, userFilter, dateFrom, dateTo]);

  const paginatedClients = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredClientsList.slice(startIndex, startIndex + pageSize);
  }, [filteredClientsList, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredClientsList.length / pageSize);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, regionFilter, provinceFilter, cityFilter, userFilter, activeTab, pageSize, dateFrom, dateTo]);

  const handleSaveClient = () => {
    if (!formData.name || !formData.vatNumber || !formData.email) {
      toast({ title: "Attenzione", description: "Compila i campi obbligatori.", variant: "destructive" });
      return;
    }

    // Surgical change: Auto-assigning to creator if consultant/capo area
    let assignedIds = formData.assignedUserIds || [];
    if (currentUserProfile && (currentUserProfile.role === 'consulente' || currentUserProfile.role === 'capo area')) {
      if (!assignedIds.includes(currentUserProfile.id)) {
        assignedIds = [...assignedIds, currentUserProfile.id];
      }
    }

    const clientData: Client = {
      ...formData,
      assignedUserIds: assignedIds,
      id: `CLI-${Date.now()}`,
      createdAt: new Date().toISOString(),
      isArchived: false,
      contractIds: [],
      documents: [],
      orgChart: []
    } as Client;
    
    addClient(JSON.parse(JSON.stringify(clientData)));
    toast({ title: "Cliente Registrato" });
    setIsAddModalOpen(false);
    setFormData({ name: "", vatNumber: "", email: "", assignedUserIds: [], orgChart: [], documents: [] });
  };

  const handleDuplicateClient = (client: Client) => {
    const newId = `CLI-${Date.now()}`;
    const duplicatedClient: Client = { ...client, id: newId, name: `${client.name} (COPIA)`, createdAt: new Date().toISOString(), contractIds: [], documents: [], isArchived: false };
    addClient(JSON.parse(JSON.stringify(duplicatedClient)));
    toast({ title: "Cliente Duplicato" });
  };

  const handleArchiveClient = (id: string, archive: boolean) => {
    updateClient(id, { isArchived: archive });
    toast({ title: archive ? "Cliente Archiviato" : "Cliente Ripristinato" });
  };

  const handleDeleteClientPermanently = async (clientId: string) => {
    // 1. Trova e cancella tutti i contratti (Jobs) collegati
    const clientJobs = jobs.filter(j => j.clientId === clientId);
    const jobIds = clientJobs.map(j => j.id);
    if (jobIds.length > 0) deleteJobs(jobIds);

    // 2. Trova e cancella tutti i verbali (Reports) collegati
    const clientReports = reports.filter(r => r.clientId === clientId);
    const reportIds = clientReports.map(r => r.id);
    if (reportIds.length > 0) deleteReports(reportIds);

    // 3. Trova e cancella tutte le notifiche collegate
    const clientNotifications = notifications.filter(n => n.metadata?.clientId === clientId);
    clientNotifications.forEach(n => deleteNotification(n.id));

    // 4. Cancella definitivamente il cliente
    deleteClient(clientId);

    toast({ 
      title: "Eliminazione Definitiva Completata", 
      description: "Il cliente e tutti i dati associati (contratti, verbali, scadenze e notifiche) sono stati rimossi dal sistema." 
    });
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Anagrafica Clienti</h1>
            <p className="text-muted-foreground font-medium">Gestione centrale del database clienti e documentazione tecnica.</p>
          </div>
          <Button onClick={() => { setFormData({ name: "", vatNumber: "", email: "", assignedUserIds: [], orgChart: [], documents: [] }); setIsAddModalOpen(true); }} className="gap-2 rounded-xl shadow-lg h-11 px-6">
            <Plus className="h-4 w-4" /> Nuovo Cliente
          </Button>
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="space-y-6">
            {/* RIGA 1: Ricerca Full Width */}
            <div className="w-full space-y-1.5">
              <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Cerca Cliente</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Ragione sociale o P.IVA..." 
                  className="pl-9 h-11 border-none bg-slate-50 shadow-inner rounded-xl text-sm font-bold w-full" 
                  value={searchQuery} 
                  onChange={e=>setSearchQuery(e.target.value)} 
                />
              </div>
            </div>

            {/* RIGA 2: Filtri Geografici */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Regione</Label>
                <Select value={regionFilter} onValueChange={(v) => { setRegionFilter(v); setProvinceFilter("all"); setCityFilter("all"); }}>
                  <SelectTrigger className="h-11 rounded-xl bg-slate-100/50 border-none shadow-inner text-xs font-bold"><SelectValue placeholder="Tutte" /></SelectTrigger>
                  <SelectContent><SelectItem value="all">Tutte le regioni</SelectItem>{REGIONS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Provincia</Label>
                <Select value={provinceFilter} onValueChange={(v) => { setProvinceFilter(v); setCityFilter("all"); }} disabled={regionFilter === 'all'}>
                  <SelectTrigger className="h-11 rounded-xl bg-slate-100/50 border-none shadow-inner text-xs font-bold"><SelectValue placeholder="Tutte" /></SelectTrigger>
                  <SelectContent><SelectItem value="all">Tutte le province</SelectItem>{availableProvinces.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Città / Comune (Presenti)</Label>
                <Select value={cityFilter} onValueChange={setCityFilter} disabled={provinceFilter === 'all' && regionFilter === 'all'}>
                  <SelectTrigger className="h-11 rounded-xl bg-slate-100/50 border-none shadow-inner text-xs font-bold"><SelectValue placeholder="Tutte le città" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutte le città</SelectItem>
                    {availableCities.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* RIGA 3: Filtri Periodo e Azioni */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Inserito Dal</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="h-11 pl-9 rounded-xl bg-slate-100/50 border-none shadow-inner text-xs font-bold" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Al</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-11 pl-9 rounded-xl bg-slate-100/50 border-none shadow-inner text-xs font-bold" />
                </div>
              </div>
              {isAdminOrOffice && (
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Filtra Consulente</Label>
                  <Select value={userFilter} onValueChange={setUserFilter}>
                    <SelectTrigger className="h-11 rounded-xl bg-slate-100/50 border-none shadow-inner text-xs font-bold"><SelectValue placeholder="Tutti" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tutti i consulenti</SelectItem>
                      <SelectItem value="unassigned" className="text-red-600 font-bold uppercase text-[10px] flex items-center gap-2">
                        <UserX className="h-3 w-3 mr-1" /> Non Assegnato
                      </SelectItem>
                      {users.filter(u => u.role === 'consulente' || u.role === 'capo area').map(u => (
                        <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="flex gap-2 h-11">
                <Button 
                  variant="ghost" 
                  className="flex-1 h-full uppercase font-black text-[10px] gap-2" 
                  onClick={() => { 
                    setSearchQuery(""); 
                    setRegionFilter("all"); 
                    setProvinceFilter("all"); 
                    setCityFilter("all"); 
                    setDateFrom(""); 
                    setDateTo(""); 
                    setUserFilter("all"); 
                  }}
                >
                  <X className="h-3 w-3" /> Reset Filtri
                </Button>
              </div>
            </div>
          </div>
        </Card>

        <Tabs value={activeTab} onValueChange={(v: any) => setActiveTab(v)} className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">Clienti Attivi</TabsTrigger>
            <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">Archivio</TabsTrigger>
          </TabsList>

          <Card className="shadow-sm border-none bg-white overflow-hidden">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/50 h-12">
                    <TableHead className="font-bold uppercase text-[10px] pl-6">Data Ins.</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Ragione Sociale / Sede</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Servizi Attivi</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Gestito Da</TableHead>
                    <TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedClients.map((client) => {
                    const clientJobs = jobs.filter(j => j.clientId === client.id && (j.status === 'active' || j.status === 'scheduled'));
                    const serviceCategories = Array.from(new Set(
                      clientJobs.flatMap(j => (j.items || []).map(item => 
                        catalogServices.find(s => s.id === item.serviceId)?.category || "Altro"
                      ))
                    )).filter(Boolean).sort();

                    return (
                      <TableRow key={client.id} className="hover:bg-slate-50/50 transition-colors h-20 group">
                        <TableCell className="pl-6"><span className="text-[10px] font-bold text-slate-500">{client.createdAt ? format(parseISO(client.createdAt), 'dd-MM-yyyy') : '—'}</span></TableCell>
                        <TableCell>
                          <div className="flex flex-col py-2">
                            <span className="font-black text-sm text-slate-800 uppercase tracking-tight">{client.name}</span>
                            <div className="flex items-center gap-1.5 mt-1">
                              <MapPin className="h-3 w-3 text-slate-400" />
                              <span className="text-[10px] font-bold text-slate-500 uppercase">{client.address}, {client.city} ({client.province})</span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1 max-w-[250px]">
                            {serviceCategories.length > 0 ? serviceCategories.map((cat, idx) => (
                              <Badge key={idx} variant="outline" className="bg-primary/5 text-primary border-primary/10 text-[8px] font-black uppercase px-1.5 h-4">
                                {cat}
                              </Badge>
                            )) : (
                              <span className="text-[9px] font-medium text-slate-300 italic uppercase">Nessun servizio</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-0.5">
                            {(!client.assignedUserIds || client.assignedUserIds.length === 0) ? (
                              <span className="text-[10px] font-black text-red-400 uppercase tracking-tight flex items-center gap-1">
                                <UserX className="h-2.5 w-2.5" /> Non Assegnato
                              </span>
                            ) : (
                              (client.assignedUserIds || []).map(uid => {
                                const u = users.find(x => x.id === uid);
                                if (u && (u.role === 'consulente' || u.role === 'capo area')) return <span key={uid} className="text-[10px] font-black text-slate-600 uppercase tracking-tight">{u.name}</span>;
                                return null;
                              })
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-9 w-9 text-primary rounded-xl" onClick={() => router.push(`/clients/${client.id}`)} title="Dettaglio Completo">
                              <Eye className="h-5 w-5" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-9 w-9 text-blue-600 rounded-xl" title="Duplica"><Copy className="h-4 w-4" /></Button></AlertDialogTrigger>
                              <AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl">
                                <AlertDialogHeader><AlertDialogTitle className="text-2xl font-black uppercase">Duplica Cliente</AlertDialogTitle><AlertDialogDescription className="font-medium text-slate-600">Copia l'anagrafica di <strong>{client.name}</strong>. Confermi l'operazione?</AlertDialogDescription></AlertDialogHeader>
                                <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-[2.5rem] border-t flex gap-2"><AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel><AlertDialogAction onClick={() => handleDuplicateClient(client)} className="bg-blue-600 rounded-xl font-black px-8 uppercase text-xs">Duplica Ora</AlertDialogAction></AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                            {isAdminOrOffice && (
                              activeTab === 'active' ? (
                                <Button variant="ghost" size="icon" className="h-9 w-9 text-slate-500 rounded-xl" onClick={() => handleArchiveClient(client.id, true)} title="Archivia"><Archive className="h-4 w-4" /></Button>
                              ) : (
                                <>
                                  <Button variant="ghost" size="icon" className="h-9 w-9 text-green-600 rounded-xl" onClick={() => handleArchiveClient(client.id, false)} title="Ripristina"><ArchiveRestore className="h-4 w-4" /></Button>
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive rounded-xl" title="Elimina Definitivamente">
                                        <Trash2 className="h-4.5 w-4.5" />
                                      </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl">
                                      <AlertDialogHeader>
                                        <div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div>
                                        <AlertDialogTitle className="text-2xl font-black uppercase">Eliminazione Definitiva</AlertDialogTitle>
                                        <AlertDialogDescription className="font-medium text-slate-600">
                                          Stai per eliminare definitivamente <strong>{client.name}</strong> e TUTTI i dati associati (contratti, scadenze, verbali, notifiche). 
                                          Questa operazione non può essere annullata.
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-[2.5rem] border-t flex gap-2">
                                        <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                        <AlertDialogAction 
                                          onClick={() => handleDeleteClientPermanently(client.id)} 
                                          className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8"
                                        >
                                          Elimina Tutto
                                        </AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                </>
                              )
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              <div className="p-6 border-t bg-slate-50/30 flex items-center justify-between">
                <div className="text-xs font-bold text-slate-500">Mostrati {paginatedClients.length} di {filteredClientsList.length} clienti</div>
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
        </Tabs>

        <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
          <DialogContent className="sm:max-w-[950px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4"><div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><UserPlus className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black tracking-tight">Nuova Anagrafica Cliente</DialogTitle></div></div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-10 bg-white"><ClientForm formData={formData} setFormData={setFormData} /></div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between"><Button variant="ghost" className="font-bold rounded-xl px-8" onClick={() => setIsAddModalOpen(false)}>Annulla</Button><Button onClick={handleSaveClient} className="font-black px-12 rounded-xl h-14 shadow-lg shadow-primary/20 bg-primary text-white text-lg">Salva Cliente</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
