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
  Link2,
  Printer,
  Download,
  History,
  Layers,
  Smartphone,
  PenTool,
  CheckCircle,
  CheckCircle2,
  ShieldCheck,
  FileDown,
  MessageSquare,
  Paperclip,
  Users,
  Check,
  MapPin,
  Copy,
  AlertTriangle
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
import { Client, ClientDocument, InspectionReport, ContractLineItem, Contract } from "@/lib/types";
import ClientForm from "@/components/clients/ClientForm";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { format, parseISO, isWithinInterval, startOfDay, endOfDay } from "date-fns";
import { cn } from "@/lib/utils";
import { uploadFileToStorage, deleteFileFromStorage } from "@/lib/storage-utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { downloadPdf } from "@/lib/pdf-export";

const HACCP_CATEGORIES = ["Documenti", "Formazione", "Tamponi/Prelievi"];
const SAFETY_CATEGORIES = ["Documenti", "Formazione", "Altro"];
const IBAN_CHEMICHAL = "IT26T0542441990000000155732";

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
  const { reports, deleteReports } = useInspections();
  const { services: catalogServices } = useServices();
  const { user: authUser } = useUser();
  const storage = useStorage();
  const { toast } = useToast();
  
  const haccpDocInputRef = useRef<HTMLInputElement>(null);
  const safetyDocInputRef = useRef<HTMLInputElement>(null);
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<"active" | "archived">("active");
  const [isUploading, setIsUploading] = useState(false);

  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [viewingReport, setViewingReport] = useState<InspectionReport | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const [newHaccpCategory, setNewHaccpCategory] = useState(HACCP_CATEGORIES[0]);
  const [newSafetyCategory, setNewSafetyCategory] = useState(SAFETY_CATEGORIES[0]);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [searchQuery, setSearchQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [cityFilter, setCityFilter] = useState("");
  const [userFilter, setUserFilter] = useState("all");
  const [regionFilter, setRegionFilter] = useState("all");
  const [provinceFilter, setProvinceFilter] = useState("all");
  const [serviceFilter, setServiceFilter] = useState("all");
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

  const myIdentityAliases = useMemo(() => {
    if (!authUser || !users.length) return [];
    const email = authUser.email?.toLowerCase();
    return users
      .filter(u => u.email.toLowerCase() === email || u.id === authUser.uid)
      .map(u => u.id);
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => {
    if (!currentUserProfile) return false;
    return currentUserProfile.role === 'superadmin' || currentUserProfile.role === 'ufficio' || currentUserProfile.email === 'vinsystem@chemichal.net';
  }, [currentUserProfile]);

  const isSuperadmin = useMemo(() => {
    return currentUserProfile?.role === 'superadmin';
  }, [currentUserProfile]);

  const baseAccessibleClients = useMemo(() => {
    if (!currentUserProfile || isClientsLoading || isUsersLoading) return [];
    
    if (isAdminOrOffice) {
      return clients;
    }

    const role = currentUserProfile.role;
    const myIds = myIdentityAliases;
    const managedIds = currentUserProfile.managedConsultantIds || [];
    const teamEmails = users.filter(u => managedIds.includes(u.id)).map(u => u.email.toLowerCase());
    const teamAliases = users.filter(u => teamEmails.includes(u.email.toLowerCase()) || managedIds.includes(u.id)).map(u => u.id);
    const fullTeamIds = Array.from(new Set([...myIds, ...teamAliases]));

    if (role === 'capo area') {
      return clients.filter(c => (c.assignedUserIds || []).some(id => fullTeamIds.includes(id)));
    } else {
      return clients.filter(c => (c.assignedUserIds || []).some(id => myIds.includes(id)));
    }
  }, [clients, currentUserProfile, isAdminOrOffice, myIdentityAliases, users, isClientsLoading, isUsersLoading]);

  // Contatori per l'header
  const clientStats = useMemo(() => {
    return {
      active: baseAccessibleClients.filter(c => !c.isArchived).length,
      archived: baseAccessibleClients.filter(c => c.isArchived).length
    };
  }, [baseAccessibleClients]);

  const filteredClientsList = useMemo(() => {
    const listByTab = activeTab === 'active' 
      ? baseAccessibleClients.filter(c => !c.isArchived)
      : baseAccessibleClients.filter(c => c.isArchived);

    const term = searchQuery.toLowerCase().trim();

    return listByTab.filter(c => {
      const matchesSearch = !term || c.name.toLowerCase().includes(term) || (c.vatNumber || "").includes(term);
      const matchesGroup = !groupFilter || (c.groupName || "").toLowerCase().includes(groupFilter.toLowerCase());
      const matchesCity = !cityFilter || (c.city || "").toLowerCase().includes(cityFilter.toLowerCase());
      const clientRegion = PROVINCE_TO_REGION[c.province?.toUpperCase()] || "";
      const matchesRegion = regionFilter === "all" || clientRegion === regionFilter;
      
      const matchesUser = userFilter === "all" 
        ? true 
        : userFilter === "unassigned"
          ? (c.assignedUserIds || []).filter(uid => {
              const u = users.find(x => x.id === uid);
              return u && (u.role === 'consulente' || u.role === 'capo area');
            }).length === 0
          : (c.assignedUserIds || []).includes(userFilter);

      const matchesProvince = provinceFilter === "all" || c.province?.toUpperCase() === provinceFilter;
      
      let matchesService = true;
      if (serviceFilter !== "all") {
        const clientJobs = jobs.filter(j => j.clientId === c.id);
        const clientCategories = clientJobs.flatMap(j => (j.items || []).map(item => catalogServices.find(s => s.id === item.serviceId)?.category)).filter(Boolean);
        matchesService = clientCategories.includes(serviceFilter);
      }

      let matchesDate = true;
      if (dateFrom || dateTo) {
        const clientDate = c.createdAt ? parseISO(c.createdAt) : null;
        if (clientDate) {
          const start = dateFrom ? startOfDay(parseISO(dateFrom)) : new Date(0);
          const end = dateTo ? endOfDay(parseISO(dateTo)) : new Date(8640000000000000);
          matchesDate = isWithinInterval(clientDate, { start, end });
        } else {
          matchesDate = false;
        }
      }
      
      return matchesSearch && matchesGroup && matchesCity && matchesRegion && matchesUser && matchesProvince && matchesService && matchesDate;
    }).sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }, [baseAccessibleClients, activeTab, searchQuery, groupFilter, cityFilter, regionFilter, userFilter, provinceFilter, serviceFilter, dateFrom, dateTo, jobs, catalogServices, users]);

  const paginatedClients = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredClientsList.slice(startIndex, startIndex + pageSize);
  }, [filteredClientsList, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredClientsList.length / pageSize);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, groupFilter, cityFilter, userFilter, regionFilter, provinceFilter, serviceFilter, activeTab, pageSize]);

  const uniqueProvinces = useMemo(() => {
    let filtered = baseAccessibleClients;
    if (regionFilter !== "all") {
      filtered = filtered.filter(c => PROVINCE_TO_REGION[c.province?.toUpperCase()] === regionFilter);
    }
    return Array.from(new Set(filtered.map(c => c.province?.toUpperCase()).filter(Boolean))).sort();
  }, [baseAccessibleClients, regionFilter]);

  const availableCategories = useMemo(() => {
    return Array.from(new Set(catalogServices.map(s => s.category).filter(Boolean))).sort();
  }, [catalogServices]);

  const handleSaveClient = () => {
    if (!formData.name || !formData.vatNumber || !formData.email) {
      toast({ title: "Attenzione", description: "Compila i campi obbligatori (Nome, P.IVA, Email).", variant: "destructive" });
      return;
    }

    // Logica di auto-assegnazione: se è un nuovo inserimento da parte di un consulente/capo area, lo aggiungiamo agli assegnati
    let finalAssignedIds = [...(formData.assignedUserIds || [])];
    if (!selectedClient && currentUserProfile && (currentUserProfile.role === 'consulente' || currentUserProfile.role === 'capo area')) {
      if (!finalAssignedIds.includes(currentUserProfile.id)) {
        finalAssignedIds.push(currentUserProfile.id);
      }
    }

    const clientData: Client = {
      ...formData,
      assignedUserIds: finalAssignedIds,
      id: selectedClient?.id || `CLI-${Date.now()}`,
      orgChart: formData.orgChart || [],
      documents: formData.documents || [],
      isArchived: selectedClient?.isArchived || false,
      createdAt: formData.createdAt || selectedClient?.createdAt || new Date().toISOString()
    } as Client;

    const cleanData = JSON.parse(JSON.stringify(clientData));

    if (selectedClient) {
      updateClient(selectedClient.id, cleanData);
      toast({ title: "Anagrafica Aggiornata", description: `I dati di ${formData.name} sono stati salvati.` });
      setIsManageModalOpen(false);
    } else {
      addClient(cleanData);
      toast({ title: "Cliente Registrato", description: "Nuova anagrafica inserita correttamente." });
      setIsAddModalOpen(false);
    }
    setSelectedClient(null);
  };

  const handleDuplicateClient = (client: Client) => {
    const newId = `CLI-${Date.now()}`;
    const duplicatedClient: Client = {
      ...client,
      id: newId,
      name: `${client.name} (COPIA)`,
      createdAt: new Date().toISOString(),
      contractIds: [], 
      documents: [], 
      isArchived: false,
    };

    addClient(JSON.parse(JSON.stringify(duplicatedClient)));
    toast({ 
      title: "Cliente Duplicato", 
      description: `Creata una copia anagrafica di ${client.name}.` 
    });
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
        uploadedAt: format(new Date(), 'dd-MM-yyyy HH:mm'),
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

  const calculateTotalLordoForJob = (job: Contract) => {
    const items = job.items || [];
    const adjType = job.adjustmentType || 'none';
    const adjPerc = job.adjustmentPercentage || 0;
    const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);

    let totalVat = 0;
    items.forEach((item: any) => {
      const billableCount = (item.trainees && item.trainees.length > 0) 
        ? item.trainees.filter((t: any) => !t.isFree).length 
        : item.qty;
      const itemAdjustedTaxable = (item.price * billableCount) * adjFactor;
      totalVat += itemAdjustedTaxable * ((item.taxRate ?? 22) / 100);
    });

    return (job.value || 0) + totalVat;
  };

  const getPaymentBadge = (status?: string) => {
    switch (status) {
      case 'saldato': return <Badge className="bg-green-600 text-[8px] h-4 uppercase font-black">Saldato</Badge>;
      case 'parziale': return <Badge className="bg-blue-500 text-[8px] h-4 uppercase font-black">Parziale</Badge>;
      case 'pagamento_rateale': return <Badge className="bg-purple-600 text-[8px] h-4 uppercase font-black">Rateale</Badge>;
      case 'da_incassare': return <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50 text-[8px] h-4 uppercase font-black">Da Incassare</Badge>;
      case 'insoluto': return <Badge variant="destructive" className="text-[8px] h-4 uppercase font-black">Insoluto</Badge>;
      default: return <Badge variant="secondary" className="text-[8px] h-4 uppercase font-black">Non Saldato</Badge>;
    }
  };

  const handlePrintContract = () => {
    const content = document.getElementById('contract-graphical-view');
    if (!content) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map(style => style.outerHTML)
      .join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Stampa Contratto - ${viewingContractId}</title>
          ${styles}
          <style>
            body { background: white !important; padding: 0 !important; margin: 0 !important; font-family: serif; }
            #contract-graphical-view { 
              box-shadow: none !important; 
              border: none !important; 
              margin: 0 auto !important; 
              width: 210mm !important; 
              padding: 10mm !important; 
              box-sizing: border-box !important; 
              min-height: 297mm !important;
            }
            @page { size: A4; margin: 0; }
            @media print {
              .no-print { display: none !important; }
              body { -webkit-print-color-adjust: exact; }
              tr { page-break-inside: avoid; }
              .card-no-break { page-break-inside: avoid; }
            }
          </style>
        </head>
        <body>
          ${content.outerHTML}
          <script>
            window.onload = () => {
              setTimeout(() => {
                window.print();
                window.close();
              }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handlePrintReport = () => {
    const content = document.getElementById('inspection-report-pdf');
    if (!content) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map(style => style.outerHTML)
      .join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Stampa Verbale - ${viewingReport?.id}</title>
          ${styles}
          <style>
            body { background: white !important; padding: 0 !important; margin: 0 !important; font-family: serif; }
            #inspection-report-pdf { 
              box-shadow: none !important; 
              border: none !important; 
              margin: 0 auto !important; 
              width: 210mm !important; 
              padding: 10mm !important; 
              box-sizing: border-box !important; 
              min-height: 297mm !important;
            }
            @page { size: A4; margin: 0; }
            @media print {
              .no-print { display: none !important; }
              body { -webkit-print-color-adjust: exact; }
              tr { page-break-inside: avoid; }
              .card-no-break { page-break-inside: avoid; }
            }
          </style>
        </head>
        <body>
          ${content.outerHTML}
          <script>
            window.onload = () => {
              setTimeout(() => {
                window.print();
                window.close();
              }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const selectedViewContract = useMemo(() => jobs.find(j => j.id === viewingContractId), [jobs, viewingContractId]);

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
                    <div className={cn("h-1.5 w-1.5 rounded-full", isHaccp ? "bg-primary" : "bg-orange-50")} />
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
            {clientJobs.map(job => {
              const totalLordo = calculateTotalLordoForJob(job);
              return (
                <Card key={job.id} className="p-5 border-none shadow-sm bg-white hover:ring-2 ring-primary/10 transition-all group">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <span className="font-black text-sm text-primary uppercase">{job.id}</span>
                        <Badge variant="outline" className="text-[8px] font-black uppercase">{job.status}</Badge>
                      </div>
                      <p className="text-xs font-bold text-slate-700">{job.title || "Contratto Servizi"}</p>
                      <p className="text-[10px] text-muted-foreground flex items-center gap-1.5 font-medium">
                        <Calendar className="h-3 w-3" /> Stipula: {format(parseISO(job.startDate), 'dd-MM-yyyy')}
                      </p>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <p className="text-[10px] font-black text-muted-foreground uppercase mb-1">Valore Totale</p>
                        <p className="text-lg font-black text-slate-800">€{totalLordo.toLocaleString('it-IT')}</p>
                        <div className="mt-1">
                          {getPaymentBadge(job.paymentStatus)}
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="h-10 w-10 text-primary opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setViewingContractId(job.id)} title="Dettaglio Pratica">
                        <Eye className="h-5 w-5" />
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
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
              <Card key={report.id} className="p-5 border-none shadow-sm bg-white hover:ring-2 ring-green-100 transition-all group">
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
                  <Button variant="ghost" size="icon" className="h-10 w-10 text-green-600 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setViewingReport(report)} title="Vedi Verbale">
                    <Eye className="h-5 w-5" />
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

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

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

        {/* Client Stats Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="bg-white border-none shadow-sm overflow-hidden group">
            <div className="p-6 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase text-blue-600 tracking-widest">Clienti Attivi</p>
                <p className="text-3xl font-black text-slate-800">{clientStats.active}</p>
              </div>
              <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl shadow-sm"><Building2 className="h-8 w-8" /></div>
            </div>
          </Card>
          <Card className="bg-white border-none shadow-sm overflow-hidden group">
            <div className="p-6 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Archivio Storico</p>
                <p className="text-3xl font-black text-slate-800">{clientStats.archived}</p>
              </div>
              <div className="p-4 bg-slate-50 text-slate-500 rounded-2xl shadow-sm"><Archive className="h-8 w-8" /></div>
            </div>
          </Card>
        </div>

        {isClientsLoading || isUsersLoading ? (
          <div className="flex items-center justify-center h-64 bg-white rounded-3xl shadow-sm">
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-xs font-black uppercase text-slate-400 tracking-widest">Sincronizzazione dati in corso...</p>
            </div>
          </div>
        ) : (
          <>
            <Card className="shadow-sm border-none bg-white p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-end">
                {/* RIGA 1: Identità */}
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Cerca Cliente</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="Ragione sociale o P.IVA..." className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl text-xs font-bold" value={searchQuery} onChange={e=>setSearchQuery(e.target.value)} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Gruppo / Holding</Label>
                  <div className="relative">
                    <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="Filtra gruppo..." className="pl-9 h-10 border-none bg-slate-100/50 shadow-inner rounded-xl text-xs" value={groupFilter} onChange={e=>setGroupFilter(e.target.value)} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Città</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="Filtra città..." className="pl-9 h-10 border-none bg-slate-100/50 shadow-inner rounded-xl text-xs" value={cityFilter} onChange={e=>setCityFilter(e.target.value)} />
                  </div>
                </div>
                
                {/* RIGA 2: Geografia e Assegnazione */}
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Regione</Label>
                  <Select value={regionFilter} onValueChange={(v) => { setRegionFilter(v); setProvinceFilter("all"); setCityFilter("all"); }}>
                    <SelectTrigger className="h-10 rounded-xl bg-slate-100/50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutte" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tutte le regioni</SelectItem>
                      {REGIONS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Provincia</Label>
                  <Select value={provinceFilter} onValueChange={setProvinceFilter} disabled={regionFilter === "all"}>
                    <SelectTrigger className="h-10 rounded-xl bg-slate-100/50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutte" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tutte le province</SelectItem>
                      {uniqueProvinces.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                {isAdminOrOffice ? (
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Consulente</Label>
                    <Select value={userFilter} onValueChange={setUserFilter}>
                      <SelectTrigger className="h-10 rounded-xl bg-slate-100/50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutti" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tutti i consulenti</SelectItem>
                        <SelectItem value="unassigned" className="text-destructive font-bold italic">Non assegnato</SelectItem>
                        {users.filter(u => u.role === 'consulente' || u.role === 'capo area').map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                ) : <div className="hidden lg:block"></div>}

                {/* RIGA 3: Operatività e Date */}
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Categoria Servizio</Label>
                  <Select value={serviceFilter} onValueChange={setServiceFilter}>
                    <SelectTrigger className="h-10 rounded-xl bg-slate-100/50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutte" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tutte le categorie</SelectItem>
                      {availableCategories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Inserimento Dal</Label>
                  <Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="h-10 rounded-xl bg-slate-100/50 border-none shadow-inner text-xs" />
                </div>

                <div className="flex items-end gap-2">
                  <div className="flex-1 space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Al</Label>
                    <Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-10 rounded-xl bg-slate-100/50 border-none shadow-inner text-xs" />
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => { setSearchQuery(""); setGroupFilter(""); setCityFilter(""); setUserFilter("all"); setRegionFilter("all"); setProvinceFilter("all"); setServiceFilter("all"); setDateFrom(""); setDateTo(""); }} className="text-[10px] font-black uppercase gap-2 h-10 px-4">
                    <X className="h-3 w-3" /> Reset
                  </Button>
                </div>
              </div>
            </Card>

            <Tabs value={activeTab} onValueChange={(v: any) => setActiveTab(v)} className="space-y-6">
              <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
                <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
                  <Building2 className="h-4 w-4" /> Clienti Attivi ({clientStats.active})
                </TabsTrigger>
                <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
                  <Archive className="h-4 w-4" /> Archivio Storico ({clientStats.archived})
                </TabsTrigger>
              </TabsList>

              <Card className="shadow-sm border-none bg-white overflow-hidden">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50/50 h-12">
                        <TableHead className="font-bold uppercase text-[10px] pl-6">Data Ins.</TableHead>
                        <TableHead className="font-bold uppercase text-[10px]">Ragione Sociale / Sede</TableHead>
                        <TableHead className="font-bold uppercase text-[10px]">Regione</TableHead>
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
                          <TableRow key={client.id} className="hover:bg-slate-50/50 transition-colors h-16 group">
                            <TableCell className="pl-6">
                              <span className="text-xs font-bold text-slate-600">
                                {client.createdAt ? format(parseISO(client.createdAt), 'dd-MM-yyyy') : '—'}
                              </span>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col py-2">
                                <span className="font-black text-sm text-slate-800 uppercase tracking-tight">{client.name}</span>
                                <span className="text-[10px] text-muted-foreground font-bold uppercase">{client.groupName || "Cliente Standard"}</span>
                                <div className="flex items-center gap-1.5 mt-1">
                                  <MapPin className="h-3 w-3 text-slate-400" />
                                  <span className="text-[10px] font-bold text-slate-500 uppercase">{client.address}, {client.city} ({client.province})</span>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col">
                                <span className="text-[10px] text-muted-foreground uppercase font-black">{PROVINCE_TO_REGION[client.province?.toUpperCase()] || client.province}</span>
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
                                              "text-[9px] font-black uppercase px-2 py-0.5 border-none shadow-sm",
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

                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" title="Duplica Anagrafica"><Copy className="h-4 w-4" /></Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                    <AlertDialogHeader>
                                      <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl w-fit mb-4"><Copy className="h-8 w-8" /></div>
                                      <AlertDialogTitle className="text-2xl font-black">Duplica Cliente</AlertDialogTitle>
                                      <AlertDialogDescription asChild>
                                        <div className="text-sm font-medium text-slate-600">
                                          Stai per creare una copia dell'anagrafica di <strong>{client.name}</strong>. Verranno copiati tutti i dati fiscali e di sede, ma non i documenti allegati o i contratti attivi. Confermi?
                                        </div>
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2">
                                      <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                      <AlertDialogAction onClick={() => handleDuplicateClient(client)} className="bg-blue-600 hover:bg-blue-700 rounded-xl font-black px-8">Duplica Ora</AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                                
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
                                            <AlertDialogDescription asChild>
                                              <div className="text-sm font-medium text-slate-600">
                                                Spostando <strong>{client.name}</strong> nell'archivio storico, il cliente non apparirà più nelle liste attive. Potrai ripristinarlo in qualsiasi momento.
                                              </div>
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
                                              <AlertDialogDescription asChild>
                                                <div className="space-y-4">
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
                                                </div>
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
                          <TableCell colSpan={6} className="h-64 text-center">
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
          </>
        )}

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
                  <Button onClick={handleSaveClient} className="gap-2 rounded-xl h-10 font-black shadow-md"><Check className="h-4 w-4" /> Salva Modifiche</Button>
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
                      <div className="max-w-5xl auto">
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

        {/* Modal Visualizzazione Contratto */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">{selectedViewContract?.id}</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">Dettaglio Pratica Contrattuale</DialogDescription>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={handlePrintContract}>
                    <Printer className="h-4 w-4" /> Stampa Contratto
                  </Button>
                  <Badge className={cn("px-4 py-1.5 rounded-full font-black uppercase text-[10px] flex items-center", selectedViewContract?.status === 'active' ? "bg-green-600" : "bg-slate-400")}>{selectedViewContract?.status}</Badge>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col">
              <Tabs defaultValue="info" className="flex-1 flex flex-col min-h-0">
                <div className="px-8 border-b bg-white">
                  <TabsList className="bg-transparent border-none p-0 h-14">
                    <TabsTrigger value="info" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Informazioni Operative</TabsTrigger>
                    <TabsTrigger value="preview" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Anteprima Documento</TabsTrigger>
                  </TabsList>
                </div>
                
                <TabsContent value="info" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col min-h-0">
                  <ScrollArea className="flex-1">
                    <div className="p-10 max-w-4xl mx-auto space-y-10 pb-20">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><Building2 className="h-3 w-3" /> Anagrafica Cliente</h4>
                          <div>
                            <p className="font-black text-lg text-slate-800 uppercase">{selectedClient?.name}</p>
                            <p className="text-[10px] font-bold text-slate-500 uppercase">{selectedClient?.address}, {selectedClient?.city}</p>
                          </div>
                        </Card>
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><History className="h-3 w-3" /> Timeline Pratica</h4>
                          <div className="grid grid-cols-1 gap-4">
                            <div><p className="text-[9px] font-black text-slate-400 uppercase">Data di Stipula</p><p className="font-bold text-xs">{selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd-MM-yyyy') : 'N/D'}</p></div>
                            <div><p className="text-[9px] font-black text-slate-400 uppercase">Creato Da</p><p className="font-bold text-xs uppercase text-primary">{users.find(u=>u.id===selectedViewContract?.createdBy)?.name}</p></div>
                          </div>
                        </Card>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><MessageSquare className="h-3 w-3" /> Note Comunicazioni Ufficio</h4>
                          <div className="p-4 bg-slate-50 rounded-2xl border border-dashed text-xs font-medium text-slate-600 italic whitespace-pre-wrap">
                            {selectedViewContract?.officeNotes || "Nessuna nota aggiuntiva acquisita."}
                          </div>
                        </Card>
                        <Card className="p-6 rounded-3xl border-none shadow-sm bg-white space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b pb-2 flex items-center gap-2"><Paperclip className="h-3 w-3" /> Documenti Allegati</h4>
                          <div className="space-y-2">
                            {selectedViewContract?.attachments && selectedViewContract.attachments.length > 0 ? (
                              selectedViewContract.attachments.map((file, i) => (
                                <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer group" onClick={() => file.url && window.open(file.url, '_blank')}>
                                  <div className="flex items-center gap-3">
                                    <div className="p-2 bg-white rounded-lg border text-primary">
                                      <FileText className="h-4 w-4" />
                                    </div>
                                    <div className="flex flex-col">
                                      <span className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span>
                                      <span className="text-[9px] font-black text-slate-400 uppercase">{file.size}</span>
                                    </div>
                                  </div>
                                  <Download className="h-4 w-4 text-slate-400 group-hover:text-primary" />
                                </div>
                              ))
                            ) : (
                              <p className="text-[10px] italic text-muted-foreground text-center py-4">Nessun allegato presente.</p>
                            )}
                          </div>
                        </Card>
                      </div>

                      <div className="space-y-6">
                        <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2"><Layers className="h-4 w-4 text-primary" /> Prestazioni e Partecipanti</h4>
                        {selectedViewContract?.items?.map((item, idx) => (
                          <Card key={idx} className="bg-white border-none shadow-sm rounded-3xl overflow-hidden">
                            <div className="p-6 bg-slate-50/50 flex items-center justify-between border-b">
                              <div><p className="font-black text-sm text-slate-800 uppercase">{item.name}</p><p className="text-[9px] font-bold text-muted-foreground uppercase">Quantità: {item.qty} • Prezzo: €{item.price.toLocaleString('it-IT')}</p></div>
                              <Badge variant="outline" className="font-black text-[9px] uppercase">{item.status}</Badge>
                            </div>
                            {item.trainees && item.trainees.length > 0 && (
                              <div className="p-6 space-y-4">
                                <p className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><Users className="h-3.5 w-3.5" /> Elenco Corsisti ({item.trainees.length})</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {item.trainees.map((t, tIdx) => (
                                    <div key={tIdx} className="p-4 bg-slate-50 rounded-2xl flex flex-col gap-1 border border-slate-100">
                                      <div className="flex items-center justify-between"><span className="font-black text-xs text-slate-700 uppercase">{t.name}</span>{t.isFree && <Badge className="bg-green-600 text-[8px] h-4">OMAGGIO</Badge>}</div>
                                      <div className="grid grid-cols-2 gap-2 text-[9px] font-bold text-slate-500 uppercase"><span>Mansione: {t.jobRole || 'N/D'}</span><span className="text-right">{t.birthPlace}, {t.birthDate ? format(parseISO(t.birthDate), 'dd-MM-yyyy') : '—'}</span></div>
                                      <div className="pt-1 mt-1 border-t border-slate-200 flex items-center gap-3">{t.email && <span className="text-[9px] flex items-center gap-1"><Mail className="h-2.5 w-2.5" /> {t.email}</span>}{t.phone && <span className="text-[9px] flex items-center gap-1"><Phone className="h-2.5 w-2.5" /> {t.phone}</span>}</div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </Card>
                        ))}
                      </div>
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="preview" className="flex-1 overflow-hidden m-0 p-0 bg-slate-200/50 data-[state=active]:flex data-[state=active]:flex-col min-h-0">
                  <ScrollArea className="flex-1 w-full">
                    <div className="p-10 flex flex-col items-center pb-20">
                      <div id="contract-graphical-view" className="w-full max-w-[210mm] bg-white shadow-2xl p-[10mm] min-h-[297mm] text-slate-800 flex flex-col font-serif relative box-border">
                        <div className="flex justify-between items-start border-b-2 border-primary pb-8 mb-10">
                          <div className="space-y-2">
                            {logo && <img src={logo.imageUrl} alt="Logo" width="160" className="mb-4 object-contain" />}
                            <h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2>
                            <div className="text-[9px] font-medium leading-relaxed text-slate-500 max-w-[300px]">
                              Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                              P.IVA 01787260767 - Numero Verde 800980404<br />
                              Email: info@chemichal.net - Web: www.chemichal.net
                            </div>
                          </div>
                          <div className="text-right space-y-1">
                            <h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900">Contratto Servizi</h1>
                            <p className="text-sm font-black text-primary">Protocollo: {selectedViewContract?.id}</p>
                            <p className="text-[10px] font-bold text-slate-400">Data Sottoscrizione: {selectedViewContract?.startDate ? format(parseISO(selectedViewContract.startDate), 'dd-MM-yyyy') : 'N/D'}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-12 mb-12">
                          <div className="space-y-3">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Committente</h3>
                            <div className="space-y-1">
                              <p className="text-lg font-black text-slate-800 uppercase">{selectedClient?.name}</p>
                              <p className="text-[10px] font-medium text-slate-600">Sede Operativa: {selectedClient?.address}, {selectedClient?.city} ({selectedClient?.province})</p>
                              <p className="text-[10px] font-medium text-slate-600">P.IVA / C.F.: {selectedClient?.vatNumber}</p>
                              <p className="text-[10px] font-medium text-slate-600">Email: {selectedClient?.email}</p>
                            </div>
                          </div>
                          <div className="space-y-3 text-right">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Incaricato</h3>
                            {(() => {
                              const creator = users.find(u => u.id === selectedViewContract?.createdBy);
                              return (
                                <>
                                  <p className="text-sm font-black text-slate-800 uppercase">{creator?.name}</p>
                                  <p className="text-[9px] font-medium text-slate-400 lowercase">{creator?.email}</p>
                                  {creator?.phone && <p className="text-[9px] font-medium text-slate-400">{creator?.phone}</p>}
                                  <p className="text-[10px] font-medium text-slate-500 mt-1">Chemichal S.p.A.</p>
                                </>
                              );
                            })()}
                          </div>
                        </div>

                        <div className="space-y-6 mb-12">
                          <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Oggetto della Commissione</h3>
                          <div className="border rounded-xl overflow-hidden shadow-sm">
                            <Table>
                              <TableHeader className="bg-slate-50">
                                <TableRow>
                                  <TableHead className="font-black text-[9px] uppercase">Descrizione Servizio / Area</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-center">Quantità</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-right">Prezzo Un.</TableHead>
                                  <TableHead className="font-black text-[9px] uppercase text-right">Totale Riga</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {selectedViewContract?.items?.map((item, idx) => {
                                  const serviceInfo = catalogServices.find(s => s.id === item.serviceId);
                                  const billableQty = item.trainees && item.trainees.length > 0 
                                    ? item.trainees.filter(t => !t.isFree).length 
                                    : item.qty;
                                  return (
                                    <TableRow key={idx} className="border-b border-slate-100">
                                      <TableCell className="py-4">
                                        <p className="font-black text-[11px] uppercase text-slate-800">{item.name}</p>
                                        <p className="text-[8px] text-primary font-bold uppercase">{serviceInfo?.category} • {serviceInfo?.subcategory}</p>
                                      </TableCell>
                                      <TableCell className="text-center font-bold text-xs">{item.qty}</TableCell>
                                      <TableCell className="text-right font-medium text-xs">€{item.price.toLocaleString('it-IT')}</TableCell>
                                      <TableCell className="text-right font-black text-primary text-xs">€{(item.price * billableQty).toLocaleString('it-IT')}</TableCell>
                                    </TableRow>
                                  );
                                })}
                              </TableBody>
                            </Table>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-8 mb-16">
                          <div className="space-y-4">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Modalità di Pagamento</h3>
                            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                              <p className="text-[10px] font-black uppercase text-slate-700">{selectedViewContract?.paymentMethod?.replace('_', ' ')}</p>
                              {selectedViewContract?.paymentMethod === 'bonifico' && (
                                <div className="mt-2 space-y-1">
                                  <p className="text-[9px] text-slate-500 font-bold uppercase">Coordinate Bancarie Chemichal S.p.A.</p>
                                  <p className="text-xs font-mono font-bold text-primary">{IBAN_CHEMICHAL}</p>
                                </div>
                              )}
                              
                              {selectedViewContract?.initialPayment && selectedViewContract.initialPayment > 0 && (
                                <div className="mt-4 pt-4 border-t border-dashed border-slate-300 flex justify-between items-center">
                                  <span className="text-[9px] font-black uppercase text-slate-500">Acconto versato alla stipula</span>
                                  <span className="text-xs font-black text-primary">€{selectedViewContract.initialPayment.toLocaleString('it-IT')}</span>
                                </div>
                              )}

                              {selectedViewContract?.installments && selectedViewContract.installments.length > 0 && (
                                <div className="mt-4 pt-4 border-t border-dashed border-slate-300 space-y-2">
                                  <p className="text-[9px] font-black uppercase text-slate-500">Piano di Ammortamento Rateale</p>
                                  {selectedViewContract.installments.map((inst, i) => (
                                    <div key={i} className="flex justify-between text-[10px] font-medium text-slate-600">
                                      <span>Rata {i+1} ({inst.date})</span>
                                      <span className="font-bold">€{inst.amount.toLocaleString('it-IT')}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="space-y-2 bg-slate-50 p-6 rounded-2xl border border-slate-200 shadow-inner h-fit self-end">
                            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase">
                              <span>Totale Servizi (Imponibile)</span>
                              <span>€{selectedViewContract?.value?.toLocaleString('it-IT')}</span>
                            </div>
                            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase">
                              <span>IVA (22%)</span>
                              <span>€{(selectedViewContract?.value! * 0.22).toLocaleString('it-IT')}</span>
                            </div>
                            <div className="h-px bg-slate-200 my-2"></div>
                            <div className="flex justify-between text-lg font-black text-primary">
                              <span>TOTALE CONTRATTO</span>
                              <span>€{(selectedViewContract?.value! + (selectedViewContract?.value! * 0.22)).toLocaleString('it-IT')}</span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200">
                          <div className="flex-1">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12">Il Committente (Sottoscrizione Digitale)</p>
                            {selectedViewContract?.signature?.data && <img src={selectedViewContract.signature.data} alt="Firma" className="h-16 object-contain" />}
                            {selectedViewContract?.signature?.method === 'otp' && (
                              <div className="text-[9px] font-black text-green-600 italic p-3 bg-green-50 rounded-xl border border-green-100 flex items-center gap-2">
                                <CheckCircle className="h-3 w-3" /> Validato tramite OTP WhatsApp il {selectedViewContract.signature.otpDetails?.timestamp && format(parseISO(selectedViewContract.signature.otpDetails.timestamp), 'dd-MM-yyyy HH:mm')}
                              </div>
                            )}
                            {selectedViewContract?.signature?.method === 'email_otp' && (
                              <div className="text-[9px] font-black text-green-600 italic p-3 bg-green-50 rounded-xl border border-green-100 flex items-center gap-2">
                                <CheckCircle className="h-3 w-3" /> Validato tramite OTP Email il {selectedViewContract.signature.otpDetails?.timestamp && format(parseISO(selectedViewContract.signature.otpDetails.timestamp), 'dd-MM-yyyy HH:mm')}
                              </div>
                            )}
                          </div>
                          <div className="flex-1 text-right">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12">Per Accettazione Chemichal S.p.A.</p>
                            <p className="text-sm font-black text-slate-800 uppercase">{users.find(u => u.id === selectedViewContract?.createdBy)?.name}</p>
                          </div>
                        </div>

                        {selectedViewContract?.items?.some(i => i.trainees && i.trainees.length > 0) && (
                          <div className="mt-20 pt-20 border-t-2 border-slate-100 page-break-before">
                            <div className="flex justify-between items-center mb-8">
                              <h2 className="text-xl font-black uppercase text-slate-900 tracking-tight">Allegato A: Elenco Partecipanti</h2>
                              <Badge variant="outline" className="font-bold">Contratto: {selectedViewContract.id}</Badge>
                            </div>
                            <p className="text-[10px] text-slate-500 mb-6 font-medium italic">Il presente allegato costituisce parte integrante della commissione di servizio sopra identificata.</p>
                            
                            {selectedViewContract.items.filter(i => i.trainees && i.trainees.length > 0).map((item, sIdx) => (
                              <div key={sIdx} className="mb-10 space-y-4">
                                <div className="p-3 bg-slate-50 border-l-4 border-primary">
                                  <p className="text-[9px] font-black uppercase text-primary">Servizio Formativo</p>
                                  <p className="text-sm font-black text-slate-800 uppercase">{item.name}</p>
                                </div>
                                <Table className="border rounded-xl">
                                  <TableHeader className="bg-slate-100">
                                    <TableRow>
                                      <TableHead className="font-black text-[8px] uppercase">Nominativo</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Luogo e Data Nascita</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Mansione</TableHead>
                                      <TableHead className="font-black text-[8px] uppercase">Contatti</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {item.trainees?.map((t, tIdx) => (
                                      <TableRow key={tIdx} className="border-b border-slate-100">
                                        <TableCell className="font-black text-10px uppercase py-3">{t.name} {t.isFree && <span className="ml-2 text-[7px] text-green-600">(OMAGGIO)</span>}</TableCell>
                                        <TableCell className="text-[9px] font-medium text-slate-600 uppercase">{t.birthPlace}, {t.birthDate ? format(parseISO(t.birthDate), 'dd-MM-yyyy') : '—'}</TableCell>
                                        <TableCell className="text-[9px] font-bold text-slate-700 uppercase">{t.jobRole}</TableCell>
                                        <TableCell>
                                          <div className="flex flex-col text-[8px] text-slate-500 gap-0.5">
                                            <span className="flex items-center gap-1"><Mail className="h-2.5 w-2.5" /> {t.email}</span>
                                            <span className="flex items-center gap-1"><Phone className="h-2.5 w-2.5" /> {t.phone}</span>
                                          </div>
                                        </TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <ScrollBar orientation="vertical" />
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-end">
              <Button variant="outline" onClick={() => setViewingContractId(null)} className="font-black rounded-2xl px-10 h-12">Chiudi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Preview Verbale Ispezione */}
        <Dialog open={!!viewingReport} onOpenChange={(open) => !open && setViewingReport(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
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
                  <Button variant="outline" size="sm" className="gap-2 font-black text-[10px] uppercase rounded-xl h-10 px-5 shadow-sm bg-white" onClick={() => viewingReport && downloadPdf('inspection-report-pdf', `Verbale_${viewingReport.id}.pdf`)} disabled={isExporting}>
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Esporta PDF
                  </Button>
                  <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={handlePrintReport}>
                    <Printer className="h-4 w-4" /> Stampa
                  </Button>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-slate-100/50">
              <div className="p-10 flex flex-col items-center pb-20">
                <div id="inspection-report-pdf" className="w-full max-w-[210mm] bg-white shadow-xl p-[10mm] min-h-[297mm] border border-slate-200 relative rounded-lg text-slate-800 box-border font-serif">
                  <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
                  <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
                    <div className="space-y-2">
                      {logo && <img src={logo.imageUrl} alt="Logo" width="140" className="mb-4 object-contain" />}
                      <h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2>
                      <p className="text-[10px] font-bold leading-relaxed text-slate-500 max-w-[250px]">Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />P.IVA 01787260767 - Numero Verde 800980404</p>
                    </div>
                    <div className="text-right space-y-1">
                      <h1 className="text-4xl font-black tracking-tighter uppercase text-slate-900">Verbale Ispezione</h1>
                      <p className="text-sm font-black text-primary">ID: {viewingReport?.id}</p>
                      <p className="text-[10px] font-bold text-slate-400">Data Sopralluogo: {viewingReport?.date}</p>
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
                      {(() => {
                        const inspector = users.find(u => u.id === viewingReport?.inspectorId);
                        return (
                          <>
                            <p className="text-sm font-black text-slate-800">{inspector?.name}</p>
                            <p className="text-[9px] font-medium text-slate-400 lowercase">{inspector?.email}</p>
                            {inspector?.phone && <p className="text-[9px] font-medium text-slate-400">{inspector?.phone}</p>}
                          </>
                        );
                      })()}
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

                  {viewingReport?.inspectionData && (
                    <div className="space-y-8 mb-12">
                      <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Campionamenti e Prelievi</h3>
                      <div className="grid gap-4">
                        {viewingReport.inspectionData.tamponi?.length > 0 && (
                          <div className="space-y-3">
                            <p className="text-[9px] font-black uppercase text-slate-400">Tamponi Ambientali</p>
                            <Table className="border rounded-lg overflow-hidden">
                              <TableBody>
                                {viewingReport.inspectionData.tamponi.map((t, i) => (
                                  <TableRow key={i} className="bg-slate-50/30">
                                    <TableCell className="text-[10px] font-black text-primary">{t.analysisName}</TableCell>
                                    <TableCell className="text-[10px] font-medium">{t.pointDescription}</TableCell>
                                    <TableCell className="text-[10px] font-bold text-right">{t.time}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        )}
                        
                        {viewingReport.inspectionData.prelieviAcqua?.length > 0 && (
                          <div className="space-y-3">
                            <p className="text-[9px] font-black uppercase text-blue-400">Prelievi Acqua</p>
                            <Table className="border rounded-lg overflow-hidden">
                              <TableBody>
                                {viewingReport.inspectionData.prelieviAcqua.map((w, i) => (
                                  <TableRow key={i} className="bg-blue-50/10">
                                    <TableCell className="text-[10px] font-black text-blue-600">{w.analysisName}</TableCell>
                                    <TableCell className="text-[10px] font-medium">{w.pointDescription}</TableCell>
                                    <TableCell className="text-[10px] font-bold text-center text-blue-500">{w.temperature}&deg;C</TableCell>
                                    <TableCell className="text-[10px] font-bold text-right">{w.time}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        )}

                        {viewingReport.inspectionData.prelieviAlimenti?.length > 0 && (
                          <div className="space-y-3">
                            <p className="text-[9px] font-black uppercase text-orange-400">Prelievi Alimenti</p>
                            <Table className="border rounded-lg overflow-hidden">
                              <TableBody>
                                {viewingReport.inspectionData.prelieviAlimenti.map((a, i) => (
                                  <TableRow key={i} className="bg-orange-50/10">
                                    <TableCell className="text-[10px] font-black text-orange-600">{a.analysisName}</TableCell>
                                    <TableCell className="text-[10px] font-medium">{a.pointDescription}</TableCell>
                                    <TableCell className="text-[10px] font-bold text-right">{a.time}</TableCell>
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
                    <div className="text-sm font-medium leading-relaxed text-slate-600 whitespace-pre-wrap p-6 bg-slate-50 rounded-2xl border border-slate-100 italic">
                      {viewingReport?.content}
                    </div>
                  </div>

                  <div className="mt-16 pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200">
                    <div className="flex-1">
                      <p className="text-[9px] font-black uppercase text-slate-400 mb-12">Il Committente (Firma per presa visione)</p>
                      {viewingReport?.signature?.data && <img src={viewingReport.signature.data} alt="Firma" className="h-16 object-contain" />}
                      {viewingReport?.signature?.method === 'otp' && (
                        <div className="text-[9px] font-black text-green-600 italic p-3 bg-green-50 rounded-xl border border-green-100 flex items-center gap-2">
                          <CheckCircle className="h-3 w-3" /> Validato tramite OTP WhatsApp il {viewingReport.signature.otpDetails?.timestamp && format(parseISO(viewingReport.signature.otpDetails.timestamp), 'dd-MM-yyyy HH:mm')}
                        </div>
                      )}
                      {viewingReport?.signature?.method === 'email_otp' && (
                        <div className="text-[9px] font-black text-green-600 italic p-3 bg-green-50 rounded-xl border border-green-100 flex items-center gap-2">
                          <CheckCircle className="h-3 w-3" /> Validato tramite OTP Email il {viewingReport.signature.otpDetails?.timestamp && format(parseISO(viewingReport.signature.otpDetails.timestamp), 'dd-MM-yyyy HH:mm')}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 text-right">
                      <p className="text-[9px] font-black uppercase text-slate-400 mb-12">L'Incaricato Chemichal S.p.A.</p>
                      <p className="text-sm font-black text-slate-800">{users.find(u=>u.id===viewingReport?.inspectorId)?.name}</p>
                    </div>
                  </div>
                </div>
              </div>
              <ScrollBar orientation="vertical" />
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50">
              <Button variant="outline" className="font-black text-xs uppercase tracking-widest rounded-2xl h-12 px-10" onClick={() => setViewingReport(null)}>Chiudi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}

