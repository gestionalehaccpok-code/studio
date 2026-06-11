
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  Beaker, 
  FlaskConical, 
  Droplets, 
  Pizza, 
  Search, 
  Plus, 
  ListChecks, 
  Save, 
  Trash2, 
  Eye, 
  Calendar, 
  MapPin, 
  Clock, 
  Loader2, 
  Archive, 
  X, 
  PackagePlus, 
  Printer, 
  Settings2, 
  Check, 
  FileDown, 
  FolderPlus,
  ChevronUp,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  Briefcase,
  BarChart3,
  CalendarDays,
  RefreshCw,
  LayoutGrid,
  TrendingUp,
  ListIcon,
  ArrowRight,
  ClipboardCheck
} from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser } from "@/firebase";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO, isWithinInterval, startOfDay, endOfDay, startOfMonth, endOfMonth } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useLab } from "@/lib/contexts/LabContext";
import { useInspections } from "@/lib/contexts/InspectionsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LabSample, ShipmentList, AnalysisType, ListStatus, ChecklistTemplate, OperationalChecklistItem } from "@/lib/types";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { downloadPdf } from "@/lib/pdf-export";
import { cn } from "@/lib/utils";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";

export default function LaboratoryPage() {
  const { jobs: allJobs } = useJobs();
  const { clients: allClients } = useClients();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const { shipmentLists, addShipmentList, updateShipmentList, deleteShipmentList, addSamplesToList } = useLab();
  const { reports, updateReport } = useInspections();
  const { companySettings, checklistTemplates } = useServices();
  const { toast } = useToast();
  const router = useRouter();
  
  const [selectedSamples, setSelectedSamples] = useState<string[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const [isListModalOpen, setIsListModalOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedList, setSelectedList] = useState<ShipmentList | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [activeListTab, setActiveListTab] = useState<'active' | 'archived'>('active');

  // Checklist States
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [targetTemplateSampleId, setTargetTemplateSampleId] = useState<string | null>(null);
  const [targetTemplateIsGlobal, setTargetTemplateIsGlobal] = useState(false);
  const [newCheckLabels, setNewCheckLabels] = useState<Record<string, string>>({});

  // Filters State
  const [searchClient, setSearchClient] = useState("");
  const [searchAnalysis, setSearchAnalysis] = useState("");
  const [inspectorFilter, setInspectorFilter] = useState("all");
  const [activeAnalysisTab, setActiveAnalysisTab] = useState<AnalysisType>('tampone');
  
  // Shipment List Filters
  const [searchListClient, setSearchListClient] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [listTypeFilter, setListTypeFilter] = useState("all");

  // Stats Filters & State
  const [statsDateFrom, setStatsDateFrom] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [statsDateTo, setStatsDateTo] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
  const [selectedStatsCategory, setSelectedStatsCategory] = useState<AnalysisType | null>(null);

  // Stats Detail Modal
  const [isStatsReportsModalOpen, setIsStatsReportsModalOpen] = useState(false);
  const [statsDetailTarget, setStatsDetailTarget] = useState<{ name: string, type: AnalysisType } | null>(null);

  // New List Form / Append logic
  const [listCreationMode, setListCreationMode] = useState<"new" | "append">("new");
  const [targetListId, setTargetListId] = useState<string>("");
  const [newListData, setNewListData] = useState({ id: "", type: 'tampone' as AnalysisType });

  // List Management Edit
  const [editListId, setEditListId] = useState("");
  const [editListDate, setEditListDate] = useState("");

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => {
    return currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio';
  }, [currentUserProfile]);

  useEffect(() => {
    setIsMounted(true);
    if (isMounted && currentUserProfile && !['superadmin', 'ufficio'].includes(currentUserProfile.role)) {
      router.push('/dashboard');
    }
  }, [isMounted, currentUserProfile, router]);

  const allSamples = useMemo(() => {
    const samples: LabSample[] = [];
    reports.filter(r => r.status === 'finalized' || r.status === 'archived').forEach(report => {
      const contract = allJobs.find(j => j.id === report.contractId);
      const client = allClients.find(c => c.id === (report.clientId || contract?.clientId));
      
      if (report.inspectionData) {
        report.inspectionData.tamponi?.forEach(t => {
          samples.push({ id: t.id, contractId: report.id, clientName: client?.name || "N/D", clientAddress: client ? `${client.address}, ${client.city}` : "N/D", date: report.date, time: t.time, type: 'tampone', analysis: t.analysisName || "Tampone", point: t.pointDescription, inspectorId: report.inspectorId });
        });
        report.inspectionData.prelieviAcqua?.forEach(w => {
          samples.push({ id: w.id, contractId: report.id, clientName: client?.name || "N/D", clientAddress: client ? `${client.address}, ${client.city}` : "N/D", date: report.date, time: w.time, type: 'acqua', analysis: w.analysisName || "Analisi Acqua", point: w.pointDescription, temp: w.temperature, inspectorId: report.inspectorId });
        });
        report.inspectionData.prelieviAlimenti?.forEach(a => {
          samples.push({ id: a.id, contractId: report.id, clientName: client?.name || "N/D", clientAddress: client ? `${client.address}, ${client.city}` : "N/D", date: report.date, time: a.time, type: 'alimento', analysis: a.analysisName || "Analisi Alimento", point: a.pointDescription, inspectorId: report.inspectorId });
        });
      }
    });
    return samples;
  }, [reports, allJobs, allClients]);

  const pendingSamples = useMemo(() => {
    const shippedIds = shipmentLists.flatMap(list => list.samples.map(s => s.id));
    return allSamples.filter(s => !shippedIds.includes(s.id));
  }, [allSamples, shipmentLists]);

  const filteredPendingSamples = useMemo(() => {
    return pendingSamples.filter(s => {
      const matchesType = s.type === activeAnalysisTab;
      const matchesClient = s.clientName.toLowerCase().includes(searchClient.toLowerCase());
      const matchesAnalysis = s.analysis.toLowerCase().includes(searchAnalysis.toLowerCase());
      const matchesInspector = inspectorFilter === "all" || s.inspectorId === inspectorFilter;
      return matchesType && matchesClient && matchesAnalysis && matchesInspector;
    });
  }, [pendingSamples, activeAnalysisTab, searchClient, searchAnalysis, inspectorFilter]);

  const filteredLists = useMemo(() => {
    return shipmentLists.filter(l => {
      const matchesTab = activeListTab === 'active' ? l.status !== 'archiviata' : l.status === 'archiviata';
      const matchesStatus = statusFilter === 'all' || l.status === statusFilter;
      const matchesType = listTypeFilter === 'all' || l.type === listTypeFilter;
      const matchesClient = !searchListClient || l.samples.some(s => s.clientName.toLowerCase().includes(searchListClient.toLowerCase()));
      
      let matchesDate = true;
      if (dateFrom || dateTo) {
        try {
          const parts = l.date.split('-');
          const lDate = parts[0].length === 4 ? parseISO(l.date) : parseISO(`${parts[2]}-${parts[1]}-${parts[0]}`);
          const start = dateFrom ? startOfDay(parseISO(dateFrom)) : new Date(0);
          const end = dateTo ? endOfDay(parseISO(dateTo)) : new Date(8640000000000000);
          matchesDate = isWithinInterval(lDate, { start, end });
        } catch (e) { matchesDate = true; }
      }
      return matchesTab && matchesStatus && matchesDate && matchesType && matchesClient;
    }).sort((a, b) => b.date.localeCompare(a.date));
  }, [shipmentLists, activeListTab, statusFilter, listTypeFilter, searchListClient, dateFrom, dateTo]);

  const statsData = useMemo(() => {
    if (!statsDateFrom || !statsDateTo) return { tampone: 0, acqua: 0, alimento: 0, total: 0, breakdowns: { tampone: {}, acqua: {}, alimento: {} } };
    
    const start = startOfDay(parseISO(statsDateFrom));
    const end = endOfDay(parseISO(statsDateTo));

    const filtered = allSamples.filter(s => {
      try {
        const parts = s.date.split('-');
        const sDate = parts[0].length === 4 ? parseISO(s.date) : parseISO(`${parts[2]}-${parts[1]}-${parts[0]}`);
        return isWithinInterval(sDate, { start, end });
      } catch (e) { return false; }
    });

    const counts = {
      tampone: filtered.filter(s => s.type === 'tampone').length,
      acqua: filtered.filter(s => s.type === 'acqua').length,
      alimento: filtered.filter(s => s.type === 'alimento').length,
      total: filtered.length,
      breakdowns: {
        tampone: {} as Record<string, number>,
        acqua: {} as Record<string, number>,
        alimento: {} as Record<string, number>
      }
    };

    filtered.forEach(s => {
      const type = s.type as AnalysisType;
      const analysisName = s.analysis || "N/D";
      counts.breakdowns[type][analysisName] = (counts.breakdowns[type][analysisName] || 0) + 1;
    });

    return counts;
  }, [allSamples, statsDateFrom, statsDateTo]);

  const reportsForStatsDetail = useMemo(() => {
    if (!statsDetailTarget) return [];
    const start = startOfDay(parseISO(statsDateFrom));
    const end = endOfDay(parseISO(statsDateTo));

    const seenReports = new Set<string>();
    const results: any[] = [];

    allSamples.forEach(s => {
      if (s.type !== statsDetailTarget.type || s.analysis !== statsDetailTarget.name) return;
      if (seenReports.has(s.contractId)) return;

      try {
        const parts = s.date.split('-');
        const sDate = parts[0].length === 4 ? parseISO(s.date) : parseISO(`${parts[2]}-${parts[1]}-${parts[0]}`);
        if (isWithinInterval(sDate, { start, end })) {
          seenReports.add(s.contractId);
          results.push(s);
        }
      } catch (e) { }
    });
    return results;
  }, [allSamples, statsDetailTarget, statsDateFrom, statsDateTo]);

  const openListsOfCurrentType = useMemo(() => {
    return shipmentLists.filter(l => l.status === 'aperta' && l.type === activeAnalysisTab);
  }, [shipmentLists, activeAnalysisTab]);

  const handleCreateOrUpdateList = () => {
    if (selectedSamples.length === 0) return;
    const samplesToShip = pendingSamples.filter(s => selectedSamples.includes(s.id));
    if (listCreationMode === "new") {
      const newList: ShipmentList = {
        id: newListData.id || `LST-${format(new Date(), 'yyyyMMdd')}-${Math.floor(Math.random() * 1000)}`,
        type: activeAnalysisTab, date: format(new Date(), 'dd-MM-yyyy'), samples: samplesToShip, status: 'aperta', globalChecklist: []
      };
      addShipmentList(newList);
      toast({ title: "Lista Spedizione Creata" });
    } else {
      if (!targetListId) return;
      addSamplesToList(targetListId, samplesToShip);
      toast({ title: "Lista Aggiornata" });
    }
    setSelectedSamples([]); setIsListModalOpen(false); setListCreationMode("new"); setTargetListId("");
  };

  const handleSaveListParameters = () => {
    if (!selectedList) return;
    updateShipmentList(selectedList.id, { id: editListId, date: editListDate });
    setSelectedList({ ...selectedList, id: editListId, date: editListDate });
    toast({ title: "Parametri Lista Aggiornati" });
  };

  const handlePrintList = () => {
    const content = document.getElementById('shipment-list-a4-preview');
    if (!content) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]')).map(style => style.outerHTML).join('');
    printWindow.document.write(`<html><head><title>Stampa Lista Spedizione</title>${styles}<style>body { background: white !important; padding: 0 !important; margin: 0 !important; } #shipment-list-a4-preview { box-shadow: none !important; border: none !important; width: 210mm !important; padding: 15mm !important; box-sizing: border-box !important; } @page { size: A4; margin: 0; }</style></head><body>${content.outerHTML}<script>window.onload=()=>{setTimeout(()=>{window.print();window.close();},500);};</script></body></html>`);
    printWindow.document.close();
  };

  const handleExportPdf = async (list: ShipmentList) => {
    setIsExporting(true);
    try {
      await downloadPdf('shipment-list-a4-preview', `Lista_Spedizione_${list.id}.pdf`);
      toast({ title: "Documento Esportato" });
    } catch (e) { toast({ title: "Errore Esportazione", variant: "destructive" }); }
    finally { setIsExporting(false); }
  };

  const getStatusBadge = (status: ListStatus) => {
    switch(status) {
      case 'aperta': return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 uppercase text-[9px] font-black">Aperta</Badge>;
      case 'inviata': return <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200 uppercase text-[9px] font-black">Inviata</Badge>;
      case 'ricezione_verbali': return <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200 uppercase text-[9px] font-black">In Analisi</Badge>;
      case 'completata': return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 uppercase text-[9px] font-black">Completata</Badge>;
      case 'archiviata': return <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200 uppercase text-[9px] font-black">Archiviata</Badge>;
      default: return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const calculateListProgress = (list: ShipmentList) => {
    const globalChecks = list.globalChecklist || [];
    const sampleChecks = list.samples.flatMap(s => s.operationalChecklist || []);
    const allChecks = [...globalChecks, ...sampleChecks];
    
    if (allChecks.length === 0) return 0;
    
    const completedCount = allChecks.filter(c => c.completed).length;
    return Math.round((completedCount / allChecks.length) * 100);
  };

  // Checklist Handlers
  const handleToggleChecklistItem = (listId: string, checkId: string, sampleId?: string) => {
    if (!selectedList || !currentUserProfile) return;

    if (!sampleId) {
      // Global checklist
      const nextGlobal = (selectedList.globalChecklist || []).map(chk => {
        if (chk.id === checkId) {
          const isDone = !chk.completed;
          return {
            ...chk,
            completed: isDone,
            completedAt: isDone ? format(new Date(), 'dd-MM-yyyy HH:mm') : undefined,
            completedBy: isDone ? currentUserProfile.name : undefined
          };
        }
        return chk;
      });
      updateShipmentList(listId, { globalChecklist: nextGlobal });
      setSelectedList({ ...selectedList, globalChecklist: nextGlobal });
    } else {
      // Sample specific checklist
      const nextSamples = selectedList.samples.map(s => {
        if (s.id === sampleId) {
          const nextChecklist = (s.operationalChecklist || []).map(chk => {
            if (chk.id === checkId) {
              const isDone = !chk.completed;
              return {
                ...chk,
                completed: isDone,
                completedAt: isDone ? format(new Date(), 'dd-MM-yyyy HH:mm') : undefined,
                completedBy: isDone ? currentUserProfile.name : undefined
              };
            }
            return chk;
          });
          return { ...s, operationalChecklist: nextChecklist };
        }
        return s;
      });
      updateShipmentList(listId, { samples: nextSamples });
      setSelectedList({ ...selectedList, samples: nextSamples });
    }
  };

  const handleAddCustomCheck = (listId: string, sampleId?: string) => {
    if (!selectedList) return;
    const key = sampleId || 'global';
    const label = newCheckLabels[key];
    if (!label?.trim()) return;

    const newCheck: OperationalChecklistItem = { id: `CHK-LAB-${Date.now()}`, label: label.trim(), completed: false };

    if (!sampleId) {
      const nextGlobal = [...(selectedList.globalChecklist || []), newCheck];
      updateShipmentList(listId, { globalChecklist: nextGlobal });
      setSelectedList({ ...selectedList, globalChecklist: nextGlobal });
    } else {
      const nextSamples = selectedList.samples.map(s => {
        if (s.id === sampleId) {
          return { ...s, operationalChecklist: [...(s.operationalChecklist || []), newCheck] };
        }
        return s;
      });
      updateShipmentList(listId, { samples: nextSamples });
      setSelectedList({ ...selectedList, samples: nextSamples });
    }
    setNewCheckLabels({ ...newCheckLabels, [key]: "" });
  };

  const handleRemoveCheckItem = (listId: string, checkId: string, sampleId?: string) => {
    if (!selectedList) return;

    if (!sampleId) {
      const nextGlobal = (selectedList.globalChecklist || []).filter(c => c.id !== checkId);
      updateShipmentList(listId, { globalChecklist: nextGlobal });
      setSelectedList({ ...selectedList, globalChecklist: nextGlobal });
    } else {
      const nextSamples = selectedList.samples.map(s => {
        if (s.id === sampleId) {
          const nextChecklist = (s.operationalChecklist || []).filter(c => c.id !== checkId);
          return { ...s, operationalChecklist: nextChecklist };
        }
        return s;
      });
      updateShipmentList(listId, { samples: nextSamples });
      setSelectedList({ ...selectedList, samples: nextSamples });
    }
    toast({ title: "Voce rimossa" });
  };

  const handleRemoveSampleFromList = (listId: string, sampleId: string) => {
    if (!selectedList) return;
    const nextSamples = selectedList.samples.filter(s => s.id !== sampleId);
    updateShipmentList(listId, { samples: nextSamples });
    setSelectedList({ ...selectedList, samples: nextSamples });
    toast({ title: "Campione rimosso dalla lista", description: "Il campione è tornato tra i pendenti." });
  };

  const handleImportChecklistTemplate = (template: ChecklistTemplate) => {
    if (!selectedList) return;

    const newItems = template.items.map(label => ({
      id: `CHK-TPL-${Math.random()}-${Date.now()}`,
      label,
      completed: false
    } as OperationalChecklistItem));

    if (targetTemplateIsGlobal) {
      const nextGlobal = [...(selectedList.globalChecklist || []), ...newItems];
      updateShipmentList(selectedList.id, { globalChecklist: nextGlobal });
      setSelectedList({ ...selectedList, globalChecklist: nextGlobal });
    } else if (targetTemplateSampleId) {
      const nextSamples = selectedList.samples.map(s => {
        if (s.id === targetTemplateSampleId) {
          return { ...s, operationalChecklist: [...(s.operationalChecklist || []), ...newItems] };
        }
        return s;
      });
      updateShipmentList(selectedList.id, { samples: nextSamples });
      setSelectedList({ ...selectedList, samples: nextSamples });
    }

    setIsTemplateModalOpen(false);
    setTargetTemplateSampleId(null);
    setTargetTemplateIsGlobal(false);
    toast({ title: "Checklist Importata" });
  };

  const currentLogo = companySettings.logoUrl || PlaceHolderImages.find(img => img.id === 'chemichal-logo')?.imageUrl;

  if (!isMounted || !currentUserProfile) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tighter">Laboratorio Analisi</h1><p className="text-muted-foreground font-medium text-sm">Gestione logistica campionamenti tecnici.</p></div>
          <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-4 py-1.5 rounded-full font-bold">{pendingSamples.length} Campioni da Spedire</Badge>
        </div>

        <Tabs defaultValue="pending" className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="pending" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><FlaskConical className="h-4 w-4" /> Campioni Pendenti</TabsTrigger>
            <TabsTrigger value="active_lists" onClick={() => setActiveListTab('active')} className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><PackagePlus className="h-4 w-4" /> Liste Spedizione</TabsTrigger>
            <TabsTrigger value="archived_lists" onClick={() => setActiveListTab('archived')} className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><Archive className="h-4 w-4" /> Archivio</TabsTrigger>
            <TabsTrigger value="stats" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white"><BarChart3 className="h-4 w-4" /> Analisi Volumi</TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="space-y-6">
            <Card className="shadow-sm border-none bg-white p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
                <div className="flex items-center gap-4">
                  {(['tampone', 'acqua', 'alimento'] as const).map(t => (
                    <div key={t} className={cn("p-2.5 rounded-xl transition-all shadow-sm cursor-pointer", activeAnalysisTab === t ? "bg-primary text-white scale-110" : "bg-slate-100 text-slate-400 hover:bg-slate-200")} onClick={() => setActiveAnalysisTab(t)}>
                      {t === 'tampone' ? <FlaskConical className="h-5 w-5" /> : t === 'acqua' ? <Droplets className="h-5 w-5" /> : <Pizza className="h-5 w-5" />}
                    </div>
                  ))}
                </div>
                <Button disabled={selectedSamples.length === 0} className="gap-2 rounded-xl h-11 px-8 font-black shadow-lg" onClick={() => setIsListModalOpen(true)}><PackagePlus className="h-4 w-4" /> Crea Spedizione ({selectedSamples.length})</Button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end mb-6">
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Cliente</Label><Input placeholder="Cerca..." className="h-9 text-xs bg-slate-50" value={searchClient} onChange={e=>setSearchClient(e.target.value)} /></div>
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Analisi</Label><Input placeholder="Filtra analisi..." className="h-9 text-xs bg-slate-50" value={searchAnalysis} onChange={e=>setSearchAnalysis(e.target.value)} /></div>
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Ispettore</Label><Select value={inspectorFilter} onValueChange={setInspectorFilter}><SelectTrigger className="h-9 text-xs bg-slate-50"><SelectValue placeholder="Tutti" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti</SelectItem>{users.map(u=>(<SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>))}</SelectContent></Select></div>
                <Button variant="ghost" size="sm" onClick={()=>{setSearchClient("");setSearchAnalysis("");setInspectorFilter("all");}} className="text-[10px] font-black uppercase gap-2 h-9"><X className="h-3 w-3" /> Reset</Button>
              </div>
              <div className="border rounded-2xl overflow-hidden"><Table><TableHeader><TableRow className="bg-slate-50/50"><TableHead className="w-12 text-center"><Checkbox checked={selectedSamples.length === filteredPendingSamples.length && filteredPendingSamples.length > 0} onCheckedChange={(v) => setSelectedSamples(v ? filteredPendingSamples.map(s=>s.id) : [])} /></TableHead><TableHead className="font-bold uppercase text-[10px]">Data/Ora</TableHead><TableHead className="font-bold uppercase text-[10px]">Cliente</TableHead><TableHead className="font-bold uppercase text-[10px]">Analisi</TableHead><TableHead className="font-bold uppercase text-[10px]">Rif. Verbale</TableHead><TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead></TableRow></TableHeader><TableBody>{filteredPendingSamples.map(s => (<TableRow key={s.id} className="hover:bg-slate-50/30 transition-colors"><TableCell className="text-center"><Checkbox checked={selectedSamples.includes(s.id)} onCheckedChange={(v) => setSelectedSamples(v ? [...selectedSamples, s.id] : selectedSamples.filter(id=>id!==s.id))} /></TableCell><TableCell className="text-xs font-bold">{s.date} <span className="text-slate-400 ml-1">{s.time}</span></TableCell><TableCell><div className="flex flex-col"><span className="font-bold text-sm uppercase">{s.clientName}</span><span className="text-[9px] text-muted-foreground uppercase">{s.clientAddress}</span></div></TableCell><TableCell><Badge variant="outline" className="bg-white font-black text-primary border-primary/20 text-[9px] uppercase">{s.analysis}</Badge></TableCell><TableCell className="font-mono text-[10px] font-black uppercase text-slate-400">{s.contractId}</TableCell><TableCell className="text-right pr-6"><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => {
                const report = reports.find(r => r.id === s.contractId);
                if (report?.inspectionData) {
                  const next = { ...report.inspectionData };
                  if (s.type === 'tampone') next.tamponi = next.tamponi.filter(t=>t.id!==s.id);
                  else if (s.type === 'acqua') next.prelieviAcqua = next.prelieviAcqua.filter(w=>w.id!==s.id);
                  else next.prelieviAlimenti = next.prelieviAlimenti.filter(a=>a.id!==s.id);
                  updateReport(report.id, { inspectionData: next });
                  toast({ title: "Campione Rimosso" });
                }
              }}><Trash2 className="h-4 w-4" /></Button></TableCell></TableRow>))}</TableBody></Table></div>
            </Card>
          </TabsContent>

          <TabsContent value="active_lists" className="space-y-6">
            <Card className="shadow-sm border-none bg-white p-6">
              <div className="space-y-6">
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Cerca Cliente nelle Liste</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                      placeholder="Filtra liste per ragione sociale cliente..." 
                      className="pl-9 h-11 rounded-xl bg-slate-50 border-none shadow-inner text-sm font-bold"
                      value={searchListClient}
                      onChange={e => setSearchListClient(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                  <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Tipologia</Label><Select value={listTypeFilter} onValueChange={setListTypeFilter}><SelectTrigger className="h-10 rounded-xl bg-slate-50"><SelectValue placeholder="Tutte" /></SelectTrigger><SelectContent><SelectItem value="all">Tutte le matrici</SelectItem><SelectItem value="tampone">Tampone</SelectItem><SelectItem value="acqua">Acqua</SelectItem><SelectItem value="alimento">Alimento</SelectItem></SelectContent></Select></div>
                  <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Stato Spedizione</Label><Select value={statusFilter} onValueChange={setStatusFilter}><SelectTrigger className="h-10 rounded-xl bg-slate-50"><SelectValue placeholder="Tutti" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti</SelectItem><SelectItem value="aperta">Aperta</SelectItem><SelectItem value="inviata">Inviata</SelectItem><SelectItem value="ricezione_verbali">In Analisi</SelectItem><SelectItem value="completata">Completata</SelectItem></SelectContent></Select></div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
                  <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Creazione Dal</Label><Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                  <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Al</Label><Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                  <Button variant="ghost" onClick={()=>{setStatusFilter("all");setListTypeFilter("all");setSearchListClient("");setDateFrom("");setDateTo("");}} className="h-10 uppercase font-black text-[10px] gap-2"><X className="h-3 w-3" /> Reset Filtri</Button>
                </div>
              </div>
            </Card>
            <Card className="border-none shadow-sm overflow-hidden rounded-[2rem]"><CardContent className="p-0"><Table><TableHeader className="bg-slate-50/50"><TableRow><TableHead className="font-bold uppercase text-[10px] pl-6">ID Lista</TableHead><TableHead className="font-bold uppercase text-[10px]">Data</TableHead><TableHead className="font-bold uppercase text-[10px]">Tipo</TableHead><TableHead className="font-bold uppercase text-[10px]">N. Pezzi</TableHead><TableHead className="font-bold uppercase text-[10px]">Stato</TableHead><TableHead className="font-bold uppercase text-[10px] w-[180px]">Avanzamento</TableHead><TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead></TableRow></TableHeader><TableBody>{filteredLists.map(list => {
              const progress = calculateListProgress(list);
              return (
                <TableRow key={list.id} className="hover:bg-slate-50/30 h-16 group"><TableCell className="font-mono text-xs font-black text-primary pl-6 uppercase">{list.id}</TableCell><TableCell className="text-sm font-medium">{list.date}</TableCell><TableCell className="text-[10px] font-black uppercase text-slate-500">{list.type}</TableCell><TableCell className="font-black text-sm">{list.samples.length}</TableCell><TableCell>{getStatusBadge(list.status)}</TableCell><TableCell><div className="flex flex-col gap-1.5"><div className="flex justify-between items-center text-[9px] font-black uppercase text-slate-400"><span>Status</span><span className="text-primary">{progress}%</span></div><Progress value={progress} className="h-1.5" /></div></TableCell><TableCell className="text-right pr-6">
                  <div className="flex justify-end gap-1">
                    {list.status === 'completata' && progress === 100 && activeListTab === 'active' && (
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-slate-500 hover:text-slate-700" 
                        onClick={() => {
                          updateShipmentList(list.id, { status: 'archiviata' });
                          toast({ title: "Lista Archiviata", description: `La lista ${list.id} è stata spostata in archivio.` });
                        }}
                        title="Archivia"
                      >
                        <Archive className="h-4 w-4" />
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={()=>{setSelectedList(list); setEditListId(list.id); setEditListDate(list.date); setIsDetailsOpen(true);}}><Eye className="h-4 w-4" /></Button>
                  </div>
                </TableCell></TableRow>
              );
            })}</TableBody></Table></CardContent></Card>
          </TabsContent>
          
          <TabsContent value="archived_lists" className="space-y-6">
             <Card className="shadow-sm border-none bg-white p-6">
                <div className="space-y-6">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Cerca Cliente nelle Liste</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input 
                        placeholder="Filtra liste per ragione sociale cliente..." 
                        className="pl-9 h-11 rounded-xl bg-slate-50 border-none shadow-inner text-sm font-bold"
                        value={searchListClient}
                        onChange={e => setSearchListClient(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-6 items-end">
                    <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Tipologia</Label><Select value={listTypeFilter} onValueChange={setListTypeFilter}><SelectTrigger className="h-10 rounded-xl bg-slate-50"><SelectValue placeholder="Tutte" /></SelectTrigger><SelectContent><SelectItem value="all">Tutte le matrici</SelectItem><SelectItem value="tampone">Tampone</SelectItem><SelectItem value="acqua">Acqua</SelectItem><SelectItem value="alimento">Alimento</SelectItem></SelectContent></Select></div>
                    <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Creazione Dal</Label><Input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                    <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase">Al</Label><Input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                    <Button variant="ghost" onClick={()=>{setListTypeFilter("all");setSearchListClient("");setDateFrom("");setDateTo("");}} className="h-10 uppercase font-black text-[10px] gap-2"><X className="h-3 w-3" /> Reset</Button>
                  </div>
                </div>
             </Card>
             <Card className="border-none shadow-sm overflow-hidden rounded-[2rem]"><CardContent className="p-0"><Table><TableHeader className="bg-slate-50/50"><TableRow><TableHead className="font-bold uppercase text-[10px] pl-6">ID Lista</TableHead><TableHead className="font-bold uppercase text-[10px]">Data</TableHead><TableHead className="font-bold uppercase text-[10px]">Tipo</TableHead><TableHead className="font-bold uppercase text-[10px]">Stato</TableHead><TableHead className="font-bold uppercase text-[10px] w-[180px]">Avanzamento</TableHead><TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead></TableRow></TableHeader><TableBody>{filteredLists.map(list => {
               const progress = calculateListProgress(list);
               return (
                 <TableRow key={list.id} className="hover:bg-slate-50/30 h-16"><TableCell className="font-mono text-xs font-black text-slate-400 pl-6 uppercase">{list.id}</TableCell><TableCell className="text-sm font-medium">{list.date}</TableCell><TableCell className="text-[10px] font-black uppercase text-slate-500">{list.type}</TableCell><TableCell>{getStatusBadge(list.status)}</TableCell><TableCell><div className="flex flex-col gap-1.5"><div className="flex justify-between items-center text-[9px] font-black uppercase text-slate-400"><span>Status</span><span className="text-slate-400">{progress}%</span></div><Progress value={progress} className="h-1.5 opacity-50" /></div></TableCell><TableCell className="text-right pr-6"><Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={()=>{setSelectedList(list); setEditListId(list.id); setEditListDate(list.date); setIsDetailsOpen(true);}}><Eye className="h-4 w-4" /></Button></TableCell></TableRow>
               );
             })}</TableBody></Table></CardContent></Card>
          </TabsContent>
          
          <TabsContent value="stats" className="space-y-10 animate-in fade-in duration-500">
            <Card className="shadow-sm border-none bg-white p-8 rounded-[2.5rem]">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="p-4 bg-primary/10 text-primary rounded-[1.5rem] shadow-sm">
                    <BarChart3 className="h-8 w-8" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black uppercase tracking-tight">Analisi Volumi Campionamento</h2>
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-widest">Monitoraggio quantitativo dei prelievi nel periodo.</p>
                  </div>
                </div>
                
                <div className="flex flex-col md:flex-row items-end gap-4 bg-slate-50 p-5 rounded-[1.5rem] shadow-inner border border-slate-100">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Periodo Dal</Label>
                    <div className="relative">
                      <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary" />
                      <Input type="date" value={statsDateFrom} onChange={e=>setStatsDateFrom(e.target.value)} className="h-11 pl-10 rounded-xl border-none bg-white font-black shadow-sm" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Al</Label>
                    <div className="relative">
                      <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary" />
                      <Input type="date" value={statsDateTo} onChange={e=>setStatsDateTo(e.target.value)} className="h-11 pl-10 rounded-xl border-none bg-white font-black shadow-sm" />
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="h-11 w-11 text-primary bg-white shadow-sm border border-slate-200 rounded-xl" onClick={() => {
                    const now = new Date();
                    setStatsDateFrom(format(startOfMonth(now), 'yyyy-MM-dd'));
                    setStatsDateTo(format(endOfMonth(now), 'yyyy-MM-dd'));
                  }} title="Reset Periodo">
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-12">
                <Card className="p-6 rounded-[2rem] border-none shadow-sm bg-slate-100/50 flex items-center justify-between group transition-all">
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Volume Totale</p>
                    <p className="text-4xl font-black text-slate-800">{statsData.total}</p>
                    <p className="text-[9px] font-bold text-primary uppercase">Campionamenti registrati</p>
                  </div>
                  <div className="p-4 bg-white rounded-2xl shadow-sm text-primary border"><LayoutGrid className="h-8 w-8" /></div>
                </Card>

                <Card 
                  className={cn(
                    "p-6 rounded-[2rem] border-2 cursor-pointer transition-all shadow-sm flex items-center justify-between",
                    selectedStatsCategory === 'tampone' ? "border-primary bg-primary/5 ring-4 ring-primary/5 shadow-xl scale-105" : "border-transparent bg-white hover:bg-slate-50"
                  )}
                  onClick={() => setSelectedStatsCategory(selectedStatsCategory === 'tampone' ? null : 'tampone')}
                >
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase text-primary tracking-widest">Tamponi Ambientali</p>
                    <p className="text-4xl font-black text-primary">{statsData.tampone}</p>
                    <p className="text-[9px] font-bold text-slate-400 uppercase">Incidenza: {statsData.total > 0 ? Math.round((statsData.tampone / statsData.total) * 100) : 0}%</p>
                  </div>
                  <div className={cn("p-4 rounded-2xl shadow-inner transition-colors", selectedStatsCategory === 'tampone' ? "bg-primary text-white" : "bg-primary/10 text-primary")}>
                    <FlaskConical className="h-8 w-8" />
                  </div>
                </Card>

                <Card 
                  className={cn(
                    "p-6 rounded-[2rem] border-2 cursor-pointer transition-all shadow-sm flex items-center justify-between",
                    selectedStatsCategory === 'acqua' ? "border-blue-600 bg-blue-50 ring-4 ring-blue-100 shadow-xl scale-105" : "border-transparent bg-white hover:bg-slate-50"
                  )}
                  onClick={() => setSelectedStatsCategory(selectedStatsCategory === 'acqua' ? null : 'acqua')}
                >
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase text-blue-600 tracking-widest">Prelievi Acqua</p>
                    <p className="text-4xl font-black text-blue-600">{statsData.acqua}</p>
                    <p className="text-[9px] font-bold text-slate-400 uppercase">Incidenza: {statsData.total > 0 ? Math.round((statsData.acqua / statsData.total) * 100) : 0}%</p>
                  </div>
                  <div className={cn("p-4 rounded-2xl shadow-inner transition-colors", selectedStatsCategory === 'acqua' ? "bg-blue-600 text-white" : "bg-blue-50 text-blue-600")}>
                    <Droplets className="h-8 w-8" />
                  </div>
                </Card>

                <Card 
                  className={cn(
                    "p-6 rounded-[2rem] border-2 cursor-pointer transition-all shadow-sm flex items-center justify-between",
                    selectedStatsCategory === 'alimento' ? "border-orange-600 bg-orange-50 ring-4 ring-orange-100 shadow-xl scale-105" : "border-transparent bg-white hover:bg-slate-50"
                  )}
                  onClick={() => setSelectedStatsCategory(selectedStatsCategory === 'alimento' ? null : 'alimento')}
                >
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase text-orange-600 tracking-widest">Matrici Alimentari</p>
                    <p className="text-4xl font-black text-orange-600">{statsData.alimento}</p>
                    <p className="text-[9px] font-bold text-slate-400 uppercase">Incidenza: {statsData.total > 0 ? Math.round((statsData.alimento / statsData.total) * 100) : 0}%</p>
                  </div>
                  <div className={cn("p-4 rounded-2xl shadow-inner transition-colors", selectedStatsCategory === 'alimento' ? "bg-orange-600 text-white" : "bg-orange-50 text-orange-600")}>
                    <Pizza className="h-8 w-8" />
                  </div>
                </Card>
              </div>

              {/* DETTAGLIO TIPOLOGIE SELEZIONATA - VISTA VERTICALE */}
              {selectedStatsCategory && (
                <div className="mt-12 space-y-6 animate-in slide-in-from-top-4 duration-500">
                  <div className="flex items-center gap-3 px-2">
                    <div className="p-2 bg-slate-900 text-white rounded-xl shadow-lg">
                      <ListIcon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-black uppercase tracking-tight text-slate-800">
                        Dettaglio Tipologie: {selectedStatsCategory.toUpperCase()}
                      </h3>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">Distribuzione quantitativa analitica nel periodo</p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-4">
                    {Object.entries(statsData.breakdowns[selectedStatsCategory]).sort((a,b) => b[1] - a[1]).map(([name, count]) => {
                      const totalInCat = statsData[selectedStatsCategory];
                      const perc = totalInCat > 0 ? Math.round((count / totalInCat) * 100) : 0;
                      return (
                        <Card key={name} className="p-6 rounded-2xl border-none bg-white shadow-sm flex flex-col md:flex-row items-center justify-between group hover:shadow-md transition-all border-l-4 border-l-primary/40">
                          <div className="flex flex-col gap-1 flex-1 min-w-0 w-full md:w-auto">
                            <span className="font-black text-xs uppercase text-slate-700">{name}</span>
                            <div className="flex items-center gap-3 mt-2 w-full max-w-md">
                              <Progress value={perc} className="h-1.5 flex-1" />
                              <span className="text-[10px] font-black text-primary w-10 text-right">{perc}%</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-6 mt-4 md:mt-0 shrink-0">
                            <div className="flex flex-col items-end">
                              <span className="text-2xl font-black text-slate-800">{count}</span>
                              <span className="text-[8px] font-black uppercase text-slate-400 tracking-widest">Campionamenti</span>
                            </div>
                            <div className="h-10 w-px bg-slate-100 hidden md:block" />
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-10 w-10 text-slate-300 group-hover:text-primary transition-colors"
                              onClick={() => {
                                setStatsDetailTarget({ name, type: selectedStatsCategory! });
                                setIsStatsReportsModalOpen(true);
                              }}
                            >
                              <ChevronRight className="h-5 w-5" />
                            </Button>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                  
                  {Object.keys(statsData.breakdowns[selectedStatsCategory]).length === 0 && (
                    <div className="py-20 text-center bg-slate-50 rounded-[3rem] border-2 border-dashed">
                      <p className="text-sm font-black uppercase text-slate-300">Nessun dato dettagliato disponibile per questa categoria nel periodo.</p>
                    </div>
                  )}
                </div>
              )}

              {!selectedStatsCategory && (
                <div className="mt-16 flex flex-col items-center justify-center p-12 bg-slate-50/50 rounded-[3rem] border-2 border-dashed border-slate-200">
                  <div className="p-4 bg-white rounded-full shadow-sm text-slate-300 mb-4 animate-bounce">
                    <TrendingUp className="h-8 w-8" />
                  </div>
                  <p className="text-sm font-black uppercase text-slate-400 tracking-widest text-center">Seleziona una categoria sopra per visualizzare il dettaglio delle tipologie.</p>
                </div>
              )}
            </Card>
          </TabsContent>
        </Tabs>

        {/* Modal Creazione Spedizione */}
        <Dialog open={isListModalOpen} onOpenChange={setIsListModalOpen}>
          <DialogContent className="sm:max-w-[450px] rounded-[2.5rem] p-0 border-none shadow-2xl overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0"><DialogTitle className="text-2xl font-black">Crea Spedizione</DialogTitle></DialogHeader>
            <div className="p-8 space-y-6"><RadioGroup value={listCreationMode} onValueChange={(v:any)=>setListCreationMode(v)} className="grid grid-cols-2 gap-4"><div className={cn("p-4 border-2 rounded-2xl cursor-pointer transition-all", listCreationMode === 'new' ? "bg-primary/5 border-primary" : "bg-white border-slate-100")} onClick={()=>setListCreationMode('new')}><div className="flex items-center space-x-3"><RadioGroupItem value="new" id="new" /><Label htmlFor="new" className="font-black uppercase text-[10px] cursor-pointer">Nuova</Label></div></div><div className={cn("p-4 border-2 rounded-2xl cursor-pointer transition-all", listCreationMode === 'append' ? "bg-primary/5 border-primary" : "bg-white border-slate-100", openListsOfCurrentType.length === 0 && "opacity-50 pointer-events-none")} onClick={()=>setListCreationMode('append')}><div className="flex items-center space-x-3"><RadioGroupItem value="append" id="append" disabled={openListsOfCurrentType.length === 0} /><Label htmlFor="append" className="font-black uppercase text-[10px] cursor-pointer">Integrazione</Label></div></div></RadioGroup>{listCreationMode === 'new' ? (<div className="space-y-2"><Label className="text-[10px] font-black uppercase">Protocollo</Label><Input placeholder="Auto-generato..." value={newListData.id} onChange={e=>setNewListData({...newListData, id: e.target.value})} className="h-12 bg-slate-50 border-none shadow-inner font-bold" /></div>) : (<div className="space-y-2"><Label className="text-[10px] font-black uppercase">Seleziona Lista Aperta</Label><Select value={targetListId} onValueChange={setTargetListId}><SelectTrigger className="h-12 bg-slate-50 border-none shadow-inner font-bold"><SelectValue placeholder="Scegli..." /></SelectTrigger><SelectContent>{openListsOfCurrentType.map(list=>(<SelectItem key={list.id} value={list.id} className="font-bold">{list.id} ({list.samples.length} pezzi)</SelectItem>))}</SelectContent></Select></div>)}</div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between shrink-0"><Button variant="ghost" onClick={()=>setIsListModalOpen(false)} className="font-bold">Annulla</Button><Button onClick={handleCreateOrUpdateList} className="font-black px-12 h-14 bg-primary text-white shadow-lg shadow-primary/20">{listCreationMode === 'new' ? "Crea Lista" : "Aggiorna Lista"}</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Dettaglio Lista (Occhio) */}
        <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 rounded-[2.5rem] border-none shadow-2xl overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center justify-between">
                <div><DialogTitle className="text-2xl font-black uppercase">{selectedList?.id}</DialogTitle><p className="text-[10px] font-black uppercase text-primary mt-1">{selectedList?.date} • {selectedList?.samples.length} Campioni</p></div>
                <div className="flex gap-2">
                  <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={()=>selectedList && handleExportPdf(selectedList)} disabled={isExporting}>{isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Esporta PDF</Button>
                  <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={handlePrintList}><Printer className="h-4 w-4" /> Stampa</Button>
                  {selectedList && isAdminOrOffice && (<Button variant="destructive" size="icon" className="h-10 w-10" onClick={()=>{deleteShipmentList(selectedList.id); setIsDetailsOpen(false); toast({title:"Lista Eliminata"});}}><Trash2 className="h-5 w-5" /></Button>)}
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col">
              <Tabs defaultValue="management" className="flex-1 flex flex-col min-h-0">
                <div className="px-8 border-b bg-slate-50/30 shrink-0">
                  <TabsList className="bg-transparent h-12 p-0">
                    <TabsTrigger value="management" className="data-[state=active]:border-b-2 border-primary rounded-none px-6 font-bold uppercase text-[10px]">Gestione Liste e Checklist</TabsTrigger>
                    <TabsTrigger value="preview" className="data-[state=active]:border-b-2 border-primary rounded-none px-6 font-bold uppercase text-[10px]">Anteprima Documento</TabsTrigger>
                  </TabsList>
                </div>
                
                <TabsContent value="management" className="flex-1 overflow-hidden m-0 p-0 data-[state=active]:flex data-[state=active]:flex-col">
                  <ScrollArea className="flex-1">
                    <div className="p-8 space-y-10">
                       {isAdminOrOffice && (
                         <Card className="p-6 rounded-3xl border-none shadow-sm bg-slate-50/50 space-y-6">
                            <div className="flex items-center gap-3 border-b pb-2"><div className="p-2 bg-primary text-white rounded-lg"><Settings2 className="h-4 w-4" /></div><h4 className="font-black uppercase text-xs">Modifica Intestazione Lista</h4></div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
                               <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">ID Protocollo</Label><Input value={editListId} onChange={e=>setEditListId(e.target.value.toUpperCase())} className="h-11 font-black bg-white border-none shadow-inner" /></div>
                               <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Data Creazione</Label><Input value={editListDate} onChange={e=>setEditListDate(e.target.value)} className="h-11 font-bold bg-white border-none shadow-inner" /></div>
                               <Button onClick={handleSaveListParameters} className="h-11 gap-2 rounded-xl px-8 shadow-sm font-black uppercase text-[10px]"><Check className="h-4 w-4" /> Salva Modifiche</Button>
                            </div>
                         </Card>
                       )}

                       {/* Checklist Globale Spedizione */}
                       <div className="space-y-6">
                          <div className="flex items-center justify-between border-b pb-3">
                            <h4 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2">
                              <ShieldCheck className="h-5 w-5 text-blue-600" /> Checklist Operativa Spedizione
                            </h4>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-8 text-[10px] font-black uppercase text-blue-600 hover:bg-blue-50" 
                              onClick={() => { setTargetTemplateIsGlobal(true); setTargetTemplateSampleId(null); setIsTemplateModalOpen(true); }}
                            >
                              <FolderPlus className="h-3.5 w-3.5 mr-1.5" /> Importa Template
                            </Button>
                          </div>
                          
                          <div className="space-y-4">
                            <div className="flex gap-2 max-w-2xl">
                              <Input 
                                placeholder="Aggiungi nuovo compito alla spedizione..." 
                                className="h-11 rounded-xl shadow-inner border-none bg-white" 
                                value={newCheckLabels['global'] || ""} 
                                onChange={e => setNewCheckLabels({ ...newCheckLabels, global: e.target.value })} 
                              />
                              <Button onClick={() => handleAddCustomCheck(selectedList!.id)} className="h-11 w-11 p-0 rounded-xl bg-blue-600"><Plus className="h-5 w-5" /></Button>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {selectedList?.globalChecklist?.map((item) => (
                                <div key={item.id} className={cn("flex items-center gap-4 p-4 rounded-2xl border transition-all shadow-sm group", item.completed ? "bg-green-50/50 border-green-100" : "bg-white border-slate-100 shadow-sm")}>
                                  <Checkbox checked={item.completed} onCheckedChange={() => handleToggleChecklistItem(selectedList!.id, item.id)} />
                                  <div className="flex-1">
                                    <p className={cn("text-xs font-bold uppercase", item.completed && "line-through text-slate-400")}>{item.label}</p>
                                    {item.completed && (
                                      <p className="text-[8px] font-black text-green-600 uppercase mt-0.5">{item.completedBy} • {item.completedAt}</p>
                                    )}
                                  </div>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100" onClick={() => handleRemoveCheckItem(selectedList!.id, item.id)}><Trash2 className="h-4 w-4" /></Button>
                                </div>
                              ))}
                            </div>
                          </div>
                       </div>

                       <div className="space-y-6">
                          <div className="flex items-center justify-between"><h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Avanzamento Stati Campioni</h4><div className="flex gap-2">{(['aperta', 'inviata', 'ricezione_verbali', 'completata'] as ListStatus[]).map(s=>(<Button key={s} variant={selectedList?.status === s ? 'default' : 'outline'} size="sm" className="h-8 rounded-full text-[8px] font-black uppercase" onClick={()=>selectedList && updateShipmentList(selectedList.id, {status:s})}>{s.replace('_',' ')}</Button>))}</div></div>
                          <div className="border rounded-2xl overflow-hidden bg-white shadow-sm">
                            <Table>
                              <TableHeader className="bg-slate-50">
                                <TableRow>
                                  <TableHead className="font-black uppercase text-[10px] pl-6 py-4">Campione</TableHead>
                                  <TableHead className="font-black uppercase text-[10px]">Cliente</TableHead>
                                  <TableHead className="font-black uppercase text-[10px]">Analisi / Punto</TableHead>
                                  <TableHead className="font-black uppercase text-[10px]">Operatività</TableHead>
                                  <TableHead className="text-right font-black uppercase text-[10px] pr-6">Azioni</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {selectedList?.samples.map((s) => (
                                  <TableRow key={s.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                                    <TableCell className="font-mono text-[10px] font-black text-primary pl-6">{s.id}</TableCell>
                                    <TableCell>
                                      <div className="flex flex-col">
                                        <span className="text-xs font-bold uppercase">{s.clientName}</span>
                                        <span className="text-[8px] text-muted-foreground uppercase">{s.clientAddress}</span>
                                      </div>
                                    </TableCell>
                                    <TableCell>
                                      <div className="flex flex-col gap-0.5">
                                        <span className="text-[10px] font-black text-slate-600 uppercase">{s.analysis}</span>
                                        <span className="text-[9px] font-bold text-primary uppercase italic">{s.point || "Punto non specificato"}</span>
                                      </div>
                                    </TableCell>
                                    <TableCell>
                                      <div className="flex items-center gap-2">
                                        <Button 
                                          variant="outline" 
                                          size="sm" 
                                          className="h-8 text-[9px] font-black uppercase gap-1.5 rounded-lg"
                                          onClick={() => { setTargetTemplateSampleId(s.id); setTargetTemplateIsGlobal(false); setIsTemplateModalOpen(true); }}
                                        >
                                          <FolderPlus className="h-3 w-3" /> Checklist
                                        </Button>
                                        {(s.operationalChecklist || []).length > 0 && (
                                          <Badge variant="secondary" className="text-[9px] font-black h-8 px-2">
                                            {s.operationalChecklist?.filter(c => c.completed).length}/{s.operationalChecklist?.length}
                                          </Badge>
                                        )}
                                      </div>
                                      
                                      {/* Mini Checklist expander per campione */}
                                      {(s.operationalChecklist || []).length > 0 && (
                                        <div className="mt-3 grid grid-cols-1 gap-1">
                                          {s.operationalChecklist?.map(chk => (
                                            <div key={chk.id} className="flex items-center gap-2 p-1.5 bg-slate-50 rounded-lg group/chk">
                                              <Checkbox checked={chk.completed} onCheckedChange={() => handleToggleChecklistItem(selectedList!.id, chk.id, s.id)} className="h-3 w-3" />
                                              <span className={cn("text-[9px] font-bold uppercase truncate", chk.completed && "line-through text-slate-400")}>{chk.label}</span>
                                              <Button variant="ghost" size="icon" className="h-3 w-3 text-destructive p-0 ml-auto opacity-0 group-hover/chk:opacity-100" onClick={() => handleRemoveCheckItem(selectedList!.id, chk.id, s.id)}>
                                                <X className="h-3 w-3" />
                                              </Button>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </TableCell>
                                    <TableCell className="text-right pr-6">
                                      <Button 
                                        variant="ghost" 
                                        size="icon" 
                                        className="h-8 w-8 text-destructive rounded-xl hover:bg-red-50"
                                        onClick={() => handleRemoveSampleFromList(selectedList!.id, s.id)}
                                        title="Rimuovi campione e riporta tra i pendenti"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                       </div>
                    </div>
                    <ScrollBar orientation="vertical" />
                  </ScrollArea>
                </TabsContent>
                
                <TabsContent value="preview" className="flex-1 bg-slate-200/50 overflow-hidden data-[state=active]:flex data-[state=active]:flex-col">
                  <ScrollArea className="flex-1">
                    <div className="p-10 flex flex-col items-center">
                      <div id="shipment-list-a4-preview" className="w-full max-w-[210mm] bg-white shadow-2xl p-[15mm] min-h-[297mm] text-slate-800 flex flex-col font-serif relative box-border rounded-lg">
                        <div className="flex justify-between items-start border-b-2 border-primary pb-8 mb-10">
                          <div className="space-y-2">
                            {currentLogo && <img src={currentLogo} alt="Logo" width="160" className="mb-4 object-contain" />}
                            <h2 className="text-2xl font-black text-primary uppercase leading-tight">{companySettings.name}</h2>
                            <p className="text-[9px] font-medium leading-relaxed text-slate-500 max-w-[300px]">{companySettings.legalAddress} {companySettings.zip} {companySettings.city} ({companySettings.province})<br />P.IVA {companySettings.vatNumber}<br />Email: {companySettings.email} - Web: {companySettings.website}</p>
                          </div>
                          <div className="text-right space-y-1">
                            <h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900 leading-none">Lista di Spedizione</h1>
                            <p className="text-sm font-black text-primary uppercase tracking-widest">Laboratorio Analisi</p>
                            <div className="mt-6 space-y-0.5">
                              <p className="text-[11px] font-black">ID: {selectedList?.id}</p>
                              <p className="text-[10px] font-bold text-slate-400">Emesso il: {selectedList?.date}</p>
                              <p className="text-[10px] font-black uppercase text-primary">TIPO: {selectedList?.type.toUpperCase()}</p>
                            </div>
                          </div>
                        </div>
                        <div className="flex-1">
                          <Table>
                            <TableHeader className="bg-slate-50">
                              <TableRow>
                                <TableHead className="font-black text-[10px] py-4">Identificativo</TableHead>
                                <TableHead className="font-black text-[10px]">Cliente / Ubicazione</TableHead>
                                <TableHead className="font-black text-[10px]">Analisi Richiesta</TableHead>
                                <TableHead className="font-black text-[10px] text-center">Data</TableHead>
                                <TableHead className="font-black text-[10px] text-center">Ora</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {selectedList?.samples.map((s,i)=>(
                                <TableRow key={i} className="border-b" style={{pageBreakInside:'avoid'}}>
                                  <TableCell className="font-mono text-[10px] font-bold py-4">{s.id}</TableCell>
                                  <TableCell>
                                    <p className="text-[10px] font-black leading-tight uppercase mb-1">{s.clientName}</p>
                                    <p className="text-[8px] text-muted-foreground leading-tight italic uppercase">{s.clientAddress}</p>
                                  </TableCell>
                                  <TableCell>
                                    <p className="text-[10px] font-bold text-primary mb-1 uppercase">{s.analysis}</p>
                                    <p className="text-[8px] text-slate-600 leading-tight uppercase">{s.point}</p>
                                  </TableCell>
                                  <TableCell className="text-center font-bold text-[9px]">{s.date}</TableCell>
                                  <TableCell className="text-center font-bold text-[9px]">{s.time}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                        <div className="mt-16 grid grid-cols-2 gap-12 pt-12 border-t-2 border-dashed border-slate-200">
                          <div className="space-y-10">
                            <div>
                              <p className="text-[10px] font-black uppercase text-slate-400 mb-2">Incaricato {companySettings.name}</p>
                              <div className="h-24 border rounded-2xl bg-slate-50/30 border-slate-200 flex items-center justify-center italic text-[10px] text-slate-300">Timbro e Firma</div>
                            </div>
                          </div>
                          <div className="space-y-10">
                            <div className="text-right">
                              <p className="text-[10px] font-black uppercase text-slate-400 mb-2">Laboratorio Esterno</p>
                              <div className="h-24 border rounded-2xl bg-slate-50/30 border-slate-200 flex items-center justify-center italic text-[10px] text-slate-300">Data, Timbro e Firma</div>
                            </div>
                          </div>
                        </div>
                        <div className="mt-auto pt-10 flex justify-between items-end border-t border-slate-100">
                          <p className="text-[9px] text-slate-400 italic">Generato da Vinsystem 2.0 AI il {format(new Date(), 'dd-MM-yyyy HH:mm')}</p>
                          <p className="text-[10px] font-black text-primary uppercase tracking-widest">Divisione Sistemi S.p.A.</p>
                        </div>
                      </div>
                    </div>
                    <ScrollBar orientation="vertical" />
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0 flex justify-end shrink-0">
              <Button variant="outline" className="font-black rounded-2xl px-12 h-12 uppercase text-[10px] tracking-widest border-slate-300" onClick={() => setIsDetailsOpen(false)}>Chiudi Vista</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Selezione Template Checklist */}
        <Dialog open={isTemplateModalOpen} onOpenChange={setIsTemplateModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <DialogTitle className="text-2xl font-black uppercase flex items-center gap-3">
                <ListChecks className="h-8 w-8 text-primary" /> Seleziona Template
              </DialogTitle>
              <DialogDescription className="font-bold text-[10px] uppercase text-primary">Scegli una checklist predefinita da importare</DialogDescription>
            </DialogHeader>
            <div className="p-8 space-y-4 max-h-[60vh] overflow-y-auto bg-white">
              {checklistTemplates.map(tpl => (
                <Card 
                  key={tpl.id} 
                  className="p-5 rounded-2xl border-2 border-transparent bg-slate-50/50 hover:bg-white hover:border-primary/20 hover:shadow-md transition-all cursor-pointer group" 
                  onClick={() => handleImportChecklistTemplate(tpl)}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-black uppercase text-sm text-slate-800">{tpl.name}</h4>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">{tpl.items.length} voci incluse</p>
                    </div>
                    <Plus className="h-5 w-5 text-slate-300 group-hover:text-primary transition-colors" />
                  </div>
                </Card>
              ))}
              {checklistTemplates.length === 0 && (
                <div className="text-center py-10 opacity-30 italic">Nessun template checklist configurato.</div>
              )}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-end">
              <Button variant="ghost" onClick={() => setIsTemplateModalOpen(false)} className="font-bold">Annulla</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Elenco Verbali da Statistiche */}
        <Dialog open={isStatsReportsModalOpen} onOpenChange={setIsStatsReportsModalOpen}>
          <DialogContent className="sm:max-w-[700px] h-[80vh] flex flex-col p-0 rounded-[2.5rem] border-none shadow-2xl overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg">
                  <ClipboardCheck className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black uppercase tracking-tight">Verbali Analizzati</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-primary mt-1 tracking-widest">
                    Tipologia: {statsDetailTarget?.name} • {statsDateFrom} — {statsDateTo}
                  </p>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden">
              <ScrollArea className="h-full">
                <div className="p-6">
                  <Table>
                    <TableHeader className="bg-slate-50">
                      <TableRow>
                        <TableHead className="font-black uppercase text-[10px] pl-6 py-4">Data</TableHead>
                        <TableHead className="font-black uppercase text-[10px]">ID Verbale</TableHead>
                        <TableHead className="font-black uppercase text-[10px]">Cliente</TableHead>
                        <TableHead className="text-right font-black uppercase text-[10px] pr-6">Azioni</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reportsForStatsDetail.map((s, idx) => (
                        <TableRow key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors h-16">
                          <TableCell className="pl-6 text-xs font-bold text-slate-500">{s.date}</TableCell>
                          <TableCell className="font-mono text-xs font-black text-primary uppercase">{s.contractId}</TableCell>
                          <TableCell className="font-bold text-xs uppercase text-slate-700 truncate max-w-[200px]">{s.clientName}</TableCell>
                          <TableCell className="text-right pr-6">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-8 rounded-lg font-black text-[9px] uppercase gap-2 hover:bg-primary/5 hover:text-primary"
                              onClick={() => {
                                setIsStatsReportsModalOpen(false);
                                router.push(`/inspections?id=${s.contractId}`);
                              }}
                            >
                              Visualizza <ArrowRight className="h-3 w-3" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                      {reportsForStatsDetail.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={4} className="h-32 text-center text-muted-foreground italic text-xs">Nessun verbale trovato per questo criterio.</TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-end shrink-0">
              <Button variant="outline" className="rounded-xl font-bold uppercase text-xs" onClick={() => setIsStatsReportsModalOpen(false)}>Chiudi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}

function FilterX(props: any) { return (<svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16l-6.58 6.58a2 2 0 0 0-.58 1.42V17L9 21v-8a2 2 0 0 0-.58-1.42L2 4z"/><line x1="18" y1="13" x2="22" y2="17"/><line x1="22" y1="13" x2="18" y2="17"/></svg>); }
