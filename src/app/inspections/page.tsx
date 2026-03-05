"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Search, 
  Wand2, 
  FileText, 
  Eye, 
  Printer, 
  Calendar, 
  User, 
  Building2, 
  CheckCircle2, 
  Clock,
  History,
  AlertCircle,
  ClipboardCheck
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState, useMemo, useEffect } from "react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { populateInspectionReport } from "@/ai/flows/ai-inspection-report-populator";
import { format } from "date-fns";
import { InspectionReport, Contract } from "@/lib/types";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function InspectionsPage() {
  const { jobs: allContracts } = useJobs();
  const { clients: allClients } = useClients();
  const { toast } = useToast();
  
  const [reports, setReports] = useState<InspectionReport[]>([]);
  const [isNewReportOpen, setIsNewReportOpen] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isMounted, setIsMounted] = useState(false);

  // Form state
  const [selectedContractId, setSelectedContractId] = useState("");
  const [reportNotes, setReportNotes] = useState("");
  const [aiResult, setAiResult] = useState("");

  useEffect(() => {
    setIsMounted(true);
    const saved = localStorage.getItem('vinsystem_inspection_reports');
    if (saved) {
      try {
        setReports(JSON.parse(saved));
      } catch (e) {
        console.error("Errore caricamento verbali", e);
      }
    }
  }, []);

  useEffect(() => {
    if (isMounted) {
      localStorage.setItem('vinsystem_inspection_reports', JSON.stringify(reports));
    }
  }, [reports, isMounted]);

  const activeContracts = useMemo(() => {
    return allContracts.filter(c => c.status === 'active');
  }, [allContracts]);

  const filteredReports = useMemo(() => {
    return reports.filter(r => {
      const contract = allContracts.find(c => c.id === r.contractId);
      const client = allClients.find(cl => cl.id === contract?.clientId);
      return (
        r.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        client?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        contract?.id.toLowerCase().includes(searchQuery.toLowerCase())
      );
    });
  }, [reports, allContracts, allClients, searchQuery]);

  const handleGenerateAiReport = async () => {
    if (!reportNotes) {
      toast({ title: "Note mancanti", description: "Inserisci dei dettagli per generare il verbale.", variant: "destructive" });
      return;
    }
    setIsAiLoading(true);
    try {
      const result = await populateInspectionReport({ reportDetails: reportNotes });
      setAiResult(result.populatedReport);
      toast({ title: "Verbale Generato", description: "L'AI ha strutturato il verbale correttamente." });
    } catch (err) {
      toast({ title: "Errore AI", description: "Impossibile generare il verbale automaticamente.", variant: "destructive" });
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleSaveReport = () => {
    if (!selectedContractId || !aiResult) {
      toast({ title: "Campi incompleti", description: "Seleziona un contratto e genera il verbale.", variant: "destructive" });
      return;
    }

    const newReport: InspectionReport = {
      id: `VRB-${format(new Date(), 'yyyy')}-${(reports.length + 1).toString().padStart(3, '0')}`,
      contractId: selectedContractId,
      date: format(new Date(), 'dd/MM/yyyy'),
      inspectorId: "1", // Marco Rossi (superadmin)
      content: aiResult,
      status: 'finalized'
    };

    setReports([newReport, ...reports]);
    setIsNewReportOpen(false);
    resetForm();
    toast({ title: "Verbale Salvato", description: `Il verbale ${newReport.id} è stato archiviato.` });
  };

  const resetForm = () => {
    setSelectedContractId("");
    setReportNotes("");
    setAiResult("");
  };

  const [viewingReport, setViewingReport] = useState<InspectionReport | null>(null);

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Verbali Ispezione</h1>
            <p className="text-muted-foreground">Emetti e gestisci i verbali tecnici delle ispezioni in loco.</p>
          </div>

          <Dialog open={isNewReportOpen} onOpenChange={setIsNewReportOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" /> Nuovo Verbale
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[800px] max-h-[90vh] flex flex-col p-0">
              <DialogHeader className="p-6 border-b">
                <DialogTitle className="flex items-center gap-2">
                  <ClipboardCheck className="h-5 w-5 text-primary" /> Redazione Nuovo Verbale Tecnico
                </DialogTitle>
              </DialogHeader>
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Contratto / Protocollo</label>
                  <Select value={selectedContractId} onValueChange={setSelectedContractId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Seleziona la commessa di riferimento..." />
                    </SelectTrigger>
                    <SelectContent>
                      {activeContracts.map(c => {
                        const client = allClients.find(cl => cl.id === c.clientId);
                        return (
                          <SelectItem key={c.id} value={c.id}>
                            {c.id} - {client?.name}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Dettagli Osservazioni</label>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="gap-2 border-primary/30 text-primary hover:bg-primary/5"
                      onClick={handleGenerateAiReport}
                      disabled={isAiLoading || !reportNotes}
                    >
                      {isAiLoading ? <Clock className="h-3 w-3 animate-spin" /> : <Wand2 className="h-3 w-3" />}
                      Struttura con AI
                    </Button>
                  </div>
                  <Textarea 
                    placeholder="Esempio: Durante il sopralluogo in data odierna presso il magazzino sono state riscontrate anomalie nella temperatura della cella 3. Personale non adeguatamente formato sulla procedura HACCP..."
                    className="min-h-[120px]"
                    value={reportNotes}
                    onChange={(e) => setReportNotes(e.target.value)}
                  />
                </div>

                {aiResult && (
                  <div className="space-y-2 pt-4 border-t">
                    <label className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Anteprima Verbale Strutturato</label>
                    <div className="bg-slate-50 border rounded-lg p-6 font-mono text-xs whitespace-pre-wrap leading-relaxed shadow-inner">
                      {aiResult}
                    </div>
                  </div>
                )}
              </div>
              <DialogFooter className="p-6 border-t bg-muted/20">
                <Button variant="ghost" onClick={() => setIsNewReportOpen(false)}>Annulla</Button>
                <Button className="px-8 font-bold" onClick={handleSaveReport} disabled={!aiResult}>Finalizza Verbale</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <Card className="shadow-sm border-none bg-white">
          <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                className="pl-10 h-9" 
                placeholder="Cerca per ID, cliente o protocollo..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-slate-50/50">
                <TableRow>
                  <TableHead className="font-bold">ID Verbale</TableHead>
                  <TableHead className="font-bold">Data Emissione</TableHead>
                  <TableHead className="font-bold">Cliente</TableHead>
                  <TableHead className="font-bold">Protocollo</TableHead>
                  <TableHead className="text-right font-bold">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredReports.map((report) => {
                  const contract = allContracts.find(c => c.id === report.contractId);
                  const client = allClients.find(cl => cl.id === contract?.clientId);
                  
                  return (
                    <TableRow key={report.id} className="hover:bg-slate-50/50">
                      <TableCell className="font-mono text-xs font-black text-primary">{report.id}</TableCell>
                      <TableCell className="text-sm font-medium">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-3 w-3 text-muted-foreground" />
                          {report.date}
                        </div>
                      </TableCell>
                      <TableCell className="font-bold text-sm">{client?.name || 'Cliente non trovato'}</TableCell>
                      <TableCell className="font-mono text-[10px] text-muted-foreground">{report.contractId}</TableCell>
                      <TableCell className="text-right">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="gap-2 h-8"
                          onClick={() => setViewingReport(report)}
                        >
                          <Eye className="h-4 w-4" /> Visualizza
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filteredReports.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="h-48 text-center text-muted-foreground italic">
                      <div className="flex flex-col items-center gap-2">
                        <History className="h-8 w-8 opacity-20" />
                        <p>Nessun verbale trovato nel sistema.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Modal Visualizzazione Verbale */}
        <Dialog open={!!viewingReport} onOpenChange={(open) => !open && setViewingReport(null)}>
          <DialogContent className="sm:max-w-[850px] max-h-[90vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b bg-card">
              <div className="flex items-center justify-between">
                <DialogTitle className="text-2xl font-black">Verbale {viewingReport?.id}</DialogTitle>
                <Button variant="outline" size="sm" className="gap-2" onClick={() => window.print()}>
                  <Printer className="h-4 w-4" /> Stampa PDF
                </Button>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-10 bg-slate-100/50">
              <div className="bg-white shadow-xl p-12 min-h-[1000px] border max-w-[700px] mx-auto text-slate-800">
                <div className="flex justify-between items-start border-b-2 border-primary pb-6 mb-8">
                  <div className="space-y-1">
                    <h2 className="text-2xl font-black text-primary uppercase">Chemichal S.p.A.</h2>
                    <p className="text-[9px] leading-relaxed">
                      Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                      P.IVA 01787260767 - Numero Verde 800980404
                    </p>
                  </div>
                  <div className="text-right">
                    <h1 className="text-2xl font-black uppercase tracking-tighter">Verbale Ispettivo</h1>
                    <p className="text-xs font-bold text-muted-foreground">ID: {viewingReport?.id}</p>
                    <p className="text-[10px]">Data: {viewingReport?.date}</p>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="p-4 bg-slate-50 border rounded-lg">
                    <h3 className="text-[10px] font-black uppercase tracking-widest text-primary mb-2 border-b">Riferimenti</h3>
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <p className="text-muted-foreground uppercase text-[8px] font-bold">Cliente</p>
                        <p className="font-bold">{allClients.find(c => c.id === allContracts.find(j => j.id === viewingReport?.contractId)?.clientId)?.name}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground uppercase text-[8px] font-bold">Protocollo</p>
                        <p className="font-mono font-bold text-primary">{viewingReport?.contractId}</p>
                      </div>
                    </div>
                  </div>

                  <div className="whitespace-pre-wrap text-[11px] leading-relaxed font-body text-slate-700">
                    {viewingReport?.content}
                  </div>
                </div>

                <div className="mt-24 grid grid-cols-2 gap-12 pt-12 border-t">
                  <div className="text-center">
                    <p className="text-[8px] uppercase font-bold text-muted-foreground mb-12">L'Ispettore Tecnico</p>
                    <div className="border-b border-dashed border-slate-300 h-10"></div>
                  </div>
                  <div className="text-center">
                    <p className="text-[8px] uppercase font-bold text-muted-foreground mb-12">Il Rappresentante Legale</p>
                    <div className="border-b border-dashed border-slate-300 h-10"></div>
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter className="p-6 border-t bg-card">
              <Button variant="ghost" onClick={() => setViewingReport(null)}>Chiudi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
