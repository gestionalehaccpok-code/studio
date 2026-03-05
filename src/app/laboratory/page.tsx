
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
  Send, 
  Trash2, 
  Eye, 
  ChevronRight,
  CheckCircle2,
  Calendar,
  ClipboardList
} from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { MOCK_CONTRACTS, MOCK_CLIENTS } from "@/lib/mock-data";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

type AnalysisType = 'tampone' | 'acqua' | 'alimento';

interface LabSample {
  id: string;
  contractId: string;
  clientName: string;
  date: string;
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
  status: 'draft' | 'sent' | 'received';
}

export default function LaboratoryPage() {
  const { toast } = useToast();
  const [selectedSamples, setSelectedSamples] = useState<string[]>([]);
  const [shipmentLists, setShipmentLists] = useState<ShipmentList[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedList, setSelectedList] = useState<ShipmentList | null>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Aggrega tutti i campioni dalle lavorazioni acquisite
  const allSamples = useMemo(() => {
    const samples: LabSample[] = [];
    MOCK_CONTRACTS.forEach(contract => {
      const client = MOCK_CLIENTS.find(c => c.id === contract.clientId);
      if (contract.inspectionData) {
        contract.inspectionData.tamponi.forEach(t => {
          samples.push({
            id: t.id,
            contractId: contract.id,
            clientName: client?.name || 'N/A',
            date: contract.startDate,
            type: 'tampone',
            analysis: t.description,
            point: t.pointDescription
          });
        });
        contract.inspectionData.prelieviAcqua.forEach(w => {
          samples.push({
            id: w.id,
            contractId: contract.id,
            clientName: client?.name || 'N/A',
            date: contract.startDate,
            type: 'acqua',
            analysis: w.description,
            point: w.pointDescription,
            temp: w.temperature
          });
        });
        contract.inspectionData.prelieviAlimenti.forEach(a => {
          samples.push({
            id: a.id,
            contractId: contract.id,
            clientName: client?.name || 'N/A',
            date: contract.startDate,
            type: 'alimento',
            analysis: a.description,
            point: a.pointDescription
          });
        });
      }
    });
    return samples;
  }, []);

  // Filtra i campioni non ancora inclusi in una lista
  const pendingSamples = useMemo(() => {
    const shippedIds = shipmentLists.flatMap(list => list.samples.map(s => s.id));
    return allSamples.filter(s => !shippedIds.includes(s.id));
  }, [allSamples, shipmentLists]);

  const handleToggleSelection = (id: string) => {
    setSelectedSamples(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const createShipmentList = (type: AnalysisType) => {
    const samplesToShip = pendingSamples.filter(s => s.type === type && selectedSamples.includes(s.id));
    
    if (samplesToShip.length === 0) {
      toast({ title: "Attenzione", description: "Seleziona almeno un campione della tipologia corretta.", variant: "destructive" });
      return;
    }

    const newList: ShipmentList = {
      id: `LST-${format(new Date(), 'yyyyMMdd')}-${(shipmentLists.length + 1).toString().padStart(3, '0')}`,
      type,
      date: format(new Date(), 'yyyy-MM-dd HH:mm'),
      samples: samplesToShip,
      status: 'draft'
    };

    setShipmentLists([newList, ...shipmentLists]);
    setSelectedSamples([]);
    toast({ title: "Lista Creata", description: `Generata lista ${newList.id} con ${samplesToShip.length} campioni.` });
  };

  const sendList = (id: string) => {
    setShipmentLists(prev => prev.map(l => l.id === id ? { ...l, status: 'sent' } : l));
    toast({ title: "Lista Inviata", description: "La lista e i campioni sono stati inviati al laboratorio." });
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Laboratorio</h1>
            <p className="text-muted-foreground">Gestione campioni, analisi e liste di invio per Chemical SpA.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" className="gap-2">
              <ClipboardList className="h-4 w-4" /> Archivio Liste
            </Button>
          </div>
        </div>

        <Tabs defaultValue="pending" className="space-y-6">
          <TabsList className="bg-card border shadow-sm p-1">
            <TabsTrigger value="pending" className="gap-2">
              <FlaskConical className="h-4 w-4" /> Campioni da Inviare
            </TabsTrigger>
            <TabsTrigger value="shipments" className="gap-2">
              <ListChecks className="h-4 w-4" /> Liste di Invio
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="space-y-6">
            <Tabs defaultValue="tampone">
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
                    className="gap-2 flex-1 md:flex-none"
                    onClick={() => {
                      const activeTab = document.querySelector('[data-state="active"][role="tab"]')?.getAttribute('value') as AnalysisType;
                      createShipmentList(activeTab);
                    }}
                  >
                    <Send className="h-4 w-4" /> Crea Lista Invio
                  </Button>
                </div>
              </div>

              {['tampone', 'acqua', 'alimento'].map((type) => (
                <TabsContent key={type} value={type}>
                  <Card className="border-none shadow-sm">
                    <CardContent className="p-0">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-[50px]"></TableHead>
                            <TableHead>Protocollo</TableHead>
                            <TableHead>Cliente</TableHead>
                            <TableHead>Punto Prelievo</TableHead>
                            <TableHead>Analisi</TableHead>
                            <TableHead>Data Prelievo</TableHead>
                            {type === 'acqua' && <TableHead className="text-right">Temp.</TableHead>}
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pendingSamples.filter(s => s.type === type).map((sample) => (
                            <TableRow key={sample.id}>
                              <TableCell>
                                <Checkbox 
                                  checked={selectedSamples.includes(sample.id)}
                                  onCheckedChange={() => handleToggleSelection(sample.id)}
                                />
                              </TableCell>
                              <TableCell className="font-mono text-xs font-bold">{sample.contractId}</TableCell>
                              <TableCell className="font-medium">{sample.clientName}</TableCell>
                              <TableCell className="text-xs italic">{sample.point}</TableCell>
                              <TableCell>
                                <Badge variant="outline" className="text-[10px] uppercase">{sample.analysis}</Badge>
                              </TableCell>
                              <TableCell className="text-sm">
                                <div className="flex items-center gap-1.5">
                                  <Calendar className="h-3 w-3 text-muted-foreground" />
                                  {sample.date}
                                </div>
                              </TableCell>
                              {type === 'acqua' && <TableCell className="text-right font-bold text-blue-600">{sample.temp}°C</TableCell>}
                            </TableRow>
                          ))}
                          {pendingSamples.filter(s => s.type === type).length === 0 && (
                            <TableRow>
                              <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                                Nessun campione di tipo {type} in attesa di invio.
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
            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle>Liste di Invio Generate</CardTitle>
                <CardDescription>Storico delle spedizioni effettuate al laboratorio.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID Lista</TableHead>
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
                          <Badge variant="outline" className={`uppercase text-[10px] ${
                            list.type === 'tampone' ? 'border-purple-200 text-purple-700 bg-purple-50' :
                            list.type === 'acqua' ? 'border-blue-200 text-blue-700 bg-blue-50' :
                            'border-orange-200 text-orange-700 bg-orange-50'
                          }`}>
                            {list.type}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">{list.date}</TableCell>
                        <TableCell className="font-bold">{list.samples.length}</TableCell>
                        <TableCell>
                          {list.status === 'draft' && <Badge variant="secondary">Bozza</Badge>}
                          {list.status === 'sent' && <Badge className="bg-blue-500">Inviata</Badge>}
                          {list.status === 'received' && <Badge className="bg-green-500">Esiti Ricevuti</Badge>}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="gap-2"
                              onClick={() => {
                                setSelectedList(list);
                                setIsDetailsOpen(true);
                              }}
                            >
                              <Eye className="h-4 w-4" /> Dettagli
                            </Button>
                            {list.status === 'draft' && (
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="gap-2 border-primary/30 text-primary"
                                onClick={() => sendList(list.id)}
                              >
                                <Send className="h-4 w-4" /> Invia
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {shipmentLists.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                          Nessuna lista di invio creata.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Modal Dettaglio Lista */}
        <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
          <DialogContent className="sm:max-w-[800px] max-h-[80vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b bg-card">
              <div className="flex items-center justify-between">
                <DialogTitle className="flex items-center gap-2 text-2xl font-black">
                  <ClipboardList className="h-6 w-6 text-primary" /> 
                  Dettaglio Lista {selectedList?.id}
                </DialogTitle>
                <Badge className="bg-primary/10 text-primary border-primary/20 uppercase font-black text-[10px]">
                  {selectedList?.type}
                </Badge>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50">
              <div className="grid grid-cols-3 gap-4">
                <Card className="p-4 flex flex-col gap-1 border-none shadow-sm">
                  <span className="text-[10px] uppercase font-black text-muted-foreground">Creato il</span>
                  <span className="text-sm font-bold">{selectedList?.date}</span>
                </Card>
                <Card className="p-4 flex flex-col gap-1 border-none shadow-sm">
                  <span className="text-[10px] uppercase font-black text-muted-foreground">Campioni</span>
                  <span className="text-sm font-bold">{selectedList?.samples.length}</span>
                </Card>
                <Card className="p-4 flex flex-col gap-1 border-none shadow-sm">
                  <span className="text-[10px] uppercase font-black text-muted-foreground">Stato Spedizione</span>
                  <Badge variant="outline" className="w-fit">{selectedList?.status === 'sent' ? 'INVIATA' : 'BOZZA'}</Badge>
                </Card>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-black uppercase tracking-tight text-primary flex items-center gap-2">
                  <Beaker className="h-4 w-4" /> Elenco Campioni Inclusi
                </h4>
                <div className="border rounded-xl bg-white overflow-hidden shadow-sm">
                  <Table>
                    <TableHeader className="bg-muted/30">
                      <TableRow>
                        <TableHead className="text-[10px] h-8">CLIENTE</TableHead>
                        <TableHead className="text-[10px] h-8">PUNTO PRELIEVO</TableHead>
                        <TableHead className="text-[10px] h-8">ANALISI</TableHead>
                        {selectedList?.type === 'acqua' && <TableHead className="text-[10px] h-8 text-right">TEMP.</TableHead>}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedList?.samples.map((sample) => (
                        <TableRow key={sample.id}>
                          <TableCell className="text-xs font-bold">{sample.clientName}</TableCell>
                          <TableCell className="text-xs">{sample.point}</TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="text-[9px] uppercase">{sample.analysis}</Badge>
                          </TableCell>
                          {selectedList?.type === 'acqua' && (
                            <TableCell className="text-right text-xs font-bold text-blue-600">{sample.temp}°C</TableCell>
                          )}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>

            <DialogFooter className="p-6 border-t bg-card">
              <Button variant="outline" onClick={() => setIsDetailsOpen(false)}>Chiudi</Button>
              {selectedList?.status === 'draft' && (
                <Button className="gap-2" onClick={() => {
                  sendList(selectedList.id);
                  setIsDetailsOpen(false);
                }}>
                  <Send className="h-4 w-4" /> Conferma Invio Laboratorio
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
