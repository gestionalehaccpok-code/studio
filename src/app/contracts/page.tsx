
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Plus, Search, Check, Trash2, Euro, PenTool, Wallet, Eye, Upload, PlusCircle, FileCheck, MessageSquare, Send, Building2, History, Briefcase, Filter, X, Archive, Loader2, FileDown, FileText, Info, Paperclip, Calendar, Scan, AlertTriangle, Layers, Smartphone, CheckCircle2, UserPlus, ShieldCheck, ListTodo, Banknote, Calculator, ChevronRight, Sparkles, CreditCard, RefreshCw, Edit2, Copy, GraduationCap, UserCog, ClipboardList, Link2, ChevronLeft, ChevronDown, ChevronUp, Users, AlertCircle, Clock, TrendingDown, TrendingUp, Mail, MapPin, Phone, Coins, LayoutGrid, LayoutList, Trophy, ArchiveRestore } from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { addMonths, format, parseISO } from "date-fns";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Contract, PaymentStatus, Installment, ContractLineItem, TraineeInfo, Client, OperationalChecklistItem, Category, PaymentEntry } from "@/lib/types";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useUser } from "@/firebase";
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";
import { downloadPdf } from "@/lib/pdf-export";
import { cn } from "@/lib/utils";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import ClientForm from "@/components/clients/ClientForm";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function ContrattiPage() {
  const { jobs: allJobs, addJob, updateJob, deleteJob } = useJobs();
  const { clients: allClients, addClient } = useClients();
  const { services: catalogServices, categories: catalogCategories } = useServices();
  const { users } = useUsers();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const { toast } = useToast();

  const [protocolFilter, setProtocolFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [workFilter, setWorkFilter] = useState<string>("all");
  const [createdByFilter, setCreatedByFilter] = useState<string>("all");

  const [isNewJobOpen, setIsNewJobOpen] = useState(false);
  const [editingContractId, setEditingContractId] = useState<string | null>(null);
  const [step, setStep] = useState(1);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [chatMessage, setChatMessage] = useState("");
  const [isExporting, setIsExporting] = useState(false);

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
          title: `Risposta Ufficio - PRT ${viewingContract.id}`,
          message: `Nuovo messaggio per il cliente ${client?.name || 'N/D'}`,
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

  const filteredJobs = useMemo(() => {
    if (!currentUserProfile) return [];
    return allJobs.filter(job => {
      if (job.id.startsWith('SCD-')) return false;
      const role = currentUserProfile.role;
      const myId = currentUserProfile.id;
      const myTeamIds = [myId, ...(currentUserProfile.managedConsultantIds || [])];
      if (role === 'consulente' && job.createdBy !== myId) return false;
      if (role === 'capo area' && !myTeamIds.includes(job.createdBy || "")) return false;
      const client = allClients.find(c => c.id === job.clientId);
      const matchesProtocol = job.id.toLowerCase().includes(protocolFilter.toLowerCase());
      const matchesClient = client?.name.toLowerCase().includes(clientFilter.toLowerCase());
      return matchesProtocol && matchesClient;
    });
  }, [allJobs, currentUserProfile, allClients, protocolFilter, clientFilter]);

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

        {/* Modal Dettaglio Contratto Unificato */}
        <Dialog open={!!viewingContractId} onOpenChange={(open) => !open && setViewingContractId(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4"><div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><Briefcase className="h-8 w-8" /></div><div><DialogTitle className="text-2xl font-black">Protocollo {viewingContract?.id}</DialogTitle><DialogDescription className="font-bold text-xs uppercase">{allClients.find(c => c.id === viewingContract?.clientId)?.name}</DialogDescription></div></div>
                <Button variant="outline" size="sm" onClick={() => downloadPdf('export-contract-container', `Contratto_${viewingContract?.id}.pdf`)} disabled={isExporting}>{isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} PDF</Button>
              </div>
            </DialogHeader>
            {viewingContract && (
              <Tabs defaultValue="anteprima" className="flex-1 flex flex-col overflow-hidden">
                <div className="px-8 bg-white border-b"><TabsList className="bg-transparent h-14 p-0 gap-8"><TabsTrigger value="anteprima" className="rounded-none h-full px-0 font-black text-xs uppercase data-[state=active]:border-b-2 border-primary shadow-none">Documento</TabsTrigger><TabsTrigger value="chat" className="rounded-none h-full px-0 font-black text-xs uppercase data-[state=active]:border-b-2 border-primary shadow-none">Chat Collaborativa</TabsTrigger></TabsList></div>
                <div className="flex-1 overflow-hidden bg-slate-100/50">
                  <TabsContent value="anteprima" className="h-full m-0 p-8 overflow-y-auto">
                    <div className="max-w-4xl mx-auto py-10">
                      <div className="bg-white shadow-xl mx-auto p-16 min-h-[1100px] border max-w-[800px] text-slate-800 flex flex-col relative rounded-lg">
                        <div className="absolute top-0 left-0 w-full h-2 bg-primary" />
                        <div className="flex justify-between items-start border-b-2 pb-10 mb-12">
                          <div className="space-y-2"><h2 className="text-2xl font-black text-primary uppercase">Chemichal S.p.A.</h2><p className="text-[10px] leading-relaxed font-bold">Vico III Santa Sofia, snc - Teana (PZ)</p></div>
                          <div className="text-right space-y-1"><h1 className="text-4xl font-black uppercase text-slate-900">Contratto</h1><p className="text-sm font-black text-primary">RIF: {viewingContract.id}</p></div>
                        </div>
                        <div className="grid grid-cols-2 gap-12 mb-12"><div><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Committente</h3><p className="text-lg font-black">{allClients.find(c => c.id === viewingContract.clientId)?.name}</p></div></div>
                        <div className="mt-auto space-y-3 bg-slate-50 p-8 rounded-2xl border-2 border-dashed"><div className="flex justify-between items-center"><span className="text-lg font-black uppercase text-slate-900">Totale Contratto</span><span className="text-3xl font-black text-primary">€{viewingContract.value.toLocaleString('it-IT')}</span></div></div>
                      </div>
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
      </div>
    </DashboardLayout>
  );
}
