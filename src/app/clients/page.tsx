
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Plus, Mail, Phone, Building2, User, Settings2, Briefcase, Eye, ClipboardCheck, Calendar, FileDown, Loader2, MessageSquare, Filter, MapPin, X, Users as UsersIcon, ShieldCheck, Network, Trash2, UserPlus, FileCheck, GraduationCap, Upload, Edit2, Clock, FileStack, Paperclip, ExternalLink, FlaskConical, Droplets, Pizza, Check, Wallet, TableProperties, Archive, ArchiveRestore, AlertTriangle, Wand2, Link2, Info, Copy, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, FileWarning, Smartphone, Send, CheckCircle2, LayoutGrid, UserCog, Banknote, CreditCard, Calculator, History, FileText } from "lucide-react";
import { useState, useMemo, useEffect, useRef } from "react";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useInspections } from "@/lib/contexts/InspectionsContext";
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
  const { jobs, deleteJobs } = useJobs();
  const { reports, deleteReports } = useInspections();
  const { users } = useUsers();
  const { services, categories: catalogCategories } = useServices();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const excelImportInputRef = useRef<HTMLInputElement>(null);
  const editFileInputRef = useRef<HTMLInputElement>(null);
  const clientDocsInputRef = useRef<HTMLInputElement>(null);
  
  // States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [viewingReport, setViewingReport] = useState<InspectionReport | null>(null);
  const [viewingContract, setViewingContract] = useState<Contract | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingTrainees, setIsExportingTrainees] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [activeTab, setActiveTab] = useState<"active" | "archived">("active");

  // Pagination States
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Editing Org Member State
  const [editingOrgMember, setEditingOrgMember] = useState<OrgMember | null>(null);
  const [isEditOrgMemberOpen, setIsEditOrgMemberOpen] = useState(false);
  const [isImportFromTrainingOpen, setIsImportFromTrainingOpen] = useState(false);

  // Filters State
  const [searchQuery, setSearchQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [cityFilter, setCityFilter] = useState("");
  const [provinceFilter, setProvinceFilter] = useState("");
  const [regionFilter, setRegionFilter] = useState("all");
  const [userFilter, setUserFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Reset page when filters or tabs change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, groupFilter, cityFilter, provinceFilter, regionFilter, userFilter, categoryFilter, activeTab, pageSize]);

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

    // Tab based filtering
    if (activeTab === 'active') {
      return filtered.filter(c => !c.isArchived);
    } else {
      return filtered.filter(c => c.isArchived);
    }
  }, [clients, currentUserProfile, activeTab]);

  const [formData, setFormData] = useState<Partial<Client>>({
    name: "",
    legalRepresentative: "",
    osaResponsible: "",
    vatNumber: "",
    address: "",
    city: "",
    province: "",
    groupName: "",
    isLegalSameAsOperating: true,
    legalAddress: "",
    legalCity: "",
    legalProvince: "",
    pec: "",
    sdi: "",
    email: "",
    phone: "",
    assignedUserIds: [],
    orgChart: [],
    documents: [],
  });

  const [newOrgMember, setNewOrgMember] = useState<Partial<OrgMember>>({
    role: "",
    name: "",
    phone: "",
    email: "",
    trainingDocName: "",
    trainingDocUrl: "",
    trainingExpiryDate: ""
  });

  const getClientCategories = (clientId: string) => {
    const clientJobs = jobs.filter(j => j.clientId === clientId);
    const categoriesSet = new Set<string>();
    
    clientJobs.forEach(job => {
      job.items?.forEach(item => {
        const service = services.find(s => s.id === item.serviceId);
        if (service?.category) {
          categoriesSet.add(service.category);
        }
      });
    });
    
    return Array.from(categoriesSet);
  };

  const allFilteredClients = useMemo(() => {
    return accessibleClients.filter(c => {
      const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           c.vatNumber.includes(searchQuery);
      const matchesGroup = !groupFilter || (c.groupName || "").toLowerCase().includes(groupFilter.toLowerCase());
      const matchesCity = !cityFilter || c.city.toLowerCase().includes(cityFilter.toLowerCase());
      const matchesProvince = !provinceFilter || c.province.toLowerCase().includes(provinceFilter.toLowerCase());
      
      const clientRegion = PROVINCE_TO_REGION[c.province.toUpperCase()] || "";
      const matchesRegion = regionFilter === "all" || clientRegion === regionFilter;
      
      const matchesUser = userFilter === "all" || (c.assignedUserIds || []).includes(userFilter);
      
      const clientCats = getClientCategories(c.id);
      const matchesCategory = categoryFilter === "all" || clientCats.includes(categoryFilter);

      return matchesSearch && matchesGroup && matchesCity && matchesProvince && matchesRegion && matchesUser && matchesCategory;
    }).sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }, [accessibleClients, searchQuery, groupFilter, cityFilter, provinceFilter, regionFilter, userFilter, categoryFilter, jobs, services]);

  const totalResults = allFilteredClients.length;
  const totalPages = Math.ceil(totalResults / pageSize);

  const paginatedClients = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return allFilteredClients.slice(startIndex, startIndex + pageSize);
  }, [allFilteredClients, currentPage, pageSize]);

  const handleSaveClient = () => {
    if (!formData.name || !formData.vatNumber || !formData.email) {
      toast({
        title: "Attenzione",
        description: "Compila i campi obbligatori (Ragione Sociale, P.IVA, Email).",
        variant: "destructive"
      });
      return;
    }

    let finalAssignedIds = formData.assignedUserIds || [];
    if (currentUserProfile?.role === 'consulente' && !selectedClient) {
      const superAdminIds = users.filter(u => u.role === 'superadmin').map(u => u.id);
      finalAssignedIds = Array.from(new Set([...superAdminIds, currentUserProfile.id]));
    }

    const clientData: Client = {
      id: selectedClient?.id || `CLI-${Date.now()}`,
      name: formData.name!,
      legalRepresentative: formData.legalRepresentative || "",
      osaResponsible: formData.osaResponsible || "",
      vatNumber: formData.vatNumber!,
      address: formData.address || "",
      city: formData.city || "",
      province: formData.province || "",
      groupName: formData.groupName || "",
      isLegalSameAsOperating: formData.isLegalSameAsOperating || false,
      legalAddress: formData.isLegalSameAsOperating ? formData.address : formData.legalAddress,
      legalCity: formData.isLegalSameAsOperating ? formData.city : formData.legalCity,
      legalProvince: formData.isLegalSameAsOperating ? formData.province : formData.legalProvince,
      pec: formData.pec || "",
      sdi: formData.sdi || "",
      email: formData.email!,
      phone: formData.phone || "",
      contractIds: selectedClient?.contractIds || [],
      assignedUserIds: finalAssignedIds,
      createdAt: selectedClient?.createdAt || format(new Date(), 'yyyy-MM-dd'),
      orgChart: formData.orgChart || [],
      documents: formData.documents || [],
      isArchived: selectedClient?.isArchived || false
    };

    if (selectedClient) {
      updateClient(selectedClient.id, clientData);
      toast({ title: "Anagrafica Aggiornata", description: `Dati di ${clientData.name} salvati correttamente.` });
      setIsManageModalOpen(false);
    } else {
      addClient(clientData);
      toast({ title: "Cliente Registrato", description: `L'anagrafica di ${clientData.name} è stata salvata con successo.` });
      setIsAddModalOpen(false);
    }
    
    resetFormData();
  };

  const handleDuplicateClient = (client: Client) => {
    const newId = `CLI-DUP-${Date.now()}`;
    const duplicatedClient: Client = {
      ...client,
      id: newId,
      name: `${client.name} - COPIA`,
      contractIds: [],
      createdAt: format(new Date(), 'yyyy-MM-dd'),
      isArchived: false,
      documents: [],
      orgChart: client.orgChart ? client.orgChart.map(m => ({
        ...m,
        id: `MEM-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`
      })) : []
    };
    addClient(duplicatedClient);
    toast({ 
      title: "Anagrafica Duplicata", 
      description: `Creata una nuova anagrafica: "${duplicatedClient.name}".` 
    });
  };

  const handleToggleArchive = (client: Client) => {
    const nextStatus = !client.isArchived;
    updateClient(client.id, { isArchived: nextStatus });
    toast({ 
      title: nextStatus ? "Cliente Archiviato" : "Cliente Ripristinato", 
      description: `L'anagrafica di ${client.name} è stata spostata ${nextStatus ? 'nell\'archivio' : 'negli attivi'}.` 
    });
  };

  const handleDeletePermanent = async (client: Client) => {
    const clientJobs = jobs.filter(j => j.clientId === client.id);
    const jobIds = clientJobs.map(j => j.id);
    
    deleteClient(client.id);
    if (jobIds.length > 0) {
      await deleteJobs(jobIds);
    }
    
    // Cancella anche i verbali associati
    const clientReports = reports.filter(r => r.clientId === client.id || jobIds.includes(r.contractId));
    if (clientReports.length > 0) {
      await deleteReports(clientReports.map(r => r.id));
    }

    toast({
      title: "Cliente Eliminato",
      description: `L'anagrafica di ${client.name} e tutti i dati correlati sono stati rimossi dal sistema.`,
      variant: "destructive"
    });
  };

  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const handleImportExcelAI = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setImportProgress(0);
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: "binary" });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const rows = XLSX.utils.sheet_to_json(ws);

        if (rows.length === 0) {
          toast({ title: "File vuoto", description: "Il file non contiene dati.", variant: "destructive" });
          setIsImporting(false);
          return;
        }

        toast({ title: "Analisi AI avviata", description: `Elaborazione di ${rows.length} righe in corso...` });

        let count = 0;
        for (let i = 0; i < rows.length; i++) {
          try {
            const sanitizedRow = JSON.parse(JSON.stringify(rows[i]));
            await sleep(350);
            const result = await processExcelRow({ rawData: sanitizedRow });
            
            if (result.name && result.email) {
              const newClientObj: Client = {
                id: `CLI-AI-IMP-${Date.now()}-${i}`,
                name: result.name,
                legalRepresentative: result.legalRepresentative || "",
                osaResponsible: "",
                vatNumber: result.vatNumber || "",
                address: result.address || "",
                city: result.city || "",
                province: (result.province || "").toUpperCase().substring(0, 2),
                groupName: "",
                isLegalSameAsOperating: true,
                pec: result.pec || "",
                sdi: result.sdi || "",
                email: result.email,
                phone: result.phone || "",
                contractIds: [],
                assignedUserIds: currentUserProfile ? [currentUserProfile.id] : [],
                createdAt: format(new Date(), 'yyyy-MM-dd'),
                orgChart: [],
                documents: [],
                isArchived: false
              };
              addClient(newClientObj);
              count++;
            }
          } catch (err) {
            console.error("Errore riga", i, err);
          }
          setImportProgress(Math.round(((i + 1) / rows.length) * 100));
        }

        toast({ title: "Importazione completata", description: `Caricate con successo ${count} nuove anagrafiche analizzate dall'AI.` });
      } catch (err) {
        console.error(err);
        toast({ title: "Errore importazione", description: "Impossibile elaborare il file Excel.", variant: "destructive" });
      } finally {
        setIsImporting(false);
        setImportProgress(0);
        if (excelImportInputRef.current) excelImportInputRef.current.value = "";
      }
    };
    reader.readAsBinaryString(file);
  };

  const resetFormData = () => {
    setFormData({
      name: "",
      legalRepresentative: "",
      osaResponsible: "",
      vatNumber: "",
      address: "",
      city: "",
      province: "",
      groupName: "",
      isLegalSameAsOperating: true,
      legalAddress: "",
      legalCity: "",
      legalProvince: "",
      pec: "",
      sdi: "",
      email: "",
      phone: "",
      assignedUserIds: [],
      orgChart: [],
      documents: [],
    });
    setSelectedClient(null);
  };

  const openManageModal = (client: Client) => {
    setSelectedClient(client);
    setFormData({ 
      ...client,
      orgChart: client.orgChart || [],
      documents: client.documents || []
    });
    setIsManageModalOpen(true);
  };

  const resetFilters = () => {
    setSearchQuery("");
    setGroupFilter("");
    setCityFilter("");
    setProvinceFilter("");
    setRegionFilter("all");
    setUserFilter("all");
    setCategoryFilter("all");
  };

  const handleDownloadReportPdf = async () => {
    if (!viewingReport) return;
    setIsExporting(true);
    await downloadPdf('client-report-export-container', `Verbale_${viewingReport.id}.pdf`);
    setIsExporting(false);
  };

  const handleDownloadContractPdf = async () => {
    if (!viewingContract) return;
    setIsExporting(true);
    await downloadPdf('client-contract-export-container', `Contratto_${viewingContract.id}.pdf`);
    setIsExporting(false);
  };

  const handleDownloadTraineesPdf = async () => {
    if (!viewingContract) return;
    setIsExportingTrainees(true);
    await downloadPdf('client-trainees-export-container', `Partecipanti_${viewingContract.id}.pdf`);
    setIsExportingTrainees(false);
  };

  const handleShareReportWhatsApp = async () => {
    if (!selectedClient || !viewingReport) return;
    const text = `Gentile cliente, le inviamo il verbale tecnico ${viewingReport.id} del ${viewingReport.date}. Saluti Chemichal S.p.A.`;
    const url = `https://wa.me/${selectedClient.phone.replace(/\s+/g, '')}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        toast({ title: "Formato Errato", description: "Carica solo file PDF.", variant: "destructive" });
        return;
      }
      setNewOrgMember(prev => ({
        ...prev,
        trainingDocName: file.name,
        trainingDocUrl: URL.createObjectURL(file) 
      }));
      toast({ title: "Attestato Acquisito", description: `File ${file.name} pronto per l'associazione.` });
    }
  };

  const handleEditFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && editingOrgMember) {
      if (file.type !== 'application/pdf') {
        toast({ title: "Formato Errato", description: "Carica solo file PDF.", variant: "destructive" });
        return;
      }
      setEditingOrgMember({
        ...editingOrgMember,
        trainingDocName: file.name,
        trainingDocUrl: URL.createObjectURL(file)
      });
      toast({ title: "Attestato Acquisito", description: `File ${file.name} pronto per l'aggiornamento.` });
    }
  };

  const handleClientDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const newDocs: ClientDocument[] = Array.from(files).map(file => ({
        id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
        name: file.name,
        size: (file.size / 1024).toFixed(1) + ' KB',
        url: URL.createObjectURL(file),
        uploadedAt: format(new Date(), 'dd/MM/yyyy HH:mm')
      }));
      setFormData(prev => ({
        ...prev,
        documents: [...(prev.documents || []), ...newDocs]
      }));
      toast({ title: "Documenti Caricati", description: `Aggiunti ${newDocs.length} file al fascicolo cliente.` });
    }
  };

  const handleRemoveClientDoc = (docId: string) => {
    setFormData(prev => ({
      ...prev,
      documents: (prev.documents || []).filter(d => d.id !== docId)
    }));
  };

  const handleAddOrgMember = () => {
    if (!newOrgMember.role || !newOrgMember.name) {
      toast({ title: "Errore", description: "Inserisci almeno ruolo e nome.", variant: "destructive" });
      return;
    }
    const member: OrgMember = {
      id: Date.now().toString(),
      role: newOrgMember.role!,
      name: newOrgMember.name!,
      phone: newOrgMember.phone || "",
      email: newOrgMember.email || "",
      trainingDocName: newOrgMember.trainingDocName,
      trainingDocUrl: newOrgMember.trainingDocUrl,
      trainingExpiryDate: newOrgMember.trainingExpiryDate
    };
    setFormData(prev => ({
      ...prev,
      orgChart: [...(prev.orgChart || []), member]
    }));
    setNewOrgMember({ role: "", name: "", phone: "", email: "", trainingDocName: "", trainingDocUrl: "", trainingExpiryDate: "" });
  };

  const handleOpenEditMember = (member: OrgMember) => {
    setEditingOrgMember({ ...member });
    setIsEditOrgMemberOpen(true);
  };

  const handleSaveOrgMemberEdit = () => {
    if (!editingOrgMember) return;
    setFormData(prev => ({
      ...prev,
      orgChart: (prev.orgChart || []).map(m => m.id === editingOrgMember.id ? editingOrgMember : m)
    }));
    setIsEditOrgMemberOpen(false);
    setEditingOrgMember(null);
    toast({ title: "Membro Aggiornato", description: "Le modifiche all'organigramma sono state salvate correttamente." });
  };

  const handleRemoveOrgMember = (id: string) => {
    setFormData(prev => ({
      ...prev,
      orgChart: (prev.orgChart || []).filter(m => m.id !== id)
    }));
  };

  const scheduledTrainingForClient = useMemo(() => {
    if (!selectedClient) return [];
    return jobs.filter(j => j.clientId === selectedClient.id && j.status === 'scheduled')
      .flatMap(j => (j.items || []).filter(it => (it.trainees?.length || 0) > 0).map(it => ({
        courseName: it.name,
        expiryDate: it.plannedDeadline || j.endDate,
        trainees: it.trainees || []
      })));
  }, [selectedClient, jobs]);

  const handleImportTrainee = (trainee: TraineeInfo, courseName: string, expiryDate: string) => {
    setNewOrgMember({
      name: trainee.name,
      email: trainee.email || "",
      phone: trainee.phone || "",
      role: trainee.jobRole || `Partecipante ${courseName}`,
      trainingExpiryDate: expiryDate
    });
    setIsImportFromTrainingOpen(false);
    toast({ title: "Dati Importati", description: `${trainee.name} caricato nel modulo.` });
  };

  const contractFinancials = useMemo(() => {
    if (!viewingContract) return { subtotal: 0, tax: 0, total: 0, paid: 0, remaining: 0 };
    const subtotal = viewingContract.items?.reduce((acc, item) => acc + (item.price * item.qty), 0) || 0;
    const tax = viewingContract.items?.reduce((acc, item) => acc + ((item.price * item.qty) * (item.taxRate / 100)), 0) || 0;
    const total = subtotal + tax - (viewingContract.discount || 0);
    const manualPayments = viewingContract.payments?.reduce((acc, p) => acc + p.amount, 0) || 0;
    const paidInstallments = viewingContract.installments?.reduce((acc, i) => i.paid ? acc + i.amount : acc, 0) || 0;
    const totalPaid = manualPayments + paidInstallments;
    return { subtotal, tax, total, paid: totalPaid, remaining: Math.max(0, total - totalPaid) };
  }, [viewingContract]);

  const formatDateSafe = (dateStr?: string) => {
    if (!dateStr || dateStr.trim() === '') return '—';
    try { return format(parseISO(dateStr), 'dd/MM/yyyy'); } catch (e) { return '—'; }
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
    toast({ title: "Download Avviato", description: `Scaricamento di ${filename} in corso.` });
  };

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Anagrafica Clienti</h1>
            <p className="text-muted-foreground">Gestisci il database dei clienti di tua competenza.</p>
          </div>

          <div className="flex gap-2">
            {isSuperadmin && (
              <div className="flex flex-col items-end gap-1">
                <Button variant="outline" className="gap-2 border-primary/20 text-primary hover:bg-primary/5" onClick={() => excelImportInputRef.current?.click()} disabled={isImporting}>
                  {isImporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />} Importa Excel AI
                </Button>
                {isImporting && (
                  <div className="w-full h-1 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-primary transition-all duration-300" style={{ width: `${importProgress}%` }} />
                  </div>
                )}
                <input type="file" className="hidden" ref={excelImportInputRef} accept=".xlsx, .xls, .csv" onChange={handleImportExcelAI} />
              </div>
            )}
            <Dialog open={isAddModalOpen} onOpenChange={(open) => { setIsAddModalOpen(open); if(!open) resetFormData(); }}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="h-4 w-4" /> Nuovo Cliente
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[800px] max-h-[90vh] flex flex-col p-0 overflow-hidden">
                <DialogHeader className="p-6 border-b">
                  <DialogTitle className="flex items-center gap-2 text-2xl">
                    <Building2 className="h-6 w-6 text-primary" /> Nuova Anagrafica Cliente
                  </DialogTitle>
                </DialogHeader>
                <div className="flex-1 overflow-y-auto p-6">
                  <ClientForm formData={formData} setFormData={setFormData} />
                </div>
                <DialogFooter className="p-6 border-t bg-muted/20">
                  <Button variant="ghost" onClick={() => setIsAddModalOpen(false)}>Annulla</Button>
                  <Button className="px-8 font-bold" onClick={handleSaveClient}>Salva Cliente</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <Card className="shadow-sm border-none bg-white">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <Filter className="h-4 w-4" /> Filtri di Ricerca
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Ragione Sociale / P.IVA</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    className="pl-9 h-9 text-xs" 
                    placeholder="Cerca azienda..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Gruppo Aziendale / Holding</Label>
                <div className="relative">
                  <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    className="pl-9 h-9 text-xs" 
                    placeholder="Filtra per gruppo..." 
                    value={groupFilter}
                    onChange={(e) => setGroupFilter(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Utente Assegnato</Label>
                <Select value={userFilter} onValueChange={setUserFilter}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Tutti" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti gli utenti</SelectItem>
                    {teamUsers.map(u => (
                      <SelectItem value={u.id} key={u.id}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Categoria Servizio</Label>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Tutte" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutte le categorie</SelectItem>
                    {catalogCategories.map(cat => (
                      <SelectItem value={cat.name} key={cat.id}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Regione</Label>
                <Select value={regionFilter} onValueChange={setRegionFilter}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Tutte" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutte le regioni</SelectItem>
                    {REGIONS.map(reg => (
                      <SelectItem value={reg} key={reg}>{reg}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Provincia</Label>
                <Input 
                  className="h-9 text-xs" 
                  placeholder="Sigla (es. MI)" 
                  maxLength={2}
                  value={provinceFilter}
                  onChange={(e) => setProvinceFilter(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Città</Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    className="pl-9 h-9 text-xs" 
                    placeholder="Comune..." 
                    value={cityFilter}
                    onChange={(e) => setCityFilter(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex items-end">
                <Button variant="ghost" size="sm" onClick={resetFilters} className="text-[10px] font-black uppercase gap-2 h-9">
                  <X className="h-3 w-3" /> Resetta Filtri
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs value={activeTab} onValueChange={(v: any) => setActiveTab(v)} className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="active" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <UsersIcon className="h-4 w-4" /> Clienti Attivi ({clients.filter(c => !c.isArchived).length})
            </TabsTrigger>
            <TabsTrigger value="archived" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Archive className="h-4 w-4" /> Archivio Clienti ({clients.filter(c => c.isArchived).length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="space-y-6 m-0 animate-in fade-in duration-500">
            <Card className="shadow-sm border-none">
              <CardHeader className="border-b bg-slate-50/50 flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Anagrafiche Attive</CardTitle>
                  <CardDescription>
                    Risultati: {totalResults} record trovati.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Label className="text-[10px] font-black uppercase text-muted-foreground">Mostra:</Label>
                  <Select value={pageSize.toString()} onValueChange={(v) => setPageSize(parseInt(v))}>
                    <SelectTrigger className="h-8 w-[70px] text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="20">20</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/50 h-12">
                      <TableHead className="font-bold">Nome Azienda</TableHead>
                      <TableHead className="font-bold">Indirizzo</TableHead>
                      <TableHead className="font-bold">Città / Reg.</TableHead>
                      <TableHead className="font-bold">Prov.</TableHead>
                      <TableHead className="font-bold">Contatti</TableHead>
                      <TableHead className="font-bold">Utente Assegnato</TableHead>
                      <TableHead className="font-bold">Categorie</TableHead>
                      <TableHead className="text-right font-bold">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedClients.map((client) => {
                      const clientCats = getClientCategories(client.id);
                      const region = PROVINCE_TO_REGION[client.province.toUpperCase()] || "N/D";
                      return (
                        <TableRow key={client.id} className="hover:bg-slate-50/50 transition-colors">
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-bold text-sm">{client.name}</span>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[10px] font-mono text-muted-foreground uppercase">{client.vatNumber}</span>
                                {client.groupName && (
                                  <Badge variant="secondary" className="text-[8px] h-3.5 px-1.5 font-bold uppercase bg-slate-100 text-slate-500 border-none flex items-center gap-1">
                                    <Link2 className="h-2 w-2" /> {client.groupName}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-xs font-medium text-slate-600">{client.address}</TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="text-xs font-medium text-slate-600">{client.city}</span>
                              <span className="text-[9px] font-black text-muted-foreground uppercase">{region}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-xs font-black text-primary uppercase">{client.province}</TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-1">
                              <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-medium">
                                <Mail className="h-3 w-3" /> {client.email}
                              </span>
                              <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-medium">
                                <Phone className="h-3 w-3" /> {client.phone}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-0.5">
                              {(() => {
                                const assignedStaff = (client.assignedUserIds || [])
                                  .map(userId => users.find(u => u.id === userId))
                                  .filter(u => u && (u.role === 'consulente' || u.role === 'capo area'));

                                if (assignedStaff.length === 0) {
                                  return <span className="text-[10px] text-muted-foreground italic">Non assegnato</span>;
                                }

                                return assignedStaff.map(user => (
                                  <span key={user?.id} className="text-xs font-medium text-slate-700">
                                    {user?.name}
                                  </span>
                                ));
                              })()}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1 max-w-[200px]">
                              {clientCats.map((cat, i) => (
                                <Badge key={i} variant="outline" className="text-[8px] uppercase font-black border-primary/20 text-primary bg-primary/5 px-1.5 py-0">
                                  {cat}
                                </Badge>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10" onClick={() => openManageModal(client)}>
                                <Settings2 className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:bg-blue-50" onClick={() => handleDuplicateClient(client)} title="Duplica Cliente">
                                <Copy className="h-4 w-4" />
                              </Button>
                              {isSuperadmin && (
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-orange-600 hover:bg-orange-50" onClick={() => handleToggleArchive(client)} title="Archivia Cliente">
                                  <Archive className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {paginatedClients.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={8} className="h-32 text-center text-muted-foreground italic">
                          Nessun cliente trovato corrispondente ai filtri impostati.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="p-4 border-t bg-slate-50/50 flex items-center justify-between">
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-tight">
                    Mostrando da {(currentPage - 1) * pageSize + 1} a {Math.min(currentPage * pageSize, totalResults)} di {totalResults} record
                  </p>
                  <div className="flex items-center gap-2">
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="h-8 w-8" 
                      onClick={() => setCurrentPage(1)} 
                      disabled={currentPage === 1}
                    >
                      <ChevronsLeft className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="h-8 w-8" 
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} 
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <div className="flex items-center gap-1 mx-2">
                      <span className="text-xs font-bold text-slate-700">Pagina</span>
                      <Badge className="bg-primary text-white font-black text-xs h-6 w-6 flex items-center justify-center rounded-md">{currentPage}</Badge>
                      <span className="text-xs font-bold text-slate-700">di {totalPages}</span>
                    </div>
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="h-8 w-8" 
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} 
                      disabled={currentPage === totalPages}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="h-8 w-8" 
                      onClick={() => setCurrentPage(totalPages)} 
                      disabled={currentPage === totalPages}
                    >
                      <ChevronsRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          </TabsContent>

          <TabsContent value="archived" className="space-y-6 m-0 animate-in fade-in duration-500">
            <Card className="shadow-sm border-none">
              <CardHeader className="border-b bg-slate-50/50 flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Archivio Storico Clienti</CardTitle>
                  <CardDescription>Risultati: {totalResults} record trovati.</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Label className="text-[10px] font-black uppercase text-muted-foreground">Mostra:</Label>
                  <Select value={pageSize.toString()} onValueChange={(v) => setPageSize(parseInt(v))}>
                    <SelectTrigger className="h-8 w-[70px] text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="20">20</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/50 h-12">
                      <TableHead className="font-bold">Nome Azienda</TableHead>
                      <TableHead className="font-bold">Indirizzo</TableHead>
                      <TableHead className="font-bold">Città</TableHead>
                      <TableHead className="font-bold">Prov.</TableHead>
                      <TableHead className="font-bold">Contatti</TableHead>
                      <TableHead className="text-right font-bold">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedClients.map((client) => (
                      <TableRow key={client.id} className="opacity-70 grayscale-[0.5]">
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-bold text-sm">{client.name}</span>
                            <span className="text-[10px] font-mono text-muted-foreground uppercase">{client.vatNumber}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs">{client.address}</TableCell>
                        <TableCell className="text-xs">{client.city}</TableCell>
                        <TableCell className="text-xs font-black uppercase">{client.province}</TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <span className="text-[10px]">{client.email}</span>
                            <span className="text-[10px]">{client.phone}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => openManageModal(client)}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            {isSuperadmin && (
                              <>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600 hover:bg-green-50" onClick={() => handleToggleArchive(client)} title="Ripristina Cliente">
                                  <ArchiveRestore className="h-4 w-4" />
                                </Button>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-red-50" title="Elimina Definitivamente">
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent className="rounded-2xl border-none shadow-2xl bg-white p-6">
                                    <AlertDialogHeader>
                                      <div className="flex items-center gap-3 text-destructive mb-2">
                                        <div className="p-3 bg-red-100 rounded-2xl">
                                          <AlertTriangle className="h-6 w-6" />
                                        </div>
                                        <AlertDialogTitle className="text-2xl font-black tracking-tight">Eliminazione Definitiva</AlertDialogTitle>
                                      </div>
                                      <AlertDialogDescription asChild>
                                        <div className="text-sm font-medium text-slate-600 leading-relaxed">
                                          Sei assolutamente sicuro di voler eliminare l'anagrafica di <strong className="text-slate-900">{client.name}</strong>?<br /><br />
                                          Questa azione rimuoverà <strong className="text-red-600">PERMANENTEMENTE</strong> i dati e i documenti.
                                        </div>
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-2xl border-t flex gap-2">
                                      <AlertDialogCancel className="rounded-xl font-bold border-none shadow-none bg-transparent hover:bg-slate-200">Annulla</AlertDialogCancel>
                                      <AlertDialogAction 
                                        className="rounded-xl font-black bg-red-600 hover:bg-red-700 shadow-lg shadow-red-100 px-8"
                                        onClick={() => handleDeletePermanent(client)}
                                      >
                                        Elimina Tutto
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {paginatedClients.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="h-32 text-center text-muted-foreground italic">
                          Nessun cliente archiviato trovato.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
              {/* Pagination Controls for Archived */}
              {totalPages > 1 && (
                <div className="p-4 border-t bg-slate-50/50 flex items-center justify-between">
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-tight">
                    Mostrando da {(currentPage - 1) * pageSize + 1} a {Math.min(currentPage * pageSize, totalResults)} di {totalResults} record
                  </p>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>
                      <ChevronsLeft className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} disabled={currentPage === 1}>
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <div className="flex items-center gap-1 mx-2">
                      <span className="text-xs font-bold text-slate-700">Pagina</span>
                      <Badge className="bg-primary text-white font-black text-xs h-6 w-6 flex items-center justify-center rounded-md">{currentPage}</Badge>
                      <span className="text-xs font-bold text-slate-700">di {totalPages}</span>
                    </div>
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} disabled={currentPage === totalPages}>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}>
                      <ChevronsRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          </TabsContent>
        </Tabs>

        {/* Modal Gestione Cliente */}
        <Dialog open={isManageModalOpen} onOpenChange={setIsManageModalOpen}>
          <DialogContent className="sm:max-w-[1000px] h-[85vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b">
              <DialogTitle className="flex items-center gap-2 text-2xl">
                <Building2 className="h-6 w-6 text-primary" /> 
                Gestione Cliente: {selectedClient?.name}
                {selectedClient?.isArchived && <Badge className="bg-orange-100 text-orange-700 ml-2">ARCHIVIATO</Badge>}
              </DialogTitle>
            </DialogHeader>
            
            <Tabs defaultValue="anagrafica" className="flex-1 flex flex-col min-h-0">
              <div className="px-6 border-b bg-muted/20">
                <TabsList className="bg-transparent border-none p-0 h-12 gap-6">
                  <TabsTrigger value="anagrafica" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2 font-bold">
                    <UserIcon className="h-4 w-4" /> Dati Anagrafici
                  </TabsTrigger>
                  <TabsTrigger value="organigramma" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2 font-bold">
                    <Network className="h-4 w-4" /> Organigramma
                  </TabsTrigger>
                  <TabsTrigger value="documenti" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-bold gap-2">
                    <FileStack className="h-4 w-4" /> Documenti Cliente
                  </TabsTrigger>
                  <TabsTrigger value="lavorazioni" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2 font-bold">
                    <Briefcase className="h-4 w-4" /> Lavorazioni e Verbali
                  </TabsTrigger>
                  <TabsTrigger value="servizi" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-bold gap-2">
                    <ShieldCheck className="h-4 w-4" /> Servizi Attivi
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="flex-1 overflow-hidden">
                <TabsContent value="anagrafica" className="h-full m-0 p-6 overflow-y-auto">
                  <ClientForm formData={formData} setFormData={setFormData} />
                  <div className="mt-8 flex justify-end gap-2">
                    <Button variant="ghost" onClick={() => setIsManageModalOpen(false)}>Annulla</Button>
                    <Button className="px-8 font-bold" onClick={handleSaveClient}>Salva Modifiche</Button>
                  </div>
                </TabsContent>

                <TabsContent value="organigramma" className="h-full m-0 p-0 overflow-hidden">
                  <ScrollArea className="h-full p-6">
                    <div className="space-y-8">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Network className="h-5 w-5 text-primary" />
                          <h3 className="text-lg font-bold">Organigramma Aziendale</h3>
                        </div>
                        <Badge variant="outline" className="font-black">{formData.orgChart?.length || 0} Membri</Badge>
                      </div>

                      <Card className="border-primary/10 shadow-sm bg-primary/5">
                        <CardHeader className="pb-4 border-b bg-white/50">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-sm font-black uppercase flex items-center gap-2">
                              <UserPlus className="h-4 w-4" /> Aggiungi Figura Chiave
                            </CardTitle>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="rounded-xl h-8 font-black text-[9px] uppercase border-primary/20 text-primary bg-white"
                              onClick={() => setIsImportFromTrainingOpen(true)}
                            >
                              <GraduationCap className="h-3.5 w-3.5 mr-1.5" /> Seleziona da Formazione
                            </Button>
                          </div>
                        </CardHeader>
                        <CardContent className="pt-6">
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            <div className="space-y-1.5">
                              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Ruolo (es. RSPP, RLS)</Label>
                              <Input 
                                placeholder="Ruolo..." 
                                className="h-9 bg-white"
                                value={newOrgMember.role}
                                onChange={(e) => setNewOrgMember({...newOrgMember, role: e.target.value})}
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Nome e Cognome</Label>
                              <Input 
                                placeholder="Nome..." 
                                className="h-9 bg-white"
                                value={newOrgMember.name}
                                onChange={(e) => setNewOrgMember({...newOrgMember, name: e.target.value})}
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Attestato Formazione (PDF)</Label>
                              <div className="flex gap-2">
                                <div 
                                  className="flex-1 h-9 bg-white border rounded-md px-3 flex items-center gap-2 text-xs text-muted-foreground cursor-pointer hover:bg-slate-50 truncate"
                                  onClick={() => fileInputRef.current?.click()}
                                >
                                  {newOrgMember.trainingDocName ? (
                                    <><FileCheck className="h-3 w-3 text-green-600" /> {newOrgMember.trainingDocName}</>
                                  ) : (
                                    <><Upload className="h-3 w-3" /> Carica PDF...</>
                                  )}
                                </div>
                                <input type="file" className="hidden" ref={fileInputRef} accept="application/pdf" onChange={handleFileUpload} />
                              </div>
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Telefono</Label>
                              <Input 
                                placeholder="Recapito..." 
                                className="h-9 bg-white"
                                value={newOrgMember.phone}
                                onChange={(e) => setNewOrgMember({...newOrgMember, phone: e.target.value})}
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Email</Label>
                              <Input 
                                placeholder="Indirizzo mail..." 
                                className="h-9 bg-white"
                                value={newOrgMember.email}
                                onChange={(e) => setNewOrgMember({...newOrgMember, email: e.target.value})}
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Data Scadenza Corso</Label>
                              <div className="flex gap-2">
                                <Input 
                                  type="date"
                                  className="h-9 bg-white flex-1"
                                  value={newOrgMember.trainingExpiryDate}
                                  onChange={(e) => setNewOrgMember({...newOrgMember, trainingExpiryDate: e.target.value})}
                                />
                                <Button size="sm" className="h-9 font-bold px-4" onClick={handleAddOrgMember}>Aggiungi</Button>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {(formData.orgChart || []).map((member) => {
                          const isExpired = member.trainingExpiryDate && !isAfter(parseISO(member.trainingExpiryDate), new Date());
                          return (
                            <Card key={member.id} className="group relative overflow-hidden hover:ring-2 ring-primary/20 transition-all">
                              <CardHeader className="pb-2 border-b bg-slate-50/50">
                                <div className="flex items-center justify-between">
                                  <Badge className="bg-primary/10 text-primary border-primary/20 text-[9px] uppercase font-black px-2 py-0">
                                    {member.role}
                                  </Badge>
                                  <div className="flex gap-1">
                                    {member.trainingDocUrl && (
                                      <Button 
                                        variant="ghost" 
                                        size="icon" 
                                        className="h-6 w-6 text-primary"
                                        onClick={() => handleFileDownload(member.trainingDocUrl!, member.trainingDocName || 'Attestato.pdf')}
                                        title="Scarica Attestato PDF"
                                      >
                                        <FileDown className="h-3.5 w-3.5" />
                                      </Button>
                                    )}
                                    <Button 
                                      variant="ghost" 
                                      size="icon" 
                                      className="h-6 w-6 text-primary opacity-0 group-hover:opacity-100 transition-opacity"
                                      onClick={() => handleOpenEditMember(member)}
                                      title="Modifica"
                                    >
                                      <Edit2 className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button 
                                      variant="ghost" 
                                      size="icon" 
                                      className="h-6 w-6 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                                      onClick={() => handleRemoveOrgMember(member.id)}
                                      title="Rimuovi"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                </div>
                                <CardTitle className="text-base font-bold mt-2">{member.name}</CardTitle>
                              </CardHeader>
                              <CardContent className="pt-4 space-y-4">
                                <div className="space-y-2">
                                  {member.phone && (
                                    <div className="flex items-center gap-2 text-xs text-slate-600">
                                      <Phone className="h-3 w-3 text-muted-foreground" /> {member.phone}
                                    </div>
                                  )}
                                  {member.email && (
                                    <div className="flex items-center gap-2 text-xs text-slate-600">
                                      <Mail className="h-3 w-3 text-muted-foreground" /> {member.email}
                                    </div>
                                  )}
                                  {member.trainingExpiryDate && (
                                    <div className={cn(
                                      "flex items-center gap-2 text-[10px] font-black uppercase p-1.5 rounded-lg border",
                                      isExpired ? "bg-red-50 text-red-600 border-red-100" : "bg-green-50 text-green-600 border-green-100"
                                    )}>
                                      {isExpired ? <FileWarning className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                                      Scadenza Corso: {format(parseISO(member.trainingExpiryDate), 'dd/MM/yyyy')}
                                    </div>
                                  )}
                                </div>
                              </CardContent>
                            </Card>
                          );
                        })}
                        {(formData.orgChart || []).length === 0 && (
                          <div className="col-span-full py-12 flex flex-col items-center justify-center text-muted-foreground italic bg-slate-50 border border-dashed rounded-xl">
                            <Network className="h-8 w-8 mb-2 opacity-20" />
                            <p className="text-sm">Nessuna figura chiave registrata per l'organigramma.</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="documenti" className="h-full m-0 p-0 overflow-hidden">
                  <ScrollArea className="h-full p-6">
                    <div className="space-y-8">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <FileStack className="h-5 w-5 text-primary" />
                          <h3 className="text-lg font-bold">Fascicolo Documenti Cliente</h3>
                        </div>
                        <Badge variant="secondary" className="font-black">{(formData.documents || []).length} Allegati</Badge>
                      </div>

                      <Card className="border-dashed border-2 bg-slate-50/50 hover:bg-slate-50 transition-colors cursor-pointer" onClick={() => clientDocsInputRef.current?.click()}>
                        <CardContent className="py-10 flex flex-col items-center justify-center gap-3">
                          <div className="p-4 bg-primary/10 rounded-full text-primary">
                            <Upload className="h-8 w-8" />
                          </div>
                          <div className="text-center">
                            <p className="font-bold text-sm">Trascina qui i file o clicca per sfogliare</p>
                            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest mt-1">PDF, Immagini, Documenti Word (Max 10MB)</p>
                          </div>
                          <input type="file" multiple className="hidden" ref={clientDocsInputRef} onChange={handleClientDocUpload} />
                        </CardContent>
                      </Card>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {(formData.documents || []).map((doc) => (
                          <div key={doc.id} className="flex items-center justify-between p-4 bg-white rounded-xl border border-slate-200 shadow-sm hover:border-primary/30 transition-all group">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="p-2 bg-slate-100 rounded-lg group-hover:bg-primary/10 transition-colors">
                                <Paperclip className="h-5 w-5 text-slate-500 group-hover:text-primary" />
                              </div>
                              <div className="flex flex-col min-w-0">
                                <span className="text-sm font-bold text-slate-700 truncate">{doc.name}</span>
                                <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-semibold">
                                  <span>{doc.size}</span>
                                  <Separator orientation="vertical" className="h-2" />
                                  <span>Caricato il {doc.uploadedAt}</span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1">
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 text-primary"
                                onClick={() => handleFileDownload(doc.url, doc.name)}
                                title="Scarica Documento"
                              >
                                <FileDown className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={() => handleRemoveClientDoc(doc.id)}
                                title="Elimina"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                        {(formData.documents || []).length === 0 && (
                          <div className="col-span-full py-16 flex flex-col items-center justify-center text-muted-foreground italic bg-slate-50/50 border border-dashed rounded-2xl">
                            <FileStack className="h-10 w-10 mb-2 opacity-10" />
                            <p className="text-sm">Nessun documento allegato al fascicolo cliente.</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="lavorazioni" className="h-full m-0 p-0 overflow-hidden">
                  <ScrollArea className="h-full p-6">
                    <div className="space-y-10">
                      <section className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Briefcase className="h-5 w-5 text-primary" />
                            <h3 className="text-lg font-bold">Contratti Acquisiti</h3>
                          </div>
                          <Badge variant="secondary">{jobs.filter(j => j.clientId === selectedClient?.id && !j.id.startsWith('SCD-')).length} Record</Badge>
                        </div>

                        <div className="border rounded-lg overflow-hidden bg-white shadow-sm">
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
                                  <TableCell>
                                    <Badge variant="outline" className="text-[9px] uppercase">{job.type}</Badge>
                                  </TableCell>
                                  <TableCell className="text-right font-bold text-sm">
                                    €{job.value.toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContract(job)}>
                                      <Eye className="h-4 w-4" />
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              ))}
                              {jobs.filter(j => j.clientId === selectedClient?.id && !j.id.startsWith('SCD-')).length === 0 && (
                                <TableRow>
                                  <TableCell colSpan={5} className="h-20 text-center text-muted-foreground italic text-xs">
                                    Nessun contratto attivo o storico trovato.
                                  </TableCell>
                                </TableRow>
                              )}
                            </TableBody>
                          </Table>
                        </div>
                      </section>

                      <section className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <ClipboardCheck className="h-5 w-5 text-orange-600" />
                            <h3 className="text-lg font-bold">Verbali Ispezione Tecnica</h3>
                          </div>
                          <Badge variant="secondary" className="bg-orange-100 text-orange-700">{reports.filter(r => r.clientId === selectedClient?.id).length} Verbali</Badge>
                        </div>

                        <div className="border rounded-lg overflow-hidden bg-white shadow-sm">
                          <Table>
                            <TableHeader className="bg-muted/50">
                              <TableRow>
                                <TableHead className="font-bold text-[10px] uppercase">ID Verbale</TableHead>
                                <TableHead className="font-bold text-[10px] uppercase">Data</TableHead>
                                <TableHead className="font-bold text-[10px] uppercase">Rif. Protocollo</TableHead>
                                <TableHead className="font-bold text-[10px] uppercase">Stato</TableHead>
                                <TableHead className="text-right font-bold text-[10px] uppercase">Azioni</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {reports.filter(r => r.clientId === selectedClient?.id).map(report => (
                                <TableRow key={report.id}>
                                  <TableCell className="font-mono text-xs font-black text-orange-600">{report.id}</TableCell>
                                  <TableCell className="text-xs font-medium">{report.date}</TableCell>
                                  <TableCell className="font-mono text-[10px] text-muted-foreground uppercase">{report.contractId}</TableCell>
                                  <TableCell>
                                    <Badge variant="outline" className="uppercase text-[9px] text-green-600 border-green-200">Finalizzato</Badge>
                                  </TableCell>
                                  <TableCell className="text-right">
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-orange-600" onClick={() => setViewingReport(report)}>
                                      <Eye className="h-4 w-4" />
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              ))}
                              {reports.filter(r => r.clientId === selectedClient?.id).length === 0 && (
                                <TableRow>
                                  <TableCell colSpan={5} className="h-20 text-center text-muted-foreground italic text-xs">
                                    Nessun verbale ispettivo emesso per questo cliente.
                                  </TableCell>
                                </TableRow>
                              )}
                            </TableBody>
                          </Table>
                        </div>
                      </section>
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="servizi" className="h-full m-0 p-0 overflow-hidden">
                  <ScrollArea className="h-full p-6">
                    <div className="space-y-6">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="h-5 w-5 text-green-600" />
                        <h3 className="text-lg font-bold">Servizi Attivi a Contratto</h3>
                      </div>

                      <div className="border rounded-lg overflow-hidden bg-white shadow-sm">
                        <Table>
                          <TableHeader className="bg-muted/50">
                            <TableRow>
                              <TableHead className="font-bold text-[10px] uppercase">Servizio</TableHead>
                              <TableHead className="font-bold text-[10px] uppercase text-center">Data Firma</TableHead>
                              <TableHead className="font-bold text-[10px] uppercase text-center">Scadenza</TableHead>
                              <TableHead className="font-bold text-[10px] uppercase text-right">Rif. Protocollo</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {jobs.filter(j => j.clientId === selectedClient?.id && !j.id.startsWith('SCD-')).flatMap(j => (j.items || []).map((it, idx) => (
                              <TableRow key={`${j.id}-${idx}`}>
                                <TableCell className="text-sm font-bold">{it.name}</TableCell>
                                <TableCell className="text-center text-xs">{j.startDate}</TableCell>
                                <TableCell className="text-center text-xs">{j.endDate}</TableCell>
                                <TableCell className="text-right font-mono text-[10px] text-primary uppercase">{j.id}</TableCell>
                              </TableRow>
                            )))}
                          </TableBody>
                        </Table>
                      </div>
                    </div>
                  </ScrollArea>
                </TabsContent>
              </div>
            </Tabs>
          </DialogContent>
        </Dialog>

        {/* Modal Visualizzazione Verbale */}
        <Dialog open={!!viewingReport} onOpenChange={(open) => !open && setViewingReport(null)}>
          <DialogContent className="sm:max-w-[950px] max-h-[90vh] flex flex-col p-0 overflow-hidden rounded-2xl">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight flex items-center gap-3">
                    <ClipboardCheck className="h-6 w-6 text-primary" />
                    Verbale Ispezione {viewingReport?.id}
                  </DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary mt-1">
                    Eseguito il {viewingReport?.date} da {users.find(u => u.id === viewingReport?.inspectorId)?.name}
                  </DialogDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" className="gap-2 font-bold border-green-200 text-green-600" onClick={handleShareReportWhatsApp}>
                    <MessageSquare className="h-4 w-4" /> WhatsApp
                  </Button>
                  <Button variant="outline" size="sm" className="gap-2 font-bold" onClick={handleDownloadReportPdf} disabled={isExporting}>
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Scarica PDF
                  </Button>
                </div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto p-8 bg-slate-100/30">
              <div className="max-w-4xl mx-auto space-y-8">
                <div className="bg-white shadow-xl border p-12 text-slate-800 space-y-10 min-h-[1000px] relative rounded-lg">
                  <div className="flex justify-between items-start border-b-2 border-primary pb-6">
                    <div className="space-y-1">
                      {logo && <img src={logo.imageUrl} alt="Logo" width="140" className="mb-2 object-contain" />}
                      <h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2>
                      <p className="text-[10px] leading-relaxed font-medium">
                        Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                        P.IVA 01787260767 - Numero Verde 800980404
                      </p>
                    </div>
                    <div className="text-right">
                      <h1 className="text-2xl font-black uppercase tracking-tighter">Verbale Ispezione</h1>
                      <p className="text-sm font-bold text-muted-foreground">ID: {viewingReport?.id}</p>
                      <p className="text-[10px] font-bold">Data: {viewingReport?.date}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-12">
                    <div className="space-y-3">
                      <h3 className="text-[10px] font-black uppercase tracking-widest text-primary border-b pb-1">Dati Committente</h3>
                      <div className="space-y-0.5">
                        {(() => {
                          const client = clients.find(c => c.id === viewingReport?.clientId) || 
                                         clients.find(c => jobs.find(j => j.id === viewingReport?.contractId)?.clientId === c.id);
                          return (
                            <>
                              <p className="text-sm font-black text-slate-800">{client?.name || "N/D"}</p>
                              <p className="text-xs text-slate-600">{client?.address}, {client?.city} ({client?.province})</p>
                              <p className="text-xs font-mono text-muted-foreground uppercase">P.IVA: {client?.vatNumber}</p>
                            </>
                          );
                        })()}
                      </div>
                    </div>
                    <div className="space-y-3 text-right">
                      <h3 className="text-[10px] font-black uppercase tracking-widest text-primary border-b pb-1">Riferimenti Tecnici</h3>
                      <p className="text-xs font-medium">Protocollo: <span className="font-mono font-bold text-primary uppercase">{viewingReport?.contractId}</span></p>
                      <p className="text-xs font-medium">Ispettore: <span className="font-bold">{users.find(u => u.id === viewingReport?.inspectorId)?.name}</span></p>
                    </div>
                  </div>

                  {viewingReport?.inspectionData?.checklist && (
                    <div className="space-y-4">
                      <h3 className="text-[10px] font-black uppercase tracking-widest text-primary border-b pb-1">Verifiche di Conformità</h3>
                      <div className="grid gap-2">
                        {viewingReport.inspectionData.checklist.map((item, i) => (
                          <div key={i} className="flex items-center justify-between text-xs py-2 px-3 bg-slate-50/50 border rounded-lg">
                            <span className="flex-1 pr-4 font-medium text-slate-700">{item.label}</span>
                            <Badge variant="outline" className={cn(
                              "uppercase text-[8px] font-black px-3 py-0.5",
                              item.status === 'conforme' ? "bg-green-100 text-green-700 border-green-200" :
                              item.status === 'non_conforme' ? "bg-red-100 text-red-700 border-red-200" : "bg-slate-100 text-slate-500"
                            )}>
                              {item.status.replace('_', ' ')}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {((viewingReport?.inspectionData?.tamponi?.length || 0) > 0 || 
                    (viewingReport?.inspectionData?.prelieviAcqua?.length || 0) > 0 || 
                    (viewingReport?.inspectionData?.prelieviAlimenti?.length || 0) > 0) && (
                    <div className="space-y-4">
                      <h3 className="text-[10px] font-black uppercase tracking-widest text-primary border-b pb-1">Campionamenti Eseguiti</h3>
                      <div className="space-y-6">
                        {(viewingReport?.inspectionData?.tamponi?.length || 0) > 0 && (
                          <div className="space-y-2">
                            <p className="text-[9px] font-black uppercase text-muted-foreground flex items-center gap-2"><FlaskConical className="h-3 w-3 text-primary" /> Tamponi</p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              {viewingReport?.inspectionData?.tamponi.map((t, i) => (
                                <div key={i} className="p-3 bg-slate-50/50 rounded-xl border text-[10px] flex justify-between items-start">
                                  <div>
                                    <p className="font-black text-slate-800">{t.analysisName}</p>
                                    <p className="italic text-muted-foreground mt-0.5 font-medium">{t.pointDescription}</p>
                                  </div>
                                  <span className="bg-white px-2 py-0.5 rounded border text-[8px] font-bold">Ore {t.time}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {(viewingReport?.inspectionData?.prelieviAcqua?.length || 0) > 0 && (
                          <div className="space-y-2">
                            <p className="text-[9px] font-black uppercase text-blue-600 flex items-center gap-2"><Droplets className="h-4 w-4" /> Analisi Matrice Acqua</p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              {viewingReport?.inspectionData?.prelieviAcqua.map((w, i) => (
                                <div key={i} className="p-3 bg-blue-50/30 rounded-xl border border-blue-100 text-[10px] flex justify-between items-start">
                                  <div>
                                    <p className="font-black text-blue-800">{w.analysisName}</p>
                                    <p className="italic text-blue-600/70 mt-0.5 font-medium">{w.pointDescription}</p>
                                  </div>
                                  <div className="flex flex-col items-end gap-1">
                                    <span className="bg-white px-2 py-0.5 rounded border border-blue-100 text-[8px] font-black text-blue-600">{w.temperature} &deg;C</span>
                                    <span className="text-[8px] font-bold text-blue-500">Ore {w.time}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {(viewingReport?.inspectionData?.prelieviAlimenti?.length || 0) > 0 && (
                          <div className="space-y-2">
                            <p className="text-[9px] font-black uppercase text-orange-600 flex items-center gap-2"><Pizza className="h-4 w-4" /> Matrici Alimentari</p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              {viewingReport?.inspectionData?.prelieviAlimenti.map((a, i) => (
                                <div key={i} className="p-3 bg-orange-50/30 rounded-xl border border-orange-100 text-[10px] flex justify-between items-start">
                                  <div>
                                    <p className="font-black text-orange-800">{a.analysisName}</p>
                                    <p className="italic text-orange-600/70 mt-0.5 font-medium">{a.pointDescription}</p>
                                  </div>
                                  <span className="bg-white px-2 py-0.5 rounded border border-orange-100 text-[8px] font-bold text-orange-600">Ore {a.time}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="space-y-4">
                    <h3 className="text-[10px] font-black uppercase tracking-widest text-primary border-b pb-1">Osservazioni e Prescrizioni</h3>
                    <div className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700 font-medium bg-slate-50/30 p-4 rounded-xl border border-dashed">
                      {viewingReport?.content}
                    </div>
                  </div>

                  <div className="mt-12 pt-12 flex justify-between gap-12 border-t border-dashed border-slate-300">
                    <div className="flex-1 pt-2">
                      <p className="text-[8px] font-black uppercase text-muted-foreground mb-8">Il Committente (Timbro e Firma)</p>
                      {viewingReport?.signature?.data && <img src={viewingReport.signature.data} alt="Firma" className="h-16 object-contain" />}
                      {viewingReport?.signature?.method === 'otp' && viewingReport.signature.otpDetails && (
                        <div className="text-[9px] font-bold text-green-600 italic p-4 bg-green-50 rounded-2xl border border-green-100 space-y-1">
                          <p className="flex items-center gap-2"><Smartphone className="h-4 w-4" /> Validato tramite OTP WhatsApp</p>
                          <p className="text-slate-500 font-bold opacity-70">Transazione: {viewingReport.signature.otpDetails.timestamp ? format(parseISO(viewingReport.signature.otpDetails.timestamp), 'dd/MM/yyyy HH:mm') : 'N/D'}</p>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 pt-2 text-right">
                      <p className="text-[8px] font-black uppercase text-muted-foreground mb-8">L'Ispettore Chemichal S.p.A.</p>
                      <p className="text-xs font-bold text-slate-800">{users.find(u => u.id === viewingReport?.inspectorId)?.name}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter className="p-6 border-t bg-slate-50/50">
              <Button variant="outline" className="font-bold rounded-xl px-8" onClick={() => setViewingReport(null)}>
                Chiudi Anteprima
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Visualizzazione Contratto (Preview completa) */}
        <Dialog open={!!viewingContract} onOpenChange={(open) => !open && setViewingContract(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div>
                  <div>
                    <div className="flex items-center gap-3">
                      <DialogTitle className="text-2xl font-black tracking-tight">Protocollo {viewingContract?.id}</DialogTitle>
                    </div>
                    <DialogDescription className="font-bold text-xs uppercase text-sidebar-foreground tracking-wide flex items-center gap-1.5 mt-1">
                      <Building2 className="h-3 w-3" />
                      {selectedClient?.name}
                    </DialogDescription>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Button variant="outline" size="sm" className="gap-2 font-black text-[10px] uppercase rounded-xl h-10 px-5 shadow-sm bg-white" onClick={handleDownloadContractPdf} disabled={isExporting}>
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Scarica PDF
                  </Button>
                </div>
              </div>
            </DialogHeader>
            {viewingContract && (
              <Tabs defaultValue="anteprima" className="flex-1 flex flex-col overflow-hidden">
                <div className="px-8 bg-white border-b shadow-sm relative z-10">
                  <TabsList className="bg-transparent h-14 p-0 gap-8">
                    <TabsTrigger value="anteprima" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><Eye className="h-4 w-4" /> Documento</TabsTrigger>
                    
                    {viewingContract.items?.some(item => (item.trainees?.length || 0) > 0) && (
                      <TabsTrigger value="formazione" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2">
                        <GraduationCap className="h-4 w-4" /> Corsisti
                      </TabsTrigger>
                    )}

                    <TabsTrigger value="lavorazioni" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><LayoutGrid className="h-4 w-4" /> Pianificazione</TabsTrigger>
                    <TabsTrigger value="pagamenti" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><Wallet className="h-4 w-4" /> Pagamenti</TabsTrigger>
                    <TabsTrigger value="allegati" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><Paperclip className="h-4 w-4" /> Allegati</TabsTrigger>
                    <TabsTrigger value="chat" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-black text-xs uppercase tracking-widest gap-2"><MessageSquare className="h-4 w-4" /> Chat</TabsTrigger>
                  </TabsList>
                </div>
                <div className="flex-1 overflow-hidden bg-slate-100/50">
                  <TabsContent value="anteprima" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-4xl mx-auto py-10">
                      <div className="bg-white shadow-xl mx-auto p-16 min-h-[1100px] border border-slate-200 max-w-[800px] text-slate-800 flex flex-col relative rounded-lg">
                        <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
                        <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
                          <div className="space-y-2">{logo && <img src={logo.imageUrl} alt="Logo" width="140" className="mb-4 object-contain" />}<h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2><p className="text-[10px] leading-relaxed text-slate-500 font-bold max-w-[250px]">Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />P.IVA 01787260767 - Numero Verde 800980404</p></div>
                          <div className="text-right space-y-1"><h1 className="text-4xl font-black tracking-tighter uppercase text-slate-900">Contratto</h1><p className="text-sm font-black text-primary uppercase">RIF: {viewingContract?.id}</p><p className="text-[10px] font-bold text-slate-400">Emesso il {viewingContract?.startDate}</p></div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-12 mb-12">
                          <div className="space-y-3">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Committente</h3>
                            <div className="space-y-0.5">
                              <p className="text-lg font-black text-slate-800">{selectedClient?.name}</p>
                              <p className="text-xs text-slate-500 font-medium">{selectedClient?.address}, {selectedClient?.city}</p>
                              <p className="text-[10px] font-mono text-muted-foreground uppercase">P.IVA: {selectedClient?.vatNumber}</p>
                            </div>
                          </div>
                          <div className="space-y-3 text-right">
                            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Referente Chemichal</h3>
                            <p className="text-sm font-black text-slate-800">{users.find(u => u.id === viewingContract?.createdBy)?.name}</p>
                          </div>
                        </div>

                        <div className="border rounded-xl overflow-hidden mb-8">
                          <Table>
                            <TableHeader className="bg-slate-50">
                              <TableRow>
                                <TableHead className="text-[10px] font-black uppercase py-4 pl-6">Servizio</TableHead>
                                <TableHead className="text-[10px] font-black text-right uppercase">Prezzo Unit.</TableHead>
                                <TableHead className="text-[10px] font-black text-center uppercase">Qtà</TableHead>
                                <TableHead className="text-[10px] font-black text-right uppercase pr-6">Totale</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {viewingContract?.items?.map((item, idx) => {
                                const sDetail = services.find(s => s.id === item.serviceId);
                                return (
                                  <TableRow key={idx} className="border-b border-slate-100 last:border-0">
                                    <TableCell className="text-xs font-black py-5 pl-6">
                                      {item.name}
                                      <div className="flex gap-1 mt-1">
                                        {sDetail?.category && <Badge variant="outline" className="text-[7px] h-3 px-1.5 border-primary/20 text-primary font-black uppercase bg-primary/5">{sDetail.category}</Badge>}
                                      </div>
                                    </TableCell>
                                    <TableCell className="text-xs text-right font-medium text-slate-600">€{item.price.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>
                                    <TableCell className="text-xs text-center font-bold">{item.qty}</TableCell>
                                    <TableCell className="text-xs text-right font-black pr-6">€{(item.price * item.qty).toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        </div>

                        <div className="mt-auto space-y-3 bg-slate-50 p-8 rounded-2xl border-2 border-dashed">
                          <div className="flex justify-between items-center text-xs font-bold text-slate-500"><span className="uppercase tracking-widest">Subtotale Imponibile</span><span>€{contractFinancials.subtotal.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>
                          <div className="flex justify-between items-center text-xs font-bold text-slate-500"><span className="uppercase tracking-widest">IVA 22%</span><span>€{contractFinancials.tax.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>
                          {viewingContract?.discount > 0 && <div className="flex justify-between items-center text-xs font-black text-red-600"><span className="uppercase tracking-widest">Sconto Commerciale</span><span>- €{viewingContract.discount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>}
                          <Separator className="my-4 bg-slate-200" />
                          <div className="flex justify-between items-center"><span className="text-lg font-black uppercase tracking-tighter text-slate-900">Importo Totale</span><span className="text-3xl font-black text-primary tracking-tighter">€{contractFinancials.total.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span></div>
                        </div>

                        <div className="mt-16 pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200">
                          <div className="flex-1">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12">Firma del Committente</p>
                            {viewingContract?.signature?.data && <img src={viewingContract.signature.data} alt="Firma" className="h-16 object-contain" />}
                            {viewingContract?.signature?.method === 'otp' && viewingContract.signature.otpDetails && (
                              <div className="text-[10px] font-black text-green-600 italic p-4 bg-green-50 rounded-2xl border border-green-100 space-y-1">
                                <p className="flex items-center gap-2"><Smartphone className="h-4 w-4" /> Validato tramite OTP WhatsApp</p>
                                <p className="text-slate-500 font-bold opacity-70">Transazione: {format(parseISO(viewingContract.signature.otpDetails.timestamp), 'dd/MM/yyyy HH:mm')}</p>
                              </div>
                            )}
                          </div>
                          <div className="flex-1 text-right">
                            <p className="text-[9px] font-black uppercase text-slate-400 mb-12">L'Incaricato Chemichal S.p.A.</p>
                            <p className="text-sm font-black text-slate-800">{users.find(u => u.id === viewingContract?.createdBy)?.name}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="formazione" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-5xl mx-auto space-y-8">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-3 bg-primary text-white rounded-2xl shadow-lg">
                            <GraduationCap className="h-8 w-8" />
                          </div>
                          <div>
                            <h3 className="text-2xl font-black tracking-tight text-slate-800">Anagrafiche Partecipanti</h3>
                            <p className="text-sm text-muted-foreground font-medium">Dettaglio dei corsisti registrati per i servizi di formazione.</p>
                          </div>
                        </div>
                        <Button variant="outline" size="sm" className="gap-2 font-black text-[10px] uppercase rounded-xl h-10 px-5 shadow-sm bg-white" onClick={handleDownloadTraineesPdf} disabled={isExportingTrainees}>
                          {isExportingTrainees ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Scarica Elenco
                        </Button>
                      </div>

                      <div className="grid gap-8">
                        {viewingContract.items?.filter(item => (item.trainees?.length || 0) > 0).map((item, sIdx) => (
                          <div key={sIdx} className="space-y-4">
                            <div className="flex items-center justify-between border-b pb-2">
                              <h4 className="font-black text-primary uppercase tracking-widest text-sm flex items-center gap-2">
                                <ShieldCheck className="h-4 w-4" /> {item.name}
                              </h4>
                              <Badge variant="outline" className="font-bold">{item.trainees?.length} Iscritti</Badge>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                              {item.trainees?.map((t, tIdx) => (
                                <Card key={tIdx} className="border-none shadow-sm hover:ring-2 ring-primary/10 transition-all bg-white">
                                  <CardHeader className="bg-slate-50/50 border-b pb-3 pt-4 px-4">
                                    <CardTitle className="text-sm font-black text-slate-800 uppercase truncate">{t.name}</CardTitle>
                                  </CardHeader>
                                  <CardContent className="p-4 space-y-2 text-[10px] font-medium text-slate-600">
                                    <p className="flex items-center gap-1.5"><Calendar className="h-3 w-3" /> {formatDateSafe(t.birthDate)} a {t.birthPlace || 'N/D'}</p>
                                    {t.email && <p className="flex items-center gap-1.5"><Mail className="h-3 w-3" /> {t.email}</p>}
                                    {t.phone && <p className="flex items-center gap-1.5"><Phone className="h-3 w-3" /> {t.phone}</p>}
                                  </CardContent>
                                </Card>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="lavorazioni" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-5xl mx-auto space-y-8">
                      <h3 className="text-xl font-black tracking-tight text-slate-800 uppercase tracking-widest">Pianificazione Operativa</h3>
                      <div className="grid gap-4">
                        {viewingContract.items?.map((item, idx) => (
                          <Card key={idx} className="overflow-hidden border-none shadow-sm bg-white">
                            <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                              <div className="flex items-center gap-4">
                                <div className="p-3 bg-slate-100 rounded-2xl text-slate-500">
                                  <ClipboardCheck className="h-6 w-6" />
                                </div>
                                <div className="space-y-1">
                                  <p className="font-black text-slate-800 leading-tight">{item.name}</p>
                                  <div className="flex items-center gap-3">
                                    <Badge variant="outline" className="text-[9px] font-black uppercase">QTÀ {item.qty}</Badge>
                                    <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1"><Clock className="h-3 w-3" /> Scadenza: {formatDateSafe(item.plannedDeadline || viewingContract.endDate)}</span>
                                  </div>
                                </div>
                              </div>
                              <Badge className="uppercase text-[9px] font-black">{item.status || 'pending'}</Badge>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="pagamenti" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-5xl mx-auto space-y-10">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <Card className="border-none shadow-sm bg-white p-6">
                          <p className="text-[10px] font-black uppercase text-slate-500 mb-2">Valore Contratto</p>
                          <p className="text-3xl font-black text-slate-800">€{contractFinancials.total.toLocaleString('it-IT')}</p>
                        </Card>
                        <Card className="border-none shadow-sm bg-white p-6">
                          <p className="text-[10px] font-black uppercase text-green-600 mb-2">Incassato</p>
                          <p className="text-3xl font-black text-green-600">€{contractFinancials.paid.toLocaleString('it-IT')}</p>
                        </Card>
                        <Card className="border-none shadow-sm bg-white p-6">
                          <p className="text-[10px] font-black uppercase text-red-600 mb-2">Residuo</p>
                          <p className="text-3xl font-black text-red-600">€{contractFinancials.remaining.toLocaleString('it-IT')}</p>
                        </Card>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="allegati" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-4xl mx-auto space-y-12">
                      <div className="space-y-6">
                        <h3 className="font-black text-xl uppercase tracking-tight text-slate-800">Note & Istruzioni Operative</h3>
                        <div className="p-6 bg-white rounded-3xl border-2 border-dashed text-sm font-medium text-slate-600 italic">
                          {viewingContract.officeNotes || "Nessuna istruzione aggiuntiva salvata per questa commessa."}
                        </div>
                      </div>
                      <div className="space-y-8">
                        <h3 className="font-black text-xl uppercase tracking-tight text-slate-800">Documenti Allegati</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {(viewingContract.attachments || []).map((file, i) => (
                            <div key={i} className="flex items-center justify-between p-5 bg-white border border-slate-100 rounded-3xl shadow-sm group">
                              <div className="flex items-center gap-4">
                                <FileText className="h-6 w-6 text-slate-400" />
                                <div className="flex flex-col">
                                  <span className="text-sm font-black text-slate-700 truncate max-w-[180px]">{file.name}</span>
                                  <span className="text-[10px] text-muted-foreground uppercase font-black">{file.size}</span>
                                </div>
                              </div>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                onClick={() => handleFileDownload(file.url!, file.name)}
                                title="Scarica Documento"
                              >
                                <FileDown className="h-5 w-5" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="chat" className="h-full m-0 p-8 flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto mb-6 pr-4 space-y-6 max-w-4xl mx-auto w-full">
                      {(viewingContract.internalMessages || []).map((msg, i) => (
                        <div key={i} className={cn("flex flex-col max-w-[85%]", msg.authorId === currentUserProfile?.id ? "ml-auto items-end" : "mr-auto items-start")}>
                          <div className={cn("px-5 py-4 rounded-3xl shadow-sm text-sm font-medium", msg.authorId === currentUserProfile?.id ? "bg-primary text-white rounded-tr-none" : "bg-white text-slate-700 rounded-tl-none")}>{msg.text}</div>
                          <p className="text-[9px] text-slate-400 font-bold uppercase mt-1 px-2">{msg.date}</p>
                        </div>
                      ))}
                    </div>
                  </TabsContent>
                </div>
              </Tabs>
            )}
            <DialogFooter className="p-8 border-t bg-slate-50/50">
              <Button variant="outline" className="font-black text-xs uppercase rounded-2xl h-12 px-12" onClick={() => setViewingContract(null)}>Chiudi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Hidden Container per PDF Report */}
        {viewingReport && (
          <div className="fixed -left-[2000px] top-0 pointer-events-none">
            <div id="client-report-export-container" className="bg-white p-12 w-[800px] text-slate-800 flex flex-col min-h-[1100px]">
              <div className="flex justify-between items-start border-b-2 border-primary pb-6">
                <div className="space-y-1">
                  {logo && <img src={logo.imageUrl} alt="Logo" width="140" className="mb-2 object-contain" />}
                  <h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2>
                  <p className="text-[10px] leading-relaxed font-medium">
                    Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                    P.IVA 01787260767 - Numero Verde 800980404
                  </p>
                </div>
                <div className="text-right">
                  <h1 className="text-2xl font-black uppercase tracking-tighter">Verbale Ispezione</h1>
                  <p className="text-sm font-bold text-muted-foreground">ID: {viewingReport.id}</p>
                  <p className="text-[10px] font-bold">Data: {viewingReport.date}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-12 mt-8">
                <div className="space-y-3">
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-primary border-b pb-1">Committente</h3>
                  <div className="text-xs">
                    {(() => {
                      const client = clients.find(c => c.id === viewingReport.clientId) || 
                                     clients.find(c => jobs.find(j => j.id === viewingReport.contractId)?.clientId === c.id);
                      return (
                        <>
                          <p className="font-black text-slate-800">{client?.name || "N/D"}</p>
                          <p className="text-slate-600">{client?.address}, {client?.city}</p>
                          <p className="font-mono text-muted-foreground uppercase">P.IVA: {client?.vatNumber}</p>
                        </>
                      );
                    })()}
                  </div>
                </div>
                <div className="text-right space-y-3">
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-primary border-b pb-1">Riferimenti</h3>
                  <p className="text-xs">Protocollo: <span className="font-mono font-bold uppercase">{viewingReport.contractId}</span></p>
                  <p className="text-xs">Ispettore: <span className="font-bold">{users.find(u => u.id === viewingReport.inspectorId)?.name}</span></p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Hidden Containers per PDF Contratto e Corsisti */}
        {viewingContract && (
          <div className="fixed -left-[2000px] top-0 pointer-events-none">
            <div id="client-contract-export-container" className="bg-white p-16 w-[800px] text-slate-800 flex flex-col min-h-[1100px]">
              <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
              <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
                <div className="space-y-2">{logo && <img src={logo.imageUrl} alt="Logo" width="140" className="mb-4 object-contain" />}<h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2><p className="text-[10px] font-bold">Vico III° Santa Sofia, snc 85032 Teana (PZ)</p></div>
                <div className="text-right"><h1 className="text-4xl font-black tracking-tighter uppercase">Contratto</h1><p className="text-sm font-black text-primary uppercase">RIF: {viewingContract.id}</p></div>
              </div>
              <div className="grid grid-cols-2 gap-12 mb-12">
                <div><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1">Committente</h3><p className="text-lg font-black">{selectedClient?.name}</p><p className="text-xs">{selectedClient?.address}, {selectedClient?.city}</p></div>
                <div className="text-right"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1">Referente</h3><p className="text-sm font-black">{users.find(u => u.id === viewingContract.createdBy)?.name}</p></div>
              </div>
              <Table>
                <TableHeader className="bg-slate-50"><TableRow><TableHead className="font-black text-[10px]">Servizio</TableHead><TableHead className="font-black text-[10px] text-right">Unitario</TableHead><TableHead className="font-black text-[10px] text-center">Qtà</TableHead><TableHead className="font-black text-[10px] text-right">Totale</TableHead></TableRow></TableHeader>
                <TableBody>
                  {viewingContract.items?.map((item, idx) => (
                    <TableRow key={idx}><TableCell className="text-xs font-black">{item.name}</TableCell><TableCell className="text-xs text-right">€{item.price.toLocaleString('it-IT')}</TableCell><TableCell className="text-xs text-center">{item.qty}</TableCell><TableCell className="text-xs text-right font-black">€{(item.price * item.qty).toLocaleString('it-IT')}</TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="mt-auto p-8 bg-slate-50 border-2 border-dashed space-y-2">
                <div className="flex justify-between text-xs font-bold"><span>Subtotale</span><span>€{contractFinancials.subtotal.toLocaleString('it-IT')}</span></div>
                <div className="flex justify-between text-lg font-black"><span>TOTALE</span><span>€{contractFinancials.total.toLocaleString('it-IT')}</span></div>
              </div>
            </div>

            <div id="client-trainees-export-container" className="bg-white p-16 w-[800px] text-slate-800 flex flex-col min-h-[1100px]">
              <h1 className="text-2xl font-black mb-8 border-b-2 border-primary pb-2 uppercase">Elenco Partecipanti Formazione</h1>
              {viewingContract.items?.filter(it => (it.trainees?.length || 0) > 0).map((item, idx) => (
                <div key={idx} className="mb-8">
                  <h4 className="font-black text-sm uppercase text-primary mb-4">{item.name}</h4>
                  <Table>
                    <TableHeader className="bg-slate-50"><TableRow><TableHead className="font-black text-[10px]">Nominativo</TableHead><TableHead className="font-black text-[10px]">Data Nascita</TableHead><TableHead className="font-black text-[10px]">Mansione</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {item.trainees?.map((t, tIdx) => (
                        <TableRow key={tIdx}><TableCell className="text-xs font-bold">{t.name}</TableCell><TableCell className="text-xs">{formatDateSafe(t.birthDate)}</TableCell><TableCell className="text-xs">{t.jobRole}</TableCell></TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Modal Modifica Membro Organigramma */}
        <Dialog open={isEditOrgMemberOpen} onOpenChange={setIsEditOrgMemberOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Edit2 className="h-5 w-5 text-primary" /> Modifica Figura Organigramma
              </DialogTitle>
            </DialogHeader>
            {editingOrgMember && (
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold uppercase text-muted-foreground">Ruolo</Label>
                    <Input 
                      value={editingOrgMember.role} 
                      onChange={e => setEditingOrgMember({...editingOrgMember, role: e.target.value})} 
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold uppercase text-muted-foreground">Nome e Cognome</Label>
                    <Input 
                      value={editingOrgMember.name} 
                      onChange={e => setEditingOrgMember({...editingOrgMember, name: e.target.value})} 
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold uppercase text-muted-foreground">Attestato Formazione (PDF)</Label>
                    <div className="flex gap-2">
                      <div 
                        className="flex-1 h-10 bg-slate-50 border rounded-md px-3 flex items-center gap-2 text-xs text-muted-foreground cursor-pointer hover:bg-slate-100 truncate"
                        onClick={() => editFileInputRef.current?.click()}
                      >
                        {editingOrgMember.trainingDocName ? (
                          <><FileCheck className="h-4 w-4 text-green-600" /> {editingOrgMember.trainingDocName}</>
                        ) : (
                          <><Upload className="h-4 w-4" /> Carica PDF...</>
                        )}
                      </div>
                      <input type="file" className="hidden" ref={editFileInputRef} accept="application/pdf" onChange={handleEditFileUpload} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-muted-foreground">Telefono</Label>
                      <Input 
                        value={editingOrgMember.phone} 
                        onChange={e => setEditingOrgMember({...editingOrgMember, phone: e.target.value})} 
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-muted-foreground">Email</Label>
                      <Input 
                        value={editingOrgMember.email} 
                        onChange={e => setEditingOrgMember({...editingOrgMember, email: e.target.value})} 
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold uppercase text-muted-foreground">Scadenza Corso</Label>
                    <Input 
                      type="date"
                      value={editingOrgMember.trainingExpiryDate} 
                      onChange={e => setEditingOrgMember({...editingOrgMember, trainingExpiryDate: e.target.value})} 
                    />
                  </div>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsEditOrgMemberOpen(false)}>Annulla</Button>
              <Button onClick={handleSaveOrgMemberEdit} className="font-bold px-8">Salva Modifiche</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Selezione da Formazione */}
        <Dialog open={isImportFromTrainingOpen} onOpenChange={setIsImportFromTrainingOpen}>
          <DialogContent className="sm:max-w-[600px] max-h-[80vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b bg-primary/5">
              <DialogTitle className="flex items-center gap-2">
                <GraduationCap className="h-6 w-6 text-primary" /> Importa da Formazione Programmata
              </DialogTitle>
              <DialogDescription>Seleziona un corsista registrato negli scadenziari per questo cliente.</DialogDescription>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-6">
                {scheduledTrainingForClient.map((course, cIdx) => (
                  <div key={cIdx} className="space-y-3">
                    <div className="flex items-center justify-between border-b pb-1">
                      <span className="text-[10px] font-black uppercase text-primary tracking-widest">{course.courseName}</span>
                      <Badge variant="outline" className="text-[9px] bg-white text-orange-600 border-orange-200 uppercase font-black">
                        Scadenza: {format(parseISO(course.expiryDate), 'dd/MM/yyyy')}
                      </Badge>
                    </div>
                    <div className="grid gap-2">
                      {course.trainees.map((t, tIdx) => (
                        <div 
                          key={`${cIdx}-${tIdx}`} 
                          className="flex items-center justify-between p-3 bg-white border rounded-xl hover:ring-2 ring-primary/10 cursor-pointer transition-all shadow-sm"
                          onClick={() => handleImportTrainee(t, course.courseName, course.expiryDate)}
                        >
                          <div>
                            <p className="text-sm font-bold text-slate-700 uppercase">{t.name}</p>
                            <p className="text-[10px] text-muted-foreground font-medium">{t.jobRole || 'Mansione non specificata'}</p>
                          </div>
                          <Button variant="ghost" size="sm" className="h-8 w-8 text-primary">
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
                {scheduledTrainingForClient.length === 0 && (
                  <div className="py-12 flex flex-col items-center justify-center text-muted-foreground italic bg-slate-50 border border-dashed rounded-2xl">
                    <GraduationCap className="h-10 w-10 mb-2 opacity-10" />
                    <p className="text-sm">Nessuna formazione programmata trovata per questo cliente.</p>
                  </div>
                )}
              </div>
            </div>
            <DialogFooter className="p-4 border-t bg-slate-50/50">
              <Button variant="ghost" onClick={() => setIsImportFromTrainingOpen(false)}>Chiudi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
