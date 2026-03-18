
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Check, Trash2, Eye, Upload, Send, Building2, Briefcase, Filter, X, Loader2, FileDown, FileText, Info, Paperclip, GraduationCap, UserCog, ClipboardList, ChevronRight, CheckCircle2, Smartphone, Mail } from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { format, parseISO } from "date-fns";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Contract, Client, TraineeInfo } from "@/lib/types";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useUser } from "@/firebase";
import { downloadPdf } from "@/lib/pdf-export";
import { cn } from "@/lib/utils";
import { PlaceHolderImages } from "@/lib/placeholder-images";

export default function ContrattiPage() {
  const { jobs: allJobs, addJob, updateJob } = useJobs();
  const { clients: allClients } = useClients();
  const { users } = useUsers();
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

  // OTP Email States
  const [randomEmailOtpCode, setRandomEmailOtpCode] = useState("");
  const [enteredEmailOtpCode, setEnteredEmailOtpCode] = useState("");
  const [isEmailOtpSent, setIsEmailOtpSent] = useState(false);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const viewingContract = useMemo(() => allJobs.find(j => j.id === viewingContractId), [allJobs, viewingContractId]);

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
          message: `Risposta per il cliente ${client?.name || 'N/D'}`,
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
        <div className="flex items-center justify-between">
          <div><h1 className="text-3xl font-black tracking-tighter mb-2">Contratti Acquisiti</h1><p className="text-muted-foreground font-medium">Gestione ed archiviazione delle commesse.</p></div>
          <Button onClick={() => setIsNewJobOpen(true)} className="gap-2 rounded-xl"><Plus className="h-4 w-4" /> Nuovo Contratto</Button>
        </div>

        <Card className="shadow-sm border-none bg-white overflow-hidden">
          <CardContent className="p-0">
            <Table>
              <TableHeader><TableRow className="bg-slate-50/50"><TableHead className="font-bold">Protocollo</TableHead><TableHead className="font-bold">Cliente</TableHead><TableHead className="font-bold">Data Inizio</TableHead><TableHead className="text-right font-bold">Valore</TableHead><TableHead className="text-right font-bold">Azioni</TableHead></TableRow></TableHeader>
              <TableBody>
                {filteredJobs.map((contract) => (
                  <TableRow key={contract.id} className="hover:bg-slate-50/50 transition-colors">
                    <TableCell className="font-mono text-xs font-black text-primary uppercase">{contract.id}</TableCell>
                    <TableCell className="font-bold text-sm text-slate-700">{allClients.find(c => c.id === contract.clientId)?.name || 'N/D'}</TableCell>
                    <TableCell className="text-xs font-medium text-slate-500">{contract.startDate}</TableCell>
                    <TableCell className="text-right font-black text-primary">€{contract.value.toLocaleString('it-IT')}</TableCell>
                    <TableCell className="text-right"><div className="flex justify-end gap-1"><Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingContractId(contract.id)}><Eye className="h-4 w-4" /></Button></div></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Modal Visualizzazione Contratto Unificato */}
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

        {/* Wizard Nuovo Contratto con OTP Email */}
        <Dialog open={isNewJobOpen} onOpenChange={setIsNewJobOpen}>
          <DialogContent className="sm:max-w-[800px] h-[80vh] flex flex-col p-0">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <DialogTitle className="text-2xl font-black">Configurazione Nuova Commessa</DialogTitle>
              <DialogDescription>Step {step} di 3 - {step === 3 ? 'Finalizzazione e Firma' : 'Dati operativi'}</DialogDescription>
            </DialogHeader>
            <div className="flex-1 p-8 overflow-y-auto">
              {step === 1 && (
                <div className="space-y-6">
                  <Label className="text-lg font-black uppercase">Seleziona Cliente</Label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {allClients.map(c => (
                      <div key={c.id} className={cn("p-4 border-2 rounded-2xl cursor-pointer transition-all", selectedClientId === c.id ? "border-primary bg-primary/5" : "border-slate-100")} onClick={() => setSelectedClientId(c.id)}>
                        <p className="font-black text-sm uppercase">{c.name}</p>
                        <p className="text-[10px] text-muted-foreground uppercase">{c.city} • {c.vatNumber}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {step === 3 && (
                <div className="space-y-10">
                  <div className="max-w-md mx-auto p-8 border-2 border-dashed rounded-[2rem] bg-white shadow-xl space-y-8">
                    <div className="flex items-center justify-between">
                      <Label className="text-lg font-black flex items-center gap-2"><CheckCircle2 className="h-6 w-6 text-primary" /> Firma Digitale</Label>
                      <Badge variant="outline" className="font-black uppercase text-[10px]">OTP Email</Badge>
                    </div>
                    <div className="p-6 bg-slate-50 rounded-2xl text-center space-y-4">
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
                </div>
              )}
            </div>
            <DialogFooter className="p-6 border-t bg-slate-50/50 flex items-center justify-between">
              <Button variant="ghost" onClick={() => step > 1 ? setStep(step - 1) : setIsNewJobOpen(false)}>Indietro</Button>
              <Button onClick={() => step < 3 ? setStep(step + 1) : setIsNewJobOpen(false)} disabled={step === 1 && !selectedClientId}>Prosegui</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
