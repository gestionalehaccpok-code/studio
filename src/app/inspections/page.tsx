"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Search, 
  FileText, 
  Eye, 
  Printer, 
  Calendar, 
  Building2, 
  Clock,
  History,
  ClipboardCheck,
  Check,
  PenTool,
  ChevronRight,
  ChevronLeft,
  FlaskConical,
  Droplets,
  Pizza,
  Trash2,
  PlusCircle,
  Thermometer,
  MapPin,
  AlertCircle,
  XCircle,
  MinusCircle,
  Beaker,
  Loader2,
  FileDown,
  MessageSquare
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState, useMemo, useEffect, useRef } from "react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter,
  DialogDescription
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { InspectionReport, InspectionData, ChecklistItem } from "@/lib/types";
import { ScrollArea } from "@/components/ui/scroll-area";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { downloadPdf } from "@/lib/pdf-export";

const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { label: "Rispetto delle procedure di autocontrollo e di sanificazione di attrezzature e locali", status: 'conforme', notes: "" },
  { label: "Rispetto delle condizioni igieniche degli operatori compreso il vestiario e della presenza di presidi di detergenza per le mani", status: 'conforme', notes: "" },
  { label: "Ordine e pulizia di spogliatoi, armadietti, servizi igienici", status: 'conforme', notes: "" },
  { label: "Comportamenti inerenti con i cicli produttivi, compresa presenza di attrezzature e/o materiale non utilizzato", status: 'conforme', notes: "" },
  { label: "Corretta disposizione e conservazione degli alimenti all'interno di frigoriferi, congelatori celle, pedane", status: 'conforme', notes: "" },
  { label: "Verifica della corretta tenuta della documentazione aziendale", status: 'conforme', notes: "" },
  { label: "Attestati di formazione aggiornati e presenti presso l'attività", status: 'conforme', notes: "" },
  { label: "Verifica azioni di monitoraggio contro agenti infestanti (stiscianti, roditori)", status: 'conforme', notes: "" },
];

