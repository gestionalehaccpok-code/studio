"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  ClipboardCheck, 
  Plus, 
  Wand2, 
  Loader2, 
  FileText, 
  Download, 
  Printer, 
  Share2, 
  Eye, 
  Search,
  FlaskConical,
  Droplets,
  Pizza,
  MapPin,
  Calendar,
  Clock,
  User,
  CheckCircle2
} from "lucide-react";
import { useState, useMemo } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { populateInspectionReport } from "@/ai/flows/ai-inspection-report-populator";
import { useToast } from "@/hooks/use-toast";
import { MOCK_CONTRACTS, MOCK_CLIENTS } from "@/lib/mock-data";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format } from "date-fns";

export default function InspectionsPage() {
  const [isPopulating, setIsPopulating] = useState(false);
  const [rawNotes, setRawNotes] = useState("");
  const [generatedReport, setGeneratedReport] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedInspectionId, setSelectedInspectionId] = useState<string | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  
  const { toast } = useToast();

  // Filtriamo le lavorazioni che includono una "Visita Ispettiva"
  const inspectionWorkOrders = useMemo(() => {
    return MOCK_CONTRACTS.filter(c => 
      c.type.toLowerCase().includes("visita") || 
      c.type.toLowerCase().includes("ispezione")
    ).filter(c => 
      c.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      MOCK_CLIENTS.find(client => client.id === c.clientId)?.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm]);

  const selectedInspection = useMemo(() => {
    return MOCK_CONTRACTS.find(c => c.id === selectedInspectionId);
  }, [selectedInspectionId]);

  const selectedClient = useMemo(() => {
    if (!selectedInspection) return null;
    return MOCK_CLIENTS.find(c => c.id === selectedInspection.clientId);
  }, [selectedInspection]);

  const handlePopulate = async () => {
    if (!rawNotes) return;
    setIsPopulating(true);
    try {
      const result = await populateInspectionReport({
        reportDetails: rawNotes,
      });
      setGeneratedReport(result.populatedReport);
      toast({ title: "Verbale Generato", description: "L'AI ha strutturato il verbale di visita." });
    } catch (err) {
      toast({ title: "Errore", description: "Impossibile generare il verbale.", variant: "destructive" });
    } finally {
      setIsPopulating(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Verbali di Visita</h1>
            <p className="text-muted-foreground">Monitora le ispezioni e genera verbali professionali.</p>
          </div>
          <div className="flex items-center gap-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2 bg-accent/10 border-accent/20 text-primary">
                  <Wand2 className="h-4 w-4" /> AI Report Populator
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[700px] max-h-[90vh] flex flex-col">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <ClipboardCheck className="h-5 w-5 text-accent" /> Compilazione Assistita Verbale
                  </DialogTitle>
                </DialogHeader>
                <div className="flex-1 overflow-y-auto py-4 space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Note e Osservazioni di Campo</label>
                    <Textarea 
                      placeholder="Inserisci qui i punti chiave raccolti durante l'ispezione..."
                      value={rawNotes}
                      onChange={(e) => setRawNotes(e.target.value)}
                      className="min-h-[150px]"
                    />
                  </div>
                  {generatedReport && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Anteprima Report Generato</label>
                      <pre className="p-4 bg-muted rounded-md text-xs whitespace-pre-wrap font-sans border shadow-inner">
                        {generatedReport}
                      </pre>
                    </div>
                  )}
                </div>
                <DialogFooter className="pt-2 border-t mt-4">
                  <Button variant="outline" onClick={() => { setGeneratedReport(""); setRawNotes(""); }}>Resetta</Button>
                  <Button onClick={handlePopulate} disabled={isPopulating || !rawNotes}>
                    {isPopulating ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Elaborazione...</> : "Genera Report Professionale"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Button className="gap-2">
              <Plus className="h-4 w-4" /> Nuovo Verbale Manuale
            </Button>
          </div>
        </div>

        <Card className="shadow-sm border-none">
          <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <CardTitle>Ispezioni e Lavorazioni Tecniche</CardTitle>
              <CardDescription>Elenco delle visite ispettive acquisite dal sistema.</CardDescription>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                className="pl-10" 
                placeholder="Cerca protocollo o cliente..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Protocollo</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Data Ispezione</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Stato</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {inspectionWorkOrders.map((wo) => {
                  const client = MOCK_CLIENTS.find(c => c.id === wo.clientId);
                  return (
                    <TableRow key={wo.id}>
                      <TableCell className="font-mono text-xs font-bold">{wo.id}</TableCell>
                      <TableCell className="font-medium">{client?.name}</TableCell>
                      <TableCell className="text-sm">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                          {wo.startDate}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px] uppercase">{wo.type}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={wo.status === 'active' ? 'bg-green-500' : 'bg-slate-500'}>
                          {wo.status === 'active' ? 'Completata' : 'In attesa'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="gap-2"
                          onClick={() => {
                            setSelectedInspectionId(wo.id);
                            setIsDetailsOpen(true);
                          }}
                        >
                          <Eye className="h-4 w-4" /> Dettagli Verbale
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {inspectionWorkOrders.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                      Nessun verbale trovato.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Modal Dettagli Ispezione */}
        <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
          <DialogContent className="sm:max-w-[950px] h-[90vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b bg-card">
              <div className="flex items-center justify-between">
                <DialogTitle className="flex items-center gap-2 text-2xl">
                  <ClipboardCheck className="h-6 w-6 text-primary" /> 
                  Verbale di Ispezione {selectedInspectionId}
                </DialogTitle>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="border-primary/20 text-primary uppercase">VISITA ISPETTIVA</Badge>
                </div>
              </div>
            </DialogHeader>

            <Tabs defaultValue="detalils" className="flex-1 flex flex-col min-h-0">
              <div className="px-6 border-b bg-muted/20">
                <TabsList className="bg-transparent border-none p-0 h-12 gap-6">
                  <TabsTrigger value="detalils" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2">
                    <FileText className="h-4 w-4" /> Dettagli Tecnici
                  </TabsTrigger>
                  <TabsTrigger value="pdf" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2">
                    <Printer className="h-4 w-4" /> Anteprima PDF
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="flex-1 overflow-hidden">
                <TabsContent value="detalils" className="h-full m-0 p-6 overflow-y-auto">
                  <div className="grid md:grid-cols-3 gap-6">
                    {/* Info Cliente */}
                    <Card className="col-span-3 shadow-none border bg-primary/5">
                      <CardContent className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="space-y-1">
                          <Label className="text-[10px] uppercase text-muted-foreground font-bold">Cliente</Label>
                          <p className="text-sm font-bold">{selectedClient?.name}</p>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] uppercase text-muted-foreground font-bold">Data Visita</Label>
                          <p className="text-sm">{selectedInspection?.startDate}</p>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] uppercase text-muted-foreground font-bold">Ispettore</Label>
                          <p className="text-sm">Marco Rossi (AI Assistant)</p>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] uppercase text-muted-foreground font-bold">Stato</Label>
                          <div className="flex items-center gap-1.5 text-green-600 font-bold text-sm">
                            <CheckCircle2 className="h-4 w-4" /> Finalizzato
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Tamponi */}
                    <Card className="shadow-none border">
                      <CardHeader className="pb-3 border-b bg-purple-50/50">
                        <CardTitle className="text-sm font-bold flex items-center gap-2 text-purple-800">
                          <FlaskConical className="h-4 w-4" /> Tamponi Superfici
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-4">
                        <div className="space-y-3">
                          {[
                            { time: "10:30", loc: "Tagliere Cucina" },
                            { time: "10:45", loc: "Piano Lavoro Carne" },
                            { time: "11:00", loc: "Affettatrice Salumi" }
                          ].map((t, i) => (
                            <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-muted/30 text-xs border">
                              <span className="font-bold">{t.loc}</span>
                              <span className="text-muted-foreground flex items-center gap-1">
                                <Clock className="h-3 w-3" /> {t.time}
                              </span>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Acqua */}
                    <Card className="shadow-none border">
                      <CardHeader className="pb-3 border-b bg-blue-50/50">
                        <CardTitle className="text-sm font-bold flex items-center gap-2 text-blue-800">
                          <Droplets className="h-4 w-4" /> Prelievi Acqua
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-4">
                        <div className="space-y-3">
                          {[
                            { time: "09:15", loc: "Rubinetto Principale", temp: "18.5°C" },
                            { time: "12:30", loc: "Pozzetto Esterno", temp: "14.2°C" }
                          ].map((w, i) => (
                            <div key={i} className="space-y-1 p-2 rounded-lg bg-muted/30 text-xs border">
                              <div className="flex justify-between items-center">
                                <span className="font-bold">{w.loc}</span>
                                <Badge className="bg-blue-100 text-blue-700 h-5 text-[10px]">{w.temp}</Badge>
                              </div>
                              <span className="text-muted-foreground flex items-center gap-1">
                                <Clock className="h-3 w-3" /> {w.time}
                              </span>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Alimenti */}
                    <Card className="shadow-none border">
                      <CardHeader className="pb-3 border-b bg-orange-50/50">
                        <CardTitle className="text-sm font-bold flex items-center gap-2 text-orange-800">
                          <Pizza className="h-4 w-4" /> Prelievi Alimenti
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-4">
                        <div className="space-y-3">
                          {[
                            { time: "11:30", loc: "Pasta Fresca (Uovo)" }
                          ].map((f, i) => (
                            <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-muted/30 text-xs border">
                              <span className="font-bold">{f.loc}</span>
                              <span className="text-muted-foreground flex items-center gap-1">
                                <Clock className="h-3 w-3" /> {f.time}
                              </span>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>

                <TabsContent value="pdf" className="h-full m-0 p-6 bg-slate-100/50 overflow-y-auto">
                  <div className="max-w-[800px] mx-auto space-y-6">
                    <div className="flex justify-end gap-2 mb-4">
                      <Button size="sm" variant="outline" className="gap-2 bg-white" onClick={handlePrint}>
                        <Printer className="h-4 w-4" /> Stampa Verbale
                      </Button>
                      <Button size="sm" className="gap-2 bg-green-600 hover:bg-green-700">
                        <Share2 className="h-4 w-4" /> Invia WhatsApp
                      </Button>
                      <Button size="sm" variant="secondary" className="gap-2">
                        <Download className="h-4 w-4" /> Scarica PDF
                      </Button>
                    </div>

                    <Card className="border shadow-lg bg-white p-12 min-h-[1000px] flex flex-col">
                      <div className="flex justify-between items-start mb-12">
                        <div className="space-y-1">
                          <h2 className="text-3xl font-black text-primary tracking-tighter italic">VINSYSTEM 2.0 AI</h2>
                          <p className="text-[10px] text-muted-foreground uppercase tracking-widest">Chemical SpA Solutions</p>
                        </div>
                        <div className="text-right space-y-1">
                          <p className="font-bold text-lg uppercase tracking-tight">Verbale di Ispezione Tecnica</p>
                          <p className="text-sm text-muted-foreground">Protocollo: {selectedInspectionId}</p>
                          <p className="text-sm text-muted-foreground">Data Ispezione: {selectedInspection?.startDate}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-12 mb-12">
                        <div className="space-y-4">
                          <h4 className="text-xs font-bold uppercase text-muted-foreground border-b pb-1">Ente Ispettore</h4>
                          <div className="text-sm space-y-1">
                            <p className="font-bold">Vinsystem 2.0 AI Srl</p>
                            <p>Divisione Sicurezza e Igiene</p>
                            <p>Ispettore incaricato: Marco Rossi</p>
                          </div>
                        </div>
                        <div className="space-y-4">
                          <h4 className="text-xs font-bold uppercase text-muted-foreground border-b pb-1">Sito Ispezionato</h4>
                          <div className="text-sm space-y-1">
                            <p className="font-bold">{selectedClient?.name}</p>
                            <p>{selectedClient?.address}</p>
                            <p>P.IVA: {selectedClient?.vatNumber}</p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-8 mb-12">
                        <div className="space-y-4">
                          <h4 className="text-xs font-bold uppercase text-primary border-b-2 border-primary/20 pb-1">1. Riepilogo Campionamenti</h4>
                          <p className="text-sm italic">In data odierna si è proceduto ai seguenti campionamenti tecnici presso la sede del committente sopra indicata.</p>
                          
                          <div className="grid gap-6">
                            <div className="space-y-2">
                              <p className="text-xs font-bold text-purple-700">A. TAMPONI SUPERFICI (MICROBIOLOGIA)</p>
                              <Table className="border text-xs">
                                <TableHeader className="bg-muted/50">
                                  <TableRow>
                                    <TableHead className="h-8">ORARIO</TableHead>
                                    <TableHead className="h-8">PUNTO DI PRELIEVO</TableHead>
                                    <TableHead className="h-8">DESCRIZIONE</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  <TableRow>
                                    <TableCell>10:30</TableCell>
                                    <TableCell className="font-medium">Tagliere Cucina</TableCell>
                                    <TableCell>Analisi carica batterica totale</TableCell>
                                  </TableRow>
                                  <TableRow>
                                    <TableCell>10:45</TableCell>
                                    <TableCell className="font-medium">Piano Lavoro Carne</TableCell>
                                    <TableCell>Ricerca Salmonella / Listeria</TableCell>
                                  </TableRow>
                                </TableBody>
                              </Table>
                            </div>

                            <div className="space-y-2">
                              <p className="text-xs font-bold text-blue-700">B. CAMPIONI ACQUA (POTABILITÀ)</p>
                              <Table className="border text-xs">
                                <TableHeader className="bg-muted/50">
                                  <TableRow>
                                    <TableHead className="h-8">ORARIO</TableHead>
                                    <TableHead className="h-8">PUNTO DI PRELIEVO</TableHead>
                                    <TableHead className="h-8 text-right">TEMP.</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  <TableRow>
                                    <TableCell>09:15</TableCell>
                                    <TableCell className="font-medium">Rubinetto Principale</TableCell>
                                    <TableCell className="text-right">18.5°C</TableCell>
                                  </TableRow>
                                </TableBody>
                              </Table>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <h4 className="text-xs font-bold uppercase text-primary border-b-2 border-primary/20 pb-1">2. Osservazioni dell'Ispettore</h4>
                          <div className="p-4 bg-muted/20 border rounded-md text-sm text-muted-foreground min-h-[100px]">
                            Al momento dell'ispezione i locali risultano in buone condizioni igienico-sanitarie. Le temperature rilevate sono conformi ai limiti di legge. Non si evidenziano criticità immediate. I campioni verranno inviati al laboratorio certificato per le analisi microbiologiche.
                          </div>
                        </div>
                      </div>

                      <div className="mt-auto pt-12 grid grid-cols-2 gap-12 border-t">
                        <div className="space-y-4">
                          <p className="text-[10px] uppercase font-bold text-muted-foreground">Firma Rappresentante Aziendale</p>
                          <div className="h-20 border-b border-dashed border-primary/30 flex items-end px-4">
                            <span className="text-xs text-muted-foreground italic mb-2">Firmato digitalmente tramite OTP</span>
                          </div>
                        </div>
                        <div className="space-y-4">
                          <p className="text-[10px] uppercase font-bold text-muted-foreground">Timbro e Firma Ispettore</p>
                          <div className="h-20 flex items-end justify-center">
                            <Badge className="bg-primary/10 text-primary border-primary/20 px-4 py-2">CERTIFICATO VINSYSTEM 2.0 AI</Badge>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </div>
                </TabsContent>
              </div>
            </Tabs>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}

// Helper components for layout
function Label({ children, className }: { children: React.ReactNode, className?: string }) {
  return <span className={`text-xs font-medium leading-none ${className}`}>{children}</span>;
}
