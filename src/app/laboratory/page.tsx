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
  ChevronRight,
  CheckCircle2,
  Calendar,
  ClipboardList,
  MapPin,
  Clock,
  Thermometer,
  AlertCircle,
  Layers,
  FileText,
  Mail,
  Loader2,
  Share2,
  Archive,
  History,
  Filter,
  X
} from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { useClients } from "@/lib/contexts/ClientsContext";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle 
} from "@/components/ui/alert-dialog";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useLab } from "@/lib/contexts/LabContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LabSample, ShipmentList, AnalysisType, ListStatus, InspectionReport } from "@/lib/types";
import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { ScrollArea } from "@/components/ui/scroll-area";
import { downloadPdf, sharePdf } from "@/lib/pdf-export";

export default function LaboratoryPage() {
  const { jobs: allJobs } = useJobs();
  const { clients: allClients } = useClients();
  const { shipmentLists, addShipmentList, updateShipmentList, deleteShipmentList, addSamplesToList } = useLab();
  const { toast } = useToast();
  
  const [reports, setReports] = useState<InspectionReport[]>([]);
  const [selectedSamples, setSelectedSamples] = useState<string[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteOpen] = useState(false);
  const [listToDelete, setListToDelete] = useState<string | null>(null);
  const [selectedList, setSelectedList] = useState<ShipmentList | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeAnalysisTab, setActiveAnalysisTab] = useState<AnalysisType>('tampone');
  const [isExporting, setIsExporting] = useState(false);
  
  // Shipment List Filters State
  const [listSearchQuery, setListSearchQuery] = useState("");
  const [listTypeFilter, setListTypeFilter] = useState<string>("all");
  
  const [targetListId, setTargetListId] = useState<string>("new");
  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  useEffect(() => {
    setIsMounted(true);
    const savedReports = localStorage.getItem('vinsystem_inspection_reports');
    if (savedReports) {
      try {
        setReports(JSON.parse(savedReports));
      } catch (e) {
        console.error("Errore nel caricamento dei verbali in laboratorio", e);
      }
    }
  }, []);

  const allSamples = useMemo(() => {
    const samples: LabSample[] = [];
    
    reports.forEach(report => {
      const contract = allJobs.find(j => j.id === report.contractId);
      const client = allClients.find(c => c.id === contract?.clientId);
      const clientName = client?.name || "Cliente Sconosciuto";
      const clientAddress = client ? `${client.address}, ${client.city} (${client.province})` : "N/D";

      if (report.inspectionData) {
        report.inspectionData.tamponi?.forEach(t => {
          samples.push({
            id: t.id,
            contractId: report.id,
            clientName: clientName,
            clientAddress: clientAddress,
            date: report.date,
            time: t.time,
            type: 'tampone',
            analysis: t.analysisName || t.description,
            point: t.pointDescription
          });
        });
        
        report.inspectionData.prelieviAcqua?.forEach(w => {
          samples.push({
            id: w.id,
            contractId: report.id,
            clientName: clientName,
            clientAddress: clientAddress,
            date: report.date,
            time: w.time,
            type: 'acqua',
            analysis: w.analysisName || w.description,
            point: w.pointDescription,
            temp: w.temperature
          });
        });
        
        report.inspectionData.prelieviAlimenti?.forEach(a => {
          samples.push({
            id: a.id,
            contractId: report.id,
            clientName: clientName,
            clientAddress: clientAddress,
            date: report.date,
            time: a.time,
            type: 'alimento',
            analysis: a.analysisName || a.description,
            point: a.pointDescription
          });
        });
      }
    });

    return samples;
  }, [reports, allJobs, allClients]);

  const pendingSamples = useMemo(() => {
    const shippedIds = shipmentLists.flatMap(list => list.samples.map(s => s.id));
    const filtered = allSamples.filter(s => !shippedIds.includes(s.id));
    
    if (!searchQuery) return filtered;
    
    const lowerQuery = searchQuery.toLowerCase();
    return filtered.filter(s => 
      s.clientName.toLowerCase().includes(lowerQuery) ||
      s.contractId.toLowerCase().includes(lowerQuery) ||
      s.point.toLowerCase().includes(lowerQuery) ||
      s.analysis.toLowerCase().includes(lowerQuery)
    );
  }, [allSamples, shipmentLists, searchQuery]);

  // Filtering logic for shipment lists (reading inside samples for client name)
  const filteredActiveShipmentLists = useMemo(() => {
    return shipmentLists.filter(l => {
      if (l.status === 'archiviata') return false;
      
      const matchesType = listTypeFilter === "all" || l.type === listTypeFilter;
      const matchesClient = !listSearchQuery || l.samples.some(s => 
        s.clientName.toLowerCase().includes(listSearchQuery.toLowerCase())
      );
      
      return matchesType && matchesClient;
    });
  }, [shipmentLists, listTypeFilter, listSearchQuery]);

  const filteredArchivedShipmentLists = useMemo(() => {
    return shipmentLists.filter(l => {
      if (l.status !== 'archiviata') return false;
      
      const matchesType = listTypeFilter === "all" || l.type === listTypeFilter;
      const matchesClient = !listSearchQuery || l.samples.some(s => 
        s.clientName.toLowerCase().includes(listSearchQuery.toLowerCase())
      );
      
      return matchesType && matchesClient;
    });
  }, [shipmentLists, listTypeFilter, listSearchQuery]);

  const openListsOfCurrentType = useMemo(() => {
    return shipmentLists.filter(l => l.type === activeAnalysisTab && l.status === 'aperta');
  }, [shipmentLists, activeAnalysisTab]);

  const samplesToShipCount = useMemo(() => {
    return pendingSamples.filter(s => s.type === activeAnalysisTab && selectedSamples.includes(s.id)).length;
  }, [pendingSamples, activeAnalysisTab, selectedSamples]);

  const handleToggleSelection = (id: string) => {
    setSelectedSamples(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleOpenConfirmModal = () => {
    if (samplesToShipCount === 0) {
      toast({ 
        title: "Selezione Mancante", 
        description: `Seleziona almeno un campione di tipo ${activeAnalysisTab} per procedere.`, 
        variant: "destructive" 
      });
      return;
    }
    setTargetListId("new");
    setIsConfirmModalOpen(true);
  };

  const finalizeShipmentList = () => {
    const samplesToShip = pendingSamples.filter(s => s.type === activeAnalysisTab && selectedSamples.includes(s.id));
    
    if (targetListId === "new") {
      const newList: ShipmentList = {
        id: `LST-${format(new Date(), 'yyyyMMdd')}-${(shipmentLists.length + 1).toString().padStart(3, '0')}`,
        type: activeAnalysisTab,
        date: format(new Date(), 'dd/MM/yyyy HH:mm'),
        samples: samplesToShip,
        status: 'aperta'
      };
      addShipmentList(newList);
      toast({ title: "Lista Creata", description: `Generata nuova lista di invio ${newList.id}.` });
    } else {
      addSamplesToList(targetListId, samplesToShip);
      toast({ title: "Lista Aggiornata", description: `Aggiunti ${samplesToShip.length} campioni alla lista esistente ${targetListId}.` });
    }

    setSelectedSamples([]);
    setIsConfirmModalOpen(false);
  };

  const updateStatus = (id: string, newStatus: ListStatus) => {
    updateShipmentList(id, { status: newStatus });
    if (selectedList && selectedList.id === id) {
      setSelectedList({ ...selectedList, status: newStatus });
    }
    toast({ title: "Stato Aggiornato", description: `La lista è ora in stato: ${newStatus.replace('_', ' ')}` });
  };

  const handleArchiveList = (id: string) => {
    updateShipmentList(id, { status: 'archiviata' });
    toast({ title: "Lista Archiviata", description: "La lista è stata spostata nello storico." });
  };

  const handleDeleteListRequest = (id: string) => {
    setListToDelete(id);
    setIsDeleteOpen(true);
  };

  const confirmDeleteList = () => {
    if (listToDelete) {
      deleteShipmentList(listToDelete);
      toast({ title: "Lista Eliminata", description: "La lista è stata rimossa permanentemente." });
      setListToDelete(null);
      setIsDeleteOpen(false);
    }
  };

  const handleExportListAction = async () => {
    if (!selectedList) return;
    setIsExporting(true);
    
    const filename = `Lista_Spedizione_${selectedList.id}.pdf`;
    const title = `Invio Lista Spedizione ${selectedList.id}`;
    const text = `Gentile laboratorio, in allegato trasmettiamo la lista di spedizione campioni ${selectedList.id}.`;

    const shared = await sharePdf('shipment-list-capture', filename, title, text);

    if (!shared) {
      await downloadPdf('shipment-list-capture', filename);
      const subject = encodeURIComponent(title);
      const body = encodeURIComponent(`${text}\n\nRestiamo in attesa del rapporto di prova.\n\nSaluti,\nChemichal SpA`);
      window.location.href = `mailto:?subject=${subject}&body=${body}`;
      toast({ 
        title: "Condivisione non supportata", 
        description: "Il PDF è stato scaricato. Allegalo manualmente all'email appena aperta." 
      });
    } else {
      toast({ title: "Condivisione completata", description: "La lista è stata inviata correttamente." });
    }
    
    setIsExporting(false);
  };

  const getStatusBadge = (status: ListStatus) => {
    switch (status) {
      case 'aperta': return <Badge variant="secondary" className="bg-yellow-100 text-yellow-700 border-yellow-200">APERTA</Badge>;
      case 'inviata': return <Badge className="bg-blue-600 text-white border-blue-700">INVIATA</Badge>;
      case 'ricezione_verbali': return <Badge className="bg-purple-600 text-white border-purple-700">RICEZIONE VERBALI</Badge>;
      case 'completata': return <Badge className="bg-green-600 text-white border-green-700">COMPLETATA</Badge>;
      case 'archiviata': return <Badge variant="outline" className="text-slate-500 border-slate-300">ARCHIVIATA</Badge>;
    }
  };

  const resetListFilters = () => {
    setListSearchQuery("");
    setListTypeFilter("all");
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Laboratorio Analisi</h1>
            <p className="text-muted-foreground">Gestione dei campionamenti prelevati durante le ispezioni e invio al laboratorio.</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                className="pl-9 h-9" 
                placeholder="Cerca per cliente o verbale..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </div>

        <Tabs defaultValue="pending" className="space-y-6">
          <TabsList className="bg-card border shadow-sm p-1">
            <TabsTrigger value="pending" className="gap-2">
              <Beaker className="h-4 w-4" /> Campioni da Spedire
              <Badge variant="secondary" className="ml-1 h-5 px-1.5">{pendingSamples.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="shipments" className="gap-2">
              <ListChecks className="h-4 w-4" /> Archivio Liste di Invio
              <Badge variant="secondary" className="ml-1 h-5 px-1.5">{filteredActiveShipmentLists.length}</Badge>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="space-y-6">
            <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <FileText className="h-5 w-5 text-blue-600" />
              </div>
              <p className="text-sm text-blue-700">
                I campioni visualizzati provengono dai <strong>Verbali Ispezione</strong> finalizzati. 
                Seleziona i prelievi per raggrupparli in una lista di spedizione.
              </p>
            </div>

            <Tabs value={activeAnalysisTab} onValueChange={(v) => setActiveAnalysisTab(v as AnalysisType)}>
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-4">
                <TabsList className="bg-muted/50 p-1">
                  <TabsTrigger value="tampone" className="gap-2">
                    <FlaskConical className="h-4 w-4 text-purple-600" /> Tamponi
                  </TabsTrigger>
                  <TabsTrigger value="acqua" className="gap-2">
                    <Droplets className="h-4 w-4 text-blue-600" /> Acqua
                  </TabsTrigger>
                  <TabsTrigger value="alimento" className="gap-2">
                    <Pizza className="h-4 w-4 text-orange-600" /> Alimenti
                  </TabsTrigger>
                </TabsList>
                
                <div className="flex gap-2 w-full md:w-auto">
                  <Button 
                    variant="default" 
                    className="gap-2 flex-1 md:flex-none font-bold shadow-sm"
                    onClick={handleOpenConfirmModal}
                    disabled={samplesToShipCount === 0}
                  >
                    <Plus className="h-4 w-4" /> 
                    {targetListId === "new" ? "Crea Nuova Lista" : "Aggiorna Lista Selezionata"} 
                    {samplesToShipCount > 0 && ` (${samplesToShipCount})`}
                  </Button>
                </div>
              </div>

              {['tampone', 'acqua', 'alimento'].map((type) => (
                <TabsContent key={type} value={type}>
                  <Card className="border-none shadow-sm overflow-hidden bg-white">
                    <CardContent className="p-0">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-slate-50/50">
                            <TableHead className="w-[50px]"></TableHead>
                            <TableHead className="font-bold">Verbale Rif.</TableHead>
                            <TableHead className="font-bold">Cliente</TableHead>
                            <TableHead className="font-bold">Punto di Prelievo</TableHead>
                            <TableHead className="font-bold">Analisi</TableHead>
                            <TableHead className="font-bold">Data/Ora</TableHead>
                            {type === 'acqua' && <TableHead className="text-right font-bold">Temp.</TableHead>}
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pendingSamples.filter(s => s.type === type).map((sample) => (
                            <TableRow key={sample.id} className="hover:bg-primary/5 transition-colors">
                              <TableCell>
                                <Checkbox 
                                  checked={selectedSamples.includes(sample.id)}
                                  onCheckedChange={() => handleToggleSelection(sample.id)}
                                />
                              </TableCell>
                              <TableCell className="font-mono text-[11px] font-black text-primary">
                                {sample.contractId}
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-col">
                                  <span className="font-bold text-sm">{sample.clientName}</span>
                                  <span className="text-[10px] text-muted-foreground truncate max-w-[180px]">{sample.clientAddress}</span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1.5 text-xs">
                                  <MapPin className="h-3 w-3 text-muted-foreground" />
                                  <span className="italic">{sample.point}</span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline" className={`text-[10px] uppercase font-black ${
                                  type === 'tampone' ? 'border-purple-200 text-purple-700 bg-purple-50' :
                                  type === 'acqua' ? 'border-blue-200 text-blue-700 bg-blue-50' :
                                  'border-orange-200 text-orange-700 bg-orange-50'
                                }`}>
                                  {sample.analysis}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-col text-[10px]">
                                  <div className="flex items-center gap-1 font-bold">
                                    <Calendar className="h-3 w-3" /> {sample.date}
                                  </div>
                                  <div className="flex items-center gap-1 text-muted-foreground">
                                    <Clock className="h-3 w-3" /> {sample.time}
                                  </div>
                                </div>
                              </TableCell>
                              {type === 'acqua' && (
                                <TableCell className="text-right">
                                  <div className="flex items-center justify-end gap-1 font-black text-blue-600">
                                    <Thermometer className="h-3 w-3" />
                                    {sample.temp}°C
                                  </div>
                                </TableCell>
                              )}
                            </TableRow>
                          ))}
                          {pendingSamples.filter(s => s.type === type).length === 0 && (
                            <TableRow>
                              <TableCell colSpan={type === 'acqua' ? 7 : 6} className="h-48 text-center">
                                <div className="flex flex-col items-center gap-3 text-muted-foreground">
                                  <Beaker className="h-10 w-10 opacity-20" />
                                  <div className="space-y-1">
                                    <p className="text-sm font-medium">Nessun campionamento di tipo {type} pendente.</p>
                                    <p className="text-xs italic">I campioni appariranno qui dopo la chiusura di un verbale ispezione.</p>
                                  </div>
                                </div>
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                </TabsContent>
              ))}
            </Tabs>
          </TabsContent>

          <TabsContent value="shipments" className="space-y-8">
            {/* Shipment List Filters */}
            <Card className="shadow-sm border-none bg-white">
              <CardHeader className="pb-4">
                <CardTitle className="text-sm font-black uppercase flex items-center gap-2 text-primary">
                  <Filter className="h-4 w-4" /> Filtri Ricerca Liste
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Cerca Cliente nelle liste</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input 
                        placeholder="Ragione sociale..." 
                        className="pl-9 h-9 text-xs" 
                        value={listSearchQuery}
                        onChange={(e) => setListSearchQuery(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Tipologia Prelievo</Label>
                    <Select value={listTypeFilter} onValueChange={setListTypeFilter}>
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue placeholder="Tutte le tipologie" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tutte le tipologie</SelectItem>
                        <SelectItem value="tampone">Tampone</SelectItem>
                        <SelectItem value="acqua">Acqua</SelectItem>
                        <SelectItem value="alimento">Alimento</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end">
                    <Button variant="ghost" size="sm" onClick={resetListFilters} className="text-xs gap-2 h-9">
                      <X className="h-3 w-3" /> Reset Filtri
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm overflow-hidden bg-white">
              <CardHeader className="border-b bg-muted/10">
                <CardTitle className="text-lg">Liste Operative</CardTitle>
                <CardDescription>Spedizioni campioni correnti e in attesa di esiti.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/50">
                      <TableHead className="font-bold">Codice Lista</TableHead>
                      <TableHead className="font-bold">Tipologia</TableHead>
                      <TableHead className="font-bold">Data Creazione</TableHead>
                      <TableHead className="font-bold">N. Campioni</TableHead>
                      <TableHead className="font-bold">Stato</TableHead>
                      <TableHead className="text-right font-bold">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredActiveShipmentLists.map((list) => (
                      <TableRow key={list.id} className="hover:bg-muted/30">
                        <TableCell className="font-mono text-xs font-bold text-primary">{list.id}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`uppercase text-[10px] font-black ${
                            list.type === 'tampone' ? 'border-purple-200 text-purple-700 bg-purple-50' :
                            list.type === 'acqua' ? 'border-blue-200 text-blue-700 bg-blue-50' :
                            'border-orange-200 text-orange-700 bg-orange-50'
                          }`}>
                            {list.type}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs font-medium">{list.date}</TableCell>
                        <TableCell className="font-black text-sm">{list.samples.length}</TableCell>
                        <TableCell>
                          {getStatusBadge(list.status)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-8 gap-2"
                              onClick={() => {
                                setSelectedList(list);
                                setIsDetailsOpen(true);
                              }}
                            >
                              <Eye className="h-4 w-4" /> Dettagli
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 text-blue-600 hover:bg-blue-50"
                              onClick={() => handleArchiveList(list.id)}
                              title="Archivia lista"
                            >
                              <Archive className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 text-destructive hover:bg-destructive/10"
                              onClick={() => handleDeleteListRequest(list.id)}
                              title="Elimina lista"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredActiveShipmentLists.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                          <p className="text-sm italic">Nessuna lista trovata con i criteri di ricerca.</p>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm overflow-hidden bg-slate-50 border-t-2 border-slate-200">
              <CardHeader className="border-b bg-slate-100/50">
                <div className="flex items-center gap-2">
                  <History className="h-5 w-5 text-slate-600" />
                  <CardTitle className="text-lg text-slate-700">Storico Liste Archiviate</CardTitle>
                </div>
                <CardDescription>Registro delle spedizioni campioni concluse e archiviate.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="font-bold">Codice Lista</TableHead>
                      <TableHead className="font-bold">Tipologia</TableHead>
                      <TableHead className="font-bold">Data Archiviazione</TableHead>
                      <TableHead className="font-bold">N. Campioni</TableHead>
                      <TableHead className="text-right font-bold">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredArchivedShipmentLists.map((list) => (
                      <TableRow key={list.id} className="opacity-70 grayscale-[0.3]">
                        <TableCell className="font-mono text-xs font-bold">{list.id}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="uppercase text-[9px] font-bold">{list.type}</Badge>
                        </TableCell>
                        <TableCell className="text-xs">{list.date}</TableCell>
                        <TableCell className="font-bold text-xs">{list.samples.length}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-8"
                              onClick={() => {
                                setSelectedList(list);
                                setIsDetailsOpen(true);
                              }}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 text-destructive hover:bg-destructive/10"
                              onClick={() => handleDeleteListRequest(list.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredArchivedShipmentLists.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="h-24 text-center text-muted-foreground italic text-xs">
                          Nessuna lista archiviata corrispondente ai filtri.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Modal Conferma Creazione Lista */}
        <Dialog open={isConfirmModalOpen} onOpenChange={setIsConfirmModalOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-primary" /> Genera Lista di Invio
              </DialogTitle>
              <DialogDescription>
                Seleziona se creare una nuova lista o aggiungerli a una esistente per <span className="font-bold uppercase text-primary">{activeAnalysisTab}</span>.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4 space-y-4">
              <div className="space-y-2">
                <Label>Destinazione</Label>
                <Select value={targetListId} onValueChange={setTargetListId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Scegli destinazione..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">Crea Nuova Lista</SelectItem>
                    {openListsOfCurrentType.map(l => (
                      <SelectItem key={l.id} value={l.id}>Aggiungi a Lista Aperta {l.id}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="p-4 bg-muted/30 rounded-lg border border-dashed">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-bold uppercase text-muted-foreground">Campioni selezionati</span>
                  <Badge className="font-black">{samplesToShipCount}</Badge>
                </div>
                <ScrollArea className="h-[150px] pr-2">
                  <div className="space-y-1.5">
                    {pendingSamples.filter(s => s.type === activeAnalysisTab && selectedSamples.includes(s.id)).map(s => (
                      <div key={s.id} className="text-[11px] flex justify-between p-2 bg-white rounded border shadow-sm">
                        <div className="flex flex-col">
                          <span className="font-bold">{s.clientName}</span>
                          <span className="text-[9px] text-muted-foreground italic truncate max-w-[150px]">{s.point}</span>
                        </div>
                        <span className="font-mono text-primary font-black">{s.contractId}</span>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsConfirmModalOpen(false)}>Annulla</Button>
              <Button className="font-bold bg-primary px-8 gap-2 shadow-sm" onClick={finalizeShipmentList}>
                <Save className="h-4 w-4" /> Finalizza
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Dettaglio Lista Esistente */}
        <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
          <DialogContent className="sm:max-w-[850px] max-h-[90vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b bg-card">
              <div className="flex items-center justify-between">
                <div className="flex flex-col gap-2">
                  {logo && (
                    <Image 
                      src={logo.imageUrl} 
                      alt={logo.description} 
                      width={120} 
                      height={40} 
                      className="object-contain" 
                      data-ai-hint={logo.imageHint}
                    />
                  )}
                  <DialogTitle className="flex items-center gap-3 text-2xl font-black tracking-tight">
                    <ClipboardList className="h-7 w-7 text-primary" /> 
                    Dettaglio Lista {selectedList?.id}
                  </DialogTitle>
                </div>
                <div className="flex items-center gap-2">
                  <Select 
                    value={selectedList?.status} 
                    onValueChange={(val) => selectedList && updateStatus(selectedList.id, val as ListStatus)}
                  >
                    <SelectTrigger className="w-[180px] h-8 text-xs font-bold">
                      <SelectValue placeholder="Cambia stato..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="aperta">Aperta (Editing)</SelectItem>
                      <SelectItem value="inviata">Inviata al Lab</SelectItem>
                      <SelectItem value="ricezione_verbali">Ricezione Verbali</SelectItem>
                      <SelectItem value="completata">Completata</SelectItem>
                      <SelectItem value="archiviata">Archiviata</SelectItem>
                    </SelectContent>
                  </Select>
                  <Badge className="bg-primary/10 text-primary border-primary/20 uppercase font-black px-4 py-1 text-xs">
                    {selectedList?.type}
                  </Badge>
                </div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto bg-slate-100/50">
              <div id="shipment-list-capture" className="p-8 space-y-8 bg-white m-6 rounded-xl border shadow-xl min-h-[800px]">
                <div className="flex justify-between items-start border-b-2 border-primary pb-6">
                  <div className="space-y-1">
                    <h2 className="text-xl font-black text-primary uppercase">Chemichal S.p.A.</h2>
                    <p className="text-[9px] leading-relaxed text-muted-foreground uppercase font-bold tracking-widest">
                      Laboratorio Analisi & Controllo Qualità
                    </p>
                  </div>
                  <div className="text-right">
                    <h3 className="text-lg font-black uppercase tracking-tighter">Lista Spedizione Campioni</h3>
                    <p className="text-xs font-bold text-muted-foreground">ID: {selectedList?.id}</p>
                    <p className="text-[10px]">Data: {selectedList?.date}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Card className="p-4 flex flex-col gap-1 border-none shadow-sm bg-slate-50">
                    <span className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Data Creazione</span>
                    <span className="text-sm font-bold">{selectedList?.date}</span>
                  </Card>
                  <Card className="p-4 flex flex-col gap-1 border-none shadow-sm bg-slate-50">
                    <span className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Totale Campioni</span>
                    <span className="text-sm font-bold">{selectedList?.samples.length} unità</span>
                  </Card>
                  <Card className="p-4 flex flex-col gap-1 border-none shadow-sm bg-slate-50">
                    <span className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Stato Spedizione</span>
                    <div className="mt-1">{selectedList && getStatusBadge(selectedList.status)}</div>
                  </Card>
                </div>

                <div className="space-y-4">
                  <h4 className="text-xs font-black uppercase tracking-widest text-primary flex items-center gap-2 border-b pb-2">
                    <Beaker className="h-4 w-4" /> Campioni Inclusi nella Spedizione
                  </h4>
                  <div className="border rounded-xl bg-white overflow-hidden shadow-sm">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-slate-50/50">
                          <TableHead className="text-[10px] font-bold h-9">VERBALE RIF.</TableHead>
                          <TableHead className="text-[10px] font-bold h-9">CLIENTE / SEDE OPERATIVA</TableHead>
                          <TableHead className="text-[10px] font-bold h-9">PUNTO DI PRELIEVO</TableHead>
                          <TableHead className="text-[10px] font-bold h-9">ANALISI</TableHead>
                          {selectedList?.type === 'acqua' && <TableHead className="text-[10px] font-bold h-9 text-right">TEMP.</TableHead>}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedList?.samples.map((sample) => (
                          <TableRow key={sample.id}>
                            <TableCell className="text-[10px] font-mono font-bold text-primary">{sample.contractId}</TableCell>
                            <TableCell>
                              <div className="flex flex-col">
                                <span className="text-xs font-black">{sample.clientName}</span>
                                <span className="text-[9px] text-muted-foreground italic leading-tight">{sample.clientAddress}</span>
                              </div>
                            </TableCell>
                            <TableCell className="text-xs italic">{sample.point}</TableCell>
                            <TableCell>
                              <Badge variant="secondary" className="text-[9px] uppercase font-black">{sample.analysis}</Badge>
                            </TableCell>
                            {selectedList?.type === 'acqua' && (
                              <TableCell className="text-right text-xs font-black text-blue-600">{sample.temp}°C</TableCell>
                            )}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                <div className="mt-12 pt-12 border-t grid grid-cols-2 gap-12">
                  <div className="text-center">
                    <p className="text-[8px] uppercase font-black text-muted-foreground mb-8">Responsabile Qualità In loco</p>
                    <div className="border-b border-dashed border-slate-300 h-12 flex items-center justify-center">
                      <span className="text-[10px] italic">Firma incaricato</span>
                    </div>
                  </div>
                  <div className="text-center">
                    <p className="text-[8px] uppercase font-black text-muted-foreground mb-8">Accettazione Laboratorio</p>
                    <div className="border-b border-dashed border-slate-300 h-12"></div>
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter className="p-6 border-t bg-card">
              <Button variant="ghost" onClick={() => setIsDetailsOpen(false)}>Chiudi</Button>
              <Button 
                variant="outline" 
                className="gap-2 font-bold text-blue-600 border-blue-200 hover:bg-blue-50" 
                onClick={handleExportListAction}
                disabled={isExporting}
              >
                {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" />}
                Genera PDF & Invia / Condividi
              </Button>
              <Button className="gap-2 font-bold bg-primary px-8 shadow-sm" onClick={() => setIsDetailsOpen(false)}>
                <Save className="h-4 w-4" /> Salva Modifiche
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* AlertDialog per Eliminazione Lista */}
        <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="text-destructive flex items-center gap-2">
                <Trash2 className="h-5 w-5" /> Conferma Eliminazione
              </AlertDialogTitle>
              <AlertDialogDescription>
                Sei sicuro di voler eliminare definitivamente questa lista di invio? I campioni associati torneranno disponibili nella coda di spedizione. Questa operazione non può essere annullata.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setListToDelete(null)}>Annulla</AlertDialogCancel>
              <AlertDialogAction onClick={confirmDeleteList} className="bg-destructive hover:bg-destructive/90">
                Elimina Permanentemente
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
}
