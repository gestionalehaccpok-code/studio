
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Eye, Calendar, Building2, ClipboardCheck, Check, PenTool, ChevronRight, ChevronLeft, FlaskConical, Droplets, Pizza, Trash2, MapPin, Beaker, Loader2, FileDown, MessageSquare, Wand2, Clock, Thermometer, ListChecks, Info, FileText, ExternalLink, Filter, X, User, AlertTriangle, Smartphone, Send, CheckCircle2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState, useMemo, useEffect, useRef } from "react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useLab } from "@/lib/contexts/LabContext";
import { useUser } from "@/firebase";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { format, parse, isWithinInterval, startOfDay, endOfDay, parseISO } from "date-fns";
import { InspectionReport, InspectionData, ChecklistItem, Contract } from "@/lib/types";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { downloadPdf } from "@/lib/pdf-export";
import { populateInspectionReport } from "@/ai/flows/ai-inspection-report-populator";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";

const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { label: "Rispetto delle procedure di autocontrollo e di sanificazione di attrezzature e locali", status: 'conforme', notes: "" },
  { label: "Rispetto delle condizioni igieniche degli operatori compreso il vestiario", status: 'conforme', notes: "" },
  { label: "Ordine e pulizia di spogliatoi e servizi igienici", status: 'conforme', notes: "" },
  { label: "Corretta disposizione e conservazione degli alimenti", status: 'conforme', notes: "" },
  { label: "Verifica della corretta tenuta della documentazione aziendale", status: 'conforme', notes: "" },
  { label: "Verifica azioni di monitoraggio contro agenti infestanti", status: 'conforme', notes: "" },
];

