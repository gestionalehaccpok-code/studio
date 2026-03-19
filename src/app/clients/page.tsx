
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  Search, 
  Plus, 
  Mail, 
  Phone, 
  Building2, 
  User as UserIcon, 
  Settings2, 
  Briefcase, 
  Eye, 
  ClipboardCheck, 
  Calendar, 
  FileDown, 
  Loader2, 
  MessageSquare, 
  Filter, 
  MapPin, 
  X, 
  Users as UsersIcon, 
  ShieldCheck, 
  Network, 
  Trash2, 
  UserPlus, 
  FileCheck, 
  GraduationCap, 
  Upload, 
  Edit2, 
  Clock, 
  FileStack, 
  Paperclip, 
  ExternalLink, 
  FlaskConical, 
  Droplets, 
  Pizza, 
  Check, 
  Wallet, 
  TableProperties, 
  Archive, 
  ArchiveRestore, 
  AlertTriangle, 
  Wand2, 
  Link2, 
  Info, 
  Copy, 
  ChevronLeft, 
  ChevronRight, 
  ChevronsLeft, 
  ChevronsRight, 
  FileWarning, 
  Smartphone, 
  Send, 
  CheckCircle2, 
  LayoutGrid, 
  UserCog, 
  Banknote, 
  CreditCard, 
  Calculator, 
  History, 
  FileText, 
  Trophy,
  FolderOpen,
  Euro
} from "lucide-react";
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

const HACCP_CATEGORIES = [
  "Documenti",
  "Formazione",
  "Tamponi/Prelievi"
];

const SAFETY_CATEGORIES = [
  "Documenti",
  "Formazione",
  "Altro"
];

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
const IBAN_CHEMICHAL = "IT26T0542441990000000155732";

