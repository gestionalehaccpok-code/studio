
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  Search, 
  Plus, 
  Mail, 
  Phone, 
  Building2, 
  Eye, 
  Upload, 
  Trash2, 
  UserPlus, 
  FileText, 
  ChevronLeft, 
  ChevronRight, 
  ChevronsLeft, 
  ChevronsRight, 
  X,
  Loader2,
  Archive,
  ArchiveRestore,
  Filter,
  Info,
  Briefcase,
  ClipboardCheck,
  FlaskConical,
  Droplets,
  Pizza,
  Calendar,
  Link2
} from "lucide-react";
import { useState, useMemo, useEffect, useRef } from "react";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useInspections } from "@/lib/contexts/InspectionsContext";
import { useUser, useStorage } from "@/firebase";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Client, ClientDocument } from "@/lib/types";
import ClientForm from "@/components/clients/ClientForm";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";
import { uploadFileToStorage, deleteFileFromStorage } from "@/lib/storage-utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const HACCP_CATEGORIES = ["Documenti", "Formazione", "Tamponi/Prelievi"];
const SAFETY_CATEGORIES = ["Documenti", "Formazione", "Altro"];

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
  const { jobs, deleteJobs } = useJobs();
  const { users } = useUsers();
  const { reports, deleteReports } = useInspections();
  const { services: catalogServices } = useServices();
  const { user: authUser } = useUser();
  const storage = useStorage();
  const { toast } = useToast();
  
  const haccpDocInputRef = useRef<HTMLInputElement>(null);
  const safetyDocInputRef = useRef<HTMLInputElement>(null);
  
  // States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<"active" | "archived">("active");
  const [isUploading, setIsUploading] = useState(false);

  // Categories states
  const [newHaccpCategory, setNewHaccpCategory] = useState(HACCP_CATEGORIES[0]);
  const [newSafetyCategory, setNewSafetyCategory] = useState(SAFETY_CATEGORIES[0]);

  // Pagination States
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Filters State
  const [searchQuery, setSearchQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [userFilter, setUserFilter] = useState("all");
  const [regionFilter, setRegionFilter] = useState("all");
  const [provinceFilter, setProvinceFilter] = useState("all");
  const [serviceFilter, setServiceFilter] = useState("all");

  const [formData, setFormData] = useState<Partial<Client>>({
    name: "", vatNumber: "", email: "", assignedUserIds: [], orgChart: [], documents: [],
  });

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio';

  const baseAccessibleClients = useMemo(() => {
    if (!currentUserProfile) return [];
    const role = currentUserProfile.role;
    const myId = currentUserProfile.id;
    const managedIds = currentUserProfile.managedConsultantIds || [];

    if (role === 'superadmin' || role === 'ufficio') {
      return clients;
    } else if (role === 'capo area') {
      const myTeamIds = [myId, ...managedIds];
      return clients.filter(c => (c.assignedUserIds || []).some(id => myTeamIds.includes(id)));
    } else {
      return clients.filter(c => (c.assignedUserIds || []).includes(myId));
    }
  }, [clients, currentUserProfile]);

  const filteredClientsList = useMemo(() => {
    const listByTab = activeTab === 'active' 
      ? baseAccessibleClients.filter(c => !c.isArchived)
      : baseAccessibleClients.filter(c => c.isArchived);

    return listByTab.filter(c => {
      const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) || (c.vatNumber || "").includes(searchQuery);
      const matchesGroup = !groupFilter || (c.groupName || "").toLowerCase().includes(groupFilter.toLowerCase());
      const clientRegion = PROVINCE_TO_REGION[c.province?.toUpperCase()] || "";
      const matchesRegion = regionFilter === "all" || clientRegion === regionFilter;
      const matchesUser = userFilter === "all" || (c.assignedUserIds || []).includes(userFilter);
      const matchesProvince = provinceFilter === "all" || c.province?.toUpperCase() === provinceFilter;
      
      let matchesService = true;
      if (serviceFilter !== "all") {
        const clientJobs = jobs.filter(j => j.clientId === c.id);
        const clientCategories = clientJobs.flatMap(j => (j.items || []).map(item => catalogServices.find(s => s.id === item.serviceId)?.category)).filter(Boolean);
        matchesService = clientCategories.includes(serviceFilter);
      }
      
      return matchesSearch && matchesGroup && matchesRegion && matchesUser && matchesProvince && matchesService;
    }).sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }, [baseAccessibleClients, activeTab, searchQuery, groupFilter, regionFilter, userFilter, provinceFilter, serviceFilter, jobs, catalogServices]);

  const paginatedClients = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredClientsList.slice(startIndex, startIndex + pageSize);
  }, [filteredClientsList, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredClientsList.length / pageSize);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, groupFilter, userFilter, regionFilter, provinceFilter, serviceFilter, activeTab, pageSize]);

  const uniqueProvinces = useMemo(() => {
    return Array.from(new Set(baseAccessibleClients.map(c => c.province?.toUpperCase()).filter(Boolean))).sort();
  }, [baseAccessibleClients]);

  const availableCategories = useMemo(() => {
    return Array.from(new Set(catalogServices.map(s => s.category).filter(Boolean))).sort();
  }, [catalogServices]);

  const handleSaveClient = () => {
    if (!formData.name || !formData.vatNumber || !formData.email) {
      toast({ title: "Attenzione", description: "Compila i campi obbligatori.", variant: "destructive" });
      return;
    }
    const clientData: Client = {
      ...formData,
      id: selectedClient?.id || `CLI-${Date.now()}`,
      orgChart: formData.orgChart || [],
      documents: formData.documents || [],
      isArchived: selectedClient?.isArchived || false,
      createdAt: selectedClient?.createdAt || new Date().toISOString()
    } as Client;

    const cleanData = JSON.parse(JSON.stringify(clientData));

    if (selectedClient) {
      updateClient(selectedClient.id, cleanData);
      toast({ title: "Anagrafica Aggiornata" });
      setIsManageModalOpen(false);
    } else {
      addClient(cleanData);
      toast({ title: "Cliente Registrato" });
      setIsAddModalOpen(false);
    }
    setSelectedClient(null);
  };

  const handleArchiveClient = (id: string, archive: boolean) => {
    updateClient(id, { isArchived: archive });
    toast({ 
      title: archive ? "Cliente Archiviato" : "Cliente Ripristinato", 
      description: archive ? "Spostato nell'archivio storico." : "Riportato tra i clienti attivi."
    });
  };

  const handleDeleteClientDeep = async (id: string) => {
    const clientJobs = jobs.filter(j => j.clientId === id);
    const clientReports = reports.filter(r => r.clientId === id);

    if (clientJobs.length > 0) {
      deleteJobs(clientJobs.map(j => j.id));
    }

    if (clientReports.length > 0) {
      await deleteReports(clientReports.map(r => r.id));
    }

    deleteClient(id);
    
    toast({ 
      title: "Eliminazione Definitiva Completata", 
      description: `Rimosso cliente e ${clientJobs.length} contratti associati.`,
      variant: "destructive"
    });
  };

  const handleUploadClientDoc = async (e: React.ChangeEvent<HTMLInputElement>, section: 'haccp' | 'sicurezza') => {
    const file = e.target.files?.[0];
    if (!file || !selectedClient) return;
    
    setIsUploading(true);
    try {
      const category = section === 'haccp' ? newHaccpCategory : newSafetyCategory;
      const fileName = `${Date.now()}_${file.name}`;
      const storagePath = `clients/${selectedClient.id}/${section}/${fileName}`;
      
      const downloadUrl = await uploadFileToStorage(storage, file, storagePath);
      
      const newDoc: ClientDocument = {
        id: `DOC-${Date.now()}`,
        name: file.name,
        size: (file.size / 1024).toFixed(1) + " KB",
        url: downloadUrl,
        uploadedAt: format(new Date(), 'dd/MM/yyyy HH:mm'),
        category: category,
        section: section
      };
      
      const updatedDocs = [...(formData.documents || []), newDoc];
      setFormData({ ...formData, documents: updatedDocs });
      updateClient(selectedClient.id, { documents: updatedDocs });
      
      toast({ title: "Documento Caricato", description: `Archiviato in ${category}` });
    } catch (error) {
      toast({ title: "Errore Caricamento", description: "Impossibile caricare il file su Storage.", variant: "destructive" });
    } finally {
      setIsUploading(false);
      if (haccpDocInputRef.current) haccpDocInputRef.current.value = "";
      if (safetyDocInputRef.current) safetyDocInputRef.current.value = "";
    }
  };

  const handleRemoveClientDoc = async (docId: string) => {
    const docToDelete = formData.documents?.find(d => d.id === docId);
    if (!docToDelete || !selectedClient) return;

    try {
      if (docToDelete.url.includes('firebasestorage')) {
        await deleteFileFromStorage(storage, docToDelete.url);
      }
      
      const updatedDocs = (formData.documents || []).filter(d => d.id !== docId);
      setFormData({ ...formData, documents: updatedDocs });
      updateClient(selectedClient.id, { documents: updatedDocs });
      
      toast({ title: "Documento Rimosso" });
    } catch (error) {
      toast({ title: "Errore", description: "Impossibile rimuovere il file.", variant: "destructive" });
    }
  };

  const handleFileView = (url: string) => {
    if (!url) return;
    window.open(url, '_blank');
  };

  const DocumentSection = ({ section }: { section: 'haccp' | 'sicurezza' }) => {
    const isHaccp = section === 'haccp';
    const categories = isHaccp ? HACCP_CATEGORIES : SAFETY_CATEGORIES;
    const currentCategory = isHaccp ? newHaccpCategory : newSafetyCategory;
    const setCategory = isHaccp ? setNewHaccpCategory : setNewSafetyCategory;
    const inputRef = isHaccp ? haccpDocInputRef : safetyDocInputRef;

    return (
      <div className="h-full flex flex-col min-h-0">
        <div className="space-y-6 flex flex-col h-full">
          <Card className="border-none shadow-sm bg-slate-50/50 p-6 rounded-2xl">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Tipologia Documento</Label>
                <Select value={currentCategory} onValueChange={setCategory}>
                  <SelectTrigger className="h-11 rounded-xl bg-white border-none shadow-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Seleziona PDF</Label>
                <Button 
                  variant="outline" 
                  className="w-full h-11 border-dashed border-2 rounded-xl gap-2 text-primary font-bold bg-white" 
                  onClick={() => inputRef.current?.click()}
                  disabled={isUploading}
                >
                  {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} 
                  {isUploading ? "Caricamento..." : "Sfoglia File..."}
                </Button>
                <input type="file" className="hidden" ref={inputRef} accept=".pdf" onChange={(e) => handleUploadClientDoc(e, section)} />
              </div>
            </div>
          </Card>

          <div className="space-y-8 pb-8">
            {categories.map(category => {
              const categoryDocs = (formData.documents || []).filter(d => d.section === section && d.category === category);
              if (categoryDocs.length === 0) return null;
              return (
                <div key={category} className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className={cn("h-1.5 w-1.5 rounded-full", isHaccp ? "bg-primary" : "bg-orange-500")} />
                    <h4 className="text-xs font-black uppercase text-slate-500 tracking-widest">{category}</h4>
                    <Badge variant="secondary" className="text-[9px] font-black bg-slate-100 text-slate-400 border-none">{categoryDocs.length}</Badge>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {categoryDocs.map(doc => (
                      <Card key={doc.id} className="border-none shadow-sm bg-white p-4 group hover:ring-2 ring-primary/10 transition-all">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={cn("p-2 rounded-lg", isHaccp ? "bg-blue-50 text-primary" : "bg-orange-50 text-orange-600")}>
                              <FileText className="h-5 w-5" />
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="text-xs font-bold text-slate-700 truncate pr-2">{doc.name}</span>
                              <span className="text-[9px] text-muted-foreground font-black uppercase">{doc.size} • {doc.uploadedAt}</span>
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-primary hover:bg-primary/5" onClick={() => handleFileView(doc.url)} title="Visualizza">
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-destructive hover:bg-red-50" onClick={() => handleRemoveClientDoc(doc.id)} title="Rimuovi">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const ServicesTab = () => {
    if (!selectedClient) return null;
    const clientJobs = jobs.filter(j => j.clientId === selectedClient.id && j.status !== 'scheduled');
    const clientReports = reports.filter(r => r.clientId === selectedClient.id);

    return (
      <div className="space-y-10 pb-10">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2">
            <div className="p-2 bg-primary/10 text-primary rounded-lg"><Briefcase className="h-5 w-5" /></div>
            <h3 className="text-xl font-black uppercase tracking-tight">Contratti e Commesse</h3>
          </div>
          <div className="grid gap-4">
            {clientJobs.map(job => (
              <Card key={job.id} className="p-5 border-none shadow-sm bg-white hover:ring-2 ring-primary/10 transition-all">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <span className="font-black text-sm text-primary uppercase">{job.id}</span>
                      <Badge variant="outline" className="text-[8px] font-black uppercase">{job.status}</Badge>
                    </div>
                    <p className="text-xs font-bold text-slate-700">{job.title || "Contratto Servizi"}</p>
                    <p className="text-[10px] text-muted-foreground flex items-center gap-1.5 font-medium">
                      <Calendar className="h-3 w-3" /> Stipula: {format(parseISO(job.startDate), 'dd/MM/yyyy')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black text-muted-foreground uppercase mb-1">Valore Totale</p>
                    <p className="text-lg font-black text-slate-800">€{job.value?.toLocaleString('it-IT')}</p>
                    <Badge variant="secondary" className="text-[8px] font-black uppercase bg-slate-100 text-slate-500 mt-1">{job.paymentStatus?.replace('_', ' ')}</Badge>
                  </div>
                </div>
              </Card>
            ))}
            {clientJobs.length === 0 && (
              <div className="p-8 text-center bg-slate-50 rounded-3xl border border-dashed text-slate-400 italic text-xs">
                Nessun contratto attivo o storico trovato per questo cliente.
              </div>
            )}
          </div>
        </div>

        <Separator className="bg-slate-200" />

        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2">
            <div className="p-2 bg-green-50 text-green-600 rounded-lg"><ClipboardCheck className="h-5 w-5" /></div>
            <h3 className="text-xl font-black uppercase tracking-tight">Rapporti d'Ispezione Emessi</h3>
          </div>
          <div className="grid gap-4">
            {clientReports.map(report => (
              <Card key={report.id} className="p-5 border-none shadow-sm bg-white hover:ring-2 ring-green-100 transition-all">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="font-mono text-xs font-black text-green-600 uppercase">{report.id}</span>
                    <p className="text-[10px] text-muted-foreground font-bold flex items-center gap-1.5">
                      <Calendar className="h-3 w-3" /> Data Sopralluogo: {report.date}
                    </p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {report.inspectionData?.tamponi?.length ? <Badge variant="outline" className="bg-blue-50 text-blue-700 border-none text-[8px] font-black gap-1"><FlaskConical className="h-2.5 w-2.5" /> TAMPONI</Badge> : null}
                      {report.inspectionData?.prelieviAcqua?.length ? <Badge variant="outline" className="bg-cyan-50 text-cyan-700 border-none text-[8px] font-black gap-1"><Droplets className="h-2.5 w-2.5" /> ACQUA</Badge> : null}
                      {report.inspectionData?.prelieviAlimenti?.length ? <Badge variant="outline" className="bg-orange-50 text-orange-700 border-none text-[8px] font-black gap-1"><Pizza className="h-2.5 w-2.5" /> ALIMENTI</Badge> : null}
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-400 hover:text-green-600" title="Vedi Verbale">
                    <ChevronRight className="h-5 w-5" />
                  </Button>
                </div>
              </Card>
            ))}
            {clientReports.length === 0 && (
              <div className="p-8 text-center bg-slate-50 rounded-3xl border border-dashed text-slate-400 italic text-xs">
                Nessun rapporto di ispezione registrato per questo cliente.
              </div>
            )}
          </div>
        </div>
      </div>
    );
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
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-6 items-end">
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Cerca Cliente</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Ragione sociale o P.IVA..." className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs" value={searchQuery} onChange={e=>setSearchQuery(e.target.value)} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Gruppo / Holding</Label>
              <div className="relative">
                <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Filtra gruppo..." className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs" value={groupFilter} onChange={e=>setGroupFilter(e.target.value)} />
              </div>
            </div>
            
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Regione</Label>
              <Select value={regionFilter} onValueChange={setRegionFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutte" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutte le regioni</SelectItem>
                  {REGIONS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Provincia</Label>
              <Select value={provinceFilter} onValueChange={setProvinceFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutte" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutte le province</SelectItem>
                  {uniqueProvinces.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {isAdminOrOffice && (
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Consulente</Label>
                <Select value={userFilter} onValueChange={setUserFilter}>
                  <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutti" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti i consulenti</SelectItem>
                    {users.filter(u => u.role !== 'ufficio').map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Categoria Servizio</Label>
              <Select value={serviceFilter} onValueChange={setServiceFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutte" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutte le categorie</SelectItem>
                  {availableCategories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => { setSearchQuery(""); setGroupFilter(""); setUserFilter("all"); setRegionFilter("all"); setProvinceFilter("all"); setServiceFilter("all"); }} className="text-[10px] font-black uppercase gap-2 h-10 px-4">
                <X className="h-3 w-3" /> Reset
              </Button>
            </div>
          </div>
        </Card>

        <Tabs value={activeTab} onValueChange={(v: any) => setActiveTab(v)} className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Building2 className="h-4 w-4" /> Clienti Attivi
            </TabsTrigger>
            <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Archive className="h-4 w-4" /> Archivio Storico
            </TabsTrigger>
          </TabsList>

          <Card className="shadow-sm border-none bg-white overflow-hidden">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/50 h-12">
                    <TableHead className="font-bold uppercase text-[10px] pl-6">Ragione Sociale</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">P.IVA / C.F.</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Sede</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Contatti</TableHead>
                    <TableHead className="font-bold uppercase text-[10px]">Gestito Da</TableHead>
                    <TableHead className="font-bold uppercase text-[10px] w-[280px]">Copertura Servizi</TableHead>
                    <TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedClients.map((client) => {
                    const clientJobs = jobs.filter(j => j.clientId === client.id);
                    
                    const servicesByCategory: Record<string, string[]> = {};
                    clientJobs.forEach(job => {
                      job.items?.forEach(item => {
                        const s = catalogServices.find(cs => cs.id === item.serviceId);
                        const cat = s?.category || "Altro";
                        if (!servicesByCategory[cat]) servicesByCategory[cat] = [];
                        if (!servicesByCategory[cat].includes(item.name)) {
                          servicesByCategory[cat].push(item.name);
                        }
                      });
                    });

                    const categoryNames = Object.keys(servicesByCategory).sort();
                    
                    return (
                      <TableRow key={client.id} className="hover:bg-slate-50/50 transition-colors group">
                        <TableCell className="pl-6">
                          <div className="flex flex-col">
                            <span className="font-black text-sm text-slate-800 uppercase tracking-tight">{client.name}</span>
                            <span className="text-[10px] text-muted-foreground font-bold uppercase">{client.groupName || "Cliente Standard"}</span>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs font-bold text-slate-500">{client.vatNumber}</TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="text-xs font-bold text-slate-700">{client.city}</span>
                            <span className="text-[10px] text-muted-foreground uppercase font-black">{PROVINCE_TO_REGION[client.province?.toUpperCase()] || client.province}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-0.5">
                            <span className="text-[10px] flex items-center gap-1.5 font-medium text-slate-600"><Mail className="h-3 w-3 text-primary" /> {client.email}</span>
                            <span className="text-[10px] flex items-center gap-1.5 font-medium text-slate-600"><Phone className="h-3 w-3 text-primary" /> {client.phone}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-0.5">
                            {(client.assignedUserIds || []).map(uid => {
                              const u = users.find(x => x.id === uid);
                              if (u && (u.role === 'consulente' || u.role === 'capo area')) {
                                return (
                                  <span key={uid} className="text-[10px] font-black text-slate-600 uppercase tracking-tight truncate max-w-[120px]">
                                    {u.name}
                                  </span>
                                );
                              }
                              return null;
                            })}
                            {(!client.assignedUserIds || client.assignedUserIds.filter(uid => {
                              const u = users.find(x => x.id === uid);
                              return u && (u.role === 'consulente' || u.role === 'capo area');
                            }).length === 0) && (
                              <span className="text-[10px] italic text-muted-foreground">Non assegnato</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="py-4">
                          <div className="flex flex-wrap gap-1.5 max-w-[280px]">
                            {categoryNames.length > 0 ? (
                              categoryNames.map((cat) => (
                                <TooltipProvider key={cat} delayDuration={200}>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Badge 
                                        variant="secondary" 
                                        className={cn(
                                          "text-[9px] font-black uppercase px-2 py-0.5 border-none cursor-help shadow-sm",
                                          cat.toLowerCase().includes('sicurezza') ? "bg-orange-50 text-orange-700 ring-1 ring-orange-100" :
                                          cat.toLowerCase().includes('haccp') ? "bg-green-50 text-green-700 ring-1 ring-green-100" :
                                          cat.toLowerCase().includes('formazione') ? "bg-blue-50 text-blue-700 ring-1 ring-blue-100" :
                                          "bg-slate-50 text-slate-600 ring-1 ring-slate-100"
                                        )}
                                      >
                                        {cat}
                                      </Badge>
                                    </TooltipTrigger>
                                    <TooltipContent className="p-0 overflow-hidden rounded-xl border-none shadow-2xl bg-white max-w-[300px]">
                                      <div className="bg-slate-50 px-3 py-2 border-b flex items-center gap-2">
                                        <Info className="h-3 w-3 text-primary" />
                                        <p className="text-[10px] font-black uppercase text-primary">{cat}</p>
                                      </div>
                                      <ScrollArea className="max-h-[200px]">
                                        <ul className="p-3 space-y-1.5">
                                          {servicesByCategory[cat].map((srv, i) => (
                                            <li key={i} className="text-[10px] font-bold text-slate-600 leading-tight flex items-start gap-2">
                                              <div className="h-1 w-1 rounded-full bg-primary mt-1.5 shrink-0" />
                                              <span>{srv}</span>
                                            </li>
                                          ))}
                                        </ul>
                                      </ScrollArea>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              ))
                            ) : (
                              <span className="text-[10px] italic text-muted-foreground opacity-50">— Nessun servizio</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => { setSelectedClient(client); setFormData({ ...client }); setIsManageModalOpen(true); }} title="Vedi Dettagli">
                              <Eye className="h-4 w-4" />
                            </Button>
                            
                            {isAdminOrOffice && (
                              <>
                                {activeTab === 'active' ? (
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500" title="Archivia Cliente"><Archive className="h-4 w-4" /></Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                      <AlertDialogHeader>
                                        <div className="p-4 bg-slate-100 text-slate-600 rounded-2xl w-fit mb-4"><Archive className="h-8 w-8" /></div>
                                        <AlertDialogTitle className="text-2xl font-black">Archivia Cliente</AlertDialogTitle>
                                        <AlertDialogDescription className="text-sm font-medium text-slate-600">
                                          Spostando <strong>{client.name}</strong> nell'archivio storico, il cliente non apparirà più nelle liste attive. Potrai ripristinarlo in qualsiasi momento.
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2">
                                        <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleArchiveClient(client.id, true)} className="bg-primary hover:bg-primary/90 rounded-xl font-black px-8">Archivia Ora</AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                ) : (
                                  <>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600" onClick={() => handleArchiveClient(client.id, false)} title="Ripristina Cliente"><ArchiveRestore className="h-4 w-4" /></Button>
                                    
                                    <AlertDialog>
                                      <AlertDialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" title="Elimina Definitivamente"><Trash2 className="h-4 w-4" /></Button>
                                      </AlertDialogTrigger>
                                      <AlertDialogContent className="rounded-3xl border-none shadow-2xl max-w-xl">
                                        <AlertDialogHeader>
                                          <div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div>
                                          <AlertDialogTitle className="text-2xl font-black">Eliminazione Definitiva</AlertDialogTitle>
                                          <AlertDialogDescription className="space-y-4">
                                            <p className="text-sm font-bold text-red-600">ATTENZIONE: Questa azione è irreversibile.</p>
                                            <p className="text-sm font-medium text-slate-600 leading-relaxed">
                                              Stai per eliminare definitivamente <strong>{client.name}</strong>. Il sistema rimuoverà automaticamente:
                                            </p>
                                            <ul className="list-disc pl-5 text-xs font-bold text-slate-500 space-y-1">
                                              <li>Tutti i Contratti associati (attivi e scaduti)</li>
                                              <li>Tutte le Lavorazioni pendenti e in corso</li>
                                              <li>Tutti i Verbali d'Ispezione emessi</li>
                                              <li>Tutta la documentazione caricata (Storage)</li>
                                            </ul>
                                          </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2">
                                          <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                          <AlertDialogAction onClick={() => handleDeleteClientDeep(client.id)} className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8">Elimina Tutto Definitivamente</AlertDialogAction>
                                        </AlertDialogFooter>
                                      </AlertDialogContent>
                                    </AlertDialog>
                                  </>
                                )}
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {filteredClientsList.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="h-64 text-center">
                        <div className="flex flex-col items-center justify-center gap-3 text-muted-foreground">
                          <Filter className="h-12 w-12 opacity-10 mb-2" />
                          <p className="text-sm font-bold">Nessun cliente trovato</p>
                          <p className="text-xs italic">Modifica i filtri o controlla l'archivio storico.</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
              
              <div className="p-6 border-t bg-slate-50/30 flex items-center justify-between">
                <div className="text-xs font-bold text-slate-500">
                  Mostrati {paginatedClients.length} di {filteredClientsList.length} clienti
                </div>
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

        <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
          <DialogContent className="sm:max-w-[900px] h-[85vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><UserPlus className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">Nuova Anagrafica Cliente</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">Registrazione nuovo committente</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-10 bg-slate-50/30">
              <ClientForm formData={formData} setFormData={setFormData} />
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold rounded-xl px-8" onClick={() => setIsAddModalOpen(false)}>Annulla</Button>
              <Button onClick={handleSaveClient} className="font-black px-12 rounded-xl h-12 shadow-lg shadow-primary/20 bg-primary text-white hover:bg-primary/90">Salva Cliente</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isManageModalOpen} onOpenChange={setIsManageModalOpen}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Building2 className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight uppercase">{selectedClient?.name}</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">Gestione Anagrafica e Documentazione</DialogDescription>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleSaveClient} className="gap-2 rounded-xl h-10 font-black shadow-md"><SaveIcon className="h-4 w-4" /> Salva Modifiche</Button>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col">
              <Tabs defaultValue="info" className="flex-1 flex flex-col min-h-0">
                <div className="px-8 border-b bg-white">
                  <TabsList className="bg-transparent border-none p-0 h-14">
                    <TabsTrigger value="info" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold">Informazioni Anagrafiche</TabsTrigger>
                    <TabsTrigger value="servizi" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold">Servizi e Verbali</TabsTrigger>
                    <TabsTrigger value="haccp" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold flex gap-2">HACCP <Badge variant="secondary" className="text-[9px] font-black">{(formData.documents || []).filter(d => d.section === 'haccp').length}</Badge></TabsTrigger>
                    <TabsTrigger value="sicurezza" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold flex gap-2">SICUREZZA <Badge variant="secondary" className="text-[9px] font-black">{(formData.documents || []).filter(d => d.section === 'sicurezza').length}</Badge></TabsTrigger>
                  </TabsList>
                </div>
                
                <div className="flex-1 overflow-hidden">
                  <TabsContent value="info" className="m-0 h-full">
                    <ScrollArea className="h-full p-8 bg-slate-50/30">
                      <div className="max-w-4xl mx-auto">
                        <ClientForm formData={formData} setFormData={setFormData} isEdit />
                      </div>
                    </ScrollArea>
                  </TabsContent>
                  <TabsContent value="servizi" className="m-0 h-full">
                    <ScrollArea className="h-full p-8 bg-slate-50/30">
                      <div className="max-w-5xl mx-auto">
                        <ServicesTab />
                      </div>
                    </ScrollArea>
                  </TabsContent>
                  <TabsContent value="haccp" className="m-0 h-full">
                    <ScrollArea className="h-full p-8 bg-slate-50/30">
                      <DocumentSection section="haccp" />
                    </ScrollArea>
                  </TabsContent>
                  <TabsContent value="sicurezza" className="m-0 h-full">
                    <ScrollArea className="h-full p-8 bg-slate-50/30">
                      <DocumentSection section="sicurezza" />
                    </ScrollArea>
                  </TabsContent>
                </div>
              </Tabs>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="outline" onClick={() => setIsManageModalOpen(false)} className="font-bold rounded-xl px-10 h-12">Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}

function SaveIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
      <polyline points="17 21 17 13 7 13 7 21" />
      <polyline points="7 3 7 8 15 8" />
    </svg>
  )
}
