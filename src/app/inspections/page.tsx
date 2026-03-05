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
  CheckCircle2,
  Receipt
} from "lucide-react";
import { useState, useMemo, useEffect } from "react";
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
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

export default function InspectionsPage() {
  const [isPopulating, setIsPopulating] = useState(false);
  const [rawNotes, setRawNotes] = useState("");
  const [generatedReport, setGeneratedReport] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedInspectionId, setSelectedInspectionId] = useState<string | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  
  const { toast } = useToast();

  useEffect(() => {
    setIsMounted(true);
  }, []);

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

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Verbali di Visita</h1>
            <p className="text-muted-foreground">Gestione dei verbali tecnici e delle ispezioni Chemical SpA.</p>
          </div>
          <div className="flex items-center gap-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2 bg-accent/10 border-accent/20 text-primary">
                  <Wand2 className="h-4 w-4" /> Assistente AI Report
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
              <Plus className="h-4 w-4" /> Nuovo Verbale
            </Button>
          </div>
        </div>

        <Card className="shadow-sm border-none">
          <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <CardTitle>Ispezioni Acquisite</CardTitle>
              <CardDescription>Elenco dei verbali ispettivi generati dal sistema.</CardDescription>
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
                  <TableHead>Tipo Lavorazione</TableHead>
                  <TableHead>Stato Verbale</TableHead>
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
                        <Badge variant="outline" className="text-[10px] uppercase font-bold text-primary border-primary/20">{wo.type}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={wo.status === 'active' ? 'bg-green-500 hover:bg-green-600' : 'bg-slate-500'}>
                          {wo.status === 'active' ? 'Completato' : 'In attesa'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="gap-2 h-8"
                          onClick={() => {
                            setSelectedInspectionId(wo.id);
                            setIsDetailsOpen(true);
                          }}
                        >
                          <Eye className="h-4 w-4" /> Dettagli
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {inspectionWorkOrders.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <ClipboardCheck className="h-8 w-8 opacity-20" />
                        <p>Nessuna ispezione acquisita trovata.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Modal Dettagli Verbale */}
        <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
          <DialogContent className="sm:max-w-[950px] h-[90vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b bg-card">
              <div className="flex items-center justify-between">
                <DialogTitle className="flex items-center gap-2 text-2xl">
                  <ClipboardCheck className="h-6 w-6 text-primary" /> 
                  Dettagli Verbale {selectedInspectionId}
                </DialogTitle>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="border-primary/20 text-primary uppercase font-bold tracking-tight">DOCUMENTO TECNICO</Badge>
                </div>
              </div>
            </DialogHeader>

            <Tabs defaultValue="details" className="flex-1 flex flex-col min-h-0">
              <div className="px-6 border-b bg-muted/20">
                <TabsList className="bg-transparent border-none p-0 h-12 gap-6">
                  <TabsTrigger value="details" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2 font-bold text-xs uppercase tracking-tight">
                    <FileText className="h-4 w-4" /> Dati Ispezione
                  </TabsTrigger>
                  <TabsTrigger value="pdf" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2 font-bold text-xs uppercase tracking-tight">
                    <Printer className="h-4 w-4" /> Anteprima PDF
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="flex-1 overflow-hidden">
                <TabsContent value="details" className="h-full m-0 p-6 overflow-y-auto">
                  <div className="grid md:grid-cols-3 gap-6">
                    {/* Header Info */}
                    <Card className="col-span-3 shadow-none border bg-primary/5">
                      <CardContent className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="space-y-1">
                          <Label className="text-[10px] uppercase text-muted-foreground font-black">Cliente</Label>
                          <p className="text-sm font-bold">{selectedClient?.name}</p>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] uppercase text-muted-foreground font-black">Data Ispezione</Label>
                          <p className="text-sm font-medium">{selectedInspection?.startDate}</p>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] uppercase text-muted-foreground font-black">Ispettore</Label>
                          <p className="text-sm font-medium">Marco Rossi (Vinsystem AI)</p>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] uppercase text-muted-foreground font-black">Status</Label>
                          <div className="flex items-center gap-1.5 text-green-600 font-bold text-sm uppercase">
                            <CheckCircle2 className="h-4 w-4" /> Acquisito
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Dettagli Tecnici */}
                    <Card className="shadow-none border h-fit">
                      <CardHeader className="pb-3 border-b bg-purple-50/50">
                        <CardTitle className="text-xs font-black uppercase flex items-center gap-2 text-purple-800">
                          <FlaskConical className="h-4 w-4" /> Tamponi Superfici
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-4 space-y-3">
                        {selectedInspection?.inspectionData?.tamponi?.map((t, i) => (
                          <div key={i} className="text-xs p-3 rounded-lg bg-muted/30 border space-y-1">
                            <div className="flex justify-between font-bold">
                              <span>{t.description}</span>
                              <span className="text-muted-foreground">{t.time}</span>
                            </div>
                            <p className="text-[10px] text-muted-foreground italic">{t.pointDescription}</p>
                          </div>
                        )) || <p className="text-xs italic text-muted-foreground text-center py-4">Nessun tampone registrato</p>}
                      </CardContent>
                    </Card>

                    <Card className="shadow-none border h-fit">
                      <CardHeader className="pb-3 border-b bg-blue-50/50">
                        <CardTitle className="text-xs font-black uppercase flex items-center gap-2 text-blue-800">
                          <Droplets className="h-4 w-4" /> Analisi Acqua
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-4 space-y-3">
                        {selectedInspection?.inspectionData?.prelieviAcqua?.map((w, i) => (
                          <div key={i} className="text-xs p-3 rounded-lg bg-muted/30 border space-y-1">
                            <div className="flex justify-between font-bold">
                              <span>{w.description}</span>
                              <Badge className="bg-blue-100 text-blue-700 h-5 text-[10px]">{w.temperature}°C</Badge>
                            </div>
                            <div className="flex justify-between text-[10px] text-muted-foreground">
                              <span className="italic">{w.pointDescription}</span>
                              <span>{w.time}</span>
                            </div>
                          </div>
                        )) || <p className="text-xs italic text-muted-foreground text-center py-4">Nessuna analisi acqua</p>}
                      </CardContent>
                    </Card>

                    <Card className="shadow-none border h-fit">
                      <CardHeader className="pb-3 border-b bg-orange-50/50">
                        <CardTitle className="text-xs font-black uppercase flex items-center gap-2 text-orange-800">
                          <Pizza className="h-4 w-4" /> Analisi Alimenti
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-4 space-y-3">
                        {selectedInspection?.inspectionData?.prelieviAlimenti?.map((f, i) => (
                          <div key={i} className="text-xs p-3 rounded-lg bg-muted/30 border space-y-1">
                            <div className="flex justify-between font-bold">
                              <span>{f.description}</span>
                              <span className="text-muted-foreground">{f.time}</span>
                            </div>
                            <p className="text-[10px] text-muted-foreground italic">{f.pointDescription}</p>
                          </div>
                        )) || <p className="text-xs italic text-muted-foreground text-center py-4">Nessun prelievo alimenti</p>}
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>

                <TabsContent value="pdf" className="h-full m-0 p-6 bg-slate-100/50 overflow-y-auto">
                  <div className="max-w-[800px] mx-auto space-y-6">
                    <div className="flex justify-end gap-2 mb-4">
                      <Button size="sm" variant="outline" className="gap-2 bg-white" onClick={() => window.print()}>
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
                          <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">Chemical SpA Solutions</p>
                        </div>
                        <div className="text-right space-y-1">
                          <p className="font-black text-lg uppercase tracking-tight border-b-2 border-primary/20 pb-1">Verbale di Ispezione Tecnica</p>
                          <p className="text-xs font-bold text-muted-foreground mt-2">Protocollo: {selectedInspectionId}</p>
                          <p className="text-xs font-bold text-muted-foreground">Data Ispezione: {selectedInspection?.startDate}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-12 mb-12">
                        <div className="space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-muted-foreground border-b pb-1">Ente Ispettore</h4>
                          <div className="text-sm space-y-1">
                            <p className="font-bold">Vinsystem 2.0 AI Srl</p>
                            <p>Divisione Sicurezza e Igiene</p>
                            <p className="text-xs pt-1">Ispettore: <span className="font-bold">Marco Rossi</span></p>
                          </div>
                        </div>
                        <div className="space-y-4">
                          <h4 className="text-[10px] font-black uppercase text-muted-foreground border-b pb-1">Sito Ispezionato</h4>
                          <div className="text-sm space-y-1">
                            <p className="font-bold">{selectedClient?.name}</p>
                            <p className="text-xs">{selectedClient?.address}</p>
                            <p className="text-[10px] pt-1">P.IVA: {selectedClient?.vatNumber}</p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-8 mb-12">
                        <div className="space-y-4">
                          <h4 className="text-xs font-black uppercase text-primary border-b-2 border-primary/20 pb-1 flex items-center gap-2">
                            <ClipboardCheck className="h-4 w-4" /> 1. Dettaglio Campionamenti Effettuati
                          </h4>
                          
                          <div className="grid gap-6">
                            {selectedInspection?.inspectionData?.tamponi && selectedInspection.inspectionData.tamponi.length > 0 && (
                              <div className="space-y-2">
                                <p className="text-[10px] font-black text-purple-700 uppercase tracking-tight">A. TAMPONI SUPERFICI (MICROBIOLOGIA)</p>
                                <Table className="border text-[10px]">
                                  <TableHeader className="bg-muted/50">
                                    <TableRow>
                                      <TableHead className="h-7 uppercase font-black">ORARIO</TableHead>
                                      <TableHead className="h-7 uppercase font-black">PUNTO DI PRELIEVO</TableHead>
                                      <TableHead className="h-7 uppercase font-black">ANALISI RICHIESTA</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {selectedInspection.inspectionData.tamponi.map((t, idx) => (
                                      <TableRow key={idx}>
                                        <TableCell className="py-2">{t.time}</TableCell>
                                        <TableCell className="py-2 font-bold">{t.pointDescription}</TableCell>
                                        <TableCell className="py-2">{t.description}</TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </div>
                            )}

                            {selectedInspection?.inspectionData?.prelieviAcqua && selectedInspection.inspectionData.prelieviAcqua.length > 0 && (
                              <div className="space-y-2">
                                <p className="text-[10px] font-black text-blue-700 uppercase tracking-tight">B. CAMPIONI ACQUA (POTABILITÀ)</p>
                                <Table className="border text-[10px]">
                                  <TableHeader className="bg-muted/50">
                                    <TableRow>
                                      <TableHead className="h-7 uppercase font-black">ORARIO</TableHead>
                                      <TableHead className="h-7 uppercase font-black">PUNTO DI PRELIEVO</TableHead>
                                      <TableHead className="h-7 uppercase font-black text-right">TEMP.</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {selectedInspection.inspectionData.prelieviAcqua.map((w, idx) => (
                                      <TableRow key={idx}>
                                        <TableCell className="py-2">{w.time}</TableCell>
                                        <TableCell className="py-2 font-bold">{w.pointDescription}</TableCell>
                                        <TableCell className="py-2 text-right">{w.temperature}°C</TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="space-y-4">
                          <h4 className="text-xs font-black uppercase text-primary border-b-2 border-primary/20 pb-1 flex items-center gap-2">
                            <Receipt className="h-4 w-4" /> 2. Note e Conclusioni Ispettive
                          </h4>
                          <div className="p-4 bg-muted/10 border border-dashed rounded-md text-sm text-muted-foreground min-h-[120px] leading-relaxed">
                            {selectedInspection?.clauses?.[0] || "In data odierna si è proceduto alla visita ispettiva programmata. I locali sono stati trovati in condizioni di igiene e manutenzione conformi ai protocolli aziendali. Tutti i campioni sono stati prelevati in sterilità e trasportati a temperatura controllata presso il laboratorio convenzionato per le analisi microbiologiche di rito."}
                          </div>
                        </div>
                      </div>

                      <div className="mt-auto pt-12 grid grid-cols-2 gap-12 border-t">
                        <div className="space-y-6">
                          <p className="text-[10px] uppercase font-black text-muted-foreground">Il Legale Rappresentante (o delegato)</p>
                          <div className="h-16 border-b border-dashed border-primary/30 flex items-end px-4">
                            <span className="text-[10px] text-primary/60 font-bold italic mb-2">Firma acquisita tramite OTP</span>
                          </div>
                        </div>
                        <div className="space-y-6">
                          <p className="text-[10px] uppercase font-black text-muted-foreground text-center">Timbro e Firma Ispettore</p>
                          <div className="h-16 flex items-center justify-center">
                            <div className="border-4 border-double border-primary/30 rounded-full h-20 w-40 flex flex-col items-center justify-center rotate-[-5deg]">
                              <span className="text-[8px] font-black text-primary uppercase">CERTIFICATO</span>
                              <span className="text-[10px] font-black text-primary tracking-tighter">VINSYSTEM 2.0 AI</span>
                              <span className="text-[8px] font-bold text-muted-foreground">ID ISP: 099827</span>
                            </div>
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
