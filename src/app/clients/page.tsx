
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

  const handleFileView = (url: string) => {
    if (!url) return;
    try {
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
    } catch (e) {
      window.open(url, '_blank');
    }
  };

  const handleFileDownload = (url: string, filename: string) => {
    if (!url) return;
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    link.setAttribute('target', '_blank');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: "Download Avviato" });
  };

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
            </div>
          </ScrollArea>
        </div>
      </div>
    );
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* ... Resto della pagina Anagrafica Clienti ... */}
        {/* Assicurarsi che le funzioni di salvataggio e gestione documenti siano coerenti */}
      </div>
    </DashboardLayout>
  );
}
