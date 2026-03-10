"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Beaker, FlaskConical, Droplets, Pizza, Search, Plus, ListChecks, Save, Trash2, Eye, Calendar, MapPin, Clock, Thermometer, AlertCircle, FileText, Loader2, Share2, Archive, History, Filter, X, CheckCircle2, Send, FileDown, MessageSquare, ChevronRight, LayoutGrid, PackagePlus, User, Building2 } from "lucide-react";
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
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useLab } from "@/lib/contexts/LabContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LabSample, ShipmentList, AnalysisType, ListStatus, InspectionReport } from "@/lib/types";
import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { ScrollArea } from "@/components/ui/scroll-area";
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
  const { toast } = useToast();
  const router = useRouter();
  
  const [reports, setReports] = useState<InspectionReport[]>([]);
  const [selectedSamples, setSelectedSamples] = useState<string[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const [isListModalOpen, setIsListModalOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedList, setSelectedList] = useState<ShipmentList | null>(null);
  const [isExporting, setIsExporting] = useState(false);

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
    const savedReports = localStorage.getItem('vinsystem_inspection_reports');
    if (savedReports) {
      try {
        setReports(JSON.parse(savedReports));
      } catch (e) {
        console.error("Errore caricamento verbali", e);
      }
    }
  }, [isMounted, currentUserProfile, router]);

  const allSamples = useMemo(() => {
    const samples: LabSample[] = [];
    reports.forEach(report => {
      const contract = allJobs.find(j => j.id === report.contractId);
      const client = allClients.find(c => c.id === (contract?.clientId || report.id.split('-')[0]));
      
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
            analysis: t.analysisName || "Tampone Superficiale",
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
        date: format(new Date(), 'dd/MM/yyyy'),
        samples: samplesToShip,
        status: 'aperta'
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

  const handleExportPdf = async (list: ShipmentList) => {
    setSelectedList(list);
    setIsExporting(true);
    setTimeout(async () => {
      await downloadPdf('shipment-list-pdf', `Lista_Spedizione_${list.id}.pdf`);
      setIsExporting(false);
    }, 500);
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
      default: return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const resetFilters = () => {
    setSearchClient("");
    setSearchAnalysis("");
    setInspectorFilter("all");
  };

  const handleToggleSampleFlag = (sampleId: string, flag: 'stuart' | 'referto' | 'haccpok' | 'invio', value: boolean) => {
    if (!selectedList) return;
    
    const updatedSamples = selectedList.samples.map(s => {
      if (s.id === sampleId) {
        return { ...s, [flag]: value };
      }
      return s;
    });
    
    const updatedList = { ...selectedList, samples: updatedSamples };
    setSelectedList(updatedList);
    updateShipmentList(selectedList.id, { samples: updatedSamples });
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
            <TabsTrigger value="history" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <History className="h-4 w-4" /> Storico Liste Spedizione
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
                      className="h-9 text-xs bg-slate-50 border-none"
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
                      className="h-9 text-xs bg-slate-50 border-none"
                      value={searchAnalysis}
                      onChange={(e) => setSearchAnalysis(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5">
                      <User className="h-3 w-3" /> Ispettore
                    </Label>
                    <Select value={inspectorFilter} onValueChange={setInspectorFilter}>
                      <SelectTrigger className="h-9 text-xs bg-slate-50 border-none">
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
                    <X className="h-3 w-3" /> Resetta Filtri
                  </Button>
                </div>

                <div className="border rounded-xl overflow-hidden">
                  <Table>
                    <TableHeader className="bg-slate-50/50">
                      <TableRow>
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
                        <TableHead className="text-right font-bold uppercase text-[10px]">Verbale Rif.</TableHead>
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
                                  {s.type === 'acqua' && s.temp && <span className="text-blue-600 font-black ml-1">• {s.temp}°C</span>}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <span className="text-xs font-bold text-slate-600">{inspector?.name || "N/D"}</span>
                            </TableCell>
                            <TableCell className="text-right">
                              <span className="font-mono text-[10px] font-black text-muted-foreground uppercase">{s.contractId}</span>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                      {filteredPendingSamples.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={6} className="h-48 text-center">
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

          <TabsContent value="history" className="animate-in fade-in duration-500">
            <Card className="border-none shadow-sm overflow-hidden">
              <CardContent className="p-0">
                <Table>
                  <TableHeader className="bg-slate-50/50">
                    <TableRow>
                      <TableHead className="font-bold uppercase text-[10px]">ID Lista</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Data Creazione</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Tipologia</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">N. Campioni</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Stato</TableHead>
                      <TableHead className="text-right font-bold uppercase text-[10px]">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {shipmentLists.map((list) => (
                      <TableRow key={list.id} className="hover:bg-slate-50/50 transition-colors">
                        <TableCell className="font-mono text-xs font-black text-primary">{list.id}</TableCell>
                        <TableCell className="text-sm font-medium">{list.date}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {list.type === 'tampone' ? <FlaskConical className="h-3.5 w-3.5 text-primary" /> :
                             list.type === 'acqua' ? <Droplets className="h-3.5 w-3.5 text-blue-500" /> :
                             <Pizza className="h-3.5 w-3.5 text-orange-500" />}
                            <span className="text-[10px] uppercase font-bold text-slate-600">{list.type}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="font-bold text-sm">{list.samples.length}</span>
                        </TableCell>
                        <TableCell>{getStatusBadge(list.status)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => { setSelectedList(list); setIsDetailsOpen(true); }}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500" onClick={() => handleExportPdf(list)} disabled={isExporting}>
                              {isExporting && selectedList?.id === list.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600" onClick={() => handleShareWhatsApp(list)}>
                              <MessageSquare className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {shipmentLists.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="h-48 text-center text-muted-foreground italic">
                          Storico spedizioni vuoto.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Modal Gestisci Spedizione */}
        <Dialog open={isListModalOpen} onOpenChange={setIsListModalOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-2xl font-black">
                <PackagePlus className="h-6 w-6 text-primary" /> Gestione Spedizione
              </DialogTitle>
              <DialogDescription>
                Stai processando {selectedSamples.length} campioni di tipo <strong>{activeAnalysisTab.toUpperCase()}</strong>.
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-6 py-4">
              <RadioGroup value={listCreationMode} onValueChange={(v: any) => setListCreationMode(v)} className="grid grid-cols-2 gap-4">
                <div className={cn("p-4 border rounded-xl cursor-pointer transition-all", listCreationMode === 'new' ? "bg-primary/5 border-primary shadow-sm" : "bg-white hover:border-slate-300")} onClick={() => setListCreationMode('new')}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="new" id="new" />
                    <Label htmlFor="new" className="font-bold cursor-pointer">Nuova Lista</Label>
                  </div>
                </div>
                <div className={cn("p-4 border rounded-xl cursor-pointer transition-all", listCreationMode === 'append' ? "bg-primary/5 border-primary shadow-sm" : "bg-white hover:border-slate-300", openListsOfCurrentType.length === 0 && "opacity-50 pointer-events-none")} onClick={() => setListCreationMode('append')}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="append" id="append" disabled={openListsOfCurrentType.length === 0} />
                    <Label htmlFor="append" className="font-bold cursor-pointer">Aggiungi a Esistente</Label>
                  </div>
                </div>
              </RadioGroup>

              {listCreationMode === 'new' ? (
                <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Protocollo Nuova Lista (Opzionale)</Label>
                  <Input 
                    placeholder="Generato automaticamente se vuoto..." 
                    className="h-11 rounded-xl"
                    value={newListData.id}
                    onChange={(e) => setNewListData({...newListData, id: e.target.value})}
                  />
                </div>
              ) : (
                <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Seleziona Lista Aperta ({activeAnalysisTab})</Label>
                  <Select value={targetListId} onValueChange={setTargetListId}>
                    <SelectTrigger className="h-11 rounded-xl">
                      <SelectValue placeholder="Scegli la lista..." />
                    </SelectTrigger>
                    <SelectContent>
                      {openListsOfCurrentType.map(list => (
                        <SelectItem key={list.id} value={list.id}>
                          {list.id} ({list.samples.length} campioni - {list.date})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="bg-slate-50 p-4 rounded-2xl border border-dashed flex items-center gap-4">
                <div className="bg-white p-3 rounded-xl shadow-sm text-primary">
                  {listCreationMode === 'new' ? <Archive className="h-6 w-6" /> : <PackagePlus className="h-6 w-6" />}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-700">
                    {listCreationMode === 'new' ? "Conferma Nuova Spedizione" : "Integrazione Lista Esistente"}
                  </p>
                  <p className="text-[10px] text-muted-foreground leading-tight">
                    {listCreationMode === 'new' 
                      ? "Verrà generato un nuovo documento di accompagnamento." 
                      : "I campioni verranno aggiunti alla lista selezionata."}
                  </p>
                </div>
              </div>
            </div>
            
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsListModalOpen(false)}>Annulla</Button>
              <Button onClick={handleCreateOrUpdateList} className="px-8 font-bold rounded-xl">
                {listCreationMode === 'new' ? "Conferma e Crea" : "Aggiorna Lista"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Dettagli Lista */}
        <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
          <DialogContent className="sm:max-w-[800px] max-h-[85vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight flex items-center gap-3">
                    <History className="h-6 w-6 text-primary" />
                    Lista {selectedList?.id}
                  </DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary mt-1">
                    Creata il {selectedList?.date} • {selectedList?.samples.length} Campioni
                  </DialogDescription>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="h-9 gap-2 border-slate-200" onClick={() => selectedList && handleExportPdf(selectedList)} disabled={isExporting}>
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} PDF
                  </Button>
                  <Button variant="outline" size="sm" className="h-9 gap-2 border-green-200 text-green-600" onClick={() => selectedList && handleShareWhatsApp(selectedList)}>
                    <MessageSquare className="h-4 w-4" /> WhatsApp
                  </Button>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col">
              <div className="p-6 bg-white border-b flex items-center justify-between">
                <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Aggiorna Stato Spedizione</Label>
                <div className="flex gap-2">
                  {(['aperta', 'inviata', 'ricezione_verbali', 'completata'] as ListStatus[]).map((status) => (
                    <Button 
                      key={status} 
                      variant={selectedList?.status === status ? 'default' : 'outline'} 
                      size="sm" 
                      className="text-[9px] uppercase font-black px-3 h-7 rounded-full"
                      onClick={() => selectedList && updateShipmentList(selectedList.id, { status })}
                    >
                      {status.replace('_', ' ')}
                    </Button>
                  ))}
                </div>
              </div>
              <ScrollArea className="flex-1 p-6">
                <div className="space-y-4">
                  {selectedList?.samples.map((s, idx) => (
                    <div key={idx} className="p-4 rounded-2xl border bg-slate-50/50 flex flex-col group hover:bg-white transition-all hover:ring-2 ring-primary/5">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-4">
                          <div className="bg-white p-2.5 rounded-xl shadow-sm border group-hover:border-primary/20 transition-colors">
                            {s.type === 'tampone' ? <FlaskConical className="h-5 w-5 text-primary" /> :
                             s.type === 'acqua' ? <Droplets className="h-5 w-5 text-blue-500" /> :
                             <Pizza className="h-5 w-5 text-orange-500" />}
                          </div>
                          <div className="space-y-0.5">
                            <p className="font-bold text-sm text-slate-700">{s.clientName}</p>
                            <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase">
                              <span className="text-primary">{s.analysis}</span>
                              <span>•</span>
                              <span>{s.point}</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right space-y-1">
                          <p className="text-[10px] font-black text-muted-foreground uppercase">{s.date}</p>
                          <Badge variant="outline" className="font-mono text-[9px] bg-white border-slate-200">{s.id}</Badge>
                        </div>
                      </div>
                      
                      {/* Flag Opzioni Analisi */}
                      <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-6">
                        <div className="flex items-center space-x-2">
                          <Checkbox 
                            id={`stuart-${s.id}`} 
                            checked={s.stuart || false} 
                            onCheckedChange={(checked) => handleToggleSampleFlag(s.id, 'stuart', !!checked)}
                          />
                          <Label htmlFor={`stuart-${s.id}`} className="text-[10px] font-bold uppercase cursor-pointer text-slate-600">Stuart/Campione</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Checkbox 
                            id={`referto-${s.id}`} 
                            checked={s.referto || false} 
                            onCheckedChange={(checked) => handleToggleSampleFlag(s.id, 'referto', !!checked)}
                          />
                          <Label htmlFor={`referto-${s.id}`} className="text-[10px] font-bold uppercase cursor-pointer text-slate-600">Referto</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Checkbox 
                            id={`haccpok-${s.id}`} 
                            checked={s.haccpok || false} 
                            onCheckedChange={(checked) => handleToggleSampleFlag(s.id, 'haccpok', !!checked)}
                          />
                          <Label htmlFor={`haccpok-${s.id}`} className="text-[10px] font-bold uppercase cursor-pointer text-slate-600">Haccpok</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Checkbox 
                            id={`invio-${s.id}`} 
                            checked={s.invio || false} 
                            onCheckedChange={(checked) => handleToggleSampleFlag(s.id, 'invio', !!checked)}
                          />
                          <Label htmlFor={`invio-${s.id}`} className="text-[10px] font-bold uppercase cursor-pointer text-slate-600">Invio</Label>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-6 border-t bg-slate-50/50">
              <Button variant="ghost" onClick={() => setIsDetailsOpen(false)}>Chiudi</Button>
              <Button variant="destructive" size="sm" className="gap-2 font-bold" onClick={() => {
                if (selectedList) {
                  deleteShipmentList(selectedList.id);
                  setIsDetailsOpen(false);
                  toast({ title: "Lista Eliminata", description: "I campioni sono tornati nello stato pendente." });
                }
              }}>
                <Trash2 className="h-4 w-4" /> Elimina Lista
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Contenitore Nascosto per Generazione PDF */}
        <div className="fixed -left-[2000px] top-0 pointer-events-none">
          <div id="shipment-list-pdf" className="bg-white p-12 w-[800px] text-slate-800 flex flex-col min-h-[1100px]">
            <div className="flex justify-between items-start border-b-2 border-primary pb-6 mb-10">
              <div className="space-y-1">
                {logo && <Image src={logo.imageUrl} alt="Logo" width={180} height={60} className="mb-2 object-contain" />}
                <h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2>
                <p className="text-[9px] font-medium leading-relaxed">
                  Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                  P.IVA 01787260767 - Numero Verde 800980404<br />
                  Email: info@chemical.it - PEC: chemical@pec.it
                </p>
              </div>
              <div className="text-right">
                <h1 className="text-2xl font-black uppercase tracking-tighter mb-1">Lista di Spedizione</h1>
                <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">Laboratorio Analisi</p>
                <div className="mt-4 space-y-0.5">
                  <p className="text-xs font-black">ID: {selectedList?.id}</p>
                  <p className="text-[10px] font-bold">Data: {selectedList?.date}</p>
                  <p className="text-[10px] font-bold uppercase text-primary">Tipo: {selectedList?.type}</p>
                </div>
              </div>
            </div>

            <div className="mb-8 p-4 bg-slate-50 border rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white rounded-lg border shadow-sm text-primary">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Oggetto della Spedizione</p>
                  <p className="text-sm font-bold text-slate-700">Accompagnamento campioni per analisi microbiologiche/chimiche</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-black uppercase text-muted-foreground">Totale Pezzi</p>
                <p className="text-xl font-black text-primary">{selectedList?.samples.length}</p>
              </div>
            </div>

            <div className="flex-1">
              <Table>
                <TableHeader>
                  <TableRow className="border-b-2 border-slate-300 bg-slate-100/50">
                    <TableHead className="font-black text-[10px] uppercase text-slate-700">Identificativo</TableHead>
                    <TableHead className="font-black text-[10px] uppercase text-slate-700">Cliente / Indirizzo</TableHead>
                    <TableHead className="font-black text-[10px] uppercase text-slate-700">Analisi / Punto Prelievo</TableHead>
                    <TableHead className="font-black text-[10px] uppercase text-slate-700 text-center">Data/Ora</TableHead>
                    <TableHead className="font-black text-[10px] uppercase text-slate-700 text-right">Dettagli</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {selectedList?.samples.map((s, idx) => (
                    <TableRow key={idx} className="border-b border-slate-100">
                      <TableCell className="font-mono text-[9px] font-bold py-4">{s.id}</TableCell>
                      <TableCell>
                        <p className="text-[10px] font-black leading-tight mb-0.5">{s.clientName}</p>
                        <p className="text-[8px] text-muted-foreground leading-tight italic">{s.clientAddress}</p>
                      </TableCell>
                      <TableCell>
                        <p className="text-[9px] font-bold text-primary mb-0.5">{s.analysis}</p>
                        <p className="text-[8px] text-muted-foreground leading-tight">{s.point}</p>
                      </TableCell>
                      <TableCell className="text-center">
                        <p className="text-[9px] font-bold">{s.date}</p>
                        <p className="text-[8px] text-muted-foreground">{s.time}</p>
                      </TableCell>
                      <TableCell className="text-right">
                        {s.type === 'acqua' && <p className="text-[9px] font-black text-blue-600">{s.temp}°C</p>}
                        <div className="flex flex-col items-end gap-0.5 mt-1">
                          <p className="text-[8px] font-bold text-muted-foreground uppercase">{s.type}</p>
                          {(s.stuart || s.referto || s.haccpok || s.invio) && (
                            <div className="flex gap-1">
                              {s.stuart && <Badge className="h-3 px-1 text-[6px] font-black">STUART/CAMPIONE</Badge>}
                              {s.referto && <Badge className="h-3 px-1 text-[6px] font-black">REF</Badge>}
                              {s.haccpok && <Badge className="h-3 px-1 text-[6px] font-black">HOK</Badge>}
                              {s.invio && <Badge className="h-3 px-1 text-[6px] font-black">INV</Badge>}
                            </div>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="mt-12 grid grid-cols-2 gap-12 pt-12 border-t-2 border-dashed border-slate-200">
              <div className="space-y-8">
                <div>
                  <p className="text-[9px] font-black uppercase text-muted-foreground mb-1">Timbro e Firma Incaricato Chemichal</p>
                  <div className="h-20 border rounded-xl bg-slate-50/30 border-slate-200"></div>
                </div>
              </div>
              <div className="space-y-8">
                <div>
                  <p className="text-[9px] font-black uppercase text-muted-foreground mb-1 text-right">Timbro e Firma per Ricevuta Laboratorio</p>
                  <div className="h-20 border rounded-xl bg-slate-50/30 border-slate-200"></div>
                </div>
              </div>
            </div>

            <div className="mt-auto pt-8 flex justify-between items-end border-t border-slate-100">
              <p className="text-[8px] text-muted-foreground italic">Documento generato dal sistema Vinsystem 2.0 AI il {format(new Date(), 'dd/MM/yyyy HH:mm')}</p>
              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Pagina 1 di 1</p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