export default function InspectionsPage() {
  const { jobs: allContracts } = useJobs();
  const { clients: allClients } = useClients();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const { shipmentLists, updateShipmentList } = useLab();
  const { inspectionSettings } = useServices();
  const { toast } = useToast();
  
  // States
  const [reports, setReports] = useState<InspectionReport[]>([]);
  const [isNewReportOpen, setIsNewReportOpen] = useState(false);
  const [viewingReport, setViewingReport] = useState<InspectionReport | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  
  // Advanced Filters State
  const [searchQuery, setSearchQuery] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [inspectorFilter, setInspectorFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Wizard state
  const [step, setStep] = useState(1);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [selectedContractId, setSelectedContractId] = useState<string | null>(null);
  const [clientSearch, setClientSearch] = useState("");
  const [reportNotes, setReportNotes] = useState("");
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [signatureMethod, setSignatureMethod] = useState("grafica");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // OTP States
  const [randomOtpCode, setRandomOtpCode] = useState("");
  const [enteredOtpCode, setEnteredOtpCode] = useState("");
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [otpTimestamp, setOtpTimestamp] = useState<string | null>(null);
  
  const [inspectionData, setInspectionData] = useState<InspectionData>({
    tamponi: [], 
    prelieviAcqua: [], 
    prelieviAlimenti: [], 
    checklist: [...DEFAULT_CHECKLIST]
  });

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isConsultant = currentUserProfile?.role === 'consulente';

  const teamUsers = useMemo(() => {
    if (!currentUserProfile) return [];
    if (currentUserProfile.role === 'superadmin' || currentUserProfile.role === 'ufficio') return users;
    if (currentUserProfile.role === 'capo area') {
      const teamIds = [currentUserProfile.id, ...(currentUserProfile.managedConsultantIds || [])];
      return users.filter(u => teamIds.includes(u.id));
    }
    return users.filter(u => u.id === currentUserProfile.id);
  }, [users, currentUserProfile]);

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

  const accessibleReports = useMemo(() => {
    if (!currentUserProfile) return [];
    const role = currentUserProfile.role;
    const myId = currentUserProfile.id;
    const managedIds = currentUserProfile.managedConsultantIds || [];

    if (role === 'superadmin' || role === 'ufficio') return reports;
    if (role === 'capo area') {
      const myTeamIds = [myId, ...managedIds];
      return reports.filter(r => myTeamIds.includes(r.inspectorId));
    }
    return reports.filter(r => r.inspectorId === myId);
  }, [reports, currentUserProfile]);

  const accessibleClients = useMemo(() => {
    if (!currentUserProfile) return [];
    const { role, id: myId, managedConsultantIds = [] } = currentUserProfile;
    if (['superadmin', 'ufficio'].includes(role)) return allClients;
    const myTeamIds = [myId, ...managedConsultantIds];
    return allClients.filter(c => (c.assignedUserIds || []).some(uid => myTeamIds.includes(uid)));
  }, [allClients, currentUserProfile]);

  const filteredReports = useMemo(() => {
    return accessibleReports.filter(r => {
      const contract = allContracts.find(c => c.id === r.contractId);
      const client = allClients.find(cl => cl.id === (contract?.clientId || r.id.split('-')[0]));
      
      const matchesSearch = searchQuery === "" || r.id.toLowerCase().includes(searchQuery.toLowerCase()) || r.contractId.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesClient = clientFilter === "" || client?.name.toLowerCase().includes(clientFilter.toLowerCase());
      const matchesInspector = inspectorFilter === "all" || r.inspectorId === inspectorFilter;
      
      let matchesDate = true;
      if (dateFrom || dateTo) {
        try {
          const reportDateObj = parse(r.date, 'dd/MM/yyyy', new Date());
          const from = dateFrom ? parseISO(dateFrom) : new Date(1970, 0, 1);
          const to = dateTo ? parseISO(dateTo) : new Date(2100, 0, 1);
          matchesDate = isWithinInterval(reportDateObj, { start: startOfDay(from), end: endOfDay(to) });
        } catch (e) {
          matchesDate = true;
        }
      }

      return matchesSearch && matchesClient && matchesInspector && matchesDate;
    });
  }, [accessibleReports, allContracts, allClients, searchQuery, clientFilter, inspectorFilter, dateFrom, dateTo]);

  const resetFilters = () => {
    setSearchQuery("");
    setClientFilter("");
    setInspectorFilter("all");
    setDateFrom("");
    setDateTo("");
  };

  const handleAiPopulate = async (reportNotes: string) => {
    if (!reportNotes) {
      toast({ title: "Attenzione", description: "Inserisci qualche appunto nelle note per permettere all'AI di lavorare.", variant: "destructive" });
      return;
    }
    setIsSuggesting(true);
    try {
      const result = await populateInspectionReport({ reportDetails: reportNotes });
      setReportNotes(result.populatedReport);
      toast({ title: "Report Ottimizzato", description: "L'AI ha formattato i tuoi appunti in un verbale professionale." });
    } catch (error) {
      toast({ title: "Errore AI", description: "Impossibile contattare l'assistente digitale.", variant: "destructive" });
    } finally {
      setIsSuggesting(false);
    }
  };

  const handleSendOtpViaWhatsApp = () => {
    const client = allClients.find(c => c.id === selectedClientId);
    if (!client || !client.phone) {
      toast({ title: "Errore", description: "Il cliente non ha un numero di cellulare registrato.", variant: "destructive" });
      return;
    }
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setRandomOtpCode(code);
    setIsOtpSent(true);
    setOtpTimestamp(new Date().toISOString());
    const message = `Gentile cliente, il tuo codice di validazione per il verbale Chemichal S.p.A. è: ${code}. Inseriscilo nel portale per completare la firma.`;
    const url = `https://wa.me/${client.phone.replace(/\s+/g, '')}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
    toast({ title: "Codice Inviato", description: `Controlla il dispositivo con WhatsApp per il codice: ${code}` });
  };

  const handleSaveReport = () => {
    if (!selectedClientId || !currentUserProfile) return;
    
    const client = allClients.find(c => c.id === selectedClientId);

    const newReport: InspectionReport = {
      id: `VRB-${format(new Date(), 'yyyy')}-${(reports.length + 1).toString().padStart(3, '0')}`,
      contractId: selectedContractId || "GENERIC-CONTRACT",
      date: format(new Date(), 'dd/MM/yyyy'),
      inspectorId: currentUserProfile.id,
      content: reportNotes,
      status: 'finalized',
      inspectionData: inspectionData,
      signature: signatureMethod === 'grafica' 
        ? (hasSignature ? { method: 'grafica', data: canvasRef.current?.toDataURL() } : undefined)
        : { method: 'otp', otpDetails: { code: randomOtpCode, phone: client?.phone || "N/D", timestamp: otpTimestamp || new Date().toISOString() } }
    };

    setReports([newReport, ...reports]);
    setIsNewReportOpen(false);
    resetForm();
    toast({ title: "Verbale Ispezione Finalizzato", description: `Il verbale ${newReport.id} è stato salvato e archiviato.` });
  };

  const handleDeleteReport = (reportId: string) => {
    // 1. Rimuovi il verbale dai reports
    const updatedReports = reports.filter(r => r.id !== reportId);
    setReports(updatedReports);
    localStorage.setItem('vinsystem_inspection_reports', JSON.stringify(updatedReports));

    // 2. Rimuovi eventuali campioni collegati dalle liste del laboratorio
    shipmentLists.forEach(list => {
      const filteredSamples = list.samples.filter(s => s.contractId !== reportId);
      if (filteredSamples.length !== list.samples.length) {
        updateShipmentList(list.id, { samples: filteredSamples });
      }
    });

    toast({
      title: "Verbale Eliminato",
      description: `Il verbale ${reportId} e tutti i campionamenti associati sono stati rimossi.`,
      variant: "destructive"
    });
  };

  const resetForm = () => {
    setStep(1);
    setSelectedClientId(null);
    setSelectedContractId(null);
    setReportNotes("");
    setHasSignature(false);
    setSignatureMethod("grafica");
    setRandomOtpCode("");
    setEnteredOtpCode("");
    setIsOtpSent(false);
    setOtpTimestamp(null);
    setInspectionData({
      tamponi: [], 
      prelieviAcqua: [], 
      prelieviAlimenti: [], 
      checklist: [...DEFAULT_CHECKLIST]
    });
  };

  const handleDownloadPdf = async () => {
    if (!viewingReport) return;
    setIsExporting(true);
    await downloadPdf('viewing-report-export-container', `Verbale_${viewingReport.id}.pdf`);
    setIsExporting(false);
  };

  const handleShareWhatsApp = () => {
    if (!viewingReport) return;
    const client = allClients.find(c => c.contractIds.includes(viewingReport.contractId) || viewingReport.id.startsWith(c.id));
    const text = `Gentile cliente, le inviamo il verbale di ispezione ${viewingReport.id} del ${viewingReport.date}. Saluti Chemichal SpA`;
    const url = `https://wa.me/${client?.phone.replace(/\s+/g, '') || ''}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const startDrawing = (e: any) => {
    setIsDrawing(true);
    draw(e);
  };

  const draw = (e: any) => {
    if (!isDrawing || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
    const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000';
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
    setHasSignature(true);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      setHasSignature(false);
    }
  };

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Verbali Ispezione</h1>
            <p className="text-muted-foreground font-medium">Gestione ed emissione verbali tecnici e campionamenti.</p>
          </div>
          <Button onClick={() => setIsNewReportOpen(true)} className="gap-2 rounded-xl shadow-lg">
            <Plus className="h-4 w-4" /> Nuovo Verbale
          </Button>
        </div>

        <Card className="shadow-sm border-none bg-white">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <Filter className="h-4 w-4" /> Filtri di Ricerca
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">ID / Protocollo</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="ID verbale..." 
                    className="pl-9 h-9 text-xs" 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Cliente</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Nome azienda..." 
                    className="pl-9 h-9 text-xs" 
                    value={clientFilter}
                    onChange={(e) => setClientFilter(e.target.value)}
                  />
                </div>
              </div>
              {!isConsultant && (
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Ispettore</Label>
                  <Select value={inspectorFilter} onValueChange={setInspectorFilter}>
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Tutti" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tutti gli ispettori</SelectItem>
                      {teamUsers.map(u => (
                        <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Data Dal</Label>
                <Input 
                  type="date" 
                  className="h-9 text-xs" 
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Data Al</Label>
                <Input 
                  type="date" 
                  className="h-9 text-xs" 
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                />
              </div>
            </div>
            <div className="flex justify-end mt-4">
              <Button variant="ghost" size="sm" onClick={resetFilters} className="text-[10px] uppercase font-bold gap-2">
                <X className="h-3 w-3" /> Resetta Filtri
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-none bg-white overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-bold">Archivio Verbali Emessi</CardTitle>
              <Badge variant="secondary" className="font-black">{filteredReports.length} Record</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50">
                  <TableHead className="font-bold">ID Verbale</TableHead>
                  <TableHead className="font-bold">Data</TableHead>
                  <TableHead className="font-bold">Cliente</TableHead>
                  <TableHead className="font-bold">Rif. Contratto</TableHead>
                  <TableHead className="font-bold">Ispettore</TableHead>
                  <TableHead className="text-right font-bold">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredReports.map(r => {
                  const contract = allContracts.find(c => c.id === r.contractId);
                  const client = allClients.find(cl => cl.id === (contract?.clientId || selectedClientId));
                  const inspector = users.find(u => u.id === r.inspectorId);
                  return (
                    <TableRow key={r.id} className="hover:bg-slate-50/50 transition-colors group">
                      <TableCell className="font-mono text-xs font-black text-primary">{r.id}</TableCell>
                      <TableCell className="text-sm font-medium">{r.date}</TableCell>
                      <TableCell className="font-bold text-sm text-slate-700">{client?.name || 'N/D'}</TableCell>
                      <TableCell className="font-mono text-[10px] text-muted-foreground uppercase">{r.contractId}</TableCell>
                      <TableCell className="text-xs">{inspector?.name}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10" onClick={() => setViewingReport(r)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-red-50">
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
                                    Sei sicuro di voler eliminare il verbale <strong className="text-slate-900">{r.id}</strong>?<br /><br />
                                    Questa azione rimuoverà <strong className="text-red-600">PERMANENTEMENTE</strong>:
                                    <ul className="list-disc list-inside mt-2 space-y-1">
                                      <li>Il documento tecnico dall'archivio verbali</li>
                                      <li>Tutti i campionamenti associati dalla sezione Laboratorio</li>
                                      <li>Eventuali referti già inseriti in liste di spedizione</li>
                                    </ul>
                                    <span className="block mt-4 font-bold text-slate-800">L'azione è irreversibile.</span>
                                  </div>
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-2xl border-t flex gap-2">
                                <AlertDialogCancel className="rounded-xl font-bold border-none shadow-none bg-transparent hover:bg-slate-200">Annulla</AlertDialogCancel>
                                <AlertDialogAction 
                                  className="rounded-xl font-black bg-red-600 hover:bg-red-700 shadow-lg shadow-red-100 px-8"
                                  onClick={() => handleDeleteReport(r.id)}
                                >
                                  Elimina Definitivamente
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filteredReports.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 text-center text-muted-foreground italic">
                      Nessun verbale trovato per i criteri selezionati.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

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
                  <Button variant="outline" size="sm" className="gap-2 font-bold border-green-200 text-green-600" onClick={handleShareWhatsApp}>
                    <MessageSquare className="h-4 w-4" /> WhatsApp
                  </Button>
                  <Button variant="outline" size="sm" className="gap-2 font-bold" onClick={handleDownloadPdf} disabled={isExporting}>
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
                      {logo && <Image src={logo.imageUrl} alt="Logo" width={180} height={60} className="mb-2 object-contain" />}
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
                          const client = allClients.find(c => c.contractIds.includes(viewingReport?.contractId || '') || viewingReport?.id.startsWith(c.id));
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
                      <p className="text-xs font-medium">Protocollo: <span className="font-mono font-bold text-primary">{viewingReport?.contractId}</span></p>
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
                                    <span className="bg-white px-2 py-0.5 rounded border border-blue-100 text-[8px] font-black text-blue-600">{w.temperature}°C</span>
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
                          <p className="text-slate-500 font-bold opacity-70">Cell: {viewingReport.signature.otpDetails.phone}</p>
                          <p className="text-slate-500 font-bold opacity-70">Transazione: {format(parseISO(viewingReport.signature.otpDetails.timestamp), 'dd/MM/yyyy HH:mm')}</p>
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

        {/* Hidden Export Container per PDF */}
        {viewingReport && (
          <div className="fixed -left-[2000px] top-0 pointer-events-none">
            <div id="viewing-report-export-container" className="bg-white p-12 w-[800px] text-slate-800 flex flex-col min-h-[1100px]">
              <div className="flex justify-between items-start border-b-2 border-primary pb-6 mb-10">
                <div className="space-y-1">
                  {logo && <Image src={logo.imageUrl} alt="Logo" width={180} height={60} className="mb-2 object-contain" />}
                  <h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2>
                  <p className="text-[10px] leading-relaxed font-medium">
                    Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                    P.IVA 01787260767 - Numero Verde 800980404
                  </p>
                </div>
                <div className="text-right">
                  <h1 className="text-2xl font-black uppercase tracking-tighter mb-1">Verbale Ispezione</h1>
                  <p className="text-sm font-bold text-muted-foreground">ID: {viewingReport.id}</p>
                  <p className="text-xs font-bold">Data: {viewingReport.date}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-12 mb-10">
                <div className="space-y-3">
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-primary border-b pb-1">Committente</h3>
                  {(() => {
                    const client = allClients.find(c => c.contractIds.includes(viewingReport.contractId) || viewingReport.id.startsWith(c.id));
                    return (
                      <div className="text-xs">
                        <p className="font-black text-slate-800">{client?.name || "N/D"}</p>
                        <p className="text-slate-600">{client?.address}, {client?.city} ({client?.province})</p>
                        <p className="font-mono text-muted-foreground uppercase">P.IVA: {client?.vatNumber}</p>
                      </div>
                    );
                  })()}
                </div>
                <div className="space-y-3 text-right">
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-primary border-b pb-1">Riferimenti</h3>
                  <p className="text-xs">Protocollo: <span className="font-mono font-bold text-primary">{viewingReport.contractId}</span></p>
                  <p className="text-xs">Ispettore: <span className="font-bold">{users.find(u => u.id === viewingReport.inspectorId)?.name}</span></p>
                </div>
              </div>

              <div className="space-y-8 flex-1">
                <div className="space-y-4">
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-primary border-b pb-1">Esito Verifiche</h3>
                  <div className="grid gap-1">
                    {viewingReport.inspectionData?.checklist.map((item, i) => (
                      <div key={i} className="flex items-center justify-between text-[10px] py-1 border-b border-slate-50">
                        <span className="font-medium text-slate-700">{item.label}</span>
                        <span className="font-black uppercase text-slate-800">{item.status}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {((viewingReport?.inspectionData?.tamponi?.length || 0) > 0 || 
                  (viewingReport?.inspectionData?.prelieviAcqua?.length || 0) > 0 || 
                  (viewingReport?.inspectionData?.prelieviAlimenti?.length || 0) > 0) && (
                  <div className="space-y-4">
                    <h3 className="text-[10px] font-black uppercase tracking-widest text-primary border-b pb-1">Campionamenti Eseguiti</h3>
                    <div className="space-y-4">
                      {viewingReport.inspectionData?.tamponi.map((t, i) => (
                        <div key={i} className="flex justify-between items-center text-[9px] border-b border-slate-50 pb-1">
                          <span className="font-bold text-slate-800">TAMPONE: {t.analysisName} ({t.pointDescription})</span>
                          <span className="font-medium">Ora: {t.time}</span>
                        </div>
                      ))}
                      {viewingReport.inspectionData?.prelieviAcqua.map((w, i) => (
                        <div key={i} className="flex justify-between items-center text-[9px] border-b border-slate-50 pb-1">
                          <span className="font-bold text-blue-700">ACQUA: {w.analysisName} ({w.pointDescription})</span>
                          <span className="font-medium">{w.temperature}°C | Ora: {w.time}</span>
                        </div>
                      ))}
                      {viewingReport.inspectionData?.prelieviAlimenti.map((a, i) => (
                        <div key={i} className="flex justify-between items-center text-[9px] border-b border-slate-50 pb-1">
                          <span className="font-bold text-orange-700">ALIMENTO: {a.analysisName} ({a.pointDescription})</span>
                          <span className="font-medium">Ora: {a.time}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-4">
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-primary border-b pb-1">Osservazioni e Prescrizioni</h3>
                  <div className="text-xs leading-relaxed text-slate-700 whitespace-pre-wrap font-medium">{viewingReport.content}</div>
                </div>
              </div>

              <div className="mt-12 grid grid-cols-2 gap-12 pt-12 border-t-2 border-dashed border-slate-300">
                <div>
                  <p className="text-[8px] font-black uppercase text-muted-foreground mb-10">Il Committente (Timbro e Firma)</p>
                  {viewingReport.signature?.data && <img src={viewingReport.signature.data} alt="Firma" className="h-12 object-contain" />}
                </div>
                <div className="text-right">
                  <p className="text-[8px] font-black uppercase text-muted-foreground mb-10">L'Ispettore Chemichal S.p.A.</p>
                  <p className="text-xs font-bold text-slate-800">{users.find(u => u.id === viewingReport.inspectorId)?.name}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Wizard Nuovo Verbale */}
        <Dialog open={isNewReportOpen} onOpenChange={setIsNewReportOpen}>
          <DialogContent className="sm:max-w-[900px] max-h-[90vh] flex flex-col p-0 overflow-hidden rounded-2xl">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">Emissione Verbale Ispezione</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest">Step {step} di 5</DialogDescription>
                </div>
                <div className="flex gap-1">
                  {[1,2,3,4,5].map(s => (
                    <div key={s} className={cn("h-1.5 w-8 rounded-full transition-all", s <= step ? "bg-primary" : "bg-slate-200")} />
                  ))}
                </div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto p-8">
              {step === 1 && (
                <div className="space-y-6">
                  <div className="space-y-4">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">1. Seleziona Azienda Committente</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input 
                        placeholder="Cerca cliente per nome..." 
                        value={clientSearch} 
                        onChange={e => setClientSearch(e.target.value)} 
                        className="pl-10 h-11 rounded-xl" 
                      />
                    </div>
                    <div className="h-[250px] overflow-y-auto border rounded-xl p-2 bg-slate-50/50 shadow-inner">
                      {accessibleClients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (
                        <div 
                          key={c.id} 
                          className={cn(
                            "p-3 rounded-lg cursor-pointer transition-all border mb-2 flex items-center justify-between",
                            selectedClientId === c.id ? "bg-primary text-white border-primary shadow-md" : "bg-white hover:bg-slate-50"
                          )} 
                          onClick={() => { setSelectedClientId(c.id); setSelectedContractId(null); }}
                        >
                          <div className="flex items-center gap-3">
                            <Building2 className="h-4 w-4 opacity-70 shrink-0" />
                            <div className="flex flex-col">
                              <span className="font-bold text-sm">{c.name}</span>
                              <span className={cn(
                                "text-[10px] font-medium leading-none mt-1",
                                selectedClientId === c.id ? "text-white/80" : "text-muted-foreground"
                              )}>
                                {c.address}, {c.city} ({c.province})
                              </span>
                            </div>
                          </div>
                          {selectedClientId === c.id && <Check className="h-4 w-4" />}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between border-b pb-4">
                    <div>
                      <h3 className="text-lg font-black tracking-tight">Checklist di Ispezione</h3>
                      <p className="text-xs text-muted-foreground">Verifica i punti di conformità igienico-sanitaria.</p>
                    </div>
                    <Badge variant="outline" className="font-black bg-primary/5 text-primary border-primary/20">HACCP / SICUREZZA</Badge>
                  </div>
                  <div className="space-y-4">
                    {inspectionData.checklist.map((item, idx) => (
                      <div key={idx} className="p-4 bg-slate-50 border rounded-xl space-y-3">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <p className="text-sm font-bold text-slate-700 leading-snug flex-1">{item.label}</p>
                          <RadioGroup 
                            value={item.status} 
                            onValueChange={(v: any) => {
                              const newChecklist = [...inspectionData.checklist];
                              newChecklist[idx].status = v;
                              setInspectionData({ ...inspectionData, checklist: newChecklist });
                            }}
                            className="flex items-center gap-4 shrink-0"
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="conforme" id={`c-${idx}`} className="text-green-600" />
                              <Label htmlFor={`c-${idx}`} className="text-[10px] font-black text-green-700 uppercase cursor-pointer">Conforme</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="non_conforme" id={`nc-${idx}`} className="text-red-600" />
                              <Label htmlFor={`nc-${idx}`} className="text-[10px] font-black text-red-700 uppercase cursor-pointer">N.C.</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="na" id={`na-${idx}`} />
                              <Label htmlFor={`na-${idx}`} className="text-[10px] font-black text-slate-500 uppercase cursor-pointer">N.A.</Label>
                            </div>
                          </RadioGroup>
                        </div>
                        <Input 
                          placeholder="Eventuali note specifiche..." 
                          className="h-8 text-xs bg-white border-none shadow-sm"
                          value={item.notes}
                          onChange={(e) => {
                            const newChecklist = [...inspectionData.checklist];
                            newChecklist[idx].notes = e.target.value;
                            setInspectionData({ ...inspectionData, checklist: newChecklist });
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-8">
                  <div className="flex items-center justify-between border-b pb-4">
                    <div>
                      <h3 className="text-lg font-black tracking-tight">Campionamenti Tecnici</h3>
                      <p className="text-xs text-muted-foreground">Inserisci i prelievi effettuati per l'analisi di laboratorio.</p>
                    </div>
                    <Badge variant="secondary" className="font-black">LABORATORIO</Badge>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm font-black uppercase text-primary flex items-center gap-2">
                        <FlaskConical className="h-4 w-4" /> Tamponi ({inspectionData.tamponi.length})
                      </Label>
                      <Button variant="outline" size="sm" className="h-8 gap-2 border-primary/20 text-primary hover:bg-primary/5" onClick={() => {
                        setInspectionData({
                          ...inspectionData,
                          tamponi: [...inspectionData.tamponi, { id: `T-${Date.now()}`, analysisId: "", analysisName: "", time: format(new Date(), 'HH:mm'), description: "", pointDescription: "" }]
                        });
                      }}>
                        <Plus className="h-3 w-3" /> Aggiungi Tampone
                      </Button>
                    </div>
                    <div className="grid gap-3">
                      {inspectionData.tamponi.map((t, i) => (
                        <div key={t.id} className="p-4 bg-slate-50 border rounded-xl grid grid-cols-1 md:grid-cols-3 gap-4 relative group">
                          <div className="space-y-1.5">
                            <Label className="text-[9px] uppercase font-black text-muted-foreground">Analisi Richiesta</Label>
                            <Select value={t.analysisId} onValueChange={(v) => {
                              const name = inspectionSettings.tamponi.find(x => x.id === v)?.name || "";
                              const newList = [...inspectionData.tamponi];
                              newList[i] = { ...newList[i], analysisId: v, analysisName: name };
                              setInspectionData({ ...inspectionData, tamponi: newList });
                            }}>
                              <SelectTrigger className="h-9 bg-white"><SelectValue placeholder="Scegli..." /></SelectTrigger>
                              <SelectContent>
                                {inspectionSettings.tamponi.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[9px] uppercase font-black text-muted-foreground">Punto di Prelievo</Label>
                            <Input value={t.pointDescription} onChange={(e) => {
                              const newList = [...inspectionData.tamponi];
                              newList[i].pointDescription = e.target.value;
                              setInspectionData({ ...inspectionData, tamponi: newList });
                            }} placeholder="es. Affettatrice, Tagliere..." className="h-9 bg-white" />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[9px] uppercase font-black text-muted-foreground">Ora</Label>
                            <div className="flex gap-2">
                              <Input type="time" value={t.time} onChange={(e) => {
                                const newList = [...inspectionData.tamponi];
                                newList[i].time = e.target.value;
                                setInspectionData({ ...inspectionData, tamponi: newList });
                              }} className="h-9 bg-white" />
                              <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setInspectionData({ ...inspectionData, tamponi: inspectionData.tamponi.filter((_, idx) => idx !== i) })}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm font-black uppercase text-blue-600 flex items-center gap-2">
                        <Droplets className="h-4 w-4" /> Prelievi Acqua ({inspectionData.prelieviAcqua.length})
                      </Label>
                      <Button variant="outline" size="sm" className="h-8 gap-2 border-blue-200 text-blue-600 hover:bg-blue-50" onClick={() => {
                        setInspectionData({
                          ...inspectionData,
                          prelieviAcqua: [...inspectionData.prelieviAcqua, { id: `W-${Date.now()}`, analysisId: "", analysisName: "", time: format(new Date(), 'HH:mm'), temperature: "15", description: "", pointDescription: "" }]
                        });
                      }}>
                        <Plus className="h-3 w-3" /> Aggiungi Acqua
                      </Button>
                    </div>
                    <div className="grid gap-3">
                      {inspectionData.prelieviAcqua.map((w, i) => (
                        <div key={w.id} className="p-4 bg-blue-50/30 border border-blue-100 rounded-xl grid grid-cols-1 md:grid-cols-4 gap-4 relative group">
                          <div className="space-y-1.5">
                            <Label className="text-[9px] uppercase font-black text-muted-foreground">Parametri</Label>
                            <Select value={w.analysisId} onValueChange={(v) => {
                              const name = inspectionSettings.acqua.find(x => x.id === v)?.name || "";
                              const newList = [...inspectionData.prelieviAcqua];
                              newList[i] = { ...newList[i], analysisId: v, analysisName: name };
                              setInspectionData({ ...inspectionData, prelieviAcqua: newList });
                            }}>
                              <SelectTrigger className="h-9 bg-white"><SelectValue placeholder="Scegli..." /></SelectTrigger>
                              <SelectContent>
                                {inspectionSettings.acqua.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[9px] uppercase font-black text-muted-foreground">Punto Prelievo</Label>
                            <Input value={w.pointDescription} onChange={(e) => {
                              const newList = [...inspectionData.prelieviAcqua];
                              newList[i].pointDescription = e.target.value;
                              setInspectionData({ ...inspectionData, prelieviAcqua: newList });
                            }} placeholder="es. Rubinetto cucina..." className="h-9 bg-white" />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[9px] uppercase font-black text-muted-foreground">Temp. (°C)</Label>
                            <Input type="number" value={w.temperature} onChange={(e) => {
                              const newList = [...inspectionData.prelieviAcqua];
                              newList[i].temperature = e.target.value;
                              setInspectionData({ ...inspectionData, prelieviAcqua: newList });
                            }} className="h-9 bg-white" />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[9px] uppercase font-black text-muted-foreground">Ora</Label>
                            <div className="flex gap-2">
                              <Input type="time" value={w.time} onChange={(e) => {
                                const newList = [...inspectionData.prelieviAcqua];
                                newList[i].time = e.target.value;
                                setInspectionData({ ...inspectionData, prelieviAcqua: newList });
                              }} className="h-9 bg-white" />
                              <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setInspectionData({ ...inspectionData, prelieviAcqua: inspectionData.prelieviAcqua.filter((_, idx) => idx !== i) })}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm font-black uppercase text-orange-600 flex items-center gap-2">
                        <Pizza className="h-4 w-4" /> Prelievi Alimenti ({inspectionData.prelieviAlimenti.length})
                      </Label>
                      <Button variant="outline" size="sm" className="h-8 gap-2 border-orange-200 text-orange-600 hover:bg-orange-50" onClick={() => {
                        setInspectionData({
                          ...inspectionData,
                          prelieviAlimenti: [...inspectionData.prelieviAlimenti, { id: `A-${Date.now()}`, analysisId: "", analysisName: "", time: format(new Date(), 'HH:mm'), description: "", pointDescription: "" }]
                        });
                      }}>
                        <Plus className="h-3 w-3" /> Aggiungi Alimento
                      </Button>
                    </div>
                    <div className="grid gap-3">
                      {inspectionData.prelieviAlimenti.map((a, i) => (
                        <div key={a.id} className="p-4 bg-orange-50/30 border border-orange-100 rounded-xl grid grid-cols-1 md:grid-cols-3 gap-4 relative group">
                          <div className="space-y-1.5">
                            <Label className="text-[9px] uppercase font-black text-muted-foreground">Matrice / Analisi</Label>
                            <Select value={a.analysisId} onValueChange={(v) => {
                              const name = inspectionSettings.alimenti.find(x => x.id === v)?.name || "";
                              const newList = [...inspectionData.prelieviAlimenti];
                              newList[i] = { ...newList[i], analysisId: v, analysisName: name };
                              setInspectionData({ ...inspectionData, prelieviAlimenti: newList });
                            }}>
                              <SelectTrigger className="h-9 bg-white"><SelectValue placeholder="Scegli..." /></SelectTrigger>
                              <SelectContent>
                                {inspectionSettings.alimenti.map(opt => <SelectItem key={opt.id} value={opt.id}>{opt.name}</SelectItem>)}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[9px] uppercase font-black text-muted-foreground">Descrizione Campione</Label>
                            <Input value={a.pointDescription} onChange={(e) => {
                              const newList = [...inspectionData.prelieviAlimenti];
                              newList[i].pointDescription = e.target.value;
                              setInspectionData({ ...inspectionData, prelieviAlimenti: newList });
                            }} placeholder="es. Lotto, Scadenza, Tipo..." className="h-9 bg-white" />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[9px] uppercase font-black text-muted-foreground">Ora</Label>
                            <div className="flex gap-2">
                              <Input type="time" value={a.time} onChange={(e) => {
                                const newList = [...inspectionData.prelieviAlimenti];
                                newList[i].time = e.target.value;
                                setInspectionData({ ...inspectionData, prelieviAlimenti: newList });
                              }} className="h-9 bg-white" />
                              <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setInspectionData({ ...inspectionData, prelieviAlimenti: inspectionData.prelieviAlimenti.filter((_, idx) => idx !== i) })}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between border-b pb-4">
                    <div>
                      <h3 className="text-lg font-black tracking-tight">Osservazioni Tecniche</h3>
                      <p className="text-xs text-muted-foreground">Inserisci le note generali emerse durante l'ispezione.</p>
                    </div>
                    <Button 
                      variant="outline" 
                      className="gap-2 border-primary/20 text-primary hover:bg-primary/5 font-bold"
                      onClick={() => handleAiPopulate(reportNotes)}
                      disabled={isSuggesting}
                    >
                      {isSuggesting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                      Ottimizza con AI
                    </Button>
                  </div>
                  <div className="relative">
                    <Textarea 
                      placeholder="Inserisci qui i tuoi appunti o l'esito dell'ispezione. Usa il tasto AI per formattarli professionalmente..." 
                      className="min-h-[400px] text-sm leading-relaxed p-6 bg-slate-50 border-none shadow-inner rounded-2xl"
                      value={reportNotes}
                      onChange={(e) => setReportNotes(e.target.value)}
                    />
                    <div className="absolute bottom-4 right-4 text-[10px] font-bold text-muted-foreground uppercase bg-white/80 px-2 py-1 rounded-md border">
                      {reportNotes.length} caratteri
                    </div>
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-8">
                  <div className="flex items-center justify-between border-b pb-4">
                    <div>
                      <h3 className="text-lg font-black tracking-tight">Finalizzazione e Firma</h3>
                      <p className="text-xs text-muted-foreground">Verifica i dati e acquisisci la firma del committente.</p>
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-2xl p-6 border space-y-4">
                    <h4 className="text-xs font-black uppercase text-primary tracking-widest">Riepilogo Attività</h4>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                      <div className="bg-white p-3 rounded-xl border flex items-center gap-3">
                        <ListChecks className="h-5 w-5 text-green-600" />
                        <div>
                          <p className="text-[10px] font-black text-muted-foreground uppercase">Checklist</p>
                          <p className="text-sm font-bold">{inspectionData.checklist.filter(x => x.status === 'conforme').length} OK</p>
                        </div>
                      </div>
                      <div className="bg-white p-3 rounded-xl border flex items-center gap-3">
                        <FlaskConical className="h-5 w-5 text-primary" />
                        <div>
                          <p className="text-[10px] font-black text-muted-foreground uppercase">Tamponi</p>
                          <p className="text-sm font-bold">{inspectionData.tamponi.length}</p>
                        </div>
                      </div>
                      <div className="bg-white p-3 rounded-xl border flex items-center gap-3">
                        <Droplets className="h-5 w-5 text-blue-500" />
                        <div>
                          <p className="text-[10px] font-black text-muted-foreground uppercase">Acqua</p>
                          <p className="text-sm font-bold">{inspectionData.prelieviAcqua.length}</p>
                        </div>
                      </div>
                      <div className="bg-white p-3 rounded-xl border flex items-center gap-3">
                        <Pizza className="h-5 w-5 text-orange-500" />
                        <div>
                          <p className="text-[10px] font-black text-muted-foreground uppercase">Alimenti</p>
                          <p className="text-sm font-bold">{inspectionData.prelieviAlimenti.length}</p>
                        </div>
                      </div>
                      <div className="bg-white p-3 rounded-xl border flex items-center gap-3">
                        <Clock className="h-5 w-5 text-slate-500" />
                        <div>
                          <p className="text-[10px] font-black text-muted-foreground uppercase">Data</p>
                          <p className="text-sm font-bold">{format(new Date(), 'dd/MM/yyyy')}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 space-y-6">
                    <div className="flex items-center justify-between">
                      <Label className="text-lg font-black tracking-tight flex items-center gap-3">
                        <PenTool className="h-6 w-6 text-primary" /> Firma del Committente
                      </Label>
                      <Tabs value={signatureMethod} onValueChange={setSignatureMethod} className="w-auto">
                        <TabsList className="bg-slate-100">
                          <TabsTrigger value="grafica" className="text-xs font-bold gap-2"><PenTool className="h-3.5 w-3.5" /> Grafica</TabsTrigger>
                          <TabsTrigger value="otp" className="text-xs font-bold gap-2"><Smartphone className="h-3.5 w-3.5" /> WhatsApp OTP</TabsTrigger>
                        </TabsList>
                      </Tabs>
                    </div>

                    {signatureMethod === 'grafica' ? (
                      <div className="space-y-4 flex flex-col items-center">
                        <div className="relative bg-white border-2 rounded-2xl shadow-inner w-full max-w-[600px] overflow-hidden">
                          <canvas 
                            ref={canvasRef} 
                            width={600} 
                            height={250} 
                            onMouseDown={startDrawing} 
                            onMouseMove={draw} 
                            onMouseUp={() => setIsDrawing(false)} 
                            onMouseLeave={() => setIsDrawing(false)} 
                            onTouchStart={startDrawing}
                            onTouchMove={draw}
                            onTouchEnd={() => setIsDrawing(false)}
                            className="w-full cursor-crosshair touch-none" 
                          />
                          {!hasSignature && (
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20 flex-col gap-2">
                              <PenTool className="h-12 w-12" />
                              <p className="text-sm font-black uppercase tracking-widest">Firma qui per accettazione</p>
                            </div>
                          )}
                        </div>
                        <Button variant="ghost" size="sm" className="text-destructive font-bold uppercase text-[10px]" onClick={clearCanvas}>
                          <Trash2 className="h-3 w-3 mr-2" /> Cancella Firma
                        </Button>
                      </div>
                    ) : (
                      <div className="max-w-md mx-auto p-8 bg-blue-50/50 border border-blue-100 rounded-3xl space-y-6 text-center shadow-sm">
                        <div className="p-4 bg-white rounded-2xl shadow-sm border border-blue-100 w-fit mx-auto">
                          <MessageSquare className="h-8 w-8 text-blue-600" />
                        </div>
                        <div className="space-y-2">
                          <h4 className="font-bold text-slate-800">Firma tramite OTP WhatsApp</h4>
                          <p className="text-xs text-muted-foreground leading-relaxed">Genera un codice casuale da inviare al cliente ({allClients.find(c => c.id === selectedClientId)?.phone || "N/D"}). Il cliente dovrà comunicarti il codice ricevuto per validare il verbale.</p>
                        </div>
                        {!isOtpSent ? (
                          <Button className="w-full bg-blue-600 hover:bg-blue-700 h-11 font-bold rounded-xl gap-2 shadow-lg shadow-blue-100" onClick={handleSendOtpViaWhatsApp} disabled={!selectedClientId}><Send className="h-4 w-4" /> Invia Codice WhatsApp</Button>
                        ) : (
                          <div className="space-y-4 animate-in zoom-in duration-300">
                            <div className="space-y-2">
                              <Label className="text-[10px] font-black uppercase text-muted-foreground">Codice Ricevuto dal Cliente</Label>
                              <Input placeholder="123456" className="h-12 text-center text-xl font-black tracking-widest" value={enteredOtpCode} onChange={(e) => setEnteredOtpCode(e.target.value)} maxLength={6} />
                            </div>
                            {enteredOtpCode === randomOtpCode ? (
                              <div className="flex items-center justify-center gap-2 text-green-600 font-bold animate-in fade-in"><CheckCircle2 className="h-5 w-5" /> Codice Validato</div>
                            ) : (
                              enteredOtpCode.length === 6 && <div className="text-destructive text-[10px] font-bold">Codice non corretto</div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <DialogFooter className="p-6 border-t bg-slate-50/50 flex flex-row items-center justify-between sm:justify-between">
              <Button variant="ghost" className="font-bold text-slate-500 rounded-xl px-6" onClick={() => step > 1 ? setStep(step - 1) : setIsNewReportOpen(false)}>
                {step === 1 ? "Annulla" : "Indietro"}
              </Button>
              <div className="flex gap-3">
                {step < 5 ? (
                  <Button className="rounded-xl px-8 font-bold h-11 shadow-lg shadow-primary/20" onClick={() => {
                    if (step === 1 && !selectedClientId) return;
                    setStep(step + 1);
                  }}>
                    Prosegui <ChevronRight className="h-4 w-4 ml-2" />
                  </Button>
                ) : (
                  <Button 
                    className="rounded-xl px-10 font-black h-11 shadow-lg shadow-primary/20" 
                    onClick={handleSaveReport} 
                    disabled={
                      (signatureMethod === 'grafica' && !hasSignature) || 
                      (signatureMethod === 'otp' && (!isOtpSent || enteredOtpCode !== randomOtpCode))
                    }
                  >
                    Finalizza e Archivia <Check className="h-4 w-4 ml-2" />
                  </Button>
                )}
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
