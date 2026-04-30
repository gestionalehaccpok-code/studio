
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { 
  Building2, 
  ChevronLeft, 
  Loader2, 
  Briefcase, 
  ClipboardCheck, 
  Clock, 
  Calendar, 
  FlaskConical, 
  Droplets, 
  Pizza, 
  MapPin, 
  FileText, 
  Upload, 
  Eye, 
  Trash2, 
  Check, 
  ArrowLeft,
  Settings2,
  Euro,
  FileBadge
} from "lucide-react";
import { useState, useMemo, useEffect, useRef, use } from "react";
import { useRouter } from "next/navigation";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useInspections } from "@/lib/contexts/InspectionsContext";
import { useUser, useStorage } from "@/firebase";
import { useToast } from "@/hooks/use-toast";
import { Client, ClientDocument, InspectionReport, Contract } from "@/lib/types";
import ClientForm from "@/components/clients/ClientForm";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { format, parseISO, startOfMonth, endOfMonth, addMonths, isWithinInterval, startOfDay, endOfDay } from "date-fns";
import { cn } from "@/lib/utils";
import { uploadFileToStorage, deleteFileFromStorage } from "@/lib/storage-utils";

const HACCP_CATEGORIES = ["Documenti", "Formazione", "Tamponi/Prelievi"];
const SAFETY_CATEGORIES = ["Documenti", "Formazione", "Altro"];