export default function ClientsPage() {
  const { clients, addClient, updateClient, deleteClient } = useClients();
  const { jobs, updateJob } = useJobs();
  const { users } = useUsers();
  const { reports } = useInspections();
  const { services: catalogServices } = useServices();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  
  const attestationInputRef = useRef<HTMLInputElement>(null);
  const haccpDocInputRef = useRef<HTMLInputElement>(null);
  const safetyDocInputRef = useRef<HTMLInputElement>(null);
  
  // States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [viewingReportId, setViewingReportId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingReport, setIsExportingReport] = useState(false);
  const [activeTab, setActiveTab] = useState<"active" | "archived">("active");
  const [chatMessage, setChatMessage] = useState("");

  // Categories states
  const [newHaccpCategory, setNewHaccpCategory] = useState(HACCP_CATEGORIES[0]);
  const [newSafetyCategory, setNewSafetyCategory] = useState(SAFETY_CATEGORIES[0]);

  // Pagination States
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Filters State
  const [searchQuery, setSearchQuery] = useState("");
  const [userFilter, setUserFilter] = useState("all");
  const [regionFilter, setRegionFilter] = useState("all");
  const [cityFilter, setCityFilter] = useState("");
  const [provinceFilter, setProvinceFilter] = useState("all");
  const [serviceFilter, setServiceFilter] = useState("all");

  const viewingContract = useMemo(() => 
    jobs.find(j => j.id === viewingContractId) || null, 
    [jobs, viewingContractId]
  );

  const viewingReport = useMemo(() => 
    reports.find(r => r.id === viewingReportId) || null, 
    [reports, viewingReportId]
  );

  // Organigramma States
  const [isImportFromTrainingOpen, setIsImportFromTrainingOpen] = useState(false);
  const [editingOrgMember, setEditingOrgMember] = useState<OrgMember | null>(null);
  const [isOrgMemberModalOpen, setIsOrgMemberModalOpen] = useState(false);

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

    let filtered = clients;

    if (role === 'superadmin' || role === 'ufficio') {
      // Vedono tutto
    } else if (role === 'capo area') {
      const myTeamIds = [myId, ...managedIds];
      filtered = clients.filter(c => (c.assignedUserIds || []).some(id => myTeamIds.includes(id)));
    } else {
      filtered = clients.filter(c => (c.assignedUserIds || []).includes(myId));
    }

    return filtered;
  }, [clients, currentUserProfile]);

  const activeCount = useMemo(() => baseAccessibleClients.filter(c => !c.isArchived).length, [baseAccessibleClients]);
  const archivedCount = baseAccessibleClients.length - activeCount;

  const filteredClientsList = useMemo(() => {
    const listByTab = activeTab === 'active' 
      ? baseAccessibleClients.filter(c => !c.isArchived)
      : baseAccessibleClients.filter(c => c.isArchived);

    return listByTab.filter(c => {
      const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) || c.vatNumber.includes(searchQuery);
      const clientRegion = PROVINCE_TO_REGION[c.province?.toUpperCase()] || "";
      const matchesRegion = regionFilter === "all" || clientRegion === regionFilter;
      const matchesUser = userFilter === "all" || (c.assignedUserIds || []).includes(userFilter);
      const matchesCity = !cityFilter || c.city?.toLowerCase().includes(cityFilter.toLowerCase());
      const matchesProvince = provinceFilter === "all" || c.province?.toUpperCase() === provinceFilter;
      
      let matchesService = true;
      if (serviceFilter !== "all") {
        const clientJobs = jobs.filter(j => j.clientId === c.id && !j.id.startsWith('SCD-'));
        const clientCategories = clientJobs.flatMap(j => (j.items || []).map(item => catalogServices.find(s => s.id === item.serviceId)?.category)).filter(Boolean);
        matchesService = clientCategories.includes(serviceFilter);
      }
      
      return matchesSearch && matchesRegion && matchesUser && matchesCity && matchesProvince && matchesService;
    }).sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }, [baseAccessibleClients, activeTab, searchQuery, regionFilter, userFilter, cityFilter, provinceFilter, serviceFilter, jobs, catalogServices]);

  const paginatedClients = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredClientsList.slice(startIndex, startIndex + pageSize);
  }, [filteredClientsList, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredClientsList.length / pageSize);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, userFilter, regionFilter, cityFilter, provinceFilter, serviceFilter, activeTab, pageSize]);

  const [formData, setFormData] = useState<Partial<Client>>({
    name: "", vatNumber: "", email: "", assignedUserIds: [], orgChart: [], documents: [],
  });

  const uniqueProvinces = useMemo(() => {
    return Array.from(new Set(baseAccessibleClients.map(c => c.province?.toUpperCase()).filter(Boolean))).sort();
  }, [baseAccessibleClients]);

  const availableCategories = useMemo(() => {
    return Array.from(new Set(catalogServices.map(s => s.category).filter(Boolean))).sort();
  }, [catalogServices]);

  const formatDisplayDate = (dateStr?: string) => {
    if (!dateStr || dateStr.trim() === '') return '—';
    try {
      if (dateStr.includes('-')) return format(parseISO(dateStr), 'dd/MM/yyyy');
      return dateStr;
    } catch (e) {
      return dateStr;
    }
  };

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

  const handleToggleArchive = (client: Client) => {
    updateClient(client.id, { isArchived: !client.isArchived });
    toast({ title: client.isArchived ? "Cliente Ripristinato" : "Cliente Archiviato" });
  };

  const handleDeletePermanent = (client: Client) => {
    deleteClient(client.id);
    toast({ title: "Cliente Eliminato", variant: "destructive" });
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

  const handleFileView = (url: string) => {
    if (!url) return;
    if (url.startsWith('data:')) {
      const base64 = url.split(',')[1];
      const type = url.split(',')[0].split(':')[1].split(';')[0];
      const byteCharacters = atob(base64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], {type: type});
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, '_blank');
    } else {
      window.open(url, '_blank');
    }
  };

  const openManageModal = (client: Client) => {
    setSelectedClient(client);
    setFormData({ ...client });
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
    
    if (selectedClient) {
      updateClient(selectedClient.id, { orgChart: updatedOrg });
    }
    
    setIsImportFromTrainingOpen(false);
    toast({ title: "Membro Aggiunto", description: `${trainee.name} importato con scadenza ${courseDate}` });
  };

  const handleUploadAttestation = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingOrgMember) return;
    
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      const updatedMember = { ...editingOrgMember, trainingDocName: file.name, trainingDocUrl: base64 };
      const updatedOrg = (formData.orgChart || []).map(m => m.id === editingOrgMember.id ? updatedMember : m);
      setFormData({ ...formData, orgChart: updatedOrg });
      setEditingOrgMember(updatedMember);
      
      if (selectedClient) {
        updateClient(selectedClient.id, { orgChart: updatedOrg });
      }
      
      toast({ title: "Attestato Salvato nel DB" });
    };
    reader.readAsDataURL(file);
  };

  const handleUploadClientDoc = (e: React.ChangeEvent<HTMLInputElement>, section: 'haccp' | 'sicurezza') => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      const category = section === 'haccp' ? newHaccpCategory : newSafetyCategory;
      const newDoc: ClientDocument = {
        id: `DOC-${Date.now()}`,
        name: file.name,
        size: (file.size / 1024).toFixed(1) + " KB",
        url: base64,
        uploadedAt: format(new Date(), 'dd/MM/yyyy HH:mm'),
        category: category,
        section: section
      };
      const updatedDocs = [...(formData.documents || []), newDoc];
      setFormData({ ...formData, documents: updatedDocs });
      
      if (selectedClient) {
        updateClient(selectedClient.id, { documents: updatedDocs });
      }
      
      toast({ title: "Documento Salvato nel DB", description: `Aggiunto a ${category}` });
    };
    reader.readAsDataURL(file);
    
    if (haccpDocInputRef.current) haccpDocInputRef.current.value = "";
    if (safetyDocInputRef.current) safetyDocInputRef.current.value = "";
  };

  const handleRemoveClientDoc = (docId: string) => {
    const updatedDocs = (formData.documents || []).filter(d => d.id !== docId);
    setFormData({ ...formData, documents: updatedDocs });
    
    if (selectedClient) {
      updateClient(selectedClient.id, { documents: updatedDocs });
    }
    
    toast({ title: "Documento Rimosso" });
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setUserFilter("all");
    setRegionFilter("all");
    setCityFilter("");
    setProvinceFilter("all");
    setServiceFilter("all");
  };

  const handleSendMessage = () => {
    if (!viewingContract || !chatMessage.trim() || !currentUserProfile) return;
    const messages = [...(viewingContract.internalMessages || []), { 
      id: Date.now().toString(), 
      text: chatMessage, 
      date: format(new Date(), 'dd/MM HH:mm'), 
      authorId: currentUserProfile.id 
    }];
    updateJob(viewingContract.id, { internalMessages: messages });
    setChatMessage("");
  };

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  const DocumentSection = ({ section }: { section: 'haccp' | 'sicurezza' }) => {
    const isHaccp = section === 'haccp';
    const categories = isHaccp ? HACCP_CATEGORIES : SAFETY_CATEGORIES;
    const currentCategory = isHaccp ? newHaccpCategory : newSafetyCategory;
    const setCategory = isHaccp ? setNewHaccpCategory : setNewSafetyCategory;
    const inputRef = isHaccp ? haccpDocInputRef : safetyDocInputRef;

    return (
      <div className="h-full flex flex-col min-h-0">
        <div className="space-y-8 flex flex-col h-full">
          <Card className="border-none shadow-sm bg-white p-6 rounded-2xl">
            <div className="flex flex-col md:flex-row gap-4 items-end">
              <div className="flex-1 space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Tipologia Documento</Label>
                <Select value={currentCategory} onValueChange={setCategory}>
                  <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none shadow-inner">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1 space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Seleziona File PDF</Label>
                <Button variant="outline" className="w-full h-11 border-dashed border-2 rounded-xl gap-2 text-primary font-bold" onClick={() => inputRef.current?.click()}>
                  <Upload className="h-4 w-4" /> Sfoglia File...
                </Button>
                <input type="file" className="hidden" ref={inputRef} accept=".pdf" onChange={(e) => handleUploadClientDoc(e, section)} />
              </div>
            </div>
          </Card>

          <ScrollArea className="flex-1 -mx-2 px-2">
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
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-primary hover:bg-primary/5" onClick={() => handleFileDownload(doc.url, doc.name)} title="Scarica">
                                <FileDown className="h-4 w-4" />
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
              {(formData.documents || []).filter(d => d.section === section).length === 0 && (
                <div className="h-64 flex flex-col items-center justify-center text-muted-foreground italic border-2 border-dashed rounded-3xl bg-white/50">
                  <FolderOpen className="h-12 w-12 opacity-10 mb-4" />
                  <p className="text-sm font-bold opacity-40">Nessun documento caricato in questa sezione.</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
      </div>
    );
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tight mb-2">Anagrafica Clienti</h1><p className="text-muted-foreground">Database centralizzato della clientela.</p></div>
          <Button className="gap-2 rounded-xl shadow-lg h-11 px-6" onClick={() => { setSelectedClient(null); setFormData({ name: "", vatNumber: "", email: "" }); setIsAddModalOpen(true); }}><Plus className="h-4 w-4" /> Nuovo Cliente</Button>
        </div>

        <Card className="shadow-sm border-none bg-white p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black uppercase tracking-widest text-primary flex items-center gap-2">
              <Filter className="h-4 w-4" /> Filtri Ricerca Avanzata
            </h3>
            <Button variant="ghost" size="sm" onClick={handleResetFilters} className="text-[10px] font-black uppercase gap-2 h-8">
              <X className="h-3 w-3" /> Reset
            </Button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Ragione Sociale / P.IVA</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input className="h-10 text-xs rounded-xl bg-slate-50 border-none shadow-inner pl-9" placeholder="Cerca..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
              </div>
            </div>
            
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Località (Città)</Label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input className="h-10 text-xs rounded-xl bg-slate-50 border-none shadow-inner pl-9" placeholder="es. Milano, Potenza..." value={cityFilter} onChange={(e) => setCityFilter(e.target.value)} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Provincia</Label>
              <Select value={provinceFilter} onValueChange={setProvinceFilter}>
                <SelectTrigger className="h-10 text-xs rounded-xl bg-slate-50 border-none shadow-inner"><SelectValue placeholder="Tutte" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutte le province</SelectItem>
                  {uniqueProvinces.map(prov => (<SelectItem value={prov} key={prov}>{prov}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Regione</Label>
              <Select value={regionFilter} onValueChange={setRegionFilter}>
                <SelectTrigger className="h-10 text-xs rounded-xl bg-slate-50 border-none shadow-inner"><SelectValue placeholder="Tutte" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutte le regioni</SelectItem>
                  {REGIONS.map(reg => (<SelectItem value={reg} key={reg}>{reg}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Utente Assegnato</Label>
              <Select value={userFilter} onValueChange={setUserFilter}>
                <SelectTrigger className="h-10 text-xs rounded-xl bg-slate-50 border-none shadow-inner"><SelectValue placeholder="Tutti" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutti gli utenti</SelectItem>
                  {users.map(u => (<SelectItem value={u.id} key={u.id}>{u.name}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Categoria Servizi</Label>
              <Select value={serviceFilter} onValueChange={setServiceFilter}>
                <SelectTrigger className="h-10 text-xs rounded-xl bg-slate-50 border-none shadow-inner"><SelectValue placeholder="Tutte" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutte le categorie</SelectItem>
                  {availableCategories.map(cat => (<SelectItem value={cat} key={cat}>{cat}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>

        <Tabs value={activeTab} onValueChange={(v: any) => setActiveTab(v)} className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><UsersIcon className="h-4 w-4" /> Attivi ({activeCount})</TabsTrigger>
            <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><Archive className="h-4 w-4" /> Archivio ({archivedCount})</TabsTrigger>
          </TabsList>

          <Card className="border-none shadow-sm overflow-hidden">
            <CardContent className="p-0">
              <Table>
                <TableHeader><TableRow className="bg-slate-50/50 h-12"><TableHead className="font-bold uppercase text-[10px] pl-6">Azienda</TableHead><TableHead className="font-bold uppercase text-[10px]">Località</TableHead><TableHead className="font-bold uppercase text-[10px]">Consulente</TableHead><TableHead className="font-bold uppercase text-[10px]">Servizi</TableHead><TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead></TableRow></TableHeader>
                <TableBody>
                  {paginatedClients.map((client) => {
                    const assignedUsers = (client.assignedUserIds || [])
                      .map(id => users.find(u => u.id === id))
                      .filter(u => u && (u.role === 'consulente' || u.role === 'capo area'));
                    
                    const clientJobs = jobs.filter(j => j.clientId === client.id && !j.id.startsWith('SCD-'));
                    const serviceCategories = Array.from(new Set(clientJobs.flatMap(j => (j.items || []).map(item => catalogServices.find(s => s.id === item.serviceId)?.category)).filter(Boolean)));

                    return (
                      <TableRow key={client.id} className="hover:bg-slate-50/50 transition-colors">
                        <TableCell className="pl-6"><div className="flex flex-col"><span className="font-bold text-sm text-slate-800">{client.name}</span><span className="text-[10px] font-mono text-muted-foreground uppercase">{client.vatNumber}</span></div></TableCell>
                        <TableCell><div className="flex flex-col"><span className="text-xs font-medium text-slate-600">{client.city}</span><span className="text-[9px] font-black text-muted-foreground uppercase">{client.province}</span></div></TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {assignedUsers.map(u => (
                              <Badge key={u!.id} variant="outline" className="text-[9px] font-black uppercase border-primary/20 text-primary bg-primary/5 px-2 h-5">{u!.name}</Badge>
                            ))}
                            {assignedUsers.length === 0 && <span className="text-[10px] text-muted-foreground italic">Non assegnato</span>}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {serviceCategories.map((cat, idx) => (
                              <Badge key={idx} variant="secondary" className="text-[8px] font-black uppercase bg-slate-100 text-slate-600 border-none px-1.5 h-4">{cat}</Badge>
                            ))}
                            {serviceCategories.length === 0 && <span className="text-[10px] text-muted-foreground italic">-</span>}
                          </div>
                        </TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10 rounded-lg" onClick={() => openManageModal(client)}><Settings2 className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:bg-slate-100 rounded-lg" onClick={() => handleToggleArchive(client)}>{client.isArchived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}</Button>
                            {client.isArchived && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-red-50 rounded-lg"><Trash2 className="h-4 w-4" /></Button></AlertDialogTrigger>
                                <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                  <AlertDialogHeader>
                                    <div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div>
                                    <AlertDialogTitle className="text-2xl font-black">Elimina Cliente</AlertDialogTitle>
                                    <AlertDialogDescription className="text-sm font-medium text-slate-600">Sei sicuro di voler eliminare definitivamente <strong>{client.name}</strong>? Questa azione è irreversibile.</AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t">
                                    <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDeletePermanent(client)} className="bg-red-600 hover:bg-red-700 font-black rounded-xl px-8">Elimina</AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              {/* PAGINAZIONE */}
              <div className="p-6 bg-slate-50/50 border-t flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase text-muted-foreground">Righe:</span>
                    <Select value={pageSize.toString()} onValueChange={(v) => setPageSize(Number(v))}>
                      <SelectTrigger className="h-8 w-16 text-[10px] font-black bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="10">10</SelectItem>
                        <SelectItem value="20">20</SelectItem>
                        <SelectItem value="50">50</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <span className="text-[10px] font-black uppercase text-muted-foreground">
                    Mostrando {(currentPage - 1) * pageSize + 1} - {Math.min(currentPage * pageSize, filteredClientsList.length)} di {filteredClientsList.length}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <Button 
                    variant="outline" 
                    size="icon" 
                    className="h-8 w-8 rounded-lg" 
                    onClick={() => setCurrentPage(1)} 
                    disabled={currentPage === 1}
                  >
                    <ChevronsLeft className="h-4 w-4" />
                  </Button>
                  <Button 
                    variant="outline" 
                    size="icon" 
                    className="h-8 w-8 rounded-lg" 
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} 
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  
                  <div className="px-4 flex items-center gap-1">
                    <span className="text-[10px] font-black uppercase text-muted-foreground">Pagina</span>
                    <span className="text-xs font-black text-primary">{currentPage}</span>
                    <span className="text-[10px] font-black uppercase text-muted-foreground">di {totalPages || 1}</span>
                  </div>

                  <Button 
                    variant="outline" 
                    size="icon" 
                    className="h-8 w-8 rounded-lg" 
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} 
                    disabled={currentPage >= totalPages}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                  <Button 
                    variant="outline" 
                    size="icon" 
                    className="h-8 w-8 rounded-lg" 
                    onClick={() => setCurrentPage(totalPages)} 
                    disabled={currentPage >= totalPages}
                  >
                    <ChevronsRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </Tabs>

        {/* Modal Aggiunta Cliente */}
        <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
          <DialogContent className="sm:max-w-[800px] h-[80vh] flex flex-col p-0 overflow-hidden rounded-[2rem] border-none shadow-2xl">
            <DialogHeader className="p-6 border-b bg-slate-50/50"><DialogTitle className="text-2xl font-black">Nuova Anagrafica Aziendale</DialogTitle></DialogHeader>
            <div className="flex-1 overflow-y-auto p-8"><ClientForm formData={formData} setFormData={setFormData} /></div>
            <DialogFooter className="p-6 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={() => setIsAddModalOpen(false)} className="font-bold">Annulla</Button>
              <Button onClick={handleSaveClient} className="font-black px-10 rounded-xl h-12 shadow-lg shadow-primary/20">Registra Azienda</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Gestione Cliente */}
        <Dialog open={isManageModalOpen} onOpenChange={setIsManageModalOpen}>
          <DialogContent className="sm:max-w-[1000px] h-[85vh] flex flex-col p-0 overflow-hidden rounded-[2rem] border-none shadow-2xl">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <DialogTitle className="flex items-center gap-3 text-2xl font-black"><Building2 className="h-7 w-7 text-primary" /> {selectedClient?.name}</DialogTitle>
              <DialogDescription className="sr-only">Dettaglio gestione anagrafica e lavorazioni cliente</DialogDescription>
            </DialogHeader>
            <Tabs defaultValue="anagrafica" className="flex-1 flex flex-col min-h-0">
              <div className="px-6 border-b bg-white relative z-10">
                <TabsList className="bg-transparent border-none p-0 h-12 gap-8">
                  <TabsTrigger value="anagrafica" className="rounded-none h-full px-0 gap-2 font-black text-xs uppercase data-[state=active]:border-b-2 border-primary shadow-none"><UserIcon className="h-4 w-4" /> Anagrafica</TabsTrigger>
                  <TabsTrigger value="lavorazioni" className="rounded-none h-full px-0 gap-2 font-black text-xs uppercase data-[state=active]:border-b-2 border-primary shadow-none"><Briefcase className="h-4 w-4" /> Lavorazioni</TabsTrigger>
                  <TabsTrigger value="haccp" className="rounded-none h-full px-0 font-black text-xs uppercase gap-2 data-[state=active]:border-b-2 border-primary shadow-none"><Droplets className="h-4 w-4" /> HACCP</TabsTrigger>
                  <TabsTrigger value="sicurezza" className="rounded-none h-full px-0 font-black text-xs uppercase gap-2 data-[state=active]:border-b-2 border-primary shadow-none"><ShieldCheck className="h-4 w-4" /> Sicurezza Lavoro</TabsTrigger>
                  <TabsTrigger value="organigramma" className="rounded-none h-full px-0 gap-2 font-black text-xs uppercase data-[state=active]:border-b-2 border-primary shadow-none"><Network className="h-4 w-4" /> Organigramma</TabsTrigger>
                </TabsList>
              </div>
              <div className="flex-1 overflow-hidden bg-slate-100/30">
                <TabsContent value="anagrafica" className="h-full m-0 p-8 overflow-y-auto"><ClientForm formData={formData} setFormData={setFormData} isEdit /><div className="mt-8 flex justify-end gap-2"><Button onClick={handleSaveClient} className="font-black px-10 rounded-xl h-12 shadow-lg">Salva Modifiche</Button></div></TabsContent>
                
                <TabsContent value="lavorazioni" className="h-full m-0 p-8 overflow-y-auto">
                  <div className="space-y-10">
                    <section className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-black uppercase flex items-center gap-3"><Briefcase className="h-6 w-6 text-primary" /> Contratti e Commesse</h3>
                        <Badge variant="outline" className="font-bold">{jobs.filter(j => j.clientId === selectedClient?.id && !j.id.startsWith('SCD-')).length} Contratti</Badge>
                      </div>
                      <div className="border rounded-2xl overflow-hidden bg-white shadow-sm">
                        <Table>
                          <TableHeader className="bg-slate-50/50"><TableRow><TableHead className="font-black text-[10px] uppercase pl-6">Protocollo</TableHead><TableHead className="font-black text-[10px] uppercase">Data Stipula</TableHead><TableHead className="text-right font-black text-[10px] uppercase">Importo Lordo</TableHead><TableHead className="text-right font-black text-[10px] uppercase pr-6">Azioni</TableHead></TableRow></TableHeader>
                          <TableBody>
                            {jobs.filter(j => j.clientId === selectedClient?.id && !j.id.startsWith('SCD-')).map(job => (
                              <TableRow key={job.id} className="hover:bg-slate-50/50 transition-colors">
                                <TableCell className="font-mono text-xs font-black text-primary pl-6">{job.id}</TableCell>
                                <TableCell className="text-xs font-medium">{formatDisplayDate(job.startDate)}</TableCell>
                                <TableCell className="text-right font-black text-sm text-slate-800">€{job.value.toLocaleString('it-IT')}</TableCell>
                                <TableCell className="text-right pr-6"><Button variant="ghost" size="icon" className="h-9 w-9 text-primary hover:bg-primary/10 rounded-xl" onClick={() => setViewingContractId(job.id)} title="Visualizza Dettaglio"><Eye className="h-5 w-5" /></Button></TableCell>
                              </TableRow>
                            ))}
                            {jobs.filter(j => j.clientId === selectedClient?.id && !j.id.startsWith('SCD-')).length === 0 && (
                              <TableRow><TableCell colSpan={4} className="h-32 text-center text-muted-foreground italic">Nessun contratto registrato.</TableCell></TableRow>
                            )}
                          </TableBody>
                        </Table>
                      </div>
                    </section>

                    <section className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-black uppercase flex items-center gap-3"><ClipboardCheck className="h-6 w-6 text-primary" /> Verbali Ispezione</h3>
                        <Badge variant="outline" className="font-bold">{reports.filter(r => r.clientId === selectedClient?.id).length} Verbali</Badge>
                      </div>
                      <div className="border rounded-2xl overflow-hidden bg-white shadow-sm">
                        <Table>
                          <TableHeader className="bg-slate-50/50"><TableRow><TableHead className="font-black text-[10px] uppercase pl-6">ID Verbale</TableHead><TableHead className="font-black text-[10px] uppercase">Data Sopralluogo</TableHead><TableHead className="font-black text-[10px] uppercase">Ispettore</TableHead><TableHead className="text-right font-black text-[10px] uppercase pr-6">Azioni</TableHead></TableRow></TableHeader>
                          <TableBody>
                            {reports.filter(r => r.clientId === selectedClient?.id).sort((a,b) => b.date.localeCompare(a.date)).map(report => (
                              <TableRow key={report.id} className="hover:bg-slate-50/50 transition-colors">
                                <TableCell className="font-mono text-xs font-black text-primary pl-6">{report.id}</TableCell>
                                <TableCell className="text-xs font-medium">{formatDisplayDate(report.date)}</TableCell>
                                <TableCell className="text-xs font-bold text-slate-600">{users.find(u => u.id === report.inspectorId)?.name}</TableCell>
                                <TableCell className="text-right pr-6"><Button variant="ghost" size="icon" className="h-9 w-9 text-primary hover:bg-primary/10 rounded-xl" onClick={() => setViewingReportId(report.id)} title="Antepreview Verbale"><Eye className="h-5 w-5" /></Button></TableCell>
                              </TableRow>
                            ))}
                            {reports.filter(r => r.clientId === selectedClient?.id).length === 0 && (
                              <TableRow><TableCell colSpan={4} className="h-32 text-center text-muted-foreground italic">Nessun verbale emesso.</TableCell></TableRow>
                            )}
                          </TableBody>
                        </Table>
                      </div>
                    </section>
                  </div>
                </TabsContent>

                <TabsContent value="haccp" className="h-full m-0 p-8 flex flex-col min-h-0">
                  <DocumentSection section="haccp" />
                </TabsContent>

                <TabsContent value="sicurezza" className="h-full m-0 p-8 flex flex-col min-h-0">
                  <DocumentSection section="sicurezza" />
                </TabsContent>

                <TabsContent value="organigramma" className="h-full m-0 p-8 overflow-y-auto">
                  <div className="space-y-8">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-black uppercase flex items-center gap-3"><UsersIcon className="h-6 w-6 text-primary" /> Personale Aziendale</h3>
                      <div className="flex gap-2">
                        <Button variant="outline" className="gap-2 rounded-xl font-bold h-10 px-5 bg-white shadow-sm border-primary/20 text-primary" onClick={() => setIsImportFromTrainingOpen(true)}><GraduationCap className="h-4 w-4" /> Seleziona da Formazione</Button>
                        <Button className="gap-2 rounded-xl font-black h-10 px-5 shadow-md shadow-primary/10" onClick={() => { setEditingOrgMember(null); setIsOrgMemberModalOpen(true); }}><Plus className="h-4 w-4" /> Aggiungi Membro</Button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {(formData.orgChart || []).map((member) => (
                        <Card key={member.id} className="relative group overflow-hidden border-none shadow-sm hover:ring-2 ring-primary/10 transition-all bg-white">
                          <CardContent className="p-6">
                            <div className="flex items-start justify-between mb-4">
                              <div className="flex items-center gap-4">
                                <Avatar className="h-12 w-12 border-2 border-primary/10"><AvatarFallback className="font-black text-sm bg-primary/5 text-primary">{member.name[0].toUpperCase()}</AvatarFallback></Avatar>
                                <div><p className="font-black text-sm uppercase text-slate-800 leading-tight">{member.name}</p><p className="text-[10px] font-black text-primary uppercase mt-1 tracking-widest">{member.role}</p></div>
                              </div>
                              <div className="flex gap-1">
                                <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-primary/5 text-primary" onClick={() => { setEditingOrgMember(member); setIsOrgMemberModalOpen(true); }}><Edit2 className="h-4 w-4" /></Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-red-50 text-destructive" onClick={() => {
                                  const updatedOrg = (formData.orgChart || []).filter(m => m.id !== member.id);
                                  setFormData({ ...formData, orgChart: updatedOrg });
                                  if (selectedClient) updateClient(selectedClient.id, { orgChart: updatedOrg });
                                }}><Trash2 className="h-4 w-4" /></Button>
                              </div>
                            </div>
                            <div className="space-y-3 border-t pt-4">
                              {member.trainingExpiryDate && (
                                <div className="flex items-center justify-between"><span className="text-[10px] font-black uppercase text-slate-400">Scadenza Formazione:</span><Badge variant="outline" className="text-[10px] font-black border-slate-200">{formatDisplayDate(member.trainingExpiryDate)}</Badge></div>
                              )}
                              {member.trainingDocUrl && (
                                <Button variant="outline" className="w-full h-9 rounded-xl text-[10px] font-black uppercase gap-2 border-primary/10 text-primary bg-primary/5 hover:bg-primary/10" onClick={() => handleFileView(member.trainingDocUrl!)}><FileText className="h-4 w-4" /> Visualizza Attestato PDF</Button>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                </TabsContent>
              </div>
            </Tabs>
          </DialogContent>
        </Dialog>

        {/* Modal Preview Contratto */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div>
                  <div><DialogTitle className="text-2xl font-black tracking-tight">Protocollo {viewingContract?.id}</DialogTitle><DialogDescription className="font-black text-[10px] uppercase text-slate-500 mt-1">{selectedClient?.name}</DialogDescription></div>
                </div>
                <Button variant="outline" size="sm" className="gap-2 font-black text-[10px] uppercase rounded-xl h-10 px-5 shadow-sm bg-white" onClick={() => downloadPdf('contract-export-hidden-client', `Contratto_${viewingContractId}.pdf`)} disabled={isExporting}>{isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} PDF</Button>
              </div>
            </DialogHeader>
            {viewingContract && (
              <Tabs defaultValue="anteprima" className="flex-1 flex flex-col overflow-hidden">
                <div className="px-8 bg-white border-b shadow-sm"><TabsList className="bg-transparent h-14 p-0 gap-10"><TabsTrigger value="anteprima" className="rounded-none h-full px-0 font-black text-xs uppercase data-[state=active]:border-b-2 border-primary shadow-none">Documento</TabsTrigger><TabsTrigger value="formazione" className="rounded-none h-full px-0 font-black text-xs uppercase data-[state=active]:border-b-2 border-primary shadow-none">Corsisti</TabsTrigger><TabsTrigger value="pagamenti" className="rounded-none h-full px-0 font-black text-xs uppercase data-[state=active]:border-b-2 border-primary shadow-none">Pagamenti</TabsTrigger><TabsTrigger value="note" className="rounded-none h-full px-0 font-black text-xs uppercase data-[state=active]:border-b-2 border-primary shadow-none">Note & Allegati</TabsTrigger><TabsTrigger value="chat" className="rounded-none h-full px-0 font-black text-xs uppercase data-[state=active]:border-b-2 border-primary shadow-none">Chat Interna</TabsTrigger></TabsList></div>
                <div className="flex-1 overflow-hidden bg-slate-100/50">
                  <TabsContent value="anteprima" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-4xl mx-auto py-10 bg-white shadow-xl p-12 min-h-[1100px] border border-slate-200 relative rounded-lg text-slate-800 flex flex-col">
                      <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
                      <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
                        <div className="space-y-2">{logo && <img src={logo.imageUrl} alt="Logo" width="140" className="mb-4 object-contain" />}<h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2><p className="text-[10px] leading-relaxed text-slate-500 font-bold max-w-[250px]">Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />P.IVA 01787260767 - Numero Verde 800980404</p></div>
                        <div className="text-right space-y-1"><h1 className="text-4xl font-black tracking-tighter uppercase text-slate-900">Contratto</h1><p className="text-sm font-black text-primary">RIF: {viewingContract.id}</p><p className="text-[10px] font-bold text-slate-400">Emesso il {formatDisplayDate(viewingContract.startDate)}</p></div>
                      </div>
                      <div className="grid grid-cols-2 gap-12 mb-12">
                        <div>
                          <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Committente</h3>
                          <p className="text-lg font-black text-slate-800 uppercase">{selectedClient?.name}</p>
                          <p className="text-xs font-medium text-slate-500">{selectedClient?.address}</p>
                          <p className="text-xs font-medium text-slate-500">{selectedClient?.city} ({selectedClient?.province})</p>
                        </div>
                        <div className="text-right">
                          <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Referente Chemichal</h3>
                          <p className="text-sm font-black text-slate-800">{users.find(u => u.id === viewingContract.createdBy)?.name}</p>
                        </div>
                      </div>
                      <div className="border rounded-xl overflow-hidden mb-8">
                        <Table><TableHeader className="bg-slate-50"><TableRow><TableHead className="text-[10px] font-black uppercase py-4 pl-6">Servizio</TableHead><TableHead className="text-[10px] font-black text-right uppercase">Costo Unit.</TableHead><TableHead className="text-[10px] font-black text-center uppercase">Qtà</TableHead><TableHead className="text-[10px] font-black text-right uppercase pr-6">Totale</TableHead></TableRow></TableHeader>
                          <TableBody>{viewingContract.items?.map((item, idx) => (<TableRow key={idx} className="border-b border-slate-100 last:border-0"><TableCell className="text-xs font-black py-5 pl-6 uppercase">{item.name}</TableCell><TableCell className="text-xs text-right font-medium text-slate-600">€{item.price.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell><TableCell className="text-xs text-center font-bold">{item.qty}</TableCell><TableCell className="text-xs text-right font-black pr-6">€{(item.price * item.qty).toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell></TableRow>))}</TableBody>
                        </Table>
                      </div>

                      {viewingContract.paymentMethod === 'bonifico' && (
                        <div className="mb-12 p-6 bg-blue-50/50 border-2 border-dashed border-blue-100 rounded-2xl">
                          <p className="text-[10px] font-black uppercase text-blue-600 mb-2 flex items-center gap-2">
                            <Banknote className="h-3 w-3" /> Coordinate per il pagamento (Bonifico Bancario)
                          </p>
                          <p className="text-xs font-bold text-slate-700">Intestatario: <span className="font-black">Chemichal S.p.A.</span></p>
                          <p className="text-sm font-mono font-black text-primary mt-1">IBAN: {IBAN_CHEMICHAL}</p>
                        </div>
                      )}

                      <div className="mt-auto space-y-3 bg-slate-50 p-8 rounded-2xl border-2 border-dashed">
                        <div className="flex justify-between items-center text-xs font-bold text-slate-500"><span className="uppercase tracking-widest">Imponibile Netto</span><span>€{(viewingContract.value / 1.22).toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>
                        <div className="flex justify-between items-center text-xs font-bold text-slate-500"><span className="uppercase tracking-widest">IVA 22%</span><span>€{(viewingContract.value - (viewingContract.value / 1.22)).toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>
                        <Separator className="my-4 bg-slate-200" />
                        <div className="flex justify-between items-center"><span className="text-lg font-black uppercase tracking-tighter text-slate-900">Importo Totale</span><span className="text-3xl font-black text-primary tracking-tighter">€{viewingContract.value.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>
                      </div>

                      <div className="mt-16 pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200">
                        <div className="flex-1">
                          <p className="text-[9px] font-black uppercase text-slate-400 mb-12">Firma del Committente</p>
                          {viewingContract.signature?.data && <img src={viewingContract.signature.data} alt="Firma" className="h-16 object-contain" />}
                          {viewingContract.signature?.method === 'email_otp' && (
                            <div className="text-[9px] font-black text-green-600 italic p-3 bg-green-50 rounded-xl border border-green-100">Validato tramite OTP Email</div>
                          )}
                        </div>
                        <div className="flex-1 text-right">
                          <p className="text-[9px] font-black uppercase text-slate-400 mb-12">L'Incaricato Chemichal S.p.A.</p>
                          <p className="text-sm font-black text-slate-800">{users.find(u => u.id === viewingContract.createdBy)?.name}</p>
                        </div>
                      </div>
                    </div>
                  </TabsContent>
                  <TabsContent value="formazione" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-5xl mx-auto space-y-8">
                      {viewingContract.items?.filter(it => (it.trainees?.length || 0) > 0).map((item, sIdx) => (
                        <div key={sIdx} className="space-y-4">
                          <h4 className="font-black text-primary uppercase text-sm border-b pb-2 tracking-widest">{item.name}</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {item.trainees?.map((t, tIdx) => (
                              <Card key={tIdx} className="p-5 bg-white border-none shadow-sm">
                                <p className="font-black text-sm uppercase text-slate-800">{t.name}</p>
                                <div className="text-[10px] text-muted-foreground font-bold mt-2 space-y-1">
                                  {t.jobRole && <p className="text-primary uppercase flex items-center gap-1.5"><ShieldCheck className="h-3 w-3" /> {t.jobRole}</p>}
                                  <p className="flex items-center gap-1.5 uppercase"><Calendar className="h-3 w-3" /> {formatDisplayDate(t.birthDate)} - {t.birthPlace}</p>
                                  {t.email && <p className="flex items-center gap-1.5"><Mail className="h-3 w-3" /> {t.email}</p>}
                                  {t.phone && <p className="flex items-center gap-1.5"><Phone className="h-3 w-3" /> {t.phone}</p>}
                                </div>
                              </Card>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </TabsContent>
                  <TabsContent value="pagamenti" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
                      <Card className="p-8 border-none shadow-sm bg-white"><p className="text-[10px] font-black uppercase text-slate-500 mb-2 tracking-widest">Totale Contratto</p><p className="text-3xl font-black text-slate-800">€{viewingContract.value.toLocaleString('it-IT')}</p></Card>
                      <Card className="p-8 border-none shadow-sm bg-white"><p className="text-[10px] font-black uppercase text-green-600 mb-2 tracking-widest">Incassato</p><p className="text-3xl font-black text-green-600">€{(viewingContract.payments?.reduce((a,b)=>a+b.amount,0) || 0).toLocaleString('it-IT')}</p></Card>
                    </div>
                  </TabsContent>
                  <TabsContent value="note" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-4xl mx-auto space-y-10">
                      <div className="space-y-4">
                        <h3 className="text-sm font-black uppercase text-primary tracking-widest flex items-center gap-2">
                          <Info className="h-4 w-4" /> Note Operative per l'Ufficio
                        </h3>
                        <Card className="p-8 border-none shadow-sm bg-white rounded-[2rem]">
                          <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">
                            {viewingContract.officeNotes || "Nessuna nota aggiuntiva inserita dal consulente."}
                          </p>
                        </Card>
                      </div>
                      <div className="space-y-4">
                        <h3 className="text-sm font-black uppercase text-primary tracking-widest flex items-center gap-2">
                          <Paperclip className="h-4 w-4" /> Fascicolo Digitale Allegati
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {viewingContract.attachments?.map((file, i) => (
                            <div key={i} className="flex items-center justify-between p-5 bg-white border border-slate-100 rounded-3xl shadow-sm group hover:ring-2 ring-primary/10 transition-all">
                              <div className="flex items-center gap-4">
                                <div className="p-3 bg-slate-50 rounded-xl"><FileText className="h-6 w-6 text-slate-400" /></div>
                                <div className="flex flex-col">
                                  <span className="text-sm font-black text-slate-700 truncate max-w-[180px]">{file.name}</span>
                                  <span className="text-[10px] text-muted-foreground uppercase font-black">{file.size}</span>
                                </div>
                              </div>
                              <div className="flex gap-1">
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/5" onClick={() => handleFileView(file.url!)} title="Visualizza">
                                  <Eye className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/5" onClick={() => handleFileDownload(file.url!, file.name)} title="Scarica">
                                  <FileDown className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          ))}
                          {(!viewingContract.attachments || viewingContract.attachments.length === 0) && (
                            <div className="col-span-2 py-12 text-center text-muted-foreground italic bg-slate-50/50 rounded-3xl border-2 border-dashed">
                              Nessun allegato presente in questa commessa.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </TabsContent>
                  <TabsContent value="chat" className="h-full m-0 p-8 flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto mb-6 space-y-6 max-w-4xl mx-auto w-full">
                      {(viewingContract.internalMessages || []).map((msg, i) => (
                        <div key={i} className={cn("flex flex-col max-w-[85%]", msg.authorId === currentUserProfile?.id ? "ml-auto items-end" : "mr-auto items-start")}>
                          <div className={cn("px-5 py-4 rounded-3xl shadow-sm text-sm font-medium", msg.authorId === currentUserProfile?.id ? "bg-primary text-white rounded-tr-none" : "bg-white text-slate-700 rounded-tl-none border")}>{msg.text}</div>
                          <p className="text-[9px] text-slate-400 font-black uppercase mt-2 px-2">{msg.date} • {users.find(u=>u.id===msg.authorId)?.name}</p>
                        </div>
                      ))}
                    </div>
                    <div className="max-w-4xl mx-auto w-full flex gap-3 items-center bg-white p-2 rounded-3xl border-2 shadow-lg">
                      <Input placeholder="Scrivi un messaggio operativo..." className="border-none h-12 px-4 shadow-none focus-visible:ring-0 font-medium" value={chatMessage} onChange={e => setChatMessage(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSendMessage()} />
                      <Button size="icon" className="rounded-2xl h-12 w-12 shadow-lg shadow-primary/20" onClick={handleSendMessage} disabled={!chatMessage.trim()}><Send className="h-5 w-5" /></Button>
                    </div>
                  </TabsContent>
                </div>
              </Tabs>
            )}

            {/* HIDDEN EXPORT CONTAINER FOR CLIENT CONTEXT */}
            <div className="fixed -left-[9999px] top-0 pointer-events-none opacity-0">
              {viewingContract && (
                <div id="contract-export-hidden-client" className="bg-white p-16 w-[800px] text-slate-800 flex flex-col min-h-[1100px]">
                  <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
                  <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
                    <div className="space-y-2">{logo && <img src={logo.imageUrl} alt="Logo" width="140" />}<h2 className="text-2xl font-black text-primary uppercase">Chemichal S.p.A.</h2><p className="text-[10px] font-bold">Vico III° Santa Sofia, snc 85032 Teana (PZ)</p></div>
                    <div className="text-right"><h1 className="text-4xl font-black uppercase">Contratto</h1><p className="text-sm font-black text-primary">RIF: {viewingContract.id}</p></div>
                  </div>
                  <div className="grid grid-cols-2 gap-12 mb-12">
                    <div><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1">Committente</h3><p className="text-lg font-black">{selectedClient?.name}</p></div>
                    <div className="text-right"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1">Referente</h3><p className="text-sm font-black">{users.find(u => u.id === viewingContract.createdBy)?.name}</p></div>
                  </div>
                  <Table className="border mb-12">
                    <TableHeader className="bg-slate-50"><TableRow><TableHead className="text-[10px] font-black py-4 pl-6">Servizio</TableHead><TableHead className="text-[10px] font-black text-right pr-6">Totale</TableHead></TableRow></TableHeader>
                    <TableBody>{viewingContract.items?.map((item, i) => (<TableRow key={i}><TableCell className="text-xs font-black py-5 pl-6">{item.name}</TableCell><TableCell className="text-xs text-right pr-6">€{(item.price * item.qty).toLocaleString('it-IT')}</TableCell></TableRow>))}</TableBody>
                  </Table>
                  {viewingContract.paymentMethod === 'bonifico' && (
                    <div className="mb-12 p-6 bg-blue-50 border-2 border-dashed rounded-2xl">
                      <p className="text-[10px] font-black uppercase text-blue-600 mb-2">Coordinate per il pagamento (Bonifico)</p>
                      <p className="text-sm font-mono font-black">IBAN: {IBAN_CHEMICHAL}</p>
                    </div>
                  )}
                  <div className="mt-auto space-y-3 bg-slate-50 p-8 rounded-2xl border-2 border-dashed">
                    <div className="flex justify-between items-center text-2xl font-black"><span>TOTALE CONTRATTO</span><span>€{viewingContract.value.toLocaleString('it-IT')}</span></div>
                  </div>
                  <div className="mt-16 pt-12 flex justify-between gap-12 border-t-2 border-dashed">
                    <div className="flex-1"><p className="text-[9px] font-black uppercase text-slate-400 mb-12">Firma del Committente</p>{viewingContract.signature?.data && <img src={viewingContract.signature.data} className="h-16" />}</div>
                  </div>
                </div>
              )}
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="outline" className="font-black text-xs uppercase tracking-widest rounded-2xl h-12 px-12" onClick={() => setViewingContractId(null)}>Chiudi Dettaglio</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Anteprima Verbale */}
        <Dialog open={!!viewingReportId} onOpenChange={(open) => !open && setViewingReportId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><ClipboardCheck className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">{viewingReport?.id}</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-wide">Verbale Ispezione Tecnica</DialogDescription>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" className="gap-2 font-black text-[10px] uppercase rounded-xl h-10 px-5 shadow-sm bg-white" onClick={() => viewingReport && downloadPdf('inspection-report-pdf-client', `Verbale_${viewingReport.id}.pdf`)} disabled={isExportingReport}>{isExportingReport ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} PDF</Button>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-slate-100/50">
              <div id="inspection-report-pdf-client" className="max-w-4xl mx-auto py-10 bg-white shadow-xl p-16 min-h-[1100px] border border-slate-200 relative rounded-lg text-slate-800">
                <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
                <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
                  <div className="space-y-2">
                    {logo && <img src={logo.imageUrl} alt="Logo" width="140" className="mb-4 object-contain" />}
                    <h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2>
                    <p className="text-[10px] leading-relaxed text-slate-500 font-bold max-w-[250px]">Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />P.IVA 01787260767 - Numero Verde 800980404</p>
                  </div>
                  <div className="text-right space-y-1">
                    <h1 className="text-4xl font-black tracking-tighter uppercase text-slate-900">Verbale Ispezione</h1>
                    <p className="text-sm font-black text-primary">ID: {viewingReport?.id}</p>
                    <p className="text-[10px] font-bold text-slate-400">Data Sopralluogo: {formatDisplayDate(viewingReport?.date)}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-12 mb-12">
                  <div className="space-y-3">
                    <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Azienda Ispezionata</h3>
                    <p className="text-lg font-black text-slate-800">{selectedClient?.name}</p>
                    <p className="text-xs text-slate-500 font-medium">{selectedClient?.address}, {selectedClient?.city}</p>
                  </div>
                  <div className="space-y-3 text-right">
                    <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Incaricato Tecnico</h3>
                    <p className="text-sm font-black text-slate-800">{users.find(u=>u.id===viewingReport?.inspectorId)?.name}</p>
                  </div>
                </div>

                <div className="space-y-8 mb-12">
                  <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Esiti della Verifica</h3>
                  <div className="grid gap-3">
                    {viewingReport?.inspectionData?.checklist.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                        <span className="text-xs font-bold text-slate-700">{item.label}</span>
                        <Badge variant={item.status === 'conforme' ? 'default' : 'destructive'} className="uppercase text-[8px] font-black">{item.status.replace('_', ' ')}</Badge>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4 mb-12">
                  <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Relazione Tecnica e Prescrizioni</h3>
                  <div className="text-sm font-medium leading-relaxed text-slate-600 whitespace-pre-wrap p-6 bg-slate-50 rounded-2xl border border-slate-100 italic">
                    {viewingReport?.content}
                  </div>
                </div>

                <div className="mt-16 pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200">
                  <div className="flex-1">
                    <p className="text-[9px] font-black uppercase text-slate-400 mb-12">Il Committente (Firma per presa visione)</p>
                    {viewingReport?.signature?.data && <img src={viewingReport.signature.data} alt="Firma" className="h-16 object-contain" />}
                  </div>
                  <div className="flex-1 text-right">
                    <p className="text-[9px] font-black uppercase text-slate-400 mb-12">L'Incaricato Chemichal S.p.A.</p>
                    <p className="text-sm font-black text-slate-800">{users.find(u=>u.id===viewingReport?.inspectorId)?.name}</p>
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="outline" className="font-black text-xs uppercase tracking-widest rounded-2xl h-12 px-10" onClick={() => setViewingReportId(null)}>Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Importa da Formazione */}
        <Dialog open={isImportFromTrainingOpen} onOpenChange={setIsImportFromTrainingOpen}>
          <DialogContent className="sm:max-w-[600px] h-[70vh] flex flex-col p-0 overflow-hidden rounded-[2rem] border-none shadow-2xl">
            <DialogHeader className="p-6 border-b bg-slate-50/50"><DialogTitle className="flex items-center gap-3 font-black text-xl"><GraduationCap className="h-7 w-7 text-primary" /> Selezione Anagrafiche da Formazione</DialogTitle></DialogHeader>
            <div className="flex-1 overflow-hidden">
              <ScrollArea className="h-full p-6">
                <div className="space-y-6">
                  {jobs.filter(j => j.clientId === selectedClient?.id && j.status === 'scheduled').map(job => (
                    <div key={job.id} className="space-y-3 bg-white p-4 rounded-2xl border shadow-sm">
                      <div className="flex items-center justify-between border-b border-dashed pb-2"><Badge variant="outline" className="text-[9px] font-black border-primary/20 text-primary">{job.id}</Badge><span className="text-[10px] font-black uppercase text-slate-400">Termine: {formatDisplayDate(job.endDate)}</span></div>
                      {job.items?.flatMap(it => it.trainees || []).map((trainee, idx) => (
                        <div key={idx} className="p-4 bg-slate-50/50 border rounded-xl flex items-center justify-between hover:bg-primary/5 hover:border-primary/20 transition-all cursor-pointer group" onClick={() => handleImportFromTraining(trainee, job.endDate)}>
                          <div><p className="font-black text-sm uppercase text-slate-800">{trainee.name}</p><p className="text-[10px] text-muted-foreground uppercase font-black tracking-widest">{trainee.jobRole || 'Dipendente'}</p></div>
                          <Button size="sm" variant="ghost" className="text-primary font-black uppercase text-[10px] opacity-0 group-hover:opacity-100 transition-opacity"><Plus className="h-4 w-4 mr-1" /> Importa</Button>
                        </div>
                      ))}
                    </div>
                  ))}
                  {jobs.filter(j => j.clientId === selectedClient?.id && j.status === 'scheduled').length === 0 && (
                    <div className="text-center py-20 text-muted-foreground italic"><p>Nessun corsista trovato in formazione.</p></div>
                  )}
                </div>
              </ScrollArea>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal Gestione Membro Organigramma */}
        <Dialog open={isOrgMemberModalOpen} onOpenChange={setIsOrgMemberModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-3xl border-none shadow-2xl">
            <DialogHeader className="p-6 border-b bg-slate-50/50"><DialogTitle className="font-black text-xl">{editingOrgMember ? 'Modifica Collaboratore' : 'Nuovo Membro Organigramma'}</DialogTitle></DialogHeader>
            <div className="grid gap-6 py-8 px-6">
              <div className="space-y-2"><Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Nominativo Completo</Label><Input className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" value={editingOrgMember?.name || ""} onChange={e => setEditingOrgMember(prev => ({ ...prev!, name: e.target.value }))} /></div>
              <div className="space-y-2"><Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Ruolo / Incarico</Label><Input className="h-12 rounded-xl bg-slate-50 border-none shadow-inner" value={editingOrgMember?.role || ""} onChange={e => setEditingOrgMember(prev => ({ ...prev!, role: e.target.value }))} /></div>
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Documento Formazione (PDF)</Label>
                <div className="flex items-center gap-3">
                  <Button variant="outline" className="flex-1 h-12 gap-2 font-black text-[10px] uppercase border-dashed border-2 rounded-xl" onClick={() => attestationInputRef.current?.click()}><Upload className="h-4 w-4" /> Carica Attestato</Button>
                  <input type="file" className="hidden" ref={attestationInputRef} accept=".pdf" onChange={handleUploadAttestation} />
                </div>
                {editingOrgMember?.trainingDocName && <p className="text-[10px] font-black text-green-600 uppercase flex items-center gap-1.5 mt-2 bg-green-50 p-2 rounded-lg border border-green-100"><Check className="h-3 w-3" /> {editingOrgMember.trainingDocName}</p>}
              </div>
            </div>
            <DialogFooter className="p-6 border-t bg-slate-50/50">
              <Button className="w-full font-black h-12 rounded-xl shadow-lg" onClick={() => {
                if (editingOrgMember) {
                  const updatedOrg = (formData.orgChart || []).map(m => m.id === editingOrgMember.id ? editingOrgMember : m);
                  setFormData({ ...formData, orgChart: updatedOrg });
                  if (selectedClient) updateClient(selectedClient.id, { orgChart: updatedOrg });
                } else {
                  const newMember = { ...editingOrgMember!, id: `MEM-${Date.now()}` };
                  const updatedOrg = [...(formData.orgChart || []), newMember];
                  setFormData({ ...formData, orgChart: updatedOrg });
                  if (selectedClient) updateClient(selectedClient.id, { orgChart: updatedOrg });
                }
                setIsOrgMemberModalOpen(false);
              }}>Salva Collaboratore</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
