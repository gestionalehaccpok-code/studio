
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Search, 
  Check, 
  Trash2, 
  Eye, 
  Upload, 
  Send, 
  Building2, 
  Briefcase, 
  Filter, 
  X, 
  Loader2, 
  FileDown, 
  FileText, 
  Info, 
  Paperclip, 
  GraduationCap, 
  UserCog, 
  ClipboardList, 
  ChevronRight, 
  CheckCircle2, 
  Smartphone, 
  Mail,
  User as UserIcon,
  Layers,
  Scan,
  Copy,
  PlusCircle,
  ChevronLeft
} from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { format, parseISO, addMonths } from "date-fns";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Contract, Client, TraineeInfo, ContractLineItem, Service } from "@/lib/types";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useUser } from "@/firebase";
import { downloadPdf } from "@/lib/pdf-export";
import { cn } from "@/lib/utils";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { Separator } from "@/components/ui/separator";

export default function ContrattiPage() {
  const { jobs: allJobs, addJob, updateJob } = useJobs();
  const { clients: allClients } = useClients();
  const { users } = useUsers();
  const { services: catalogServices, categories: catalogCategories } = useServices();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const { toast } = useToast();

  const [protocolFilter, setProtocolFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  
  const [isNewJobOpen, setIsNewJobOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [chatMessage, setChatMessage] = useState("");
  const [isExporting, setIsExporting] = useState(false);

  // Wizard State
  const [newContractItems, setNewContractItems] = useState<ContractLineItem[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [clientSearch, setClientSearch] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeItemForExtraction, setActiveItemForExtraction] = useState<number | null>(null);

  // OTP Email States
  const [randomEmailOtpCode, setRandomEmailOtpCode] = useState("");
  const [enteredEmailOtpCode, setEnteredEmailOtpCode] = useState("");
  const [isEmailOtpSent, setIsEmailOtpSent] = useState(false);
  const [signatureMethod, setSignatureMethod] = useState<"grafica" | "email_otp">("grafica");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hasSignature, setHasSignature] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const viewingContract = useMemo(() => allJobs.find(j => j.id === viewingContractId), [allJobs, viewingContractId]);

  const resetWizard = () => {
    setStep(1);
    setSelectedClientId(null);
    setNewContractItems([]);
    setRandomEmailOtpCode("");
    setEnteredEmailOtpCode("");
    setIsEmailOtpSent(false);
    setSignatureMethod("grafica");
    setHasSignature(false);
    setClientSearch("");
  };

  const handleSendMessage = () => {
    if (!viewingContractId || !chatMessage.trim() || !currentUserProfile || !viewingContract) return;
    
    const newMessage = {
      id: Date.now().toString(),
      text: chatMessage,
      date: format(new Date(), 'dd/MM HH:mm'),
      authorId: currentUserProfile.id
    };

    const messages = [...(viewingContract.internalMessages || []), newMessage];
    updateJob(viewingContract.id, { internalMessages: messages });

    const client = allClients.find(c => c.id === viewingContract.clientId);
    const isAdmin = ['superadmin', 'ufficio'].includes(currentUserProfile.role);

    if (isAdmin) {
      if (viewingContract.createdBy && viewingContract.createdBy !== currentUserProfile.id) {
        addNotification({
          userId: viewingContract.createdBy,
          title: `Messaggio Ufficio - PRT ${viewingContract.id}`,
          message: 100 + `Risposta per il cliente ${client?.name || 'N/D'}`,
          type: 'system',
          link: `/contracts`
        });
      }
    } else {
      users.filter(u => ['superadmin', 'ufficio'].includes(u.role)).forEach(admin => {
        addNotification({
          userId: admin.id,
          title: `Messaggio da ${currentUserProfile.name}`,
          message: `Relativo a ${client?.name || 'N/D'} (Protocollo ${viewingContract.id})`,
          type: 'system',
          link: `/contracts`
        });
      });
    }

    setChatMessage("");
    toast({ title: "Messaggio inviato" });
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
    
    const subject = "Codice di Validazione Firma Contratto - Chemichal S.p.A.";
    const body = `Gentile cliente,\n\nil tuo codice di validazione per la firma digitale del contratto è: ${code}.\n\nInserisci questo codice nel portale per completare la procedura.\n\nCordiali saluti,\nChemichal S.p.A.`;
    
    const mailtoUrl = `mailto:${client.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoUrl;
    
    toast({ title: "Email Generata", description: "L'app mail è stata aperta per l'invio del codice." });
  };

  const handleAddService = (service: Service) => {
    const newItem: ContractLineItem = {
      serviceId: service.id,
      name: service.name,
      price: service.price,
      qty: 1,
      taxRate: service.taxRate,
      trainees: service.type === 'formazione' ? [] : undefined,
      status: 'pending'
    };
    setNewContractItems([...newContractItems, newItem]);
    toast({ title: "Servizio aggiunto", description: service.name });
  };

  const handleRemoveItem = (index: number) => {
    setNewContractItems(newContractItems.filter((_, i) => i !== index));
  };

  const handleUpdateItem = (index: number, updates: Partial<ContractLineItem>) => {
    const next = [...newContractItems];
    next[index] = { ...next[index], ...updates };
    setNewContractItems(next);
  };

  const handleExtractTrainees = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || activeItemForExtraction === null) return;
    setIsExtracting(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      try {
        const { trainees } = await extractTraineeData({ imageDataUri: base64 });
        const current = [...newContractItems];
        current[activeItemForExtraction].trainees = [
          ...(current[activeItemForExtraction].trainees || []),
          ...trainees.map(t => ({ ...t, id: Math.random().toString(36).substr(2, 9) }))
        ];
        setNewContractItems(current);
        toast({ title: "Scansione Completata", description: `Estratti ${trainees.length} partecipanti.` });
      } catch (err) {
        toast({ title: "Errore Scansione", description: "Riprova con un'immagine più nitida.", variant: "destructive" });
      } finally {
        setIsExtracting(false);
        setActiveItemForExtraction(null);
      }
    };
    reader.readAsDataURL(file);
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

  const stopDrawing = () => setIsDrawing(false);

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      setHasSignature(false);
    }
  };

  const handleSaveJob = () => {
    if (!selectedClientId || newContractItems.length === 0 || !currentUserProfile) return;

    let finalSignature: any = undefined;
    if (signatureMethod === 'grafica' && hasSignature) {
      finalSignature = { method: 'grafica', data: canvasRef.current?.toDataURL() };
    } else if (signatureMethod === 'email_otp' && enteredEmailOtpCode === randomEmailOtpCode) {
      finalSignature = { 
        method: 'email_otp', 
        otpDetails: { 
          code: randomEmailOtpCode, 
          email: allClients.find(c => c.id === selectedClientId)?.email || "N/D",
          timestamp: new Date().toISOString()
        } 
      };
    }

    const totalValue = newContractItems.reduce((acc, item) => acc + (item.price * item.qty), 0);

    const newJob: Contract = {
      id: `PRT-${Date.now()}`,
      clientId: selectedClientId,
      title: `Contratto ${allClients.find(c => c.id === selectedClientId)?.name}`,
      status: 'active',
      type: 'Nuova Commessa',
      startDate: format(new Date(), 'dd/MM/yyyy'),
      endDate: format(addMonths(new Date(), 12), 'dd/MM/yyyy'),
      value: totalValue,
      items: newContractItems,
      clauses: [],
      createdBy: currentUserProfile.id,
      signature: finalSignature,
      paymentStatus: 'non_saldato'
    };

    addJob(newJob);
    setIsNewJobOpen(false);
    resetWizard();
    toast({ title: "Contratto salvato", description: `Pratica ${newJob.id} archiviata.` });
  };

  const filteredJobs = useMemo(() => {
    if (!currentUserProfile) return [];
    return allJobs.filter(job => {
      if (job.id.startsWith('SCD-')) return false;
      const client = allClients.find(c => c.id === job.clientId);
      const matchesProtocol = job.id.toLowerCase().includes(protocolFilter.toLowerCase());
      const matchesClient = client?.name.toLowerCase().includes(clientFilter.toLowerCase());
      return matchesProtocol && matchesClient;
    });
  }, [allJobs, currentUserProfile, allClients, protocolFilter, clientFilter]);

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h1 className="text-3xl font-black tracking-tighter mb-2">Contratti Acquisiti</h1><p className="text-muted-foreground font-medium">Gestione ed archiviazione delle commesse contrattuali.</p></div>
          <Button onClick={() => { resetWizard(); setIsNewJobOpen(true); }} className="gap-2 rounded-xl shadow-lg h-11 px-6"><Plus className="h-4 w-4" /> Nuovo Contratto</Button>
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Protocollo</Label><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Cerca Protocollo..." className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl" value={protocolFilter} onChange={e=>setProtocolFilter(e.target.value)} /></div></div>
            <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Ragione Sociale</Label><div className="relative"><Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Filtra per Cliente..." className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl" value={clientFilter} onChange={e=>setClientFilter(e.target.value)} /></div></div>
          </div>
        </Card>

        <Card className="shadow-sm border-none bg-white overflow-hidden">
          <CardContent className="p-0">
            <Table>
              <TableHeader><TableRow className="bg-slate-50/50 h-12"><TableHead className="font-bold uppercase text-[10px] pl-6">Protocollo</TableHead><TableHead className="font-bold uppercase text-[10px]">Cliente</TableHead><TableHead className="font-bold uppercase text-[10px]">Data Inizio</TableHead><TableHead className="text-right font-bold uppercase text-[10px]">Valore</TableHead><TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead></TableRow></TableHeader>
              <TableBody>
                {filteredJobs.map((contract) => (
                  <TableRow key={contract.id} className="hover:bg-slate-50/50 transition-colors group">
                    <TableCell className="font-mono text-xs font-black text-primary uppercase pl-6">{contract.id}</TableCell>
                    <TableCell className="font-bold text-sm text-slate-700">{allClients.find(c => c.id === contract.clientId)?.name || 'N/D'}</TableCell>
                    <TableCell className="text-xs font-medium text-slate-500">{contract.startDate}</TableCell>
                    <TableCell className="text-right font-black text-primary">€{contract.value.toLocaleString('it-IT')}</TableCell>
                    <TableCell className="text-right pr-6"><div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity"><Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(contract.id)}><Eye className="h-4 w-4" /></Button></div></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Modal Visualizzazione Contratto */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4"><div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">Protocollo {viewingContract?.id}</DialogTitle><DialogDescription className="font-bold text-xs uppercase">{allClients.find(c => c.id === viewingContract?.clientId)?.name}</DialogDescription></div></div>
                <Button variant="outline" size="sm" onClick={() => downloadPdf('preview-contract-export', `Contratto_${viewingContract?.id}.pdf`)} disabled={isExporting}>{isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} PDF</Button>
              </div>
            </DialogHeader>
            {viewingContract && (
              <Tabs defaultValue="anteprima" className="flex-1 flex flex-col overflow-hidden">
                <div className="px-8 bg-white border-b"><TabsList className="bg-transparent h-14 p-0 gap-8"><TabsTrigger value="anteprima" className="rounded-none h-full px-0 font-black text-xs uppercase data-[state=active]:border-b-2 border-primary shadow-none">Documento</TabsTrigger><TabsTrigger value="formazione" className="rounded-none h-full px-0 font-black text-xs uppercase data-[state=active]:border-b-2 border-primary shadow-none">Corsisti</TabsTrigger><TabsTrigger value="chat" className="rounded-none h-full px-0 font-black text-xs uppercase data-[state=active]:border-b-2 border-primary shadow-none">Chat Collaborativa</TabsTrigger></TabsList></div>
                <div className="flex-1 overflow-hidden bg-slate-100/50">
                  <TabsContent value="anteprima" className="h-full m-0 p-8 overflow-y-auto">
                    <div id="preview-contract-export" className="max-w-4xl mx-auto py-10">
                      <div className="bg-white shadow-xl mx-auto p-16 min-h-[1100px] border max-w-[800px] text-slate-800 flex flex-col relative rounded-lg">
                        <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
                        <div className="flex justify-between items-start border-b-2 pb-10 mb-12">
                          <div className="space-y-2">{logo && <img src={logo.imageUrl} alt="Logo" width="140" className="mb-4" />}<h2 className="text-2xl font-black text-primary uppercase">Chemichal S.p.A.</h2></div>
                          <div className="text-right space-y-1"><h1 className="text-4xl font-black uppercase text-slate-900">Contratto</h1><p className="text-sm font-black text-primary">RIF: {viewingContract.id}</p></div>
                        </div>
                        <div className="grid grid-cols-2 gap-12 mb-12"><div><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Committente</h3><p className="text-lg font-black">{allClients.find(c => c.id === viewingContract.clientId)?.name}</p></div></div>
                        <div className="border rounded-xl overflow-hidden mb-8">
                          <Table><TableHeader className="bg-slate-50"><TableRow><TableHead className="text-[10px] font-black uppercase">Servizio</TableHead><TableHead className="text-[10px] font-black text-right uppercase">Prezzo</TableHead></TableRow></TableHeader>
                            <TableBody>{viewingContract.items?.map((item, idx) => (<TableRow key={idx}><TableCell className="text-xs font-black py-5">{item.name}</TableCell><TableCell className="text-xs text-right font-black">€{(item.price * item.qty).toLocaleString('it-IT')}</TableCell></TableRow>))}</TableBody>
                          </Table>
                        </div>
                        <div className="mt-auto space-y-3 bg-slate-50 p-8 rounded-2xl border-2 border-dashed"><div className="flex justify-between items-center"><span className="text-lg font-black uppercase text-slate-900">Totale Contratto</span><span className="text-3xl font-black text-primary">€{viewingContract.value.toLocaleString('it-IT')}</span></div></div>
                      </div>
                    </div>
                  </TabsContent>
                  <TabsContent value="formazione" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-5xl mx-auto space-y-8">
                      {viewingContract.items?.filter(it => (it.trainees?.length || 0) > 0).map((item, sIdx) => (
                        <div key={sIdx} className="space-y-4">
                          <h4 className="font-black text-primary uppercase text-sm border-b pb-2">{item.name}</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {item.trainees?.map((t, tIdx) => (
                              <Card key={tIdx} className="p-4 bg-white"><p className="font-black text-sm uppercase">{t.name}</p><p className="text-[10px] text-muted-foreground mt-1">{t.birthDate} - {t.birthPlace}</p></Card>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </TabsContent>
                  <TabsContent value="chat" className="h-full m-0 p-8 flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto mb-6 pr-4 space-y-6 max-w-4xl mx-auto w-full">
                      {(viewingContract.internalMessages || []).map((msg, i) => (
                        <div key={i} className={cn("flex flex-col max-w-[85%]", msg.authorId === currentUserProfile?.id ? "ml-auto items-end" : "mr-auto items-start")}>
                          <div className={cn("px-5 py-4 rounded-3xl shadow-sm text-sm font-medium", msg.authorId === currentUserProfile?.id ? "bg-primary text-white rounded-tr-none" : "bg-white text-slate-700 rounded-tl-none")}>{msg.text}</div>
                          <div className="flex items-center gap-2 mt-1 px-2"><span className="text-[9px] font-black uppercase text-slate-400">{users.find(u => u.id === msg.authorId)?.name}</span><span className="text-[9px] text-slate-300 font-bold">• {msg.date}</span></div>
                        </div>
                      ))}
                    </div>
                    <div className="max-w-4xl mx-auto w-full flex gap-3 items-center bg-white p-2 rounded-3xl border-2 border-slate-50 shadow-lg">
                      <Input placeholder="Digita un messaggio..." className="border-none shadow-none h-12 px-4" value={chatMessage} onChange={e => setChatMessage(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSendMessage()} />
                      <Button size="icon" className="rounded-2xl h-12 w-12" onClick={handleSendMessage} disabled={!chatMessage.trim()}><Send className="h-5 w-5" /></Button>
                    </div>
                  </TabsContent>
                </div>
              </Tabs>
            )}
            <DialogFooter className="p-8 border-t bg-slate-50/50"><Button variant="outline" className="font-black text-xs uppercase rounded-2xl h-12 px-12" onClick={() => setViewingContractId(null)}>Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Wizard Nuovo Contratto */}
        <Dialog open={isNewJobOpen} onOpenChange={(open) => { setIsNewJobOpen(open); if(!open) resetWizard(); }}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-4 bg-primary text-white rounded-2xl shadow-lg"><PlusCircle className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-3xl font-black tracking-tighter">Nuova Commessa</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">Step {step} di 3 - {step === 1 ? 'Selezione Cliente' : step === 2 ? 'Servizi e Corsisti' : 'Firma Digitale'}</DialogDescription>
                  </div>
                </div>
                <div className="flex gap-1.5">{[1,2,3].map(s => (<div key={s} className={cn("h-2 w-10 rounded-full transition-all duration-500", s <= step ? "bg-primary" : "bg-slate-200")} />))}</div>
              </div>
            </DialogHeader>

            <div className="flex-1 p-10 overflow-y-auto bg-slate-50/30">
              {step === 1 && (
                <div className="space-y-8">
                  <div className="relative"><Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" /><Input placeholder="Cerca cliente per nome o P.IVA..." className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" value={clientSearch} onChange={e => setClientSearch(e.target.value)} /></div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {allClients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => (
                      <div key={c.id} className={cn("p-6 rounded-3xl border-2 transition-all flex items-center justify-between bg-white group cursor-pointer", selectedClientId === c.id ? "border-primary shadow-xl scale-[1.02]" : "border-transparent shadow-sm hover:border-slate-200")} onClick={() => setSelectedClientId(c.id)}>
                        <div className="flex items-center gap-4"><div className={cn("p-3 rounded-2xl", selectedClientId === c.id ? "bg-primary text-white" : "bg-slate-100 text-slate-400")}><Building2 className="h-6 w-6" /></div><div><p className="font-black text-slate-800 leading-tight">{c.name}</p><p className="text-[10px] uppercase font-bold text-muted-foreground">{c.city} • {c.vatNumber}</p></div></div>
                        {selectedClientId === c.id && <div className="bg-primary text-white p-1 rounded-full"><Check className="h-4 w-4" /></div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <Card className="lg:col-span-1 border-none shadow-xl rounded-[2rem] overflow-hidden">
                    <CardHeader className="bg-white border-b"><CardTitle className="text-lg font-black uppercase">Catalogo Servizi</CardTitle></CardHeader>
                    <ScrollArea className="h-[500px]"><CardContent className="p-4 space-y-4">
                      {catalogCategories.map(cat => (
                        <div key={cat.id} className="space-y-2">
                          <p className="text-[10px] font-black uppercase text-primary tracking-widest">{cat.name}</p>
                          <div className="grid gap-2">
                            {catalogServices.filter(s => s.category === cat.name).map(s => (
                              <div key={s.id} className="p-3 bg-slate-50 rounded-xl border border-transparent hover:border-primary/20 hover:bg-white transition-all cursor-pointer group" onClick={() => handleAddService(s)}>
                                <div className="flex justify-between items-start"><p className="text-xs font-bold leading-tight flex-1">{s.name}</p><Plus className="h-3 w-3 text-primary opacity-0 group-hover:opacity-100" /></div>
                                <p className="text-[10px] font-black text-primary mt-1">€{s.price.toLocaleString('it-IT')}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </CardContent></ScrollArea>
                  </Card>

                  <div className="lg:col-span-2 space-y-6">
                    <h3 className="text-xl font-black tracking-tight text-slate-800">Servizi in Proposta</h3>
                    <div className="space-y-4">
                      {newContractItems.map((item, idx) => (
                        <Card key={idx} className="overflow-hidden border-none shadow-lg bg-white rounded-3xl">
                          <CardContent className="p-6">
                            <div className="flex items-center justify-between mb-4">
                              <div className="flex items-center gap-3"><div className="p-2 bg-primary/10 text-primary rounded-lg">{item.trainees ? <GraduationCap className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}</div><p className="font-black text-sm">{item.name}</p></div>
                              <Button variant="ghost" size="icon" className="text-destructive h-8 w-8" onClick={() => handleRemoveItem(idx)}><Trash2 className="h-4 w-4" /></Button>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-slate-50">
                              <div className="space-y-1.5"><Label className="text-[9px] uppercase font-black text-slate-400">Prezzo</Label><Input type="number" value={item.price} onChange={e => handleUpdateItem(idx, { price: parseFloat(e.target.value) })} className="h-9 font-bold bg-slate-50 border-none" /></div>
                              <div className="space-y-1.5"><Label className="text-[9px] uppercase font-black text-slate-400">Qtà</Label><Input type="number" value={item.qty} onChange={e => handleUpdateItem(idx, { qty: parseInt(e.target.value) })} className="h-9 font-bold bg-slate-50 border-none" /></div>
                              <div className="col-span-2 flex items-end justify-end"><p className="text-lg font-black text-primary">€{(item.price * item.qty).toLocaleString('it-IT')}</p></div>
                            </div>
                            {item.trainees && (
                              <div className="mt-6 pt-6 border-t border-dashed">
                                <div className="flex items-center justify-between mb-4">
                                  <Label className="text-[10px] font-black uppercase text-primary">Elenco Corsisti ({item.trainees.length})</Label>
                                  <div className="flex gap-2">
                                    <Button variant="outline" size="sm" className="h-7 text-[9px] font-black uppercase rounded-lg border-primary/20 text-primary" onClick={() => { setActiveItemForExtraction(idx); fileInputRef.current?.click(); }} disabled={isExtracting}><Scan className="h-3 w-3 mr-1" /> AI Scan</Button>
                                    <Button variant="outline" size="sm" className="h-7 text-[9px] font-black uppercase rounded-lg border-primary/20 text-primary" onClick={() => { const next = [...newContractItems]; next[idx].trainees = [...(next[idx].trainees || []), { name: "", birthPlace: "", birthDate: "", email: "", phone: "" }]; setNewContractItems(next); }}><Plus className="h-3 w-3 mr-1" /> Add</Button>
                                  </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                  {item.trainees.map((t, tIdx) => (
                                    <div key={tIdx} className="p-3 bg-slate-50 rounded-xl border relative group/t">
                                      <Input placeholder="Nome e Cognome..." value={t.name} onChange={e => { const next = [...newContractItems]; const trs = [...(next[idx].trainees || [])]; trs[tIdx].name = e.target.value; next[idx].trainees = trs; setNewContractItems(next); }} className="h-7 text-xs font-bold border-none bg-transparent shadow-none" />
                                      <Button variant="ghost" size="icon" className="absolute -top-2 -right-2 h-6 w-6 bg-red-100 text-red-600 rounded-full opacity-0 group-hover/t:opacity-100 transition-opacity" onClick={() => { const next = [...newContractItems]; next[idx].trainees = next[idx].trainees?.filter((_, i) => i !== tIdx); setNewContractItems(next); }}><X className="h-3 w-3" /></Button>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                      {newContractItems.length === 0 && <div className="h-48 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center text-muted-foreground italic"><Briefcase className="h-8 w-8 mb-2 opacity-10" /><p>Seleziona i servizi dal catalogo a sinistra</p></div>}
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="max-w-2xl mx-auto space-y-10">
                  <div className="text-center space-y-4">
                    <div className="inline-flex p-4 bg-green-100 text-green-600 rounded-3xl"><CheckCircle2 className="h-12 w-12" /></div>
                    <h3 className="text-3xl font-black tracking-tighter text-slate-800">Finalizzazione Proposta</h3>
                    <p className="text-slate-500 font-medium">Verifica il riepilogo economico ed acquisisci la firma digitale.</p>
                  </div>

                  <div className="bg-white p-10 rounded-[3rem] shadow-2xl border-none space-y-8">
                    <div className="flex items-center justify-between"><Label className="text-lg font-black tracking-tight flex items-center gap-3"><UserCog className="h-6 w-6 text-primary" /> Metodo di Firma</Label>
                      <Tabs value={signatureMethod} onValueChange={(v: any) => setSignatureMethod(v)} className="w-auto">
                        <TabsList className="bg-slate-100 p-1 rounded-xl h-10">
                          <TabsTrigger value="grafica" className="text-[10px] font-black uppercase px-4 rounded-lg">Grafica</TabsTrigger>
                          <TabsTrigger value="email_otp" className="text-[10px] font-black uppercase px-4 rounded-lg">Email OTP</TabsTrigger>
                        </TabsList>
                      </Tabs>
                    </div>

                    {signatureMethod === 'grafica' && (
                      <div className="space-y-6 flex flex-col items-center">
                        <div className="relative bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem] w-full overflow-hidden h-[250px]">
                          <canvas ref={canvasRef} width={600} height={250} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} onMouseLeave={stopDrawing} onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={stopDrawing} className="w-full cursor-crosshair touch-none" />
                          {!hasSignature && <div className="absolute inset-0 flex flex-col items-center justify-center opacity-20 pointer-events-none gap-2"><PlusCircle className="h-12 w-12" /><p className="text-xs font-black uppercase tracking-widest">Firma qui</p></div>}
                        </div>
                        <Button variant="ghost" size="sm" className="text-destructive font-black uppercase text-[10px]" onClick={clearSignature}><Trash2 className="h-3 w-3 mr-2" /> Cancella Firma</Button>
                      </div>
                    )}

                    {signatureMethod === 'email_otp' && (
                      <div className="space-y-8 animate-in fade-in">
                        <div className="p-6 bg-slate-50 border rounded-3xl text-center space-y-4">
                          <div className="bg-white p-3 rounded-2xl shadow-sm w-fit mx-auto text-primary"><Mail className="h-8 w-8" /></div>
                          <p className="text-xs font-bold text-slate-600">Invio codice di validazione all'indirizzo del cliente.</p>
                        </div>
                        {!isEmailOtpSent ? (
                          <Button className="w-full h-14 bg-primary hover:bg-primary/90 text-white font-black rounded-2xl shadow-lg text-lg" onClick={handleSendOtpViaEmail} disabled={!selectedClientId}><Send className="h-5 w-5 mr-3" /> Genera e Invia via Email</Button>
                        ) : (
                          <div className="space-y-4 animate-in zoom-in-95">
                            <Input placeholder="Codice ricevuto..." className="h-16 text-center text-3xl font-black tracking-widest border-none bg-slate-50 shadow-inner rounded-2xl" value={enteredEmailOtpCode} onChange={e=>setEnteredEmailOtpCode(e.target.value)} maxLength={6} />
                            {enteredEmailOtpCode === randomEmailOtpCode && <div className="flex items-center justify-center gap-2 text-green-600 font-bold"><CheckCircle2 className="h-5 w-5" /> Codice Validato</div>}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => step > 1 ? setStep(step - 1) : setIsNewJobOpen(false)}>{step === 1 ? "Annulla" : "Indietro"}</Button>
              <div className="flex gap-3">
                {step < 3 ? (
                  <Button className="font-black px-10 rounded-2xl h-12 shadow-lg gap-2" onClick={() => { if(step === 1 && !selectedClientId) return; if(step === 2 && newContractItems.length === 0) return; setStep(step + 1); }}>Prosegui <ChevronRight className="h-4 w-4" /></Button>
                ) : (
                  <Button onClick={handleSaveJob} disabled={(signatureMethod === 'grafica' && !hasSignature) || (signatureMethod === 'email_otp' && enteredEmailOtpCode !== randomEmailOtpCode)} className="bg-primary hover:bg-primary/90 text-white font-black px-12 rounded-2xl shadow-xl h-14 text-lg">Finalizza e Archivia <Send className="h-5 w-5 ml-2" /></Button>
                )}
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <input type="file" className="hidden" ref={fileInputRef} accept="image/*" onChange={handleExtractTrainees} />
      </div>
    </DashboardLayout>
  );
}