export default function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { clients, updateClient } = useClients();
  const { jobs } = useJobs();
  const { reports } = useInspections();
  const { services: catalogServices } = useServices();
  const { user: authUser } = useUser();
  const storage = useStorage();
  const { toast } = useToast();

  const [isMounted, setIsMounted] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [formData, setFormData] = useState<Partial<Client>>({});
  
  const haccpDocInputRef = useRef<HTMLInputElement>(null);
  const safetyDocInputRef = useRef<HTMLInputElement>(null);
  const [newHaccpCategory, setNewHaccpCategory] = useState(HACCP_CATEGORIES[0]);
  const [newSafetyCategory, setNewSafetyCategory] = useState(SAFETY_CATEGORIES[0]);

  // Schedule Filters
  const [upcomingFrom, setUpcomingFrom] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [upcomingTo, setUpcomingTo] = useState(format(endOfMonth(addMonths(new Date(), 3)), 'yyyy-MM-dd'));

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const selectedClient = useMemo(() => clients.find(c => c.id === id), [clients, id]);

  const clientContracts = useMemo(() => {
    return jobs.filter(j => j.clientId === id && j.status !== 'scheduled');
  }, [jobs, id]);

  const clientReports = useMemo(() => {
    return reports.filter(r => r.clientId === id);
  }, [reports, id]);

  useEffect(() => {
    if (selectedClient) setFormData({ ...selectedClient });
  }, [selectedClient]);

  const handleSaveClient = () => {
    if (!formData.name || !selectedClient) return;
    updateClient(selectedClient.id, JSON.parse(JSON.stringify(formData)));
    toast({ title: "Anagrafica Aggiornata" });
  };

  const handleUploadClientDoc = async (e: React.ChangeEvent<HTMLInputElement>, section: 'haccp' | 'sicurezza') => {
    const file = e.target.files?.[0];
    if (!file || !selectedClient) return;
    setIsUploading(true);
    try {
      const category = section === 'haccp' ? newHaccpCategory : newSafetyCategory;
      const path = `clients/${selectedClient.id}/${section}/${Date.now()}_${file.name}`;
      const url = await uploadFileToStorage(storage, file, path);
      const newDoc: ClientDocument = { id: `DOC-${Date.now()}`, name: file.name, size: (file.size / 1024).toFixed(1) + " KB", url, uploadedAt: format(new Date(), 'dd-MM-yyyy HH:mm'), category, section };
      const updatedDocs = [...(formData.documents || []), newDoc];
      handleInputChange('documents', updatedDocs);
      updateClient(selectedClient.id, { documents: updatedDocs });
      toast({ title: "Documento Caricato" });
    } catch (err) { toast({ title: "Errore Caricamento", variant: "destructive" }); }
    finally { setIsUploading(false); }
  };

  const handleInputChange = (field: keyof Client, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const getPaymentBadge = (status?: string) => {
    switch (status) {
      case 'saldato': return <Badge className="bg-green-600 text-[8px] h-4 uppercase font-black">Saldato</Badge>;
      case 'parziale': return <Badge className="bg-blue-500 text-[8px] h-4 uppercase font-black">Parziale</Badge>;
      case 'pagamento_rateale': return <Badge className="bg-purple-600 text-[8px] h-4 uppercase font-black">Rateale</Badge>;
      case 'da_incassare': return <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50 text-[8px] h-4 uppercase font-black">Da Incassare</Badge>;
      case 'insoluto': return <Badge variant="destructive" className="text-[8px] h-4 uppercase font-black">Insoluto</Badge>;
      default: return <Badge variant="secondary" className="text-[8px] h-4 uppercase font-black">N/D</Badge>;
    }
  };

  if (!isMounted) return null;
  if (!selectedClient) return <DashboardLayout><div className="flex flex-col items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /><p className="mt-4 font-black uppercase text-xs text-slate-400">Caricamento Cliente...</p></div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="h-12 w-12 rounded-2xl bg-white shadow-sm" onClick={() => router.push('/clients')}><ArrowLeft className="h-6 w-6" /></Button>
            <div>
              <div className="flex items-center gap-3"><h1 className="text-3xl font-black tracking-tighter uppercase">{selectedClient.name}</h1><Badge className="bg-primary/5 text-primary border-primary/20 font-black uppercase text-[10px]">{selectedClient.id}</Badge></div>
              <p className="text-muted-foreground font-medium text-sm flex items-center gap-2 mt-1"><MapPin className="h-3.5 w-3.5" /> {selectedClient.address}, {selectedClient.city} ({selectedClient.province})</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleSaveClient} className="gap-2 rounded-xl h-11 px-8 font-black shadow-lg shadow-primary/20"><Check className="h-4 w-4" /> Salva Modifiche</Button>
          </div>
        </div>

        <Tabs defaultValue="info" className="space-y-8">
          <Card className="bg-white border-none shadow-sm rounded-[2rem] overflow-hidden">
            <TabsList className="bg-transparent h-16 p-0 border-b w-full justify-start px-8 overflow-x-auto overflow-y-hidden">
              <TabsTrigger value="info" className="data-[state=active]:border-b-4 border-primary rounded-none h-16 px-8 font-black uppercase text-[11px] tracking-widest whitespace-nowrap">Anagrafica</TabsTrigger>
              <TabsTrigger value="scadenzario" className="data-[state=active]:border-b-4 border-primary rounded-none h-16 px-8 font-black uppercase text-[11px] tracking-widest whitespace-nowrap">Scadenzario</TabsTrigger>
              <TabsTrigger value="contratti" className="data-[state=active]:border-b-4 border-primary rounded-none h-16 px-8 font-black uppercase text-[11px] tracking-widest whitespace-nowrap">Contratti</TabsTrigger>
              <TabsTrigger value="verbali" className="data-[state=active]:border-b-4 border-primary rounded-none h-16 px-8 font-black uppercase text-[11px] tracking-widest whitespace-nowrap">Verbali</TabsTrigger>
              <TabsTrigger value="haccp" className="data-[state=active]:border-b-4 border-primary rounded-none h-16 px-8 font-black uppercase text-[11px] tracking-widest whitespace-nowrap">HACCP</TabsTrigger>
              <TabsTrigger value="sicurezza" className="data-[state=active]:border-b-4 border-primary rounded-none h-16 px-8 font-black uppercase text-[11px] tracking-widest whitespace-nowrap">Sicurezza</TabsTrigger>
            </TabsList>
          </Card>

          <div className="min-h-[60vh]">
            <TabsContent value="info" className="m-0 focus-visible:ring-0">
              <Card className="border-none shadow-sm bg-white rounded-[3rem] p-12">
                <ClientForm formData={formData} setFormData={setFormData} isEdit />
              </Card>
            </TabsContent>

            <TabsContent value="scadenzario" className="m-0 focus-visible:ring-0">
              <div className="space-y-10">
                <Card className="p-6 border-none bg-white shadow-sm rounded-3xl">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                    <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Periodo Dal</Label><Input type="date" value={upcomingFrom} onChange={e=>setUpcomingFrom(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                    <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Al</Label><Input type="date" value={upcomingTo} onChange={e=>setUpcomingTo(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner" /></div>
                  </div>
                </Card>

                {(() => {
                  const clientScheduledJobs = jobs.filter(j => j.clientId === selectedClient.id && j.status === 'scheduled');
                  const allMovements = clientScheduledJobs.flatMap(j => (j.items || []).map((it, idx) => ({ ...it, uniqueId: `${j.id}-${idx}` })));
                  const filteredMovements = allMovements.filter(m => {
                    if (!m.plannedDeadline) return false;
                    const d = parseISO(m.plannedDeadline);
                    return isWithinInterval(d, { start: startOfDay(parseISO(upcomingFrom)), end: endOfDay(parseISO(upcomingTo)) });
                  }).sort((a, b) => a.plannedDeadline!.localeCompare(b.plannedDeadline!));

                  const isSampling = (serviceId: string) => ['TAMPONI', 'ACQUA', 'ALIMENTI'].includes(serviceId);
                  const standardServices = filteredMovements.filter(m => !isSampling(m.serviceId));
                  const technicalSamplings = filteredMovements.filter(m => isSampling(m.serviceId));

                  const RenderItems = ({ items, title, icon: Icon, color }: { items: any[], title: string, icon: any, color: string }) => (
                    <div className="space-y-4">
                      <div className="flex items-center gap-3 px-2">
                        <div className={cn("p-2 rounded-lg", color)}><Icon className="h-5 w-5" /></div>
                        <h3 className="text-lg font-black uppercase tracking-tight">{title} ({items.length})</h3>
                      </div>
                      <div className="grid gap-3">
                        {items.map(m => (
                          <Card key={m.uniqueId} className="p-4 border-none shadow-sm bg-white hover:ring-2 ring-primary/5 transition-all">
                            <div className="flex items-center justify-between">
                              <div className="space-y-1">
                                <p className="font-black text-xs text-slate-800 uppercase leading-tight">{m.name}</p>
                                <div className="flex items-center gap-4">
                                  <p className="text-[10px] text-primary font-black flex items-center gap-1.5 uppercase"><Calendar className="h-3 w-3" /> Scadenza: {format(parseISO(m.plannedDeadline!), 'dd-MM-yyyy')}</p>
                                  {m.status === 'completed' && <Badge className="bg-green-600 text-[8px] h-4">ESEGUITO</Badge>}
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-black text-slate-700">€{m.price?.toLocaleString('it-IT')}</p>
                              </div>
                            </div>
                          </Card>
                        ))}
                        {items.length === 0 && <div className="p-8 text-center bg-slate-50 rounded-2xl text-xs font-bold text-slate-400 border border-dashed">Nessun elemento trovato.</div>}
                      </div>
                    </div>
                  );

                  return (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                      <RenderItems items={standardServices} title="Servizi Standard" icon={Briefcase} color="bg-primary/10 text-primary" />
                      <RenderItems items={technicalSamplings} title="Campionamenti Tecnici" icon={FlaskConical} color="bg-orange-50 text-orange-600" />
                    </div>
                  );
                })()}
              </div>
            </TabsContent>

            <TabsContent value="contratti" className="m-0 focus-visible:ring-0">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {clientContracts.map(contract => (
                  <Card key={contract.id} className="p-6 border-none shadow-sm bg-white hover:ring-2 ring-primary/5 transition-all rounded-[2rem] flex flex-col gap-6 group">
                    <div className="flex items-center justify-between">
                      <div className="p-3 bg-slate-50 text-primary rounded-2xl border"><FileBadge className="h-6 w-6" /></div>
                      <Badge variant="outline" className={cn("text-[8px] font-black uppercase", contract.status === 'active' ? "bg-green-50 text-green-700 border-green-200" : "bg-slate-50 text-slate-500")}>
                        {contract.status}
                      </Badge>
                    </div>
                    <div className="space-y-2">
                      <p className="font-black text-sm text-slate-800 uppercase tracking-tighter">{contract.id}</p>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[9px] font-black text-slate-400 uppercase">Valore Totale</p>
                          <p className="text-sm font-black text-slate-700">€{(contract.value * 1.22).toLocaleString('it-IT')}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[9px] font-black text-slate-400 uppercase">Incasso</p>
                          {getPaymentBadge(contract.paymentStatus)}
                        </div>
                      </div>
                    </div>
                    <Button variant="outline" className="w-full mt-2 rounded-xl font-black text-[10px] uppercase gap-2 h-10 shadow-sm" onClick={() => router.push('/contracts')}>
                      <Eye className="h-4 w-4" /> Gestione Contratti
                    </Button>
                  </Card>
                ))}
                {clientContracts.length === 0 && (
                  <div className="col-span-full py-20 text-center bg-slate-50/50 rounded-[2rem] border-2 border-dashed">
                    <Briefcase className="h-10 w-10 text-slate-200 mx-auto mb-3" />
                    <p className="text-xs font-bold text-slate-400 uppercase">Nessun contratto emesso per questo cliente.</p>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="verbali" className="m-0 focus-visible:ring-0">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {clientReports.map(report => (
                  <Card key={report.id} className="p-6 border-none shadow-sm bg-white hover:ring-2 ring-primary/5 transition-all rounded-[2rem] group flex flex-col gap-6">
                    <div className="flex items-center justify-between">
                      <div className="p-3 bg-slate-50 text-primary rounded-2xl border"><ClipboardCheck className="h-6 w-6" /></div>
                      <Badge variant="outline" className="text-[8px] font-black uppercase">{report.status}</Badge>
                    </div>
                    <div className="space-y-1">
                      <p className="font-black text-sm text-slate-800 uppercase tracking-tighter">{report.id}</p>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1.5"><Calendar className="h-3 w-3" /> Eseguito il {report.date}</p>
                    </div>
                    <Button variant="outline" className="w-full mt-4 rounded-xl font-black text-[10px] uppercase gap-2 h-10 shadow-sm" onClick={() => router.push('/inspections')}>
                      <Eye className="h-4 w-4" /> Apri in Verbali
                    </Button>
                  </Card>
                ))}
                {clientReports.length === 0 && (
                  <div className="col-span-full py-20 text-center bg-slate-50/50 rounded-[2rem] border-2 border-dashed">
                    <ClipboardCheck className="h-10 w-10 text-slate-200 mx-auto mb-3" />
                    <p className="text-xs font-bold text-slate-400 uppercase">Nessun verbale di ispezione registrato.</p>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="haccp" className="m-0 focus-visible:ring-0">
              <DocumentSection section="haccp" formData={formData} selectedClient={selectedClient} isUploading={isUploading} setIsUploading={setIsUploading} handleInputChange={handleInputChange} updateClient={updateClient} toast={toast} newHaccpCategory={newHaccpCategory} setNewHaccpCategory={setNewHaccpCategory} newSafetyCategory={newSafetyCategory} setNewSafetyCategory={setNewSafetyCategory} haccpDocInputRef={haccpDocInputRef} safetyDocInputRef={safetyDocInputRef} storage={storage} />
            </TabsContent>
            
            <TabsContent value="sicurezza" className="m-0 focus-visible:ring-0">
              <DocumentSection section="sicurezza" formData={formData} selectedClient={selectedClient} isUploading={isUploading} setIsUploading={setIsUploading} handleInputChange={handleInputChange} updateClient={updateClient} toast={toast} newHaccpCategory={newHaccpCategory} setNewHaccpCategory={setNewHaccpCategory} newSafetyCategory={newSafetyCategory} setNewSafetyCategory={setNewSafetyCategory} haccpDocInputRef={haccpDocInputRef} safetyDocInputRef={safetyDocInputRef} storage={storage} />
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}

// Estrazione componente DocumentSection per pulizia
function DocumentSection({ section, formData, selectedClient, isUploading, setIsUploading, handleInputChange, updateClient, toast, newHaccpCategory, setNewHaccpCategory, newSafetyCategory, setNewSafetyCategory, haccpDocInputRef, safetyDocInputRef, storage }: any) {
  const isHaccp = section === 'haccp';
  const categoriesList = isHaccp ? HACCP_CATEGORIES : SAFETY_CATEGORIES;
  const currentCategory = isHaccp ? newHaccpCategory : newSafetyCategory;
  const setCategory = isHaccp ? setNewHaccpCategory : setNewSafetyCategory;
  const inputRef = isHaccp ? haccpDocInputRef : safetyDocInputRef;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedClient) return;
    setIsUploading(true);
    try {
      const category = isHaccp ? newHaccpCategory : newSafetyCategory;
      const path = `clients/${selectedClient.id}/${section}/${Date.now()}_${file.name}`;
      const url = await uploadFileToStorage(storage, file, path);
      const newDoc: ClientDocument = { id: `DOC-${Date.now()}`, name: file.name, size: (file.size / 1024).toFixed(1) + " KB", url, uploadedAt: format(new Date(), 'dd-MM-yyyy HH:mm'), category, section };
      const updatedDocs = [...(formData.documents || []), newDoc];
      handleInputChange('documents', updatedDocs);
      updateClient(selectedClient.id, { documents: updatedDocs });
      toast({ title: "Documento Caricato" });
    } catch (err) { toast({ title: "Errore Caricamento", variant: "destructive" }); }
    finally { setIsUploading(false); }
  };

  return (
    <div className="space-y-8">
      <Card className="p-6 border-none bg-white shadow-sm rounded-3xl">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
          <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Tipo Documento</Label><Select value={currentCategory} onValueChange={setCategory}><SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold uppercase text-[10px]"><SelectValue /></SelectTrigger><SelectContent>{categoriesList.map(cat => <SelectItem key={cat} value={cat} className="font-bold uppercase text-[10px]">{cat}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">File PDF</Label><Button variant="outline" className="w-full h-11 border-dashed rounded-xl gap-2 font-black text-[11px] uppercase border-primary/30 text-primary" onClick={() => inputRef.current?.click()} disabled={isUploading}>{isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Carica Documento</Button><input type="file" className="hidden" ref={inputRef} accept=".pdf" onChange={handleUpload} /></div>
        </div>
      </Card>
      <div className="space-y-10">
        {categoriesList.map(category => {
          const docs = (formData.documents || []).filter((d: any) => d.section === section && d.category === category);
          if (docs.length === 0) return null;
          return (
            <div key={category} className="space-y-4">
              <h4 className="text-xs font-black uppercase text-slate-400 tracking-widest px-2">{category}</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {docs.map((doc: any) => (
                  <Card key={doc.id} className="p-4 border-none shadow-sm bg-white flex items-center justify-between group rounded-2xl">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-slate-50 rounded-lg text-primary"><FileText className="h-5 w-5" /></div>
                      <div><p className="text-xs font-bold text-slate-700 uppercase">{doc.name}</p><p className="text-[9px] font-black text-slate-400 uppercase">{doc.size} • {doc.uploadedAt}</p></div>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity"><Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => window.open(doc.url, '_blank')}><Eye className="h-4 w-4" /></Button><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => { const next = formData.documents?.filter((d:any) => d.id !== doc.id); handleInputChange('documents', next); updateClient(selectedClient!.id, { documents: next }); toast({ title: "Documento Rimosso" }); }}><Trash2 className="h-4 w-4" /></Button></div>
                  </Card>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
