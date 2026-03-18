
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Eye, Calendar, Building2, ClipboardCheck, Check, PenTool, ChevronRight, ChevronLeft, FlaskConical, Droplets, Pizza, Trash2, MapPin, Beaker, Loader2, FileDown, MessageSquare, Wand2, Clock, Thermometer, ListChecks, Info, FileText, ExternalLink, Filter, X, User, AlertTriangle, Smartphone, Send, CheckCircle2, Mail } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState, useMemo, useEffect, useRef } from "react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useLab } from "@/lib/contexts/LabContext";
import { useInspections } from "@/lib/contexts/InspectionsContext";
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
  const { reports, addReport, deleteReport } = useInspections();
  const { inspectionSettings } = useServices();
  const { toast } = useToast();
  
  // States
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

  // OTP States (WhatsApp)
  const [randomOtpCode, setRandomOtpCode] = useState("");
  const [enteredOtpCode, setEnteredOtpCode] = useState("");
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [otpTimestamp, setOtpTimestamp] = useState<string | null>(null);

  // OTP States (Email)
  const [randomEmailOtpCode, setRandomEmailOtpCode] = useState("");
  const [enteredEmailOtpCode, setEnteredEmailOtpCode] = useState("");
  const [isEmailOtpSent, setIsEmailOtpSent] = useState(false);
  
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
  }, []);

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
      const client = allClients.find(cl => cl.id === r.clientId) || 
                     allClients.find(cl => allContracts.find(j => j.id === r.contractId)?.clientId === cl.id);
      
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
      toast({ title: "Report Ottimizzato", description: "L'AI ha formattati i tuoi appunti in un verbale professionale." });
    } catch (error) {
      toast({ title: "Errore AI", description: "Impossibile contattare l'assistente digitale.", variant: "destructive" });
    } finally {
      setIsSuggesting(false);
    }
  };

  const handleSendOtpViaWhatsApp = () => {
    const client = allClients.find(c => c.id === selectedClientId);
    if (!client || !client.phone) {
      toast({ title: "Errore", description: "Il cliente non ha un numero di cellulare registrato per l'invio dell'OTP.", variant: "destructive" });
      return;
    }
    
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setRandomOtpCode(code);
    setIsOtpSent(true);
    setOtpTimestamp(new Date().toISOString());
    
    const message = `Gentile cliente, il tuo codice di validazione per il verbale Chemichal S.p.A. è: ${code}. Inseriscilo nel portale per completare la firma digitale.`;
    const url = `https://wa.me/${client.phone.replace(/\s+/g, '')}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
    toast({ title: "Codice Inviato", description: `Inviato al numero ${client.phone}` });
  };

  const handleSendOtpViaEmail = () => {
    const client = allClients.find(c => c.id === selectedClientId);
    if (!client || !client.email) {
      toast({ title: "Errore", description: "Il cliente non ha un indirizzo email registrato in anagrafica.", variant: "destructive" });
      return;
    }
    
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setRandomEmailOtpCode(code);
    setIsEmailOtpSent(true);
    setOtpTimestamp(new Date().toISOString());
    
    const subject = "Codice di Validazione Firma Verbale - Chemichal S.p.A.";
    const body = `Gentile cliente,\n\nil tuo codice di validazione per la firma digitale del verbale di ispezione è: ${code}.\n\nInserisci questo codice nel portale per completare la procedura.\n\nCordiali saluti,\nChemichal S.p.A.`;
    
    const mailtoUrl = `mailto:${client.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoUrl;
    
    toast({ title: "Email Generata", description: "L'app mail è stata aperta per l'invio del codice." });
  };

  const handleSaveReport = () => {
    if (!selectedClientId || !currentUserProfile) return;
    
    const client = allClients.find(c => c.id === selectedClientId);

    let finalSignature: any = undefined;
    if (signatureMethod === 'grafica') {
      finalSignature = hasSignature ? { method: 'grafica', data: canvasRef.current?.toDataURL() } : undefined;
    } else if (signatureMethod === 'otp') {
      finalSignature = { 
        method: 'otp', 
        otpDetails: { 
          code: randomOtpCode, 
          phone: client?.phone || "N/D", 
          timestamp: otpTimestamp || new Date().toISOString() 
        } 
      };
    } else if (signatureMethod === 'email_otp') {
      finalSignature = { 
        method: 'email_otp', 
        otpDetails: { 
          code: randomEmailOtpCode, 
          email: client?.email || "N/D", 
          timestamp: otpTimestamp || new Date().toISOString() 
        } 
      };
    }

    const newReport: InspectionReport = {
      id: `VRB-${format(new Date(), 'yyyy')}-${(reports.length + 1).toString().padStart(3, '0')}`,
      clientId: selectedClientId,
      contractId: selectedContractId || "GENERIC-CONTRACT",
      date: format(new Date(), 'dd/MM/yyyy'),
      inspectorId: currentUserProfile.id,
      content: reportNotes,
      status: 'finalized',
      inspectionData: inspectionData,
      signature: finalSignature
    };

    addReport(newReport);
    setIsNewReportOpen(false);
    resetForm();
    toast({ title: "Verbale Ispezione Finalizzato", description: `Il verbale ${newReport.id} è stato salvato e archiviato.` });
  };

  const handleDeleteReport = (reportId: string) => {
    deleteReport(reportId);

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
    setRandomEmailOtpCode("");
    setEnteredEmailOtpCode("");
    setIsEmailOtpSent(false);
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
    const client = allClients.find(c => c.id === viewingReport.clientId) || 
                   allClients.find(c => allContracts.find(j => j.id === viewingReport.contractId)?.clientId === c.id);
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
                  const client = allClients.find(cl => cl.id === r.clientId) || 
                                 allClients.find(cl => contract?.clientId === cl.id);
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
                      {logo && <img src={logo.imageUrl} alt="Logo" width="140" className="mb-2 object-contain" />}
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
                          const client = allClients.find(c => c.id === viewingReport?.clientId) || 
                                         allClients.find(c => allContracts.find(j => j.id === viewingReport?.contractId)?.clientId === c.id);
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
                                    <span className="bg-white px-2 py-0.5 rounded border border-blue-100 text-[8px] font-black text-blue-600">{w.temperature} &deg;C</span>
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
                          <p className="text-slate-500 font-bold opacity-70">Transazione: {viewingReport.signature.otpDetails.timestamp ? format(parseISO(viewingReport.signature.otpDetails.timestamp), 'dd/MM/yyyy HH:mm') : 'N/D'}</p>
                        </div>
                      )}
                      {viewingReport?.signature?.method === 'email_otp' && viewingReport.signature.otpDetails && (
                        <div className="text-[9px] font-bold text-blue-600 italic p-4 bg-blue-50 rounded-2xl border border-blue-100 space-y-1">
                          <p className="flex items-center gap-2"><Mail className="h-4 w-4" /> Validato tramite OTP Email</p>
                          <p className="text-slate-500 font-bold opacity-70">Email: {viewingReport.signature.otpDetails.email}</p>
                          <p className="text-slate-500 font-bold opacity-70">Transazione: {viewingReport.signature.otpDetails.timestamp ? format(parseISO(viewingReport.signature.otpDetails.timestamp), 'dd/MM/yyyy HH:mm') : 'N/D'}</p>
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
                  {logo && <img src={logo.imageUrl} alt="Logo" width="140" className="mb-2 object-contain" />}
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
                    const client = allClients.find(c => c.id === viewingReport.clientId) || 
                                   allClients.find(c => allContracts.find(j => j.id === viewingReport.contractId)?.clientId === c.id);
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
                          <span className="font-medium">{w.temperature} &deg;C | Ora: {w.time}</span>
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
        <Dialog open={isNewReportOpen} onOpenChange={(open) => { setIsNewReportOpen(open); if(!open) resetForm(); }}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50 relative">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-4 bg-primary text-white rounded-2xl shadow-lg shadow-primary/20">
                    <ClipboardCheck className="h-8 w-8" />
                  </div>
                  <div>
                    <DialogTitle className="text-3xl font-black tracking-tighter">Nuova Ispezione Tecnica</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">Step {step} di 5 • Reportage digitale in tempo reale</DialogDescription>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  {[1,2,3,4,5].map(s => (
                    <div key={s} className={cn("h-2 w-10 rounded-full transition-all duration-500", s <= step ? "bg-primary shadow-sm" : "bg-slate-200")} />
                  ))}
                </div>
              </div>
            </DialogHeader>

            <div className="flex-1 p-10 bg-slate-50/30 overflow-y-auto min-h-0">
              {step === 1 && (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div>
                    <h3 className="text-xl font-black tracking-tight text-slate-800">Seleziona Committente</h3>
                    <p className="text-xs text-muted-foreground font-medium">Scegli l'azienda oggetto del sopralluogo tecnico.</p>
                  </div>

                  <div className="space-y-6">
                    <div className="relative">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                      <Input 
                        placeholder="Cerca per Ragione Sociale o P.IVA..." 
                        className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold"
                        value={clientSearch}
                        onChange={e => setClientSearch(e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {accessibleClients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (
                        <div 
                          key={c.id} 
                          className={cn(
                            "p-6 rounded-3xl border-2 transition-all flex items-center justify-between bg-white group hover:ring-4 ring-primary/5 cursor-pointer",
                            selectedClientId === c.id ? "border-primary shadow-xl scale-[1.02]" : "border-transparent shadow-sm"
                          )}
                          onClick={() => { setSelectedClientId(c.id); setSelectedContractId(null); }}
                        >
                          <div className="flex items-center gap-4">
                            <div className={cn(
                              "p-3 rounded-2xl shadow-sm transition-colors",
                              selectedClientId === c.id ? "bg-primary text-white" : "bg-slate-50 text-slate-400 group-hover:bg-slate-100"
                            )}>
                              <Building2 className="h-6 w-6" />
                            </div>
                            <div className="space-y-0.5">
                              <p className="font-black text-slate-800 leading-tight">{c.name}</p>
                              <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">{c.city} • {c.address}</p>
                            </div>
                          </div>
                          {selectedClientId === c.id && (
                            <div className="bg-primary text-white p-1 rounded-full"><Check className="h-4 w-4" /></div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-8 animate-in fade-in duration-500">
                  <div className="flex items-center justify-between border-b pb-4">
                    <div>
                      <h3 className="text-xl font-black tracking-tight text-slate-800">Checklist di Ispezione</h3>
                      <p className="text-xs text-muted-foreground font-medium">Punti di verifica igienico-sanitaria obbligatori.</p>
                    </div>
                    <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-4 h-8 rounded-full font-bold">HACCP COMPLIANCE</Badge>
                  </div>
                  <div className="grid gap-4">
                    {inspectionData.checklist.map((item, idx) => (
                      <Card key={idx} className="overflow-hidden border-none shadow-lg bg-white rounded-3xl">
                        <CardContent className="p-6">
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div className="flex-1 space-y-1">
                              <p className="text-sm font-black text-slate-800 leading-snug">{item.label}</p>
                              <Input 
                                placeholder="Note integrative..." 
                                className="h-8 text-[10px] font-bold uppercase bg-slate-50 border-none shadow-inner rounded-lg mt-2"
                                value={item.notes}
                                onChange={(e) => {
                                  const newChecklist = [...inspectionData.checklist];
                                  newChecklist[idx].notes = e.target.value;
                                  setInspectionData({ ...inspectionData, checklist: newChecklist });
                                }}
                              />
                            </div>
                            <RadioGroup 
                              value={item.status} 
                              onValueChange={(v: any) => {
                                const newChecklist = [...inspectionData.checklist];
                                newChecklist[idx].status = v;
                                setInspectionData({ ...inspectionData, checklist: newChecklist });
                              }}
                              className="flex items-center gap-2 shrink-0 bg-slate-50 p-1.5 rounded-2xl border"
                            >
                              <div className={cn("flex items-center space-x-2 px-3 py-2 rounded-xl transition-all cursor-pointer", item.status === 'conforme' ? "bg-green-600 text-white shadow-md" : "hover:bg-white")} onClick={() => { const nl = [...inspectionData.checklist]; nl[idx].status = 'conforme'; setInspectionData({...inspectionData, checklist: nl}); }}>
                                <CheckCircle2 className="h-4 w-4" /><Label className="text-[9px] font-black uppercase cursor-pointer">OK</Label>
                              </div>
                              <div className={cn("flex items-center space-x-2 px-3 py-2 rounded-xl transition-all cursor-pointer", item.status === 'non_conforme' ? "bg-red-600 text-white shadow-md" : "hover:bg-white")} onClick={() => { const nl = [...inspectionData.checklist]; nl[idx].status = 'non_conforme'; setInspectionData({...inspectionData, checklist: nl}); }}>
                                <AlertTriangle className="h-4 w-4" /><Label className="text-[9px] font-black uppercase cursor-pointer">N.C.</Label>
                              </div>
                              <div className={cn("flex items-center space-x-2 px-3 py-2 rounded-xl transition-all cursor-pointer", item.status === 'na' ? "bg-slate-400 text-white shadow-md" : "hover:bg-white")} onClick={() => { const nl = [...inspectionData.checklist]; nl[idx].status = 'na'; setInspectionData({...inspectionData, checklist: nl}); }}>
                                <X className="h-4 w-4" /><Label className="text-[9px] font-black uppercase cursor-pointer">N.A.</Label>
                              </div>
                            </RadioGroup>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-10 animate-in fade-in duration-500">
                  <div className="flex items-center justify-between border-b pb-4">
                    <div>
                      <h3 className="text-xl font-black tracking-tight text-slate-800">Campionamenti Tecnici</h3>
                      <p className="text-xs text-muted-foreground font-medium">Configurazione prelievi per analisi di laboratorio.</p>
                    </div>
                    <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-4 h-8 rounded-full font-bold uppercase tracking-widest text-[10px]">Divisione Laboratorio</Badge>
                  </div>

                  {/* Sezione Tamponi */}
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><FlaskConical className="h-4 w-4" /> Matrice: Tamponi Superficie</h4>
                      <Button variant="outline" size="sm" className="h-9 rounded-xl font-bold gap-2 text-[10px] uppercase border-primary/20 text-primary" onClick={() => {
                        setInspectionData({ ...inspectionData, tamponi: [...inspectionData.tamponi, { id: `T-${Date.now()}`, analysisId: "", analysisName: "", time: format(new Date(), 'HH:mm'), description: "", pointDescription: "" }] });
                      }}><Plus className="h-3.5 w-3.5" /> Aggiungi Tampone</Button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {inspectionData.tamponi.map((t, i) => (
                        <Card key={t.id} className="rounded-3xl border-none shadow-lg bg-white overflow-hidden group">
                          <CardContent className="p-6 grid gap-4">
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-1.5">
                                <Label className="text-[9px] font-black uppercase text-slate-400">Analisi</Label>
                                <Select value={t.analysisId} onValueChange={(v) => { const name = inspectionSettings.tamponi.find(x => x.id === v)?.name || ""; const nl = [...inspectionData.tamponi]; nl[i] = { ...nl[i], analysisId: v, analysisName: name }; setInspectionData({ ...inspectionData, tamponi: nl }); }}>
                                  <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none"><SelectValue placeholder="Scegli..." /></SelectTrigger>
                                  <SelectContent>{inspectionSettings.tamponi.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-1.5">
                                <Label className="text-[9px] font-black uppercase text-slate-400">Ora</Label>
                                <Input type="time" value={t.time} onChange={(e) => { const nl = [...inspectionData.tamponi]; nl[i].time = e.target.value; setInspectionData({ ...inspectionData, tamponi: nl }); }} className="h-10 rounded-xl bg-slate-50 border-none" />
                              </div>
                            </div>
                            <div className="space-y-1.5 relative">
                              <Label className="text-[9px] font-black uppercase text-slate-400">Punto di Prelievo</Label>
                              <Input value={t.pointDescription} onChange={(e) => { const nl = [...inspectionData.tamponi]; nl[i].pointDescription = e.target.value; setInspectionData({ ...inspectionData, tamponi: nl }); }} placeholder="es. Affettatrice, Tagliere..." className="h-10 rounded-xl bg-slate-50 border-none pr-10" />
                              <Button variant="ghost" size="icon" className="absolute right-1 bottom-1 h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setInspectionData({ ...inspectionData, tamponi: inspectionData.tamponi.filter((_, idx) => idx !== i) })}><Trash2 className="h-4 w-4" /></Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>

                  {/* Sezione Acqua */}
                  <div className="space-y-6 pt-6 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-black uppercase text-blue-600 tracking-widest flex items-center gap-2"><Droplets className="h-4 w-4" /> Matrice: Acque Destinate al Consumo</h4>
                      <Button variant="outline" size="sm" className="h-9 rounded-xl font-bold gap-2 text-[10px] uppercase border-blue-200 text-blue-600" onClick={() => {
                        setInspectionData({ ...inspectionData, prelieviAcqua: [...inspectionData.prelieviAcqua, { id: `W-${Date.now()}`, analysisId: "", analysisName: "", time: format(new Date(), 'HH:mm'), temperature: "15", description: "", pointDescription: "" }] });
                      }}><Plus className="h-3.5 w-3.5" /> Aggiungi Acqua</Button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {inspectionData.prelieviAcqua.map((w, i) => (
                        <Card key={w.id} className="rounded-3xl border-none shadow-lg bg-white overflow-hidden group">
                          <CardContent className="p-6 grid gap-4">
                            <div className="grid grid-cols-3 gap-4">
                              <div className="col-span-2 space-y-1.5">
                                <Label className="text-[9px] font-black uppercase text-slate-400">Analisi</Label>
                                <Select value={w.analysisId} onValueChange={(v) => { const name = inspectionSettings.acqua.find(x => x.id === v)?.name || ""; const nl = [...inspectionData.prelieviAcqua]; nl[i] = { ...nl[i], analysisId: v, analysisName: name }; setInspectionData({ ...inspectionData, prelieviAcqua: nl }); }}>
                                  <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none"><SelectValue placeholder="Scegli..." /></SelectTrigger>
                                  <SelectContent>{inspectionSettings.acqua.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-1.5">
                                <Label className="text-[9px] font-black uppercase text-slate-400">Temp. (&deg;C)</Label>
                                <Input type="number" value={w.temperature} onChange={(e) => { const nl = [...inspectionData.prelieviAcqua]; nl[i].temperature = e.target.value; setInspectionData({ ...inspectionData, prelieviAcqua: nl }); }} className="h-10 rounded-xl bg-slate-50 border-none" />
                              </div>
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                              <div className="col-span-2 space-y-1.5">
                                <Label className="text-[9px] font-black uppercase text-slate-400">Punto Prelievo</Label>
                                <Input value={w.pointDescription} onChange={(e) => { const nl = [...inspectionData.prelieviAcqua]; nl[i].pointDescription = e.target.value; setInspectionData({ ...inspectionData, prelieviAcqua: nl }); }} placeholder="es. Rubinetto cucina..." className="h-10 rounded-xl bg-slate-50 border-none" />
                              </div>
                              <div className="space-y-1.5 relative">
                                <Label className="text-[9px] font-black uppercase text-slate-400">Ora</Label>
                                <Input type="time" value={w.time} onChange={(e) => { const nl = [...inspectionData.prelieviAcqua]; nl[i].time = e.target.value; setInspectionData({ ...inspectionData, prelieviAcqua: nl }); }} className="h-10 rounded-xl bg-slate-50 border-none pr-10" />
                                <Button variant="ghost" size="icon" className="absolute right-1 bottom-1 h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setInspectionData({ ...inspectionData, prelieviAcqua: inspectionData.prelieviAcqua.filter((_, idx) => idx !== i) })}><Trash2 className="h-4 w-4" /></Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>

                  {/* Sezione Alimenti */}
                  <div className="space-y-6 pt-6 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-black uppercase text-orange-600 tracking-widest flex items-center gap-2"><Pizza className="h-4 w-4" /> Matrice: Alimenti / Piatti Pronti</h4>
                      <Button variant="outline" size="sm" className="h-9 rounded-xl font-bold gap-2 text-[10px] uppercase border-orange-200 text-orange-600" onClick={() => {
                        setInspectionData({ ...inspectionData, prelieviAlimenti: [...inspectionData.prelieviAlimenti, { id: `A-${Date.now()}`, analysisId: "", analysisName: "", time: format(new Date(), 'HH:mm'), description: "", pointDescription: "" }] });
                      }}><Plus className="h-3.5 w-3.5" /> Aggiungi Alimento</Button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {inspectionData.prelieviAlimenti.map((a, i) => (
                        <Card key={a.id} className="rounded-3xl border-none shadow-lg bg-white overflow-hidden group">
                          <CardContent className="p-6 grid gap-4">
                            <div className="grid grid-cols-3 gap-4">
                              <div className="col-span-2 space-y-1.5">
                                <Label className="text-[9px] font-black uppercase text-slate-400">Parametri Richiesti</Label>
                                <Select value={a.analysisId} onValueChange={(v) => { const name = inspectionSettings.alimenti.find(x => x.id === v)?.name || ""; const nl = [...inspectionData.prelieviAlimenti]; nl[i] = { ...nl[i], analysisId: v, analysisName: name }; setInspectionData({ ...inspectionData, prelieviAlimenti: nl }); }}>
                                  <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none"><SelectValue placeholder="Scegli..." /></SelectTrigger>
                                  <SelectContent>{inspectionSettings.alimenti.map(opt => <SelectItem key={opt.id} value={opt.id}>{opt.name}</SelectItem>)}</SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-1.5">
                                <Label className="text-[9px] font-black uppercase text-slate-400">Ora</Label>
                                <Input type="time" value={a.time} onChange={(e) => { const nl = [...inspectionData.prelieviAlimenti]; nl[i].time = e.target.value; setInspectionData({ ...inspectionData, prelieviAlimenti: nl }); }} className="h-10 rounded-xl bg-slate-50 border-none" />
                              </div>
                            </div>
                            <div className="space-y-1.5 relative">
                              <Label className="text-[9px] font-black uppercase text-slate-400">Descrizione Prodotto (Lotto/Scadenza)</Label>
                              <Input value={a.pointDescription} onChange={(e) => { const nl = [...inspectionData.prelieviAlimenti]; nl[i].pointDescription = e.target.value; setInspectionData({ ...inspectionData, prelieviAlimenti: nl }); }} placeholder="es. Mozzarella lotto X, Primo piatto Y..." className="h-10 rounded-xl bg-slate-50 border-none pr-10" />
                              <Button variant="ghost" size="icon" className="absolute right-1 bottom-1 h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setInspectionData({ ...inspectionData, prelieviAlimenti: inspectionData.prelieviAlimenti.filter((_, idx) => idx !== i) })}><Trash2 className="h-4 w-4" /></Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-8 animate-in fade-in duration-500">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-black tracking-tight text-slate-800">Note Tecniche e AI Assistant</h3>
                      <p className="text-xs text-muted-foreground font-medium">Scrivi le tue osservazioni o usa l'intelligenza artificiale per redigere il verbale.</p>
                    </div>
                    <Button 
                      variant="outline" 
                      className="rounded-xl font-black gap-2 border-primary/20 text-primary hover:bg-primary/5 shadow-lg h-11 px-6"
                      onClick={() => handleAiPopulate(reportNotes)}
                      disabled={isSuggesting}
                    >
                      {isSuggesting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />} Ottimizza con AI
                    </Button>
                  </div>
                  <div className="relative">
                    <Textarea 
                      placeholder="Inserisci qui i tuoi appunti o l'esito dell'ispezione. L'assistente AI può aiutarti a trasformare appunti veloci in un report professionale..." 
                      className="min-h-[450px] text-base leading-relaxed p-8 bg-white border-none shadow-2xl rounded-[2rem] font-medium"
                      value={reportNotes}
                      onChange={(e) => setReportNotes(e.target.value)}
                    />
                    <div className="absolute bottom-6 right-6 text-[10px] font-black uppercase text-muted-foreground tracking-widest bg-slate-100/80 px-3 py-1.5 rounded-full border border-slate-200">
                      {reportNotes.length} CARATTERI
                    </div>
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-10 animate-in fade-in duration-500">
                  <div className="max-w-2xl mx-auto text-center space-y-4">
                    <div className="inline-flex p-4 bg-green-100 text-green-600 rounded-3xl mb-4"><CheckCircle2 className="h-12 w-12" /></div>
                    <h3 className="text-3xl font-black tracking-tighter text-slate-800">Finalizzazione Verbale</h3>
                    <p className="text-slate-500 font-medium">Verifica il riepilogo delle attività ed acquisisci la firma del committente.</p>
                  </div>

                  <div className="max-w-xl mx-auto space-y-8">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-white p-5 rounded-3xl border shadow-sm flex items-center gap-4">
                        <div className="p-3 bg-slate-50 rounded-2xl text-primary"><ListChecks className="h-6 w-6" /></div>
                        <div><p className="text-[9px] font-black uppercase text-slate-400">Verifiche</p><p className="font-black text-slate-800">{inspectionData.checklist.filter(x => x.status === 'conforme').length} OK</p></div>
                      </div>
                      <div className="bg-white p-5 rounded-3xl border shadow-sm flex items-center gap-4">
                        <div className="p-3 bg-slate-50 rounded-2xl text-primary"><FlaskConical className="h-6 w-6" /></div>
                        <div><p className="text-[9px] font-black uppercase text-slate-400">Campioni</p><p className="font-black text-slate-800">{inspectionData.tamponi.length + inspectionData.prelieviAcqua.length + inspectionData.prelieviAlimenti.length} Pezzi</p></div>
                      </div>
                    </div>

                    <div className="bg-white p-10 rounded-[3rem] shadow-2xl space-y-8 border-none relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-full h-1 bg-primary/10" />
                      <div className="flex items-center justify-between">
                        <Label className="text-lg font-black tracking-tight flex items-center gap-3"><PenTool className="h-6 w-6 text-primary" /> Firma del Committente</Label>
                        <Tabs value={signatureMethod} onValueChange={setSignatureMethod} className="w-auto">
                          <TabsList className="bg-slate-100 p-1 rounded-xl h-10">
                            <TabsTrigger value="grafica" className="text-[10px] font-black uppercase tracking-widest px-4 rounded-lg">Grafica</TabsTrigger>
                            <TabsTrigger value="otp" className="text-[10px] font-black uppercase tracking-widest px-4 rounded-lg">WhatsApp</TabsTrigger>
                            <TabsTrigger value="email_otp" className="text-[10px] font-black uppercase tracking-widest px-4 rounded-lg">Email</TabsTrigger>
                          </TabsList>
                        </Tabs>
                      </div>

                      {signatureMethod === 'grafica' && (
                        <div className="space-y-6 flex flex-col items-center">
                          <div className="relative bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem] shadow-inner w-full overflow-hidden">
                            <canvas ref={canvasRef} width={500} height={250} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={()=>setIsDrawing(false)} onMouseLeave={()=>setIsDrawing(false)} onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={()=>setIsDrawing(false)} className="w-full cursor-crosshair touch-none" />
                            {!hasSignature && <div className="absolute inset-0 flex flex-col items-center justify-center opacity-20 pointer-events-none gap-2"><PenTool className="h-12 w-12" /><p className="text-xs font-black uppercase tracking-widest">Firma qui</p></div>}
                          </div>
                          <Button variant="ghost" size="sm" className="text-destructive font-black uppercase text-[10px]" onClick={clearCanvas}><Trash2 className="h-3 w-3 mr-2" /> Cancella Firma</Button>
                        </div>
                      )}

                      {signatureMethod === 'otp' && (
                        <div className="space-y-8 animate-in fade-in">
                          <div className="p-6 bg-blue-50 border border-blue-100 rounded-3xl text-center space-y-4">
                            <div className="bg-white p-3 rounded-2xl shadow-sm w-fit mx-auto text-blue-600"><Smartphone className="h-8 w-8" /></div>
                            <p className="text-xs font-bold text-slate-600 leading-relaxed">Invio codice OTP al numero WhatsApp {allClients.find(c => c.id === selectedClientId)?.phone || "N/D"}</p>
                          </div>
                          {!isOtpSent ? (
                            <Button className="w-full h-14 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-2xl shadow-lg shadow-blue-100 text-lg" onClick={handleSendOtpViaWhatsApp} disabled={!selectedClientId}><Send className="h-5 w-5 mr-3" /> Invia Codice WhatsApp</Button>
                          ) : (
                            <div className="space-y-4 animate-in zoom-in-95 duration-300">
                              <div className="space-y-2 text-center"><Label className="text-[10px] uppercase font-black text-muted-foreground">Codice ricevuto dal Cliente</Label><Input placeholder="123456" className="h-16 text-center text-3xl font-black tracking-[0.5em] border-none bg-slate-50 shadow-inner rounded-2xl" value={enteredOtpCode} onChange={e=>setEnteredOtpCode(e.target.value)} maxLength={6} /></div>
                              {enteredOtpCode === randomOtpCode ? <div className="flex items-center justify-center gap-2 text-green-600 font-bold animate-in fade-in"><CheckCircle2 className="h-5 w-5" /> Codice Validato</div> : enteredOtpCode.length === 6 && <div className="text-center text-destructive text-[10px] font-black uppercase tracking-widest">Codice non corretto</div>}
                            </div>
                          )}
                        </div>
                      )}

                      {signatureMethod === 'email_otp' && (
                        <div className="space-y-8 animate-in fade-in">
                          <div className="p-6 bg-slate-50 border border-slate-200 rounded-3xl text-center space-y-4">
                            <div className="bg-white p-3 rounded-2xl shadow-sm w-fit mx-auto text-primary"><Mail className="h-8 w-8" /></div>
                            <p className="text-xs font-bold text-slate-600 leading-relaxed">Il sistema genererà un codice e aprirà la tua app mail per inviarlo all'indirizzo del cliente.</p>
                          </div>
                          {!isEmailOtpSent ? (
                            <Button className="w-full h-14 bg-primary hover:bg-primary/90 text-white font-black rounded-2xl shadow-lg text-lg" onClick={handleSendOtpViaEmail} disabled={!selectedClientId}><Send className="h-5 w-5 mr-3" /> Genera e Invia via Email</Button>
                          ) : (
                            <div className="space-y-4 animate-in zoom-in-95 duration-300">
                              <div className="space-y-2 text-center"><Label className="text-[10px] uppercase font-black text-muted-foreground">Codice ricevuto via Email</Label><Input placeholder="123456" className="h-16 text-center text-3xl font-black tracking-[0.5em] border-none bg-slate-50 shadow-inner rounded-2xl" value={enteredEmailOtpCode} onChange={e=>setEnteredEmailOtpCode(e.target.value)} maxLength={6} /></div>
                              {enteredEmailOtpCode === randomEmailOtpCode ? <div className="flex items-center justify-center gap-2 text-green-600 font-bold animate-in fade-in"><CheckCircle2 className="h-5 w-5" /> Codice Validato</div> : enteredEmailOtpCode.length === 6 && <div className="text-center text-destructive text-[10px] font-black uppercase tracking-widest">Codice non corretto</div>}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => step > 1 ? setStep(step - 1) : setIsNewReportOpen(false)}>{step === 1 ? "Annulla" : "Indietro"}</Button>
              <div className="flex gap-3">
                {step < 5 ? (
                  <Button className="font-black px-10 rounded-2xl h-12 shadow-lg shadow-primary/20 gap-2" onClick={() => { if(step === 1 && !selectedClientId) return; setStep(step + 1); }}>Prosegui <ChevronRight className="h-4 w-4" /></Button>
                ) : (
                  <Button 
                    onClick={handleSaveReport} 
                    disabled={(signatureMethod === 'grafica' && !hasSignature) || (signatureMethod === 'otp' && (!isOtpSent || enteredOtpCode !== randomOtpCode)) || (signatureMethod === 'email_otp' && (!isEmailOtpSent || enteredEmailOtpCode !== randomEmailOtpCode))} 
                    className="bg-primary hover:bg-primary/90 text-white font-black px-12 rounded-2xl shadow-xl shadow-primary/20 h-14 text-lg"
                  >
                    Finalizza e Archivia <Send className="h-5 w-5 ml-2" />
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