export default function InspectionsPage() {
  const { jobs: allContracts } = useJobs();
  const { clients: allClients } = useClients();
  const { users } = useUsers();
  const { inspectionSettings } = useServices();
  const { toast } = useToast();
  
  const [reports, setReports] = useState<InspectionReport[]>([]);
  const [isNewReportOpen, setIsNewReportOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isMounted, setIsMounted] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Wizard state
  const [step, setStep] = useState(1);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [clientSearch, setClientSearch] = useState("");
  const [reportNotes, setReportNotes] = useState("");
  
  // Structured Inspection Data
  const [inspectionData, setInspectionData] = useState<InspectionData>({
    tamponi: [],
    prelieviAcqua: [],
    prelieviAlimenti: [],
    checklist: DEFAULT_CHECKLIST
  });

  // Current Input States
  const [currentTampone, setCurrentTampone] = useState({ analysisId: "", time: "", description: "", pointDescription: "" });
  const [currentAcqua, setCurrentAcqua] = useState({ analysisId: "", time: "", temperature: "", description: "", pointDescription: "" });
  const [currentAlimento, setCurrentAlimento] = useState({ analysisId: "", time: "", description: "", pointDescription: "" });

  // Signature state
  const [signatureMethod, setSignatureMethod] = useState<"grafica" | "otp">("grafica");
  const [hasSignature, setHasSignature] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  
  // OTP Logic
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isVerified, setIsVerified] = useState(false);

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

  // Update phone when client is selected
  useEffect(() => {
    if (selectedClientId) {
      const client = allClients.find(c => c.id === selectedClientId);
      if (client?.phone) setPhoneNumber(client.phone);
    }
  }, [selectedClientId, allClients]);

  const filteredClients = useMemo(() => {
    return allClients.filter(c => 
      c.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
      c.vatNumber.includes(clientSearch)
    );
  }, [allClients, clientSearch]);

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

  const updateChecklistItem = (index: number, field: keyof ChecklistItem, value: any) => {
    const newList = [...inspectionData.checklist];
    newList[index] = { ...newList[index], [field]: value };
    setInspectionData(prev => ({ ...prev, checklist: newList }));
  };

  const addTampone = () => {
    if (!currentTampone.analysisId) return;
    const analysis = inspectionSettings.tamponi.find(a => a.id === currentTampone.analysisId);
    setInspectionData(prev => ({
      ...prev,
      tamponi: [...prev.tamponi, { ...currentTampone, id: Date.now().toString(), analysisName: analysis?.name || "", description: analysis?.name || "" }]
    }));
    setCurrentTampone({ analysisId: "", time: "", description: "", pointDescription: "" });
  };

  const addAcqua = () => {
    if (!currentAcqua.analysisId) return;
    const analysis = inspectionSettings.acqua.find(a => a.id === currentAcqua.analysisId);
    setInspectionData(prev => ({
      ...prev,
      prelieviAcqua: [...prev.prelieviAcqua, { ...currentAcqua, id: Date.now().toString(), analysisName: analysis?.name || "", description: analysis?.name || "" }]
    }));
    setCurrentAcqua({ analysisId: "", time: "", temperature: "", description: "", pointDescription: "" });
  };

  const addAlimento = () => {
    if (!currentAlimento.analysisId) return;
    const analysis = inspectionSettings.alimenti.find(a => a.id === currentAlimento.analysisId);
    setInspectionData(prev => ({
      ...prev,
      prelieviAlimenti: [...prev.prelieviAlimenti, { ...currentAlimento, id: Date.now().toString(), analysisName: analysis?.name || "", description: analysis?.name || "" }]
    }));
    setCurrentAlimento({ analysisId: "", time: "", description: "", pointDescription: "" });
  };

  const removeSample = (type: keyof InspectionData, id: string) => {
    setInspectionData(prev => ({
      ...prev,
      [type]: (prev[type] as any[]).filter((s: any) => s.id !== id)
    }));
  };

  const handleSaveReport = () => {
    if (!selectedClientId) return;

    const contract = allContracts.find(c => c.clientId === selectedClientId && c.status === 'active');
    const contractId = contract ? contract.id : `PRT-GEN-${Date.now()}`;

    let signatureData = undefined;
    if (signatureMethod === 'grafica' && canvasRef.current) {
      signatureData = {
        method: 'grafica' as const,
        data: canvasRef.current.toDataURL()
      };
    } else if (signatureMethod === 'otp') {
      signatureData = {
        method: 'otp' as const,
        otpDetails: {
          code: otpCode,
          phone: phoneNumber,
          timestamp: format(new Date(), 'dd/MM/yyyy HH:mm:ss')
        }
      };
    }

    const newReport: InspectionReport = {
      id: `VRB-${format(new Date(), 'yyyy')}-${(reports.length + 1).toString().padStart(3, '0')}`,
      contractId: contractId,
      date: format(new Date(), 'dd/MM/yyyy'),
      inspectorId: "1",
      content: reportNotes,
      status: 'finalized',
      inspectionData: JSON.parse(JSON.stringify(inspectionData)),
      signature: signatureData
    };

    setReports([newReport, ...reports]);
    setIsNewReportOpen(false);
    resetForm();
    toast({ title: "Verbale Salvato", description: `Il verbale ${newReport.id} è stato archiviato.` });
  };

  const resetForm = () => {
    setStep(1);
    setSelectedClientId(null);
    setReportNotes("");
    setSignatureMethod("grafica");
    setHasSignature(false);
    setOtpSent(false);
    setIsVerified(false);
    setPhoneNumber("");
    setOtpCode("");
    setGeneratedOtp("");
    setInspectionData({
      tamponi: [],
      prelieviAcqua: [],
      prelieviAlimenti: [],
      checklist: DEFAULT_CHECKLIST
    });
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ('touches' in e) ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = ('touches' in e) ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ('touches' in e) ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = ('touches' in e) ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasSignature(true);
  };

  const stopDrawing = () => setIsDrawing(false);

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
  };

  const handleSendOtpWhatsApp = () => {
    if (!phoneNumber) {
      toast({ title: "Attenzione", description: "Numero di cellulare non trovato.", variant: "destructive" });
      return;
    }
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(code);
    const text = `Il tuo codice OTP Vinsystem 2.0 per la sottoscrizione del verbale tecnico è: ${code}`;
    const url = `https://wa.me/${phoneNumber.replace(/\s+/g, '')}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
    setOtpSent(true);
    toast({ title: "WhatsApp Aperto", description: "Codice OTP generato e inviato al cliente." });
  };

  const handleVerifyOtp = () => {
    if (otpCode === generatedOtp && generatedOtp !== "") {
      setIsVerified(true);
      toast({ title: "Verificato", description: "Firma digitale OTP acquisita con successo." });
    } else {
      toast({ title: "Codice Errato", description: "Il codice inserito non è corretto.", variant: "destructive" });
    }
  };

  const [viewingReport, setViewingReport] = useState<InspectionReport | null>(null);

  const viewingClient = useMemo(() => {
    if (!viewingReport) return null;
    const contract = allContracts.find(c => c.id === viewingReport.contractId);
    return allClients.find(cl => cl.id === contract?.clientId);
  }, [viewingReport, allContracts, allClients]);

  const handleDownloadPdf = async () => {
    if (!viewingReport) return;
    setIsExporting(true);
    await downloadPdf('report-preview-content', `Verbale_${viewingReport.id}.pdf`);
    setIsExporting(false);
  };

  const handleShareWhatsApp = async () => {
    if (!viewingReport || !viewingClient) return;

    setIsExporting(true);
    await downloadPdf('report-preview-content', `Verbale_${viewingReport.id}.pdf`);
    setIsExporting(false);

    const text = `Gentile cliente, le inviamo il verbale tecnico ${viewingReport.id} relativo all'ispezione del ${viewingReport.date}. Saluti Chemichal SpA`;
    const url = `https://wa.me/${viewingClient.phone.replace(/\s+/g, '')}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
    toast({ title: "Invio avviato", description: "Il PDF è stato scaricato. Allegalo ora nella chat WhatsApp." });
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Verbali Ispezione</h1>
            <p className="text-muted-foreground">Emetti e gestisci i verbali tecnici delle ispezioni in loco.</p>
          </div>

          <Dialog open={isNewReportOpen} onOpenChange={(open) => { setIsNewReportOpen(open); if(!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" /> Nuovo Verbale
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[1000px] max-h-[95vh] flex flex-col p-0 overflow-hidden">
              <DialogHeader className="p-6 border-b">
                <DialogTitle className="flex items-center gap-2">
                  <ClipboardCheck className="h-5 w-5 text-primary" /> Redazione Nuovo Verbale Tecnico - Step {step} di 5
                </DialogTitle>
              </DialogHeader>
              
              <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50">
                {step === 1 && (
                  <div className="space-y-4">
                    <Label className="text-base font-bold">Selezione Cliente</Label>
                    <div className="space-y-3 bg-white p-4 rounded-xl border shadow-sm">
                      <Input 
                        placeholder="Cerca cliente per nome o P.IVA..." 
                        value={clientSearch} 
                        onChange={(e) => setClientSearch(e.target.value)} 
                      />
                      <ScrollArea className="h-[350px] border rounded-md p-2">
                        <div className="space-y-1">
                          {filteredClients.map(client => (
                            <button 
                              key={client.id} 
                              className={`w-full flex items-center justify-between p-3 text-sm rounded-lg transition-colors ${selectedClientId === client.id ? 'bg-primary/10 text-primary border-primary' : 'hover:bg-muted border border-transparent'}`} 
                              onClick={() => setSelectedClientId(client.id)}
                            >
                              <div className="flex flex-col items-start">
                                <span className="font-bold text-base">{client.name}</span>
                                <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">{client.vatNumber}</span>
                              </div>
                              {selectedClientId === client.id && <Check className="h-5 w-5" />}
                            </button>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-6">
                    <Card className="border-none shadow-sm overflow-hidden bg-white">
                      <CardHeader className="p-4 bg-primary/5 border-b flex flex-row items-center justify-between">
                        <div className="flex items-center gap-2">
                          <ClipboardCheck className="h-5 w-5 text-primary" />
                          <CardTitle className="text-sm font-black uppercase text-primary">Checklist Ispezione Tecnica</CardTitle>
                        </div>
                      </CardHeader>
                      <CardContent className="p-0">
                        <div className="divide-y">
                          {inspectionData.checklist.map((item, idx) => (
                            <div key={idx} className="p-4 space-y-3 bg-white hover:bg-slate-50 transition-colors">
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                <Label className="text-sm font-semibold text-slate-700 leading-tight flex-1">
                                  {idx + 1}. {item.label}
                                </Label>
                                <RadioGroup 
                                  value={item.status} 
                                  onValueChange={(val: any) => updateChecklistItem(idx, 'status', val)}
                                  className="flex bg-slate-100 p-1 rounded-lg shrink-0"
                                >
                                  <div className="flex items-center">
                                    <RadioGroupItem value="conforme" id={`conf-${idx}`} className="sr-only" />
                                    <Label 
                                      htmlFor={`conf-${idx}`} 
                                      className={cn(
                                        "px-3 py-1 rounded-md text-[10px] font-black cursor-pointer transition-all uppercase",
                                        item.status === 'conforme' ? "bg-green-600 text-white shadow-sm" : "text-slate-500 hover:text-slate-700"
                                      )}
                                    >
                                      Conforme
                                    </Label>
                                  </div>
                                  <div className="flex items-center">
                                    <RadioGroupItem value="non_conforme" id={`nconf-${idx}`} className="sr-only" />
                                    <Label 
                                      htmlFor={`nconf-${idx}`} 
                                      className={cn(
                                        "px-3 py-1 rounded-md text-[10px] font-black cursor-pointer transition-all uppercase",
                                        item.status === 'non_conforme' ? "bg-red-600 text-white shadow-sm" : "text-slate-500 hover:text-slate-700"
                                      )}
                                    >
                                      N.C.
                                    </Label>
                                  </div>
                                  <div className="flex items-center">
                                    <RadioGroupItem value="na" id={`na-${idx}`} className="sr-only" />
                                    <Label 
                                      htmlFor={`na-${idx}`} 
                                      className={cn(
                                        "px-3 py-1 rounded-md text-[10px] font-black cursor-pointer transition-all uppercase",
                                        item.status === 'na' ? "bg-slate-400 text-white shadow-sm" : "text-slate-500 hover:text-slate-700"
                                      )}
                                    >
                                      N/A
                                    </Label>
                                  </div>
                                </RadioGroup>
                              </div>
                              <Input 
                                placeholder="Note o prescrizioni specifiche..." 
                                className="h-8 text-xs bg-slate-50 border-none italic"
                                value={item.notes}
                                onChange={(e) => updateChecklistItem(idx, 'notes', e.target.value)}
                              />
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-4">
                    <Label className="text-base font-bold uppercase tracking-wider">Note Integrative e Osservazioni Generali</Label>
                    <Textarea 
                      placeholder="Annota qui eventuali osservazioni non incluse nella checklist o dettagli aggiuntivi riscontrati..."
                      className="min-h-[250px] bg-white shadow-inner font-mono text-sm leading-relaxed"
                      value={reportNotes}
                      onChange={(e) => setReportNotes(e.target.value)}
                    />
                  </div>
                )}

                {step === 4 && (
                  <div className="space-y-8 animate-in fade-in">
                    <div className="flex items-center gap-2 mb-2">
                      <Beaker className="h-6 w-6 text-primary" />
                      <h3 className="text-xl font-bold">Campionamenti e Prelievi</h3>
                    </div>
                    
                    <div className="grid grid-cols-1 gap-6">
                      <Card className="border-none shadow-sm overflow-hidden bg-white flex flex-col h-full">
                        <CardHeader className="p-4 bg-purple-50 flex flex-row items-center justify-between border-b">
                          <div className="flex items-center gap-2">
                            <FlaskConical className="h-4 w-4 text-purple-600" />
                            <CardTitle className="text-xs font-black uppercase text-purple-700">Tamponi Superfici</CardTitle>
                          </div>
                          <Badge variant="secondary" className="bg-purple-100 text-purple-700 h-5 px-1.5">{inspectionData.tamponi.length}</Badge>
                        </CardHeader>
                        <CardContent className="p-4 flex-1 flex flex-col space-y-4">
                          <div className="space-y-3 bg-slate-50 p-3 rounded-lg border border-dashed border-purple-200">
                            <Select value={currentTampone.analysisId} onValueChange={(v) => setCurrentTampone({...currentTampone, analysisId: v})}>
                              <SelectTrigger className="h-8 text-xs bg-white"><SelectValue placeholder="Analisi..." /></SelectTrigger>
                              <SelectContent>
                                {inspectionSettings.tamponi.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
                              </SelectContent>
                            </Select>
                            <Input placeholder="Punto prelievo" className="h-8 text-xs bg-white" value={currentTampone.pointDescription} onChange={e => setCurrentTampone({...currentTampone, pointDescription: e.target.value})} />
                            <div className="flex gap-2">
                              <Input type="time" className="h-8 text-xs bg-white flex-1" value={currentTampone.time} onChange={e => setCurrentTampone({...currentTampone, time: e.target.value})} />
                              <Button size="sm" className="h-8 bg-purple-600 font-bold" onClick={addTampone} disabled={!currentTampone.analysisId}>+</Button>
                            </div>
                          </div>
                          <ScrollArea className="h-[150px]">
                            <div className="space-y-2 pr-2">
                              {inspectionData.tamponi.map(t => (
                                <div key={t.id} className="flex items-center justify-between p-2 bg-slate-50 rounded text-[10px] border">
                                  <span className="font-bold truncate max-w-[120px]">{t.analysisName}</span>
                                  <Button variant="ghost" size="icon" className="h-5 w-5 text-destructive" onClick={() => removeSample('tamponi', t.id)}><Trash2 className="h-3 w-3" /></Button>
                                </div>
                              ))}
                            </div>
                          </ScrollArea>
                        </CardContent>
                      </Card>

                      <Card className="border-none shadow-sm overflow-hidden bg-white flex flex-col h-full">
                        <CardHeader className="p-4 bg-blue-50 flex flex-row items-center justify-between border-b">
                          <div className="flex items-center gap-2">
                            <Droplets className="h-4 w-4 text-blue-600" />
                            <CardTitle className="text-xs font-black uppercase text-blue-700">Analisi Acqua</CardTitle>
                          </div>
                          <Badge variant="secondary" className="bg-blue-100 text-blue-700 h-5 px-1.5">{inspectionData.prelieviAcqua.length}</Badge>
                        </CardHeader>
                        <CardContent className="p-4 flex-1 flex flex-col space-y-4">
                          <div className="space-y-3 bg-slate-50 p-3 rounded-lg border border-dashed border-blue-200">
                            <Select value={currentAcqua.analysisId} onValueChange={(v) => setCurrentAcqua({...currentAcqua, analysisId: v})}>
                              <SelectTrigger className="h-8 text-xs bg-white"><SelectValue placeholder="Tipologia..." /></SelectTrigger>
                              <SelectContent>
                                {inspectionSettings.acqua.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
                              </SelectContent>
                            </Select>
                            <Input placeholder="Punto prelievo" className="h-8 text-xs bg-white" value={currentAcqua.pointDescription} onChange={e => setCurrentAcqua({...currentAcqua, pointDescription: e.target.value})} />
                            <div className="flex gap-2">
                              <Input type="number" placeholder="°C" className="h-8 text-xs bg-white w-16" value={currentAcqua.temperature} onChange={e => setCurrentAcqua({...currentAcqua, temperature: e.target.value})} />
                              <Input type="time" className="h-8 text-xs bg-white flex-1" value={currentAcqua.time} onChange={e => setCurrentAcqua({...currentAcqua, time: e.target.value})} />
                              <Button size="sm" className="h-8 bg-blue-600 font-bold" onClick={addAcqua} disabled={!currentAcqua.analysisId}>+</Button>
                            </div>
                          </div>
                          <ScrollArea className="h-[150px]">
                            <div className="space-y-2 pr-2">
                              {inspectionData.prelieviAcqua.map(a => (
                                <div key={a.id} className="flex items-center justify-between p-2 bg-slate-50 rounded text-[10px] border">
                                  <span className="font-bold truncate max-w-[120px]">{a.analysisName}</span>
                                  <Button variant="ghost" size="icon" className="h-5 w-5 text-destructive" onClick={() => removeSample('prelieviAcqua', a.id)}><Trash2 className="h-3 w-3" /></Button>
                                </div>
                              ))}
                            </div>
                          </ScrollArea>
                        </CardContent>
                      </Card>

                      <Card className="border-none shadow-sm overflow-hidden bg-white flex flex-col h-full">
                        <CardHeader className="p-4 bg-orange-50 flex flex-row items-center justify-between border-b">
                          <div className="flex items-center gap-2">
                            <Pizza className="h-4 w-4 text-orange-600" />
                            <CardTitle className="text-xs font-black uppercase text-orange-700">Analisi Alimenti</CardTitle>
                          </div>
                          <Badge variant="secondary" className="bg-orange-100 text-orange-700 h-5 px-1.5">{inspectionData.prelieviAlimenti.length}</Badge>
                        </CardHeader>
                        <CardContent className="p-4 flex-1 flex flex-col space-y-4">
                          <div className="space-y-3 bg-slate-50 p-3 rounded-lg border border-dashed border-orange-200">
                            <Select value={currentAlimento.analysisId} onValueChange={(v) => setCurrentAlimento({...currentAlimento, analysisId: v})}>
                              <SelectTrigger className="h-8 text-xs bg-white"><SelectValue placeholder="Analisi..." /></SelectTrigger>
                              <SelectContent>
                                {inspectionSettings.alimenti.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
                              </SelectContent>
                            </Select>
                            <Input placeholder="Punto prelievo" className="h-8 text-xs bg-white" value={currentAlimento.pointDescription} onChange={e => setCurrentAlimento({...currentAlimento, pointDescription: e.target.value})} />
                            <div className="flex gap-2">
                              <Input type="time" className="h-8 text-xs bg-white flex-1" value={currentAlimento.time} onChange={e => setCurrentAlimento({...currentAlimento, time: e.target.value})} />
                              <Button size="sm" className="h-8 bg-orange-600 font-bold" onClick={addAlimento} disabled={!currentAlimento.analysisId}>+</Button>
                            </div>
                          </div>
                          <ScrollArea className="h-[150px]">
                            <div className="space-y-2 pr-2">
                              {inspectionData.prelieviAlimenti.map(a => (
                                <div key={a.id} className="flex items-center justify-between p-2 bg-slate-50 rounded text-[10px] border">
                                  <span className="font-bold truncate max-w-[120px]">{a.analysisName}</span>
                                  <Button variant="ghost" size="icon" className="h-5 w-5 text-destructive" onClick={() => removeSample('prelieviAlimenti', a.id)}><Trash2 className="h-3 w-3" /></Button>
                                </div>
                              ))}
                            </div>
                          </ScrollArea>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                )}

                {step === 5 && (
                  <div className="space-y-6">
                    <h3 className="font-bold text-xl flex items-center gap-2 text-primary">
                      <PenTool className="h-6 w-6" /> Sottoscrizione Verbale
                    </h3>
                    <div className="flex items-center justify-between p-4 bg-primary/5 border border-primary/20 rounded-xl">
                      <Label className="font-bold text-primary">Modalità di Firma</Label>
                      <RadioGroup value={signatureMethod} onValueChange={(val: any) => setSignatureMethod(val)} className="flex gap-4">
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="grafica" id="sig-grafica-vrb" />
                          <Label htmlFor="sig-grafica-vrb">Grafica</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="otp" id="sig-otp-vrb" />
                          <Label htmlFor="sig-otp-vrb">OTP WhatsApp</Label>
                        </div>
                      </RadioGroup>
                    </div>

                    <div className="mt-6 p-8 bg-white border-2 border-slate-200 rounded-3xl shadow-inner min-h-[300px] flex flex-col items-center justify-center">
                      {signatureMethod === 'grafica' ? (
                        <div className="flex flex-col items-center w-full max-w-lg">
                          <canvas 
                            ref={canvasRef} 
                            width={600} 
                            height={200} 
                            className="bg-slate-50 border-2 border-slate-200 rounded-xl cursor-crosshair shadow-inner" 
                            onMouseDown={startDrawing} 
                            onMouseMove={draw} 
                            onMouseUp={stopDrawing}
                            onTouchStart={startDrawing}
                            onTouchMove={draw}
                            onTouchEnd={stopDrawing}
                          />
                          <div className="flex gap-4 mt-4 w-full">
                            <Button variant="outline" className="flex-1" onClick={clearSignature}>Cancella</Button>
                            {hasSignature && <div className="flex-1 flex items-center justify-center text-green-600 font-bold gap-2"><Check className="h-5 w-5" /> Firma Acquisita</div>}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-6 w-full max-w-sm px-4">
                          <div className="space-y-2">
                            <Label>Numero di Cellulare Committente</Label>
                            <div className="flex gap-2">
                              <Input placeholder="+39 34..." value={phoneNumber} onChange={e => setPhoneNumber(e.target.value)} disabled={otpSent || isVerified} />
                              {!otpSent && <Button onClick={handleSendOtpWhatsApp} disabled={!phoneNumber} className="gap-2">
                                <MessageSquare className="h-4 w-4" /> Invia OTP
                              </Button>}
                            </div>
                          </div>
                          {otpSent && !isVerified && (
                            <div className="space-y-2 animate-in fade-in">
                              <Label>Codice di Verifica Ricevuto</Label>
                              <div className="flex gap-2">
                                <Input placeholder="Codice 6 cifre" value={otpCode} onChange={e => setOtpCode(e.target.value)} />
                                <Button onClick={handleVerifyOtp} className="bg-primary px-6">Verifica</Button>
                              </div>
                              <p className="text-[10px] text-muted-foreground italic">Inserisci il codice inviato tramite WhatsApp per validare il verbale.</p>
                            </div>
                          )}
                          {isVerified && (
                            <div className="bg-green-50 text-green-700 p-4 rounded-xl border border-green-200 flex items-center justify-center gap-2 font-bold animate-in zoom-in-95">
                              <Check className="h-5 w-5" /> Sottoscrizione Verificata via OTP
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <DialogFooter className="p-6 border-t bg-white">
                <div className="flex items-center justify-between w-full">
                  <div className="flex gap-2">
                    {step > 1 && (
                      <Button variant="outline" onClick={() => setStep(step - 1)}>
                        <ChevronLeft className="h-4 w-4 mr-2" /> Indietro
                      </Button>
                    )}
                    <Button variant="ghost" onClick={() => setIsNewReportOpen(false)}>Annulla</Button>
                  </div>
                  <Button 
                    className="px-10 font-bold" 
                    onClick={step < 5 ? () => setStep(step + 1) : handleSaveReport}
                    disabled={
                      (step === 1 && !selectedClientId) ||
                      (step === 5 && (signatureMethod === 'grafica' ? !hasSignature : !isVerified))
                    }
                  >
                    {step < 5 ? (
                      <>Avanti <ChevronRight className="h-4 w-4 ml-2" /></>
                    ) : "Finalizza Verbale"}
                  </Button>
                </div>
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
                    <TableCell colSpan={5} className="h-48 text-center">
                      <div className="flex flex-col items-center gap-2 text-muted-foreground italic">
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
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="gap-2" 
                    onClick={handleShareWhatsApp}
                    disabled={isExporting}
                  >
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageSquare className="h-4 w-4" />}
                    WhatsApp
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="gap-2" 
                    onClick={handleDownloadPdf}
                    disabled={isExporting}
                  >
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
                    Scarica PDF
                  </Button>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-10 bg-slate-100/50">
              <div id="report-preview-content" className="bg-white shadow-xl p-12 min-h-[1000px] border max-w-[700px] mx-auto text-slate-800">
                <div className="flex justify-between items-start border-b-2 border-primary pb-6 mb-8">
                  <div className="space-y-1">
                    <h2 className="text-2xl font-black text-primary uppercase">Chemichal S.p.A.</h2>
                    <p className="text-[9px] leading-relaxed">
                      Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                      P.IVA 01787260767 - Numero Verde 800980404
                    </p>
                  </div>
                  <div className="text-right">
                    <h1 className="text-2xl font-black uppercase tracking-tighter">Verbale Tecnico</h1>
                    <p className="text-xs font-bold text-muted-foreground">ID: {viewingReport?.id}</p>
                    <p className="text-[10px]">Data: {viewingReport?.date}</p>
                  </div>
                </div>

                <div className="space-y-8">
                  <div className="p-4 bg-slate-50 border rounded-lg">
                    <h3 className="text-[10px] font-black uppercase tracking-widest text-primary mb-2 border-b">Riferimenti</h3>
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <p className="text-muted-foreground uppercase text-[8px] font-bold">Cliente</p>
                        <p className="font-bold">{viewingClient?.name}</p>
                        <p className="text-[9px] text-muted-foreground leading-tight">
                          {viewingClient?.address}<br />
                          {viewingClient?.city} ({viewingClient?.province})
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground uppercase text-[8px] font-bold">Protocollo</p>
                        <p className="font-mono font-bold text-primary">{viewingReport?.contractId}</p>
                      </div>
                    </div>
                  </div>

                  {viewingReport?.inspectionData?.checklist && (
                    <div className="space-y-4">
                      <h3 className="text-[10px] font-black uppercase tracking-widest text-primary border-b pb-1">Esito Ispezione</h3>
                      <div className="space-y-3">
                        {viewingReport.inspectionData.checklist.map((item, idx) => (
                          <div key={idx} className="text-[10px] space-y-1">
                            <div className="flex items-start justify-between gap-4">
                              <span className="font-medium text-slate-700 leading-tight">
                                {idx + 1}. {item.label}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                {item.status === 'conforme' ? (
                                  <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-green-200 text-[8px] px-1.5 h-4">CONFORME</Badge>
                                ) : item.status === 'non_conforme' ? (
                                  <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-red-200 text-[8px] px-1.5 h-4">NON CONFORME</Badge>
                                ) : (
                                  <Badge className="bg-slate-100 text-slate-600 hover:bg-slate-100 border-slate-200 text-[8px] px-1.5 h-4">N/A</Badge>
                                )}
                              </div>
                            </div>
                            {item.notes && <p className="italic text-slate-500 pl-4 border-l-2 border-slate-100">{item.notes}</p>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {viewingReport?.inspectionData && (
                    <div className="space-y-6">
                      {(viewingReport.inspectionData.tamponi?.length > 0) && (
                        <div className="space-y-2">
                          <h4 className="text-[10px] font-black uppercase tracking-widest text-purple-700 flex items-center gap-2">
                            <FlaskConical className="h-3 w-3" /> Campionamenti Tamponi Superfici
                          </h4>
                          <Table className="border rounded-md overflow-hidden">
                            <TableHeader className="bg-slate-50">
                              <TableRow className="h-8">
                                <TableHead className="text-[9px] h-8">Analisi</TableHead>
                                <TableHead className="text-[9px] h-8">Ora</TableHead>
                                <TableHead className="text-[9px] h-8">Punto Prelievo</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {viewingReport.inspectionData.tamponi.map((t, idx) => (
                                <TableRow key={idx} className="h-8">
                                  <TableCell className="text-[10px] font-bold py-1">{t.analysisName}</TableCell>
                                  <TableCell className="text-[10px] py-1">{t.time}</TableCell>
                                  <TableCell className="text-[10px] italic py-1">{t.pointDescription}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      )}

                      {(viewingReport.inspectionData.prelieviAcqua?.length > 0) && (
                        <div className="space-y-2">
                          <h4 className="text-[10px] font-black uppercase tracking-widest text-blue-700 flex items-center gap-2">
                            <Droplets className="h-3 w-3" /> Campionamenti Acqua
                          </h4>
                          <Table className="border rounded-md overflow-hidden">
                            <TableHeader className="bg-slate-50">
                              <TableRow className="h-8">
                                <TableHead className="text-[9px] h-8">Tipologia</TableHead>
                                <TableHead className="text-[9px] h-8">Ora</TableHead>
                                <TableHead className="text-[9px] h-8">Temp.</TableHead>
                                <TableHead className="text-[9px] h-8">Punto Prelievo</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {viewingReport.inspectionData.prelieviAcqua.map((a, idx) => (
                                <TableRow key={idx} className="h-8">
                                  <TableCell className="text-[10px] font-bold py-1">{a.analysisName}</TableCell>
                                  <TableCell className="text-[10px] py-1">{a.time}</TableCell>
                                  <TableCell className="text-[10px] font-bold text-blue-600 py-1">{a.temperature}°C</TableCell>
                                  <TableCell className="text-[10px] italic py-1">{a.pointDescription}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      )}

                      {(viewingReport.inspectionData.prelieviAlimenti?.length > 0) && (
                        <div className="space-y-2">
                          <h4 className="text-[10px] font-black uppercase tracking-widest text-orange-700 flex items-center gap-2">
                            <Pizza className="h-3 w-3" /> Campionamenti Alimenti
                          </h4>
                          <Table className="border rounded-md overflow-hidden">
                            <TableHeader className="bg-slate-50">
                              <TableRow className="h-8">
                                <TableHead className="text-[9px] h-8">Analisi</TableHead>
                                <TableHead className="text-[9px] h-8">Ora</TableHead>
                                <TableHead className="text-[9px] h-8">Punto Prelievo</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {viewingReport.inspectionData.prelieviAlimenti.map((al, idx) => (
                                <TableRow key={idx} className="h-8">
                                  <TableCell className="text-[10px] font-bold py-1">{al.analysisName}</TableCell>
                                  <TableCell className="text-[10px] py-1">{al.time}</TableCell>
                                  <TableCell className="text-[10px] italic py-1">{al.pointDescription}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      )}
                    </div>
                  )}

                  {viewingReport?.content && (
                    <div className="space-y-2">
                      <h3 className="text-[10px] font-black uppercase tracking-widest text-primary border-b">Note Integrative</h3>
                      <div className="whitespace-pre-wrap text-[11px] leading-relaxed font-body text-slate-700">
                        {viewingReport.content}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-24 grid grid-cols-2 gap-12 pt-12 border-t">
                  <div className="text-center">
                    <p className="text-[8px] uppercase font-bold text-muted-foreground mb-4">L'Ispettore Tecnico</p>
                    <div className="border-b border-dashed border-slate-300 h-16 flex items-center justify-center">
                       <span className="text-[10px] font-bold">Incaricato Chemichal</span>
                    </div>
                  </div>
                  <div className="text-center">
                    <p className="text-[8px] uppercase font-bold text-muted-foreground mb-4">Il Rappresentante Legale</p>
                    <div className="border-b border-dashed border-slate-300 h-16 flex items-center justify-center">
                       {viewingReport?.signature?.method === 'grafica' && viewingReport.signature.data ? (
                          <img src={viewingReport.signature.data} alt="Firma" className="max-h-12 object-contain" />
                       ) : viewingReport?.signature?.method === 'otp' ? (
                          <div className="text-[8px] text-center space-y-0.5">
                            <p className="font-black">FIRMATA DIGITALMENTE (OTP)</p>
                            <p>Data: {viewingReport.signature.otpDetails?.timestamp}</p>
                            <p>Tel: {viewingReport.signature.otpDetails?.phone}</p>
                          </div>
                       ) : null}
                    </div>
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
