
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Beaker, FlaskConical, Droplets, Pizza, Search, Plus, ListChecks, Save, Trash2, Eye, Calendar, MapPin, Clock, Thermometer, AlertCircle, FileText, Loader2, Share2, Archive, History, Filter, X, CheckCircle2, Send, FileDown, MessageSquare, ChevronRight, LayoutGrid, PackagePlus, User, Building2, Printer, RotateCcw, ShieldCheck, FolderPlus, ChevronUp, ChevronDown, CheckCircle, ListTodo } from "lucide-react";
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
import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useLab } from "@/lib/contexts/LabContext";
import { useInspections } from "@/lib/contexts/InspectionsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LabSample, ShipmentList, AnalysisType, ListStatus, InspectionReport, OperationalChecklistItem, ChecklistTemplate } from "@/lib/types";
import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { downloadPdf } from "@/lib/pdf-export";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export default function LaboratoryPage() {
  const { jobs: allJobs } = useJobs();
  const { clients: allClients } = useClients();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const { shipmentLists, addShipmentList, updateShipmentList, deleteShipmentList, addSamplesToList } = useLab();
  const { reports, updateReport } = useInspections();
  const { checklistTemplates } = useServices();
  const { toast } = useToast();
  const router = useRouter();
  
  const [selectedSamples, setSelectedSamples] = useState<string[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const [isListModalOpen, setIsListModalOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedList, setSelectedList] = useState<ShipmentList | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Checklist States
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [targetTemplateSampleId, setTargetTemplateSampleId] = useState<string | 'global' | null>(null);
  const [newCheckLabels, setNewCheckLabels] = useState<Record<string, string>>({});

  // Filters State
  const [searchClient, setSearchClient] = useState("");
  const [searchAnalysis, setSearchAnalysis] = useState("");
  const [inspectorFilter, setInspectorFilter] = useState("all");
  const [activeAnalysisTab, setActiveAnalysisTab] = useState<AnalysisType>('tampone');

  // New List Form / Append logic
  const [listCreationMode, setListCreationMode] = useState<"new" | "append">("new");
  const [targetListId, setTargetListId] = useState<string>("");
  const [newListData, setNewListData] = useState({
    id: "",
    type: 'tampone' as AnalysisType
  });

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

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
        // Tamponi
        report.inspectionData.tamponi?.forEach(t => {
          samples.push({
            id: t.id,
            contractId: report.id,
            clientName: client?.name || "N/D",
            clientAddress: client ? `${client.address}, ${client.city}` : "N/D",
            date: report.date,
            time: t.time,
            type: 'tampone',
            analysis: t.analysisName || "Tampone",
            point: t.pointDescription,
            inspectorId: report.inspectorId
          });
        });
        // Acqua
        report.inspectionData.prelieviAcqua?.forEach(w => {
          samples.push({
            id: w.id,
            contractId: report.id,
            clientName: client?.name || "N/D",
            clientAddress: client ? `${client.address}, ${client.city}` : "N/D",
            date: report.date,
            time: w.time,
            type: 'acqua',
            analysis: w.analysisName || "Analisi Acqua",
            point: w.pointDescription,
            temp: w.temperature,
            inspectorId: report.inspectorId
          });
        });
        // Alimenti
        report.inspectionData.prelieviAlimenti?.forEach(a => {
          samples.push({
            id: a.id,
            contractId: report.id,
            clientName: client?.name || "N/D",
            clientAddress: client ? `${client.address}, ${client.city}` : "N/D",
            date: report.date,
            time: a.time,
            type: 'alimento',
            analysis: a.analysisName || "Analisi Alimento",
            point: a.pointDescription,
            inspectorId: report.inspectorId
          });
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

  const openListsOfCurrentType = useMemo(() => {
    return shipmentLists.filter(l => l.status === 'aperta' && l.type === activeAnalysisTab);
  }, [shipmentLists, activeAnalysisTab]);

  const handleCreateOrUpdateList = () => {
    if (selectedSamples.length === 0) return;
    
    const samplesToShip = pendingSamples.filter(s => selectedSamples.includes(s.id));
    
    if (listCreationMode === "new") {
      const newList: ShipmentList = {
        id: newListData.id || `LST-${format(new Date(), 'yyyyMMdd')}-${Math.floor(Math.random() * 1000)}`,
        type: activeAnalysisTab,
        date: format(new Date(), 'dd-MM-yyyy'),
        samples: samplesToShip,
        status: 'aperta',
        globalChecklist: []
      };
      addShipmentList(newList);
      toast({ title: "Lista Spedizione Creata", description: `Aggiunti ${samplesToShip.length} campioni alla nuova lista ${newList.id}` });
    } else {
      if (!targetListId) {
        toast({ title: "Attenzione", description: "Seleziona una lista di destinazione.", variant: "destructive" });
        return;
      }
      addSamplesToList(targetListId, samplesToShip);
      toast({ title: "Lista Aggiornata", description: `Aggiunti ${samplesToShip.length} campioni alla lista esistente ${targetListId}` });
    }

    setSelectedSamples([]);
    setIsListModalOpen(false);
    setListCreationMode("new");
    setTargetListId("");
    setNewListData({ id: "", type: activeAnalysisTab });
  };

  const handleDeletePendingSample = (sample: LabSample) => {
    const report = reports.find(r => r.id === sample.contractId);
    if (!report || !report.inspectionData) return;

    const nextData = { ...report.inspectionData };
    if (sample.type === 'tampone') {
      nextData.tamponi = nextData.tamponi.filter(t => t.id !== sample.id);
    } else if (sample.type === 'acqua') {
      nextData.prelieviAcqua = nextData.prelieviAcqua.filter(w => w.id !== sample.id);
    } else if (sample.type === 'alimento') {
      nextData.prelieviAlimenti = nextData.prelieviAlimenti.filter(a => a.id !== sample.id);
    }

    updateReport(report.id, { inspectionData: nextData });
    toast({ title: "Campione Rimosso", description: "Il campione è stato eliminato dal verbale d'ispezione." });
  };

  const handleExportPdf = async (list: ShipmentList) => {
    setIsExporting(true);
    try {
      await downloadPdf('shipment-list-a4-preview', `Lista_Spedizione_${list.id}.pdf`);
      toast({ title: "PDF Generato" });
    } catch (error) {
      toast({ title: "Errore Esportazione", variant: "destructive" });
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrintList = () => {
    const content = document.getElementById('shipment-list-a4-preview');
    if (!content) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map(style => style.outerHTML)
      .join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Stampa Lista Spedizione - ${selectedList?.id}</title>
          ${styles}
          <style>
            body { background: white !important; padding: 0 !important; margin: 0 !important; font-family: serif; }
            #shipment-list-a4-preview { 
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

  const handleShareWhatsApp = (list: ShipmentList) => {
    const text = `Gentile laboratorio, vi inviamo la lista di spedizione ${list.id} del ${list.date} contenente ${list.samples.length} campioni di tipo ${list.type.toUpperCase()}. Saluti Chemichal SpA.`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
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

  const resetFilters = () => {
    setSearchClient("");
    setSearchAnalysis("");
    setInspectorFilter("all");
  };

  const handleToggleChecklistItem = (targetId: string | 'global', checkId: string) => {
    if (!selectedList || !currentUserProfile) return;
    
    let nextGlobal = selectedList.globalChecklist ? [...selectedList.globalChecklist] : [];
    let nextSamples = [...selectedList.samples];

    if (targetId === 'global') {
      nextGlobal = nextGlobal.map(c => {
        if (c.id === checkId) {
          const isDone = !c.completed;
          return { ...c, completed: isDone, completedAt: isDone ? format(new Date(), 'dd-MM-yyyy HH:mm') : undefined, completedBy: isDone ? currentUserProfile.name : undefined };
        }
        return c;
      });
    } else {
      nextSamples = nextSamples.map(s => {
        if (s.id === targetId) {
          const nextList = (s.operationalChecklist || []).map(c => {
            if (c.id === checkId) {
              const isDone = !c.completed;
              return { ...c, completed: isDone, completedAt: isDone ? format(new Date(), 'dd-MM-yyyy HH:mm') : undefined, completedBy: isDone ? currentUserProfile.name : undefined };
            }
            return c;
          });
          return { ...s, operationalChecklist: nextList };
        }
        return s;
      });
    }

    const updatedList = { ...selectedList, globalChecklist: nextGlobal, samples: nextSamples };
    setSelectedList(updatedList);
    updateShipmentList(selectedList.id, { globalChecklist: nextGlobal, samples: nextSamples });
  };

  const handleAddCustomCheck = (targetId: string | 'global') => {
    if (!selectedList) return;
    const label = newCheckLabels[targetId];
    if (!label?.trim()) return;

    const newCheck: OperationalChecklistItem = { id: `CHK-${Date.now()}`, label: label.trim(), completed: false };

    let nextGlobal = selectedList.globalChecklist ? [...selectedList.globalChecklist] : [];
    let nextSamples = [...selectedList.samples];

    if (targetId === 'global') {
      nextGlobal.push(newCheck);
    } else {
      nextSamples = nextSamples.map(s => {
        if (s.id === targetId) return { ...s, operationalChecklist: [...(s.operationalChecklist || []), newCheck] };
        return s;
      });
    }

    const updatedList = { ...selectedList, globalChecklist: nextGlobal, samples: nextSamples };
    setSelectedList(updatedList);
    updateShipmentList(selectedList.id, { globalChecklist: nextGlobal, samples: nextSamples });
    setNewCheckLabels({ ...newCheckLabels, [targetId]: "" });
  };

  const handleRemoveCheckItem = (targetId: string | 'global', checkId: string) => {
    if (!selectedList) return;

    let nextGlobal = selectedList.globalChecklist ? [...selectedList.globalChecklist] : [];
    let nextSamples = [...selectedList.samples];

    if (targetId === 'global') {
      nextGlobal = nextGlobal.filter(c => c.id !== checkId);
    } else {
      nextSamples = nextSamples.map(s => {
        if (s.id === targetId) return { ...s, operationalChecklist: (s.operationalChecklist || []).filter(c => c.id !== checkId) };
        return s;
      });
    }

    const updatedList = { ...selectedList, globalChecklist: nextGlobal, samples: nextSamples };
    setSelectedList(updatedList);
    updateShipmentList(selectedList.id, { globalChecklist: nextGlobal, samples: nextSamples });
  };

  const moveCheckItem = (targetId: string | 'global', checkIdx: number, direction: 'up' | 'down') => {
    if (!selectedList) return;

    let nextGlobal = selectedList.globalChecklist ? [...selectedList.globalChecklist] : [];
    let nextSamples = [...selectedList.samples];

    if (targetId === 'global') {
      const list = [...nextGlobal];
      if (direction === 'up' && checkIdx > 0) [list[checkIdx], list[checkIdx-1]] = [list[checkIdx-1], list[checkIdx]];
      else if (direction === 'down' && checkIdx < list.length - 1) [list[checkIdx], list[checkIdx+1]] = [list[checkIdx+1], list[checkIdx]];
      nextGlobal = list;
    } else {
      nextSamples = nextSamples.map(s => {
        if (s.id === targetId) {
          const list = [...(s.operationalChecklist || [])];
          if (direction === 'up' && checkIdx > 0) [list[checkIdx], list[checkIdx-1]] = [list[checkIdx-1], list[checkIdx]];
          else if (direction === 'down' && checkIdx < list.length - 1) [list[checkIdx], list[checkIdx+1]] = [list[checkIdx+1], list[checkIdx]];
          return { ...s, operationalChecklist: list };
        }
        return s;
      });
    }

    const updatedList = { ...selectedList, globalChecklist: nextGlobal, samples: nextSamples };
    setSelectedList(updatedList);
    updateShipmentList(selectedList.id, { globalChecklist: nextGlobal, samples: nextSamples });
  };

  const handleImportChecklistTemplate = (template: ChecklistTemplate) => {
    if (!selectedList || !targetTemplateSampleId) return;

    const newItems = template.items.map(label => ({ id: `CHK-TPL-${Math.random()}-${Date.now()}`, label, completed: false } as OperationalChecklistItem));

    let nextGlobal = selectedList.globalChecklist ? [...selectedList.globalChecklist] : [];
    let nextSamples = [...selectedList.samples];

    if (targetTemplateSampleId === 'global') {
      nextGlobal = [...nextGlobal, ...newItems];
    } else {
      nextSamples = nextSamples.map(s => {
        if (s.id === targetTemplateSampleId) return { ...s, operationalChecklist: [...(s.operationalChecklist || []), ...newItems] };
        return s;
      });
    }

    const updatedList = { ...selectedList, globalChecklist: nextGlobal, samples: nextSamples };
    setSelectedList(updatedList);
    updateShipmentList(selectedList.id, { globalChecklist: nextGlobal, samples: nextSamples });
    
    setIsTemplateModalOpen(false);
    setTargetTemplateSampleId(null);
    toast({ title: "Template Importato", description: `Aggiunte ${newItems.length} voci alla checklist.` });
  };

  const handleArchiveList = (id: string, archive: boolean) => {
    updateShipmentList(id, { status: archive ? 'archiviata' : 'completata' });
    toast({ 
      title: archive ? "Lista Archiviata" : "Lista Ripristinata",
      description: archive ? "La lista è stata spostata nell'archivio storico." : "La lista è tornata tra quelle attive."
    });
  };

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  if (!isMounted || (currentUserProfile && !['superadmin', 'ufficio'].includes(currentUserProfile.role))) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Laboratorio Analisi</h1>
            <p className="text-muted-foreground font-medium">Gestione campionamenti e spedizioni verso il laboratorio esterno.</p>
          </div>
          <div className="flex gap-2">
            <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-4 py-1.5 rounded-full font-bold">
              {pendingSamples.length} Campioni da Spedire
            </Badge>
          </div>
        </div>

        <Tabs defaultValue="pending" className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="pending" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <FlaskConical className="h-4 w-4" /> Campioni Pendenti
            </TabsTrigger>
            <TabsTrigger value="active_lists" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <PackagePlus className="h-4 w-4" /> Liste Spedizione
            </TabsTrigger>
            <TabsTrigger value="archived_lists" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Archive className="h-4 w-4" /> Archivio Liste
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="space-y-6 animate-in fade-in duration-500">
            <Card className="shadow-sm border-none bg-white">
              <CardHeader className="pb-4 border-b">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="flex items-center gap-4">
                    <div className={cn("p-2.5 rounded-xl transition-all shadow-sm", activeAnalysisTab === 'tampone' ? "bg-primary text-white scale-110" : "bg-slate-100 text-slate-400 cursor-pointer hover:bg-slate-200")} onClick={() => {setActiveAnalysisTab('tampone'); setSelectedSamples([]);}}>
                      <FlaskConical className="h-5 w-5" />
                    </div>
                    <div className={cn("p-2.5 rounded-xl transition-all shadow-sm", activeAnalysisTab === 'acqua' ? "bg-blue-500 text-white scale-110" : "bg-slate-100 text-slate-400 cursor-pointer hover:bg-slate-200")} onClick={() => {setActiveAnalysisTab('acqua'); setSelectedSamples([]);}}>
                      <Droplets className="h-5 w-5" />
                    </div>
                    <div className={cn("p-2.5 rounded-xl transition-all shadow-sm", activeAnalysisTab === 'alimento' ? "bg-orange-500 text-white scale-110" : "bg-slate-100 text-slate-400 cursor-pointer hover:bg-slate-200")} onClick={() => {setActiveAnalysisTab('alimento'); setSelectedSamples([]);}}>
                      <Pizza className="h-5 w-5" />
                    </div>
                  </div>
                  <Button 
                    disabled={selectedSamples.length === 0} 
                    className="gap-2 rounded-xl h-11 px-8 font-black shadow-lg shadow-primary/20"
                    onClick={() => setIsListModalOpen(true)}
                  >
                    <PackagePlus className="h-4 w-4" /> Crea Spedizione ({selectedSamples.length})
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end mb-6">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5">
                      <Building2 className="h-3 w-3" /> Cliente
                    </Label>
                    <Input 
                      placeholder="Filtra azienda..." 
                      className="h-9 text-xs bg-slate-50 border-none shadow-inner"
                      value={searchClient}
                      onChange={(e) => setSearchClient(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5">
                      <Beaker className="h-3 w-3" /> Analisi Richiesta
                    </Label>
                    <Input 
                      placeholder="es. Legionella..." 
                      className="h-9 text-xs bg-slate-50 border-none shadow-inner"
                      value={searchAnalysis}
                      onChange={(e) => setSearchAnalysis(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5">
                      <User className="h-3 w-3" /> Ispettore
                    </Label>
                    <Select value={inspectorFilter} onValueChange={setInspectorFilter}>
                      <SelectTrigger className="h-9 text-xs bg-slate-50 border-none shadow-inner">
                        <SelectValue placeholder="Tutti" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tutti gli ispettori</SelectItem>
                        {users.map(u => (
                          <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button variant="ghost" size="sm" onClick={resetFilters} className="text-[10px] font-black uppercase gap-2 h-9">
                    <X className="h-3 w-3" /> Reset
                  </Button>
                </div>

                <div className="border rounded-xl overflow-hidden shadow-sm">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50/50">
                        <TableHead className="w-12 text-center">
                          <Checkbox 
                            checked={selectedSamples.length === filteredPendingSamples.length && filteredPendingSamples.length > 0}
                            onCheckedChange={(checked) => {
                              if (checked) setSelectedSamples(filteredPendingSamples.map(s => s.id));
                              else setSelectedSamples([]);
                            }}
                          />
                        </TableHead>
                        <TableHead className="font-bold uppercase text-[10px]">Data / Ora</TableHead>
                        <TableHead className="font-bold uppercase text-[10px]">Cliente</TableHead>
                        <TableHead className="font-bold uppercase text-[10px]">Analisi / Punto</TableHead>
                        <TableHead className="font-bold uppercase text-[10px]">Ispettore</TableHead>
                        <TableHead className="font-bold uppercase text-[10px]">Verbale Rif.</TableHead>
                        <TableHead className="text-right font-bold uppercase text-[10px]">Azioni</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredPendingSamples.map((s) => {
                        const inspector = users.find(u => u.id === s.inspectorId);
                        return (
                          <TableRow key={s.id} className="hover:bg-slate-50/50 transition-colors">
                            <TableCell className="text-center">
                              <Checkbox 
                                checked={selectedSamples.includes(s.id)}
                                onCheckedChange={(checked) => {
                                  if (checked) setSelectedSamples([...selectedSamples, s.id]);
                                  else setSelectedSamples(selectedSamples.filter(id => id !== s.id));
                                }}
                              />
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col">
                                <span className="font-bold text-xs">{s.date}</span>
                                <span className="text-[10px] text-muted-foreground flex items-center gap-1 font-medium"><Clock className="h-2.5 w-2.5" /> {s.time}</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col">
                                <span className="font-bold text-sm text-slate-700">{s.clientName}</span>
                                <span className="text-[9px] text-muted-foreground italic truncate max-w-[180px]">{s.clientAddress}</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col gap-1">
                                <Badge variant="outline" className="w-fit bg-white font-black text-primary border-primary/20 text-[9px] uppercase px-1.5 h-4">
                                  {s.analysis}
                                </Badge>
                                <span className="text-[10px] font-medium text-slate-500 flex items-center gap-1">
                                  <MapPin className="h-2.5 w-2.5" /> {s.point}
                                  {s.type === 'acqua' && s.temp && <span className="text-blue-600 font-black ml-1">• {s.temp}&deg;C</span>}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <span className="text-xs font-bold text-slate-600">{inspector?.name || "N/D"}</span>
                            </TableCell>
                            <TableCell>
                              <span className="font-mono text-[10px] font-black text-muted-foreground uppercase">{s.contractId}</span>
                            </TableCell>
                            <TableCell className="text-right">
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-red-50">
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                                  <AlertDialogHeader>
                                    <div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div>
                                    <AlertDialogTitle className="text-2xl font-black">Elimina Campione</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Sei sicuro di voler eliminare questo campione? Verrà rimosso permanentemente anche dal verbale d'ispezione <strong>{s.contractId}</strong>.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-2xl border-t flex gap-2">
                                    <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDeletePendingSample(s)} className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8">Elimina</AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                      {filteredPendingSamples.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={7} className="h-48 text-center">
                            <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground italic">
                              <CheckCircle2 className="h-10 w-10 opacity-10 mb-2" />
                              <p>Nessun campione pendente per i criteri selezionati.</p>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="active_lists" className="animate-in fade-in duration-500">
            <Card className="border-none shadow-sm overflow-hidden">
              <CardContent className="p-0">
                <Table>
                  <TableHeader className="bg-slate-50/50">
                    <TableRow>
                      <TableHead className="font-bold uppercase text-[10px] pl-6">ID Lista</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Data Creazione</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Tipologia</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">N. Campioni</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Stato Operativo</TableHead>
                      <TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {shipmentLists.filter(l => l.status !== 'archiviata').map((list) => (
                      <TableRow key={list.id} className="hover:bg-slate-50/50 transition-colors h-16 group">
                        <TableCell className="font-mono text-xs font-black text-primary pl-6">{list.id}</TableCell>
                        <TableCell className="text-sm font-medium">{list.date}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {list.type === 'tampone' ? <FlaskConical className="h-3.5 w-3.5 text-primary" /> :
                             list.type === 'acqua' ? <Droplets className="h-3.5 w-3.5 text-blue-500" /> :
                             <Pizza className="h-3.5 w-3.5 text-orange-500" />}
                            <span className="text-[10px] uppercase font-black text-slate-600">{list.type}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="font-black text-sm">{list.samples.length}</span>
                        </TableCell>
                        <TableCell>{getStatusBadge(list.status)}</TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => { setSelectedList(list); setIsDetailsOpen(true); }}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            {list.status === 'completata' && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500" onClick={() => handleArchiveList(list.id, true)} title="Archivia">
                                <Archive className="h-4 w-4" />
                              </Button>
                            )}
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 opacity-0 group-hover:opacity-100" onClick={() => handleShareWhatsApp(list)}>
                              <MessageSquare className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {shipmentLists.filter(l => l.status !== 'archiviata').length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="h-48 text-center text-muted-foreground italic">
                          Nessuna lista di spedizione attiva.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="archived_lists" className="animate-in fade-in duration-500">
            <Card className="border-none shadow-sm overflow-hidden">
              <CardContent className="p-0">
                <Table>
                  <TableHeader className="bg-slate-50/50">
                    <TableRow>
                      <TableHead className="font-bold uppercase text-[10px] pl-6">ID Lista</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Data Creazione</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Tipologia</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">N. Campioni</TableHead>
                      <TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {shipmentLists.filter(l => l.status === 'archiviata').map((list) => (
                      <TableRow key={list.id} className="hover:bg-slate-50/50 transition-colors h-16">
                        <TableCell className="font-mono text-xs font-bold text-slate-500 pl-6">{list.id}</TableCell>
                        <TableCell className="text-sm font-medium text-slate-400">{list.date}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 opacity-50">
                            {list.type === 'tampone' ? <FlaskConical className="h-3.5 w-3.5" /> :
                             list.type === 'acqua' ? <Droplets className="h-3.5 w-3.5" /> :
                             <Pizza className="h-3.5 w-3.5" />}
                            <span className="text-[10px] uppercase font-black">{list.type}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="font-bold text-sm text-slate-400">{list.samples.length}</span>
                        </TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => { setSelectedList(list); setIsDetailsOpen(true); }}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600" onClick={() => handleArchiveList(list.id, false)} title="Ripristina">
                              <RotateCcw className="h-4 w-4" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive">
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl">
                                <AlertDialogHeader>
                                  <div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div>
                                  <AlertDialogTitle className="text-2xl font-black">Elimina Lista</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Sei sicuro di voler eliminare definitivamente la lista <strong>{list.id}</strong>? I campioni torneranno nello stato pendente.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-[2.5rem] border-t flex gap-2">
                                  <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => deleteShipmentList(list.id)} className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8">Elimina</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {shipmentLists.filter(l => l.status === 'archiviata').length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="h-48 text-center text-muted-foreground italic">
                          Archivio liste vuoto.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Modal Gestione Spedizione */}
        <Dialog open={isListModalOpen} onOpenChange={setIsListModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2.5rem] overflow-hidden p-0 border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><PackagePlus className="h-8 w-8" /></div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">Gestione Spedizione</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary mt-1">
                    Processamento {selectedSamples.length} campioni di tipo {activeAnalysisTab.toUpperCase()}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>
            
            <div className="p-8 space-y-6">
              <RadioGroup value={listCreationMode} onValueChange={(v: any) => setListCreationMode(v)} className="grid grid-cols-2 gap-4">
                <div className={cn("p-5 border-2 rounded-2xl cursor-pointer transition-all", listCreationMode === 'new' ? "bg-primary/5 border-primary shadow-sm" : "bg-white border-slate-100 hover:border-slate-300")} onClick={() => setListCreationMode('new')}>
                  <div className="flex items-center space-x-3">
                    <RadioGroupItem value="new" id="new" />
                    <Label htmlFor="new" className="font-black uppercase text-xs cursor-pointer">Nuova Lista</Label>
                  </div>
                </div>
                <div className={cn("p-5 border-2 rounded-2xl cursor-pointer transition-all", listCreationMode === 'append' ? "bg-primary/5 border-primary shadow-sm" : "bg-white border-slate-100 hover:border-slate-300", openListsOfCurrentType.length === 0 && "opacity-50 pointer-events-none")} onClick={() => setListCreationMode('append')}>
                  <div className="flex items-center space-x-3">
                    <RadioGroupItem value="append" id="append" disabled={openListsOfCurrentType.length === 0} />
                    <Label htmlFor="append" className="font-black uppercase text-xs cursor-pointer">Integrazione</Label>
                  </div>
                </div>
              </RadioGroup>

              {listCreationMode === 'new' ? (
                <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Protocollo Spedizione (Opzionale)</Label>
                  <Input 
                    placeholder="Auto-generato se lasciato vuoto..." 
                    className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold"
                    value={newListData.id}
                    onChange={(e) => setNewListData({...newListData, id: e.target.value})}
                  />
                </div>
              ) : (
                <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Seleziona Lista Aperta ({activeAnalysisTab})</Label>
                  <Select value={targetListId} onValueChange={setTargetListId}>
                    <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold">
                      <SelectValue placeholder="Scegli la lista..." />
                    </SelectTrigger>
                    <SelectContent>
                      {openListsOfCurrentType.map(list => (
                        <SelectItem key={list.id} value={list.id} className="font-bold">
                          {list.id} ({list.samples.length} campioni - {list.date})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="bg-blue-50/50 p-5 rounded-2xl border border-blue-100 border-dashed flex items-center gap-4">
                <div className="bg-white p-3 rounded-xl shadow-sm text-primary border border-blue-100">
                  {listCreationMode === 'new' ? <Archive className="h-6 w-6" /> : <PackagePlus className="h-6 w-6" />}
                </div>
                <div>
                  <p className="text-xs font-black text-blue-800 uppercase">
                    {listCreationMode === 'new' ? "Conferma Nuova Spedizione" : "Integrazione Lista Esistente"}
                  </p>
                  <p className="text-[10px] text-blue-600/70 font-medium leading-tight mt-0.5">
                    {listCreationMode === 'new' 
                      ? "Verrà generato un nuovo documento di accompagnamento." 
                      : "I campioni verranno aggiunti alla lista selezionata."}
                  </p>
                </div>
              </div>
            </div>
            
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={() => setIsListModalOpen(false)} className="font-bold rounded-xl h-12 px-8">Annulla</Button>
              <Button onClick={handleCreateOrUpdateList} className="font-black px-12 rounded-xl h-14 bg-primary text-white shadow-lg shadow-primary/20">
                {listCreationMode === 'new' ? "Crea Lista Ora" : "Aggiorna Lista"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Dettagli Lista */}
        <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight flex items-center gap-3 uppercase">
                    <History className="h-8 w-8 text-primary" />
                    Lista Spedizione {selectedList?.id}
                  </DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary mt-1 tracking-widest">
                    Creata il {selectedList?.date} • {selectedList?.samples.length} Campioni • {selectedList?.type.toUpperCase()}
                  </DialogDescription>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={() => selectedList && handleExportPdf(selectedList)} disabled={isExporting}>
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Esporta PDF
                  </Button>
                  <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={handlePrintList}>
                    <Printer className="h-4 w-4" /> Stampa
                  </Button>
                  <Badge className="bg-primary text-white font-black uppercase text-[10px] px-4 py-1.5 rounded-full flex items-center shadow-md">
                    {selectedList?.status.replace('_', ' ')}
                  </Badge>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col">
              <Tabs defaultValue="management" className="flex-1 flex flex-col min-h-0">
                <div className="px-8 border-b bg-white">
                  <TabsList className="bg-transparent border-none p-0 h-14">
                    <TabsTrigger value="management" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Gestione Operativa</TabsTrigger>
                    <TabsTrigger value="preview" className="data-[state=active]:border-b-2 border-primary rounded-none h-14 px-6 font-bold uppercase text-[10px] tracking-widest">Anteprima Documento</TabsTrigger>
                  </TabsList>
                </div>
                
                <TabsContent value="management" className="flex-1 overflow-hidden m-0 p-0 bg-slate-50/30 data-[state=active]:flex data-[state=active]:flex-col min-h-0">
                  <div className="p-6 bg-white border-b flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Avanzamento Stato Spedizione</Label>
                    <div className="flex flex-wrap gap-2">
                      {(['aperta', 'inviata', 'ricezione_verbali', 'completata'] as ListStatus[]).map((status) => (
                        <Button 
                          key={status} 
                          variant={selectedList?.status === status ? 'default' : 'outline'} 
                          size="sm" 
                          className="text-[9px] uppercase font-black px-4 h-8 rounded-full shadow-sm transition-all"
                          onClick={() => selectedList && updateShipmentList(selectedList.id, { status })}
                        >
                          {status.replace('_', ' ')}
                        </Button>
                      ))}
                    </div>
                  </div>
                  <ScrollArea className="flex-1 p-8">
                    <div className="max-w-5xl mx-auto space-y-10">
                      {/* Global Checklist for the whole Shipment List */}
                      <div className="space-y-6">
                        <div className="flex items-center justify-between border-b pb-3">
                          <h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest"><ShieldCheck className="h-4 w-4" /> Checklist Spedizione Globale</h4>
                          <Button variant="ghost" size="sm" className="h-7 text-[9px] font-black uppercase text-primary hover:bg-primary/10" onClick={() => { setTargetTemplateSampleId('global'); setIsTemplateModalOpen(true); }}><FolderPlus className="h-3 w-3 mr-1" /> Importa Template</Button>
                        </div>
                        <div className="space-y-3">
                          <div className="flex gap-2 max-w-2xl">
                            <Input placeholder="Nuovo compito amministrativo..." className="h-10 text-xs shadow-inner border-none bg-white" value={newCheckLabels['global'] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, global: e.target.value })} />
                            <Button size="sm" className="h-10 w-10 p-0 font-black" onClick={() => handleAddCustomCheck('global')}><Plus className="h-4 w-4" /></Button>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {(selectedList?.globalChecklist || []).map((item, cIdx) => (
                              <div key={item.id} className={cn("flex items-center gap-4 p-4 rounded-2xl border transition-all shadow-sm group relative overflow-hidden", item.completed ? "bg-green-50/50 border-green-100" : "bg-white border-slate-100")}>
                                <Checkbox checked={item.completed} onCheckedChange={() => handleToggleChecklistItem('global', item.id)} />
                                <div className="flex-1">
                                  <p className={cn("text-xs font-bold uppercase", item.completed && "line-through text-slate-400")}>{item.label}</p>
                                  {item.completed && item.completedAt && (
                                    <p className="text-[8px] font-black text-green-600 uppercase flex items-center gap-1"><CheckCircle className="h-2.5 w-2.5" /> {item.completedBy} • {item.completedAt}</p>
                                  )}
                                </div>
                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400" onClick={() => moveCheckItem('global', cIdx, 'up')}><ChevronUp className="h-3 w-3" /></Button>
                                  <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400" onClick={() => moveCheckItem('global', cIdx, 'down')}><ChevronDown className="h-3 w-3" /></Button>
                                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleRemoveCheckItem('global', item.id)}><Trash2 className="h-3 w-3" /></Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <Separator />

                      <div className="space-y-6">
                        <h4 className="text-[11px] font-black uppercase text-slate-500 tracking-widest">Compiti per Singolo Campione</h4>
                        <div className="grid grid-cols-1 gap-6">
                          {selectedList?.samples.map((s, idx) => (
                            <Card key={idx} className="p-6 rounded-3xl border-none shadow-sm bg-white flex flex-col gap-6 group hover:ring-2 ring-primary/5 transition-all">
                              <div className="flex items-center justify-between border-b pb-4">
                                <div className="flex items-center gap-4">
                                  <div className="bg-slate-50 p-2.5 rounded-2xl text-primary border border-slate-100">
                                    {s.type === 'tampone' ? <FlaskConical className="h-6 w-6" /> :
                                     s.type === 'acqua' ? <Droplets className="h-6 w-6 text-blue-500" /> :
                                     <Pizza className="h-6 w-6 text-orange-500" />}
                                  </div>
                                  <div>
                                    <p className="font-black text-base text-slate-800 uppercase leading-none mb-1">{s.clientName}</p>
                                    <div className="flex items-center gap-3 text-[9px] font-black text-muted-foreground uppercase">
                                      <Badge variant="outline" className="bg-primary/5 text-primary border-primary/10 font-black h-4 px-1.5 text-[8px]">{s.analysis}</Badge>
                                      <span className="opacity-30">•</span>
                                      <span className="flex items-center gap-1"><MapPin className="h-2.5 w-2.5 text-primary" /> {s.point}</span>
                                    </div>
                                  </div>
                                </div>
                                <div className="flex gap-2">
                                  <Button variant="ghost" size="sm" className="h-8 text-[9px] font-black uppercase text-primary border border-primary/10 hover:bg-primary/5 px-3 rounded-lg" onClick={() => { setTargetTemplateSampleId(s.id); setIsTemplateModalOpen(true); }}>
                                    <FolderPlus className="h-3 w-3 mr-1.5" /> Importa Template
                                  </Button>
                                </div>
                              </div>
                              
                              <div className="space-y-4">
                                <div className="flex gap-2 max-w-xl">
                                  <Input placeholder="Aggiungi compito per questo campione..." className="h-9 text-[10px] shadow-inner border-none bg-slate-50" value={newCheckLabels[s.id] || ""} onChange={e => setNewCheckLabels({ ...newCheckLabels, [s.id]: e.target.value })} />
                                  <Button size="sm" className="h-9 w-9 p-0 font-black rounded-lg" onClick={() => handleAddCustomCheck(s.id)}><Plus className="h-4 w-4" /></Button>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {(s.operationalChecklist || []).map((chk, chkIdx) => (
                                    <div key={chk.id} className={cn("flex items-center gap-3 p-3 rounded-2xl border transition-all shadow-sm group/chk", chk.completed ? "bg-green-50/30 border-green-100" : "bg-slate-50/30 border-slate-100")}>
                                      <Checkbox checked={chk.completed} onCheckedChange={() => handleToggleChecklistItem(s.id, chk.id)} />
                                      <div className="flex-1">
                                        <p className={cn("text-[10px] font-black uppercase leading-tight", chk.completed && "line-through text-slate-400")}>{chk.label}</p>
                                        {chk.completed && chk.completedAt && (
                                          <p className="text-[7px] font-bold text-green-600 uppercase mt-0.5">Eseguito il {chk.completedAt}</p>
                                        )}
                                      </div>
                                      <div className="flex gap-0.5 opacity-0 group-hover/chk:opacity-100 transition-opacity">
                                        <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400" onClick={() => moveCheckItem(s.id, chkIdx, 'up')}><ChevronUp className="h-3 w-3" /></Button>
                                        <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400" onClick={() => moveCheckItem(s.id, chkIdx, 'down')}><ChevronDown className="h-3 w-3" /></Button>
                                        <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => handleRemoveCheckItem(s.id, chk.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                                      </div>
                                    </div>
                                  ))}
                                  {(s.operationalChecklist || []).length === 0 && (
                                    <div className="col-span-full py-4 text-center border-2 border-dashed border-slate-100 rounded-2xl bg-slate-50/30">
                                      <p className="text-[9px] font-black uppercase text-slate-400 tracking-tighter italic">Nessun compito specifico assegnato</p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </Card>
                          ))}
                        </div>
                      </div>
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="preview" className="flex-1 overflow-hidden m-0 p-0 bg-slate-200/50 data-[state=active]:flex data-[state=active]:flex-col min-h-0">
                  <ScrollArea className="flex-1 w-full">
                    <div className="p-10 flex flex-col items-center pb-20">
                      <div id="shipment-list-a4-preview" className="w-full max-w-[210mm] bg-white shadow-2xl p-[10mm] min-h-[297mm] text-slate-800 flex flex-col font-serif relative box-border">
                        <div className="flex justify-between items-start border-b-2 border-primary pb-8 mb-10">
                          <div className="space-y-2">
                            {logo && <img src={logo.imageUrl} alt="Logo" width="160" className="mb-4 object-contain" />}
                            <h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2>
                            <div className="text-[9px] font-medium leading-relaxed text-slate-500 max-w-[300px]">
                              Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                              P.IVA 01787260767 - Numero Verde 800980404<br />
                              Email: info@chemichal.net - PEC: chemical@pec.it
                            </div>
                          </div>
                          <div className="text-right space-y-1">
                            <h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900 leading-none">Lista di Spedizione</h1>
                            <p className="text-sm font-black text-primary uppercase tracking-widest">Laboratorio Analisi</p>
                            <div className="mt-6 space-y-0.5">
                              <p className="text-[11px] font-black">ID Protocollo: {selectedList?.id}</p>
                              <p className="text-[10px] font-bold text-slate-400">Data Emissione: {selectedList?.date}</p>
                              <p className="text-[10px] font-black uppercase text-primary">Tipo: {selectedList?.type.toUpperCase()}</p>
                            </div>
                          </div>
                        </div>

                        <div className="mb-8 p-6 bg-slate-50 border rounded-2xl flex items-center justify-between border-slate-200 shadow-inner">
                          <div className="flex items-center gap-4">
                            <div className="p-3 bg-white rounded-xl border shadow-sm text-primary">
                              <CheckCircle2 className="h-6 w-6" />
                            </div>
                            <div>
                              <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Oggetto del documento</p>
                              <p className="text-sm font-black text-slate-700 uppercase">Accompagnamento campioni per analisi microbiologiche/chimiche</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-[10px] font-black uppercase text-muted-foreground">Totale Pezzi</p>
                            <p className="text-3xl font-black text-primary">{selectedList?.samples.length}</p>
                          </div>
                        </div>

                        <div className="flex-1">
                          <Table>
                            <TableHeader className="bg-slate-100/50">
                              <TableRow className="border-b-2 border-slate-300">
                                <TableHead className="font-black text-[10px] uppercase text-slate-700 py-4">Identificativo</TableHead>
                                <TableHead className="font-black text-[10px] uppercase text-slate-700">Cliente / Indirizzo</TableHead>
                                <TableHead className="font-black text-[10px] uppercase text-slate-700">Analisi / Punto Prelievo</TableHead>
                                <TableHead className="font-black text-[10px] uppercase text-slate-700 text-center">Data/Ora</TableHead>
                                <TableHead className="font-black text-[10px] uppercase text-slate-700 text-right">Dettagli</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {selectedList?.samples.map((s, idx) => (
                                <TableRow key={idx} className="border-b border-slate-100 hover:bg-slate-50/30 transition-colors" style={{ pageBreakInside: 'avoid' }}>
                                  <TableCell className="font-mono text-[10px] font-bold py-5">{s.id}</TableCell>
                                  <TableCell>
                                    <p className="text-[11px] font-black leading-tight mb-1 uppercase">{s.clientName}</p>
                                    <p className="text-[9px] text-muted-foreground leading-tight italic">{s.clientAddress}</p>
                                  </TableCell>
                                  <TableCell>
                                    <p className="text-[10px] font-bold text-primary mb-1 uppercase">{s.analysis}</p>
                                    <p className="text-[9px] text-slate-600 leading-tight uppercase">{s.point}</p>
                                  </TableCell>
                                  <TableCell className="text-center">
                                    <p className="text-[10px] font-bold">{s.date}</p>
                                    <p className="text-[9px] text-muted-foreground font-mono">{s.time}</p>
                                  </TableCell>
                                  <TableCell className="text-right">
                                    {s.type === 'acqua' && s.temp && <p className="text-[10px] font-black text-blue-600">{s.temp}&deg;C</p>}
                                    <Badge variant="outline" className="text-[8px] font-black uppercase mt-1 border-slate-200">{s.type}</Badge>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>

                        <div className="mt-16 grid grid-cols-2 gap-12 pt-12 border-t-2 border-dashed border-slate-200">
                          <div className="space-y-10">
                            <div>
                              <p className="text-[10px] font-black uppercase text-slate-400 mb-2">Per Incaricato Chemichal S.p.A.</p>
                              <div className="h-24 border rounded-2xl bg-slate-50/30 border-slate-200 flex items-center justify-center italic text-[10px] text-slate-300">Timbro e Firma</div>
                            </div>
                          </div>
                          <div className="space-y-10">
                            <div className="text-right">
                              <p className="text-[10px] font-black uppercase text-slate-400 mb-2">Ricevuto da Laboratorio Esterno</p>
                              <div className="h-24 border rounded-2xl bg-slate-50/30 border-slate-200 flex items-center justify-center italic text-[10px] text-slate-300">Data, Timbro e Firma per Ricevuta</div>
                            </div>
                          </div>
                        </div>

                        <div className="mt-auto pt-10 flex justify-between items-end border-t border-slate-100">
                          <p className="text-[9px] text-slate-400 italic">Documento generato da Vinsystem 2.0 AI il {format(new Date(), 'dd-MM-yyyy HH:mm')}</p>
                          <p className="text-[10px] font-black text-primary uppercase tracking-widest">Divisione Laboratorio S.p.A.</p>
                        </div>
                      </div>
                    </div>
                    <ScrollBar orientation="vertical" />
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
              <Button variant="ghost" onClick={() => {
                if (selectedList) {
                  deleteShipmentList(selectedList.id);
                  setIsDetailsOpen(false);
                  toast({ title: "Lista Eliminata", description: "I campioni sono tornati nello stato pendente." });
                }
              }} className="text-destructive font-bold rounded-xl gap-2 hover:bg-red-50">
                <Trash2 className="h-4 w-4" /> Elimina Lista
              </Button>
              <Button variant="outline" onClick={() => setIsDetailsOpen(false)} className="font-bold rounded-xl px-10 h-12">Chiudi Dettaglio</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Selezione Template Checklist */}
        <Dialog open={isTemplateModalOpen} onOpenChange={setIsTemplateModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <DialogTitle className="text-2xl font-black uppercase flex items-center gap-3"><ListTodo className="h-8 w-8 text-primary" /> Seleziona Template</DialogTitle>
              <DialogDescription className="font-bold text-[10px] uppercase text-primary">Scegli una checklist predefinita da importare</DialogDescription>
            </DialogHeader>
            <div className="p-8 space-y-4 max-h-[60vh] overflow-y-auto">
              {checklistTemplates.map(tpl => (
                <Card key={tpl.id} className="p-5 rounded-2xl border-2 border-transparent bg-slate-50/50 hover:bg-white hover:border-primary/20 hover:shadow-md transition-all cursor-pointer group" onClick={() => handleImportChecklistTemplate(tpl)}>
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
                <div className="text-center py-10 opacity-50">
                  <p className="text-sm font-bold uppercase text-slate-400">Nessun template configurato.</p>
                </div>
              )}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-end">
              <Button variant="ghost" onClick={() => setIsTemplateModalOpen(false)} className="font-bold">Annulla</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
