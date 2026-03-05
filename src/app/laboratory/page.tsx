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
  Layers
} from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { MOCK_CLIENTS } from "@/lib/mock-data";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { useJobs } from "@/lib/contexts/JobsContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type AnalysisType = 'tampone' | 'acqua' | 'alimento';
type ListStatus = 'aperta' | 'inviata' | 'ricezione_verbali' | 'completata';

interface LabSample {
  id: string;
  contractId: string;
  clientName: string;
  date: string;
  time: string;
  type: AnalysisType;
  analysis: string;
  point: string;
  temp?: string;
}

interface ShipmentList {
  id: string;
  type: AnalysisType;
  date: string;
  samples: LabSample[];
  status: ListStatus;
}

export default function LaboratoryPage() {
  const { jobs: allJobs } = useJobs();
  const { toast } = useToast();
  const [selectedSamples, setSelectedSamples] = useState<string[]>([]);
  const [shipmentLists, setShipmentLists] = useState<ShipmentList[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [selectedList, setSelectedList] = useState<ShipmentList | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeAnalysisTab, setActiveAnalysisTab] = useState<AnalysisType>('tampone');
  
  // Per l'aggiunta a liste esistenti
  const [targetListId, setTargetListId] = useState<string>("new");

  useEffect(() => {
    setIsMounted(true);
    const savedLists = localStorage.getItem('vinsystem_lab_lists');
    if (savedLists) {
      try {
        setShipmentLists(JSON.parse(savedLists));
      } catch (e) {
        console.error("Errore caricamento liste lab", e);
      }
    }
  }, []);

  useEffect(() => {
    if (isMounted) {
      localStorage.setItem('vinsystem_lab_lists', JSON.stringify(shipmentLists));
    }
  }, [shipmentLists, isMounted]);

  // Aggrega tutti i campioni dalle lavorazioni acquisite
  const allSamples = useMemo(() => {
    const samples: LabSample[] = [];
    allJobs.forEach(contract => {
      const client = MOCK_CLIENTS.find(c => c.id === contract.clientId);
      if (contract.inspectionData) {
        // Tamponi
        contract.inspectionData.tamponi.forEach(t => {
          samples.push({
            id: t.id,
            contractId: contract.id,
            clientName: client?.name || 'Cliente Nuovo',
            date: contract.startDate,
            time: t.time,
            type: 'tampone',
            analysis: t.description,
            point: t.pointDescription
          });
        });
        // Acqua
        contract.inspectionData.prelieviAcqua.forEach(w => {
          samples.push({
            id: w.id,
            contractId: contract.id,
            clientName: client?.name || 'Cliente Nuovo',
            date: contract.startDate,
            time: w.time,
            type: 'acqua',
            analysis: w.description,
            point: w.pointDescription,
            temp: w.temperature
          });
        });
        // Alimenti
        contract.inspectionData.prelieviAlimenti.forEach(a => {
          samples.push({
            id: a.id,
            contractId: contract.id,
            clientName: client?.name || 'Cliente Nuovo',
            date: contract.startDate,
            time: a.time,
            type: 'alimento',
            analysis: a.description,
            point: a.pointDescription
          });
        });
      }
    });
    return samples;
  }, [allJobs]);

  // Filtra i campioni non ancora inclusi in una lista
  const pendingSamples = useMemo(() => {
    const shippedIds = shipmentLists.flatMap(list => list.samples.map(s => s.id));
    const filtered = allSamples.filter(s => !shippedIds.includes(s.id));
    
    if (!searchQuery) return filtered;
    
    return filtered.filter(s => 
      s.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.contractId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.point.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [allSamples, shipmentLists, searchQuery]);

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
        description: `Seleziona almeno un campione di tipo ${activeAnalysisTab} per creare la lista.`, 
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
      setShipmentLists([newList, ...shipmentLists]);
      toast({ title: "Lista Creata", description: `Generata nuova lista ${newList.id}.` });
    } else {
      setShipmentLists(prev => prev.map(l => {
        if (l.id === targetListId) {
          return { ...l, samples: [...l.samples, ...samplesToShip] };
        }
        return l;
      }));
      toast({ title: "Lista Aggiornata", description: `Aggiunti ${samplesToShip.length} campioni alla lista ${targetListId}.` });
    }

    setSelectedSamples([]);
    setIsConfirmModalOpen(false);
  };

  const updateListStatus = (id: string, newStatus: ListStatus) => {
    setShipmentLists(prev => prev.map(l => l.id === id ? { ...l, status: newStatus } : l));
    if (selectedList && selectedList.id === id) {
      setSelectedList({ ...selectedList, status: newStatus });
    }
    toast({ title: "Stato Aggiornato", description: `La lista è ora in stato: ${newStatus.replace('_', ' ')}` });
  };

  const getStatusBadge = (status: ListStatus) => {
    switch (status) {
      case 'aperta': return <Badge variant="secondary" className="bg-yellow-100 text-yellow-700 border-yellow-200">APERTA</Badge>;
      case 'inviata': return <Badge className="bg-blue-600 text-white border-blue-700">INVIATA</Badge>;
      case 'ricezione_verbali': return <Badge className="bg-purple-600 text-white border-purple-700">RICEZIONE VERBALI</Badge>;
      case 'completata': return <Badge className="bg-green-600 text-white border-green-700">COMPLETATA</Badge>;
    }
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Laboratorio Analisi</h1>
            <p className="text-muted-foreground">Gestione dei campionamenti e spedizione al laboratorio centrale.</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                className="pl-9 h-9" 
                placeholder="Cerca campioni..." 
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
              <Badge variant="secondary" className="ml-1 h-5 px-1.5">{shipmentLists.length}</Badge>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="space-y-6">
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
                    className="gap-2 flex-1 md:flex-none font-bold"
                    onClick={handleOpenConfirmModal}
                    disabled={samplesToShipCount === 0}
                  >
                    <Plus className="h-4 w-4" /> Genera/Aggiorna Lista {samplesToShipCount > 0 && `(${samplesToShipCount})`}
                  </Button>
                </div>
              </div>

              {['tampone', 'acqua', 'alimento'].map((type) => (
                <TabsContent key={type} value={type}>
                  <Card className="border-none shadow-sm overflow-hidden">
                    <CardContent className="p-0">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/30">
                            <TableHead className="w-[50px]"></TableHead>
                            <TableHead>Protocollo</TableHead>
                            <TableHead>Cliente</TableHead>
                            <TableHead>Punto di Prelievo</TableHead>
                            <TableHead>Analisi Richiesta</TableHead>
                            <TableHead>Data e Ora</TableHead>
                            {type === 'acqua' && <TableHead className="text-right">Temp.</TableHead>}
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pendingSamples.filter(s => s.type === type).map((sample) => (
                            <TableRow key={sample.id} className="hover:bg-accent/30">
                              <TableCell>
                                <Checkbox 
                                  checked={selectedSamples.includes(sample.id)}
                                  onCheckedChange={() => handleToggleSelection(sample.id)}
                                />
                              </TableCell>
                              <TableCell className="font-mono text-[11px] font-black text-primary">{sample.contractId}</TableCell>
                              <TableCell>
                                <span className="font-bold text-sm">{sample.clientName}</span>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1.5 text-xs">
                                  <MapPin className="h-3 w-3 text-muted-foreground" />
                                  <span className="italic">{sample.point}</span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline" className={`text-[9px] uppercase font-black ${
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
                                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                                  <Beaker className="h-8 w-8 opacity-20" />
                                  <p className="text-sm italic">Nessun campione di tipo {type} in attesa di spedizione.</p>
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

          <TabsContent value="shipments">
            <Card className="border-none shadow-sm overflow-hidden">
              <CardHeader className="border-b bg-muted/10">
                <CardTitle className="text-lg">Archivio Liste di Invio</CardTitle>
                <CardDescription>Storico delle spedizioni campioni effettuate verso il laboratorio.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead>Codice Lista</TableHead>
                      <TableHead>Tipologia</TableHead>
                      <TableHead>Data Creazione</TableHead>
                      <TableHead>N. Campioni</TableHead>
                      <TableHead>Stato</TableHead>
                      <TableHead className="text-right">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {shipmentLists.map((list) => (
                      <TableRow key={list.id}>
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
                        </TableCell>
                      </TableRow>
                    ))}
                    {shipmentLists.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="h-48 text-center text-muted-foreground">
                          <div className="flex flex-col items-center gap-2">
                            <ClipboardList className="h-8 w-8 opacity-20" />
                            <p className="text-sm italic">Nessuna lista di invio generata.</p>
                          </div>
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
                Seleziona se creare una nuova lista o aggiungerli a una esistente per <span className="font-bold uppercase">{activeAnalysisTab}</span>.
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
                  <span className="text-xs font-bold uppercase text-muted-foreground">Campioni in transito</span>
                  <Badge className="font-black">{samplesToShipCount}</Badge>
                </div>
                <div className="max-h-[150px] overflow-y-auto space-y-1.5 pr-2">
                  {pendingSamples.filter(s => s.type === activeAnalysisTab && selectedSamples.includes(s.id)).map(s => (
                    <div key={s.id} className="text-xs flex justify-between p-2 bg-white rounded border shadow-sm">
                      <div className="flex flex-col">
                        <span className="font-bold">{s.clientName}</span>
                        <span className="text-[10px] text-muted-foreground italic">{s.point}</span>
                      </div>
                      <span className="font-mono text-primary font-black">{s.contractId}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsConfirmModalOpen(false)}>Annulla</Button>
              <Button className="font-bold bg-primary px-8 gap-2" onClick={finalizeShipmentList}>
                <Save className="h-4 w-4" /> Salva
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Dettaglio Lista Esistente */}
        <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
          <DialogContent className="sm:max-w-[850px] max-h-[90vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b bg-card">
              <div className="flex items-center justify-between">
                <DialogTitle className="flex items-center gap-3 text-2xl font-black tracking-tight">
                  <ClipboardList className="h-7 w-7 text-primary" /> 
                  Dettaglio Lista {selectedList?.id}
                </DialogTitle>
                <div className="flex items-center gap-2">
                  <Select 
                    value={selectedList?.status} 
                    onValueChange={(val) => selectedList && updateListStatus(selectedList.id, val as ListStatus)}
                  >
                    <SelectTrigger className="w-[180px] h-8 text-xs">
                      <SelectValue placeholder="Cambia stato..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="aperta">Aperta</SelectItem>
                      <SelectItem value="inviata">Inviata</SelectItem>
                      <SelectItem value="ricezione_verbali">Ricezione Verbali</SelectItem>
                      <SelectItem value="completata">Completata</SelectItem>
                    </SelectContent>
                  </Select>
                  <Badge className="bg-primary/10 text-primary border-primary/20 uppercase font-black px-4 py-1 text-xs">
                    {selectedList?.type}
                  </Badge>
                </div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto p-6 space-y-8 bg-slate-50/50">
              <div className="grid grid-cols-3 gap-6">
                <Card className="p-4 flex flex-col gap-1 border-none shadow-sm bg-white">
                  <span className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Data Creazione</span>
                  <span className="text-sm font-bold">{selectedList?.date}</span>
                </Card>
                <Card className="p-4 flex flex-col gap-1 border-none shadow-sm bg-white">
                  <span className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Totale Campioni</span>
                  <span className="text-sm font-bold">{selectedList?.samples.length} unità</span>
                </Card>
                <Card className="p-4 flex flex-col gap-1 border-none shadow-sm bg-white">
                  <span className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Stato Attuale</span>
                  <div className="mt-1">{selectedList && getStatusBadge(selectedList.status)}</div>
                </Card>
              </div>

              <div className="space-y-4">
                <h4 className="text-xs font-black uppercase tracking-widest text-primary flex items-center gap-2">
                  <Beaker className="h-4 w-4" /> Campioni Inclusi nella Spedizione
                </h4>
                <div className="border rounded-xl bg-white overflow-hidden shadow-sm">
                  <Table>
                    <TableHeader className="bg-muted/30">
                      <TableRow>
                        <TableHead className="text-[10px] h-9">PROT.</TableHead>
                        <TableHead className="text-[10px] h-9">CLIENTE</TableHead>
                        <TableHead className="text-[10px] h-9">PUNTO DI PRELIEVO</TableHead>
                        <TableHead className="text-[10px] h-9">ANALISI</TableHead>
                        {selectedList?.type === 'acqua' && <TableHead className="text-[10px] h-9 text-right">TEMP.</TableHead>}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedList?.samples.map((sample) => (
                        <TableRow key={sample.id}>
                          <TableCell className="text-[10px] font-mono font-bold text-primary">{sample.contractId}</TableCell>
                          <TableCell className="text-xs font-black">{sample.clientName}</TableCell>
                          <TableCell className="text-xs italic">{sample.point}</TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="text-[9px] uppercase font-bold">{sample.analysis}</Badge>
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
            </div>

            <DialogFooter className="p-6 border-t bg-card">
              <Button variant="ghost" onClick={() => setIsDetailsOpen(false)}>Chiudi</Button>
              <Button variant="outline" className="gap-2" onClick={() => window.print()}>
                <ClipboardList className="h-4 w-4" /> Stampa Lista Invio
              </Button>
              <Button className="gap-2 font-bold bg-primary px-8" onClick={() => setIsDetailsOpen(false)}>
                <Save className="h-4 w-4" /> Salva
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
