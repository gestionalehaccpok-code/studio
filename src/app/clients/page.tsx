
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Plus, Mail, Phone, Building2, User as UserIcon, Settings2, Briefcase, Eye, ClipboardCheck, Calendar, FileDown, Loader2, MessageSquare, Filter, MapPin, X, Users as UsersIcon, ShieldCheck, Network, Trash2, UserPlus, FileCheck, GraduationCap, Upload, Edit2, Clock, FileStack, Paperclip, ExternalLink, FlaskConical, Droplets, Pizza, Check, Wallet, TableProperties, Archive, ArchiveRestore, AlertTriangle, Wand2, Link2, Info, Copy, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, FileWarning, Smartphone, Send, CheckCircle2, LayoutGrid, UserCog, Banknote, CreditCard, Calculator, History, FileText, Trophy } from "lucide-react";
import { useState, useMemo, useEffect, useRef } from "react";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useInspections } from "@/lib/contexts/InspectionsContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useUser } from "@/firebase";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Client, InspectionReport, Contract, OrgMember, ClientDocument, TraineeInfo } from "@/lib/types";
import ClientForm from "@/components/clients/ClientForm";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { downloadPdf } from "@/lib/pdf-export";
import { format, parseISO, isAfter } from "date-fns";
import { cn } from "@/lib/utils";
import * as XLSX from "xlsx";
import { processExcelRow } from "@/ai/flows/ai-excel-import-helper";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Textarea } from "@/components/ui/textarea";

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
  const { clients, addClient, updateClient, deleteClient } = useClients();
  const { jobs, updateJob, deleteJobs } = useJobs();
  const { reports, deleteReports } = useInspections();
  const { users } = useUsers();
  const { services, categories: catalogCategories } = useServices();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const excelImportInputRef = useRef<HTMLInputElement>(null);
  const attestationInputRef = useRef<HTMLInputElement>(null);
  
  // States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [viewingReport, setViewingReport] = useState<InspectionReport | null>(null);
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [activeTab, setActiveTab] = useState<"active" | "archived">("active");
  const [chatMessage, setChatMessage] = useState("");

  const viewingContract = useMemo(() => 
    jobs.find(j => j.id === viewingContractId) || null, 
    [jobs, viewingContractId]
  );

  // Pagination States
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Organigramma States
  const [isImportFromTrainingOpen, setIsImportFromTrainingOpen] = useState(false);
  const [editingOrgMember, setEditingOrgMember] = useState<OrgMember | null>(null);
  const [isOrgMemberModalOpen, setIsOrgMemberModalOpen] = useState(false);

  // Filters State
  const [searchQuery, setSearchQuery] = useState("");
  const [userFilter, setUserFilter] = useState("all");
  const [regionFilter, setRegionFilter] = useState("all");

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isSuperadmin = currentUserProfile?.role === 'superadmin';
  const isAdminOrOffice = currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio';

  const teamUsers = useMemo(() => {
    if (!currentUserProfile) return [];
    if (currentUserProfile.role === 'superadmin' || currentUserProfile.role === 'ufficio') return users;
    if (currentUserProfile.role === 'capo area') {
      const teamIds = [currentUserProfile.id, ...(currentUserProfile.managedConsultantIds || [])];
      return users.filter(u => teamIds.includes(u.id));
    }
    return users.filter(u => u.id === currentUserProfile.id);
  }, [users, currentUserProfile]);

  const accessibleClients = useMemo(() => {
    if (!currentUserProfile) return [];
    
    const role = currentUserProfile.role;
    const myId = currentUserProfile.id;
    const managedIds = currentUserProfile.managedConsultantIds || [];

    let filtered = clients;

    if (role === 'superadmin' || role === 'ufficio') {
      // No extra user-based filtering
    } else if (role === 'capo area') {
      const myTeamIds = [myId, ...managedIds];
      filtered = clients.filter(c => (c.assignedUserIds || []).some(id => myTeamIds.includes(id)));
    } else {
      // Consulente
      filtered = clients.filter(c => (c.assignedUserIds || []).includes(myId));
    }

    if (activeTab === 'active') {
      return filtered.filter(c => !c.isArchived);
    } else {
      return filtered.filter(c => c.isArchived);
    }
  }, [clients, currentUserProfile, activeTab]);

  const [formData, setFormData] = useState<Partial<Client>>({
    name: "", legalRepresentative: "", osaResponsible: "", vatNumber: "", address: "", city: "", province: "",
    groupName: "", isLegalSameAsOperating: true, legalAddress: "", legalCity: "", legalProvince: "",
    pec: "", sdi: "", email: "", phone: "", assignedUserIds: [], orgChart: [], documents: [],
  });

  const allFilteredClients = useMemo(() => {
    return accessibleClients.filter(c => {
      const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) || c.vatNumber.includes(searchQuery);
      const clientRegion = PROVINCE_TO_REGION[c.province.toUpperCase()] || "";
      const matchesRegion = regionFilter === "all" || clientRegion === regionFilter;
      const matchesUser = userFilter === "all" || (c.assignedUserIds || []).includes(userFilter);
      return matchesSearch && matchesRegion && matchesUser;
    }).sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }, [accessibleClients, searchQuery, regionFilter, userFilter]);

  const paginatedClients = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return allFilteredClients.slice(startIndex, startIndex + pageSize);
  }, [allFilteredClients, currentPage, pageSize]);

  const handleSaveClient = () => {
    if (!formData.name || !formData.vatNumber || !formData.email) {
      toast({ title: "Attenzione", description: "Compila i campi obbligatori.", variant: "destructive" });
      return;
    }
    const clientData: Client = {
      ...formData,
      id: selectedClient?.id || `CLI-${Date.now()}`,
      name: formData.name!,
      vatNumber: formData.vatNumber!,
      email: formData.email!,
      legalRepresentative: formData.legalRepresentative || "",
      address: formData.address || "",
      city: formData.city || "",
      province: formData.province || "",
      isLegalSameAsOperating: formData.isLegalSameAsOperating ?? true,
      orgChart: formData.orgChart || [],
      documents: formData.documents || [],
      isArchived: selectedClient?.isArchived || false,
      contractIds: selectedClient?.contractIds || []
    } as Client;

    if (selectedClient) {
      updateClient(selectedClient.id, clientData);
      toast({ title: "Anagrafica Aggiornata" });
      setIsManageModalOpen(false);
    } else {
      addClient(clientData);
      toast({ title: "Cliente Registrato" });
      setIsAddModalOpen(false);
    }
    resetFormData();
  };

  const handleToggleArchive = (client: Client) => {
    const nextStatus = !client.isArchived;
    updateClient(client.id, { isArchived: nextStatus });
    toast({ title: nextStatus ? "Cliente Archiviato" : "Cliente Ripristinato" });
  };

  const handleDeletePermanent = async (client: Client) => {
    deleteClient(client.id);
    toast({ title: "Cliente Eliminato", variant: "destructive" });
  };

  const handleSendMessage = () => {
    if (!viewingContractId || !chatMessage.trim() || !currentUserProfile || !viewingContract) return;
    
    const newMessage = {
      id: Date.now().toString(),
      text: chatMessage,
      date: format(new Date(), 'dd/MM HH:mm'),
      authorId: currentUserProfile.id
    };

    const messages = [...(viewingContract.internalMessages || []), newMessage];
    updateJob(viewingContract.id, { internalMessages: messages });

    const client = clients.find(c => c.id === viewingContract.clientId);
    const isAdmin = ['superadmin', 'ufficio'].includes(currentUserProfile.role);

    if (isAdmin) {
      if (viewingContract.createdBy && viewingContract.createdBy !== currentUserProfile.id) {
        addNotification({
          userId: viewingContract.createdBy,
          title: `Messaggio Ufficio - PRT ${viewingContract.id}`,
          message: `Risposta per il cliente ${client?.name || 'N/D'}`,
          type: 'system',
          link: `/contracts`
        });
      }
    } else {
      users.filter(u => ['superadmin', 'ufficio'].includes(u.role)).forEach(admin => {
        addNotification({
          userId: admin.id,
          title: `Messaggio da ${currentUserProfile.name}`,
          message: `Cliente ${client?.name || 'N/D'} (PRT ${viewingContract.id})`,
          type: 'system',
          link: `/contracts`
        });
      });
    }

    setChatMessage("");
    toast({ title: "Messaggio inviato" });
  };

  const handleFileDownload = (url: string, filename: string) => {
    if (!url) return;
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    link.setAttribute('target', '_blank');
    link.setAttribute('rel', 'noopener noreferrer');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: "Download Avviato" });
  };

  const resetFormData = () => {
    setFormData({ name: "", legalRepresentative: "", osaResponsible: "", vatNumber: "", address: "", city: "", province: "", groupName: "", isLegalSameAsOperating: true, legalAddress: "", legalCity: "", legalProvince: "", pec: "", sdi: "", email: "", phone: "", assignedUserIds: [], orgChart: [], documents: [] });
    setSelectedClient(null);
  };

  const openManageModal = (client: Client) => {
    setSelectedClient(client);
    setFormData({ ...client, orgChart: client.orgChart || [], documents: client.documents || [] });
    setIsManageModalOpen(true);
  };

  const handleImportFromTraining = (trainee: TraineeInfo, courseDate: string) => {
    const newMember: OrgMember = {
      id: `MEM-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      name: trainee.name,
      role: trainee.jobRole || "Dipendente",
      email: trainee.email,
      phone: trainee.phone,
      trainingExpiryDate: courseDate
    };
    
    const updatedOrg = [...(formData.orgChart || []), newMember];
    setFormData({ ...formData, orgChart: updatedOrg });
    setIsImportFromTrainingOpen(false);
    toast({ title: "Membro Aggiunto", description: `${trainee.name} importato con scadenza ${courseDate}` });
  };

  const handleUploadAttestation = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingOrgMember) return;
    
    const url = URL.createObjectURL(file);
    const updatedMember = { ...editingOrgMember, trainingDocName: file.name, trainingDocUrl: url };
    
    const updatedOrg = (formData.orgChart || []).map(m => m.id === editingOrgMember.id ? updatedMember : m);
    setFormData({ ...formData, orgChart: updatedOrg });
    setEditingOrgMember(updatedMember);
    toast({ title: "Attestato Caricato" });
  };

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tight mb-2">Anagrafica Clienti</h1><p className="text-muted-foreground">Database centralizzato della clientela.</p></div>
          <div className="flex gap-2">
            <Button className="gap-2" onClick={() => setIsAddModalOpen(true)}><Plus className="h-4 w-4" /> Nuovo Cliente</Button>
          </div>
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Ricerca</Label><Input className="h-9 text-xs" placeholder="Nome o P.IVA..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} /></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Utente Assegnato</Label><Select value={userFilter} onValueChange={setUserFilter}><SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutti</SelectItem>{teamUsers.map(u => (<SelectItem value={u.id} key={u.id}>{u.name}</SelectItem>))}</SelectContent></Select></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black">Regione</Label><Select value={regionFilter} onValueChange={setRegionFilter}><SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutte</SelectItem>{REGIONS.map(reg => (<SelectItem value={reg} key={reg}>{reg}</SelectItem>))}</SelectContent></Select></div>
          </div>
        </Card>

        <Tabs value={activeTab} onValueChange={(v: any) => setActiveTab(v)} className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><UsersIcon className="h-4 w-4" /> Attivi ({clients.filter(c => !c.isArchived).length})</TabsTrigger>
            <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><Archive className="h-4 w-4" /> Archivio ({clients.filter(c => c.isArchived).length})</TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="m-0">
            <Card className="border-none shadow-sm overflow-hidden">
              <CardContent className="p-0">
                <Table>
                  <TableHeader><TableRow className="bg-slate-50/50"><TableHead className="font-bold">Azienda</TableHead><TableHead className="font-bold">Località</TableHead><TableHead className="font-bold">Contatti</TableHead><TableHead className="text-right font-bold">Azioni</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {paginatedClients.map((client) => (
                      <TableRow key={client.id} className="hover:bg-slate-50/50">
                        <TableCell><div className="flex flex-col"><span className="font-bold text-sm">{client.name}</span><span className="text-[10px] font-mono text-muted-foreground uppercase">{client.vatNumber}</span></div></TableCell>
                        <TableCell><div className="flex flex-col"><span className="text-xs font-medium">{client.city}</span><span className="text-[9px] font-black text-muted-foreground uppercase">{client.province}</span></div></TableCell>
                        <TableCell><div className="flex flex-col gap-1 text-[10px] text-muted-foreground"><span className="flex items-center gap-1.5"><Mail className="h-3 w-3" /> {client.email}</span><span className="flex items-center gap-1.5"><Phone className="h-3 w-3" /> {client.phone}</span></div></TableCell>
                        <TableCell className="text-right"><div className="flex justify-end gap-1"><Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => openManageModal(client)}><Settings2 className="h-4 w-4" /></Button></div></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Modal Gestione Cliente */}
        <Dialog open={isManageModalOpen} onOpenChange={setIsManageModalOpen}>
          <DialogContent className="sm:max-w-[1000px] h-[85vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b">
              <DialogTitle className="flex items-center gap-2 text-2xl font-black"><Building2 className="h-6 w-6 text-primary" /> {selectedClient?.name}</DialogTitle>
              <DialogDescription className="sr-only">Dettaglio gestione anagrafica e lavorazioni cliente</DialogDescription>
            </DialogHeader>
            <Tabs defaultValue="anagrafica" className="flex-1 flex flex-col min-h-0">
              <div className="px-6 border-b bg-muted/20">
                <TabsList className="bg-transparent border-none p-0 h-12 gap-6">
                  <TabsTrigger value="anagrafica" className="rounded-none h-full px-0 gap-2 font-bold data-[state=active]:border-b-2 border-primary shadow-none"><UserIcon className="h-4 w-4" /> Anagrafica</TabsTrigger>
                  <TabsTrigger value="organigramma" className="rounded-none h-full px-0 gap-2 font-bold data-[state=active]:border-b-2 border-primary shadow-none"><Network className="h-4 w-4" /> Organigramma</TabsTrigger>
                  <TabsTrigger value="documenti" className="rounded-none h-full px-0 font-bold gap-2 data-[state=active]:border-b-2 border-primary shadow-none"><FileStack className="h-4 w-4" /> Fascicolo</TabsTrigger>
                  <TabsTrigger value="lavorazioni" className="rounded-none h-full px-0 gap-2 font-bold data-[state=active]:border-b-2 border-primary shadow-none"><Briefcase className="h-4 w-4" /> Lavorazioni</TabsTrigger>
                </TabsList>
              </div>
              <div className="flex-1 overflow-hidden">
                <TabsContent value="anagrafica" className="h-full m-0 p-6 overflow-y-auto"><ClientForm formData={formData} setFormData={setFormData} /><div className="mt-8 flex justify-end gap-2"><Button onClick={handleSaveClient}>Salva Modifiche</Button></div></TabsContent>
                
                <TabsContent value="organigramma" className="h-full m-0 p-6 overflow-y-auto">
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-black uppercase flex items-center gap-2"><UsersIcon className="h-5 w-5 text-primary" /> Personale Aziendale</h3>
                      <div className="flex gap-2">
                        <Button variant="outline" className="gap-2" onClick={() => setIsImportFromTrainingOpen(true)}>
                          <GraduationCap className="h-4 w-4" /> Seleziona da Formazione
                        </Button>
                        <Button className="gap-2" onClick={() => { setEditingOrgMember(null); setIsOrgMemberModalOpen(true); }}>
                          <Plus className="h-4 w-4" /> Aggiungi Membro
                        </Button>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {(formData.orgChart || []).map((member) => (
                        <Card key={member.id} className="relative group overflow-hidden border-none shadow-sm hover:ring-2 ring-primary/10 transition-all">
                          <CardContent className="p-5">
                            <div className="flex items-start justify-between mb-4">
                              <div className="flex items-center gap-3">
                                <Avatar><AvatarFallback className="font-black text-xs">{member.name[0].toUpperCase()}</AvatarFallback></Avatar>
                                <div>
                                  <p className="font-black text-sm uppercase">{member.name}</p>
                                  <p className="text-[10px] font-bold text-primary uppercase">{member.role}</p>
                                </div>
                              </div>
                              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditingOrgMember(member); setIsOrgMemberModalOpen(true); }}><Edit2 className="h-3.5 w-3.5" /></Button>
                                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setFormData({ ...formData, orgChart: (formData.orgChart || []).filter(m => m.id !== member.id) })}><Trash2 className="h-3.5 w-3.5" /></Button>
                              </div>
                            </div>
                            <div className="space-y-2 border-t pt-3">
                              {member.trainingExpiryDate && (
                                <div className="flex items-center justify-between">
                                  <span className="text-[9px] font-black uppercase text-slate-400">Scadenza Formazione:</span>
                                  <Badge variant="outline" className={cn("text-[9px] font-black", isAfter(new Date(), parseISO(member.trainingExpiryDate)) ? "text-red-600 bg-red-50" : "text-green-600 bg-green-50")}>
                                    {format(parseISO(member.trainingExpiryDate), 'dd/MM/yyyy')}
                                  </Badge>
                                </div>
                              )}
                              {member.trainingDocUrl && (
                                <Button variant="link" className="h-auto p-0 text-[10px] font-black uppercase gap-1.5" onClick={() => handleFileDownload(member.trainingDocUrl!, member.trainingDocName || 'attestato.pdf')}>
                                  <FileText className="h-3 w-3" /> Vedi Attestato
                                </Button>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="lavorazioni" className="h-full m-0 p-0 overflow-hidden">
                  <ScrollArea className="h-full p-6">
                    <div className="space-y-10">
                      <section className="space-y-4">
                        <div className="flex items-center justify-between"><h3 className="text-lg font-black uppercase tracking-tight flex items-center gap-2"><Briefcase className="h-5 w-5 text-primary" /> Contratti e Commesse</h3></div>
                        <div className="border rounded-xl overflow-hidden bg-white shadow-sm">
                          <Table>
                            <TableHeader className="bg-muted/50">
                              <TableRow>
                                <TableHead className="font-bold text-[10px] uppercase">Protocollo</TableHead>
                                <TableHead className="font-bold text-[10px] uppercase">Oggetto</TableHead>
                                <TableHead className="font-bold text-[10px] uppercase">Tipo</TableHead>
                                <TableHead className="text-right font-bold text-[10px] uppercase">Importo</TableHead>
                                <TableHead className="text-right font-bold text-[10px] uppercase">Azioni</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {jobs.filter(j => j.clientId === selectedClient?.id && !j.id.startsWith('SCD-')).map(job => (
                                <TableRow key={job.id}>
                                  <TableCell className="font-mono text-xs font-bold text-primary">{job.id}</TableCell>
                                  <TableCell className="font-medium text-sm">{job.title}</TableCell>
                                  <TableCell><Badge variant="outline" className="text-[9px] uppercase">{job.type}</Badge></TableCell>
                                  <TableCell className="text-right font-bold text-sm">€{job.value.toLocaleString('it-IT')}</TableCell>
                                  <TableCell className="text-right"><Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(job.id)}><Eye className="h-4 w-4" /></Button></TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </section>
                    </div>
                  </ScrollArea>
                </TabsContent>
              </div>
            </Tabs>
          </DialogContent>
        </Dialog>

        {/* Modal Visualizzazione Contratto Sincronizzata */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div>
                  <div><DialogTitle className="text-2xl font-black">Protocollo {viewingContract?.id}</DialogTitle><DialogDescription className="font-bold text-[10px] uppercase">{selectedClient?.name}</DialogDescription></div>
                </div>
                <div className="flex items-center gap-3"><Button variant="outline" size="sm" onClick={() => viewingContract && downloadPdf('contract-preview-container', `Contratto_${viewingContract.id}.pdf`)} disabled={isExporting}>{isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} PDF</Button></div>
              </div>
            </DialogHeader>
            {viewingContract && (
              <Tabs defaultValue="anteprima" className="flex-1 flex flex-col overflow-hidden">
                <div className="px-8 bg-white border-b"><TabsList className="bg-transparent h-14 p-0 gap-8"><TabsTrigger value="anteprima" className="rounded-none h-full px-0 font-black text-xs uppercase data-[state=active]:border-b-2 border-primary shadow-none">Documento</TabsTrigger><TabsTrigger value="formazione" className="rounded-none h-full px-0 font-black text-xs uppercase data-[state=active]:border-b-2 border-primary shadow-none">Corsisti</TabsTrigger><TabsTrigger value="pagamenti" className="rounded-none h-full px-0 font-black text-xs uppercase data-[state=active]:border-b-2 border-primary shadow-none">Pagamenti</TabsTrigger><TabsTrigger value="chat" className="rounded-none h-full px-0 font-black text-xs uppercase data-[state=active]:border-b-2 border-primary shadow-none">Chat Interna</TabsTrigger></TabsList></div>
                <div className="flex-1 overflow-hidden bg-slate-100/50">
                  <TabsContent value="anteprima" className="h-full m-0 p-8 overflow-y-auto">
                    <div id="contract-preview-container" className="max-w-4xl mx-auto py-10">
                      <div className="bg-white shadow-xl p-16 min-h-[1100px] border relative rounded-lg text-slate-800 flex flex-col">
                        <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
                        <div className="flex justify-between items-start border-b-2 pb-10 mb-12">
                          <div className="space-y-2">{logo && <img src={logo.imageUrl} alt="Logo" width="140" className="mb-4" />}<h2 className="text-2xl font-black text-primary uppercase">Chemichal S.p.A.</h2></div>
                          <div className="text-right space-y-1"><h1 className="text-4xl font-black uppercase">Contratto</h1><p className="text-sm font-black text-primary">RIF: {viewingContract.id}</p></div>
                        </div>
                        <div className="grid grid-cols-2 gap-12 mb-12"><div><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1">Committente</h3><p className="text-lg font-black">{selectedClient?.name}</p></div><div className="text-right"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1">Referente</h3><p className="text-sm font-black">{users.find(u => u.id === viewingContract.createdBy)?.name}</p></div></div>
                        <div className="border rounded-xl overflow-hidden mb-8">
                          <Table><TableHeader className="bg-slate-50"><TableRow><TableHead className="text-[10px] font-black uppercase">Servizio</TableHead><TableHead className="text-[10px] font-black text-right uppercase">Totale</TableHead></TableRow></TableHeader>
                            <TableBody>{viewingContract.items?.map((item, idx) => (<TableRow key={idx}><TableCell className="text-xs font-black py-5">{item.name}</TableCell><TableCell className="text-xs text-right font-black">€{(item.price * item.qty).toLocaleString('it-IT')}</TableCell></TableRow>))}</TableBody>
                          </Table>
                        </div>
                        <div className="mt-auto space-y-3 bg-slate-50 p-8 rounded-2xl border-2 border-dashed"><div className="flex justify-between items-center"><span className="text-lg font-black uppercase text-slate-900">Importo Totale</span><span className="text-3xl font-black text-primary">€{viewingContract.value.toLocaleString('it-IT')}</span></div></div>
                      </div>
                    </div>
                  </TabsContent>
                  <TabsContent value="formazione" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-5xl mx-auto space-y-8">
                      {viewingContract.items?.filter(it => (it.trainees?.length || 0) > 0).map((item, sIdx) => (
                        <div key={sIdx} className="space-y-4">
                          <h4 className="font-black text-primary uppercase text-sm border-b pb-2">{item.name}</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {item.trainees?.map((t, tIdx) => (
                              <Card key={tIdx} className="p-4 bg-white"><p className="font-black text-sm uppercase">{t.name}</p><p className="text-[10px] text-muted-foreground mt-1">{t.birthDate} - {t.birthPlace}</p></Card>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </TabsContent>
                  <TabsContent value="pagamenti" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-5xl mx-auto grid grid-cols-3 gap-6">
                      <Card className="p-6"><p className="text-[10px] font-black uppercase text-slate-500 mb-2">Totale</p><p className="text-3xl font-black">€{viewingContract.value.toLocaleString('it-IT')}</p></Card>
                      <Card className="p-6"><p className="text-[10px] font-black uppercase text-green-600 mb-2">Incassato</p><p className="text-3xl font-black text-green-600">€{(viewingContract.payments?.reduce((a,b)=>a+b.amount,0) || 0).toLocaleString('it-IT')}</p></Card>
                    </div>
                  </TabsContent>
                  <TabsContent value="chat" className="h-full m-0 p-8 flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto mb-6 space-y-6">
                      {(viewingContract.internalMessages || []).map((msg, i) => (
                        <div key={i} className={cn("flex flex-col max-w-[85%]", msg.authorId === currentUserProfile?.id ? "ml-auto items-end" : "mr-auto items-start")}>
                          <div className={cn("px-5 py-4 rounded-3xl shadow-sm text-sm font-medium", msg.authorId === currentUserProfile?.id ? "bg-primary text-white rounded-tr-none" : "bg-white text-slate-700 rounded-tl-none")}>{msg.text}</div>
                          <p className="text-[9px] text-slate-400 font-bold uppercase mt-1 px-2">{msg.date}</p>
                        </div>
                      ))}
                    </div>
                    <div className="max-w-4xl mx-auto w-full flex gap-3 items-center bg-white p-2 rounded-3xl border-2 shadow-lg">
                      <Input placeholder="Digita un messaggio..." className="border-none h-12 px-4 shadow-none" value={chatMessage} onChange={e => setChatMessage(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSendMessage()} />
                      <Button size="icon" className="rounded-2xl h-12 w-12" onClick={handleSendMessage} disabled={!chatMessage.trim()}><Send className="h-5 w-5" /></Button>
                    </div>
                  </TabsContent>
                </div>
              </Tabs>
            )}
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="outline" className="font-black text-xs uppercase rounded-2xl h-12 px-12" onClick={() => setViewingContractId(null)}>Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Importa da Formazione */}
        <Dialog open={isImportFromTrainingOpen} onOpenChange={setIsImportFromTrainingOpen}>
          <DialogContent className="sm:max-w-[600px] h-[70vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <DialogTitle className="flex items-center gap-2 font-black"><GraduationCap className="h-6 w-6 text-primary" /> Importa da Formazione Scadenzata</DialogTitle>
              <DialogDescription>Seleziona i corsisti registrati nelle sessioni di formazione programmate.</DialogDescription>
            </DialogHeader>
            <div className="flex-1 overflow-hidden">
              <ScrollArea className="h-full p-6">
                <div className="space-y-6">
                  {jobs.filter(j => j.clientId === selectedClient?.id && j.status === 'scheduled').map(job => (
                    <div key={job.id} className="space-y-3">
                      <div className="flex items-center justify-between border-b pb-1">
                        <Badge variant="outline" className="font-mono text-[9px]">{job.id}</Badge>
                        <span className="text-[10px] font-black uppercase text-primary">Scadenza: {job.endDate}</span>
                      </div>
                      <div className="grid gap-2">
                        {job.items?.flatMap(it => it.trainees || []).filter(t => !formData.orgChart?.some(m => m.name === t.name)).map((trainee, idx) => (
                          <div key={idx} className="p-4 bg-white border rounded-xl flex items-center justify-between hover:ring-2 ring-primary/20 cursor-pointer transition-all" onClick={() => handleImportFromTraining(trainee, job.endDate)}>
                            <div><p className="font-black text-sm uppercase">{trainee.name}</p><p className="text-[10px] text-muted-foreground uppercase font-bold">{trainee.jobRole || 'Dipendente'}</p></div>
                            <Button size="sm" variant="ghost" className="text-primary font-black uppercase text-[10px]"><Plus className="h-4 w-4 mr-1" /> Importa</Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal Gestione Membro Organigramma */}
        <Dialog open={isOrgMemberModalOpen} onOpenChange={setIsOrgMemberModalOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader><DialogTitle className="font-black">{editingOrgMember ? 'Modifica Membro' : 'Nuovo Membro Organigramma'}</DialogTitle></DialogHeader>
            <div className="grid gap-6 py-4">
              <div className="space-y-2"><Label>Nominativo</Label><Input value={editingOrgMember?.name || ""} onChange={e => setEditingOrgMember(prev => ({ ...prev!, name: e.target.value }))} /></div>
              <div className="space-y-2"><Label>Ruolo / Mansione</Label><Input value={editingOrgMember?.role || ""} onChange={e => setEditingOrgMember(prev => ({ ...prev!, role: e.target.value }))} /></div>
              <div className="space-y-2">
                <Label>Attestato Formazione (PDF)</Label>
                <div className="flex items-center gap-2">
                  <Button variant="outline" className="w-full gap-2 font-bold" onClick={() => attestationInputRef.current?.click()}><Upload className="h-4 w-4" /> Carica PDF</Button>
                  <input type="file" className="hidden" ref={attestationInputRef} accept=".pdf" onChange={handleUploadAttestation} />
                </div>
                {editingOrgMember?.trainingDocName && <p className="text-[10px] font-black text-green-600 uppercase flex items-center gap-1"><Check className="h-3 w-3" /> {editingOrgMember.trainingDocName}</p>}
              </div>
            </div>
            <DialogFooter>
              <Button onClick={() => {
                if (editingOrgMember) {
                  const updatedOrg = (formData.orgChart || []).map(m => m.id === editingOrgMember.id ? editingOrgMember : m);
                  setFormData({ ...formData, orgChart: updatedOrg });
                } else {
                  const newMember = { ...editingOrgMember!, id: `MEM-${Date.now()}` };
                  setFormData({ ...formData, orgChart: [...(formData.orgChart || []), newMember] });
                }
                setIsOrgMemberModalOpen(false);
              }}>Salva</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
