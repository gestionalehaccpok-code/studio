"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Search, 
  Eye, 
  Trash2, 
  FileText, 
  Calendar, 
  Building2, 
  UserPlus, 
  Euro, 
  CheckCircle2, 
  ArrowRight,
  ChevronRight,
  Layers,
  X,
  Printer,
  FileDown,
  Clock,
  Briefcase,
  Target,
  Percent,
  History,
  Info,
  Check,
  PlusCircle
} from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { useQuotes } from "@/lib/contexts/QuotesContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser } from "@/firebase";
import { useToast } from "@/hooks/use-toast";
import { format, addDays, parseISO } from "date-fns";
import { Quote, ContractLineItem, Service, Client } from "@/lib/types";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle, 
  AlertDialogTrigger 
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { downloadPdf } from "@/lib/pdf-export";

export default function QuotesPage() {
  const { quotes, addQuote, updateQuote, deleteQuote } = useQuotes();
  const { clients } = useClients();
  const { services: catalogServices, categories } = useServices();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const { toast } = useToast();

  const [isMounted, setIsMounted] = useState(false);
  const [isNewQuoteOpen, setIsNewQuoteOpen] = useState(false);
  const [viewingQuote, setViewingQuote] = useState<Quote | null>(null);
  
  // Wizard State
  const [wizardStep, setStep] = useState(1);
  const [clientType, setClientCreationMode] = useState<"existing" | "manual">("existing");
  const [clientSearch, setClientSearch] = useState("");
  const [selectedWizardCategory, setSelectedWizardCategory] = useState<string>("all");
  const [serviceSearch, setServiceSearch] = useState("");

  const [formData, setFormData] = useState<Partial<Quote>>({
    clientName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    vatNumber: "",
    items: [],
    adjustmentType: 'none',
    adjustmentPercentage: 0,
    notes: ""
  });

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const accessibleQuotes = useMemo(() => {
    if (!currentUserProfile || !isMounted) return [];
    if (currentUserProfile.role === 'superadmin' || currentUserProfile.role === 'ufficio') return quotes;
    return quotes.filter(q => q.createdBy === currentUserProfile.id);
  }, [quotes, currentUserProfile, isMounted]);

  const calculateTotal = (items: ContractLineItem[]) => {
    return items.reduce((acc, item) => acc + (item.price * item.qty), 0);
  };

  const adjustedTotal = useMemo(() => {
    const base = calculateTotal(formData.items || []);
    const perc = formData.adjustmentPercentage || 0;
    if (formData.adjustmentType === 'discount') return base * (1 - perc / 100);
    if (formData.adjustmentType === 'surcharge') return base * (1 + perc / 100);
    return base;
  }, [formData.items, formData.adjustmentType, formData.adjustmentPercentage]);

  const handleNextStep = () => {
    if (wizardStep === 1) {
      if (clientType === 'existing' && !formData.clientId) {
        toast({ title: "Attenzione", description: "Seleziona un cliente esistente.", variant: "destructive" });
        return;
      }
      if (clientType === 'manual' && !formData.clientName) {
        toast({ title: "Attenzione", description: "Inserisci il nome del potenziale cliente.", variant: "destructive" });
        return;
      }
    }
    if (wizardStep === 2 && (!formData.items || formData.items.length === 0)) {
      toast({ title: "Attenzione", description: "Seleziona almeno un servizio.", variant: "destructive" });
      return;
    }
    setStep(prev => prev + 1);
  };

  const handleSaveQuote = () => {
    if (!currentUserProfile) return;

    const newQuote: Quote = {
      ...formData,
      id: `PRV-${Date.now()}`,
      status: 'pending',
      value: adjustedTotal,
      createdAt: new Date().toISOString(),
      expiryDate: format(addDays(new Date(), 30), 'yyyy-MM-dd'),
      createdBy: currentUserProfile.id,
      items: formData.items || []
    } as Quote;

    addQuote(JSON.parse(JSON.stringify(newQuote)));
    setIsNewQuoteOpen(false);
    resetWizard();
    toast({ title: "Preventivo Emesso", description: "Il documento è stato registrato nel sistema." });
  };

  const resetWizard = () => {
    setStep(1);
    setFormData({
      clientName: "",
      email: "",
      phone: "",
      address: "",
      city: "",
      vatNumber: "",
      items: [],
      adjustmentType: 'none',
      adjustmentPercentage: 0,
      notes: ""
    });
    setClientSearch("");
    setClientCreationMode("existing");
  };

  const getStatusBadge = (status: Quote['status']) => {
    switch (status) {
      case 'pending': return <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200 uppercase text-[9px] font-black">In attesa</Badge>;
      case 'accepted': return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 uppercase text-[9px] font-black">Accettato</Badge>;
      case 'rejected': return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 uppercase text-[9px] font-black">Rifiutato</Badge>;
      case 'converted': return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 uppercase text-[9px] font-black">Convertito</Badge>;
      default: return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Preventivi</h1>
            <p className="text-muted-foreground font-medium">Gestione offerte commerciali e potenziali clienti.</p>
          </div>
          <Button onClick={() => setIsNewQuoteOpen(true)} className="gap-2 rounded-xl shadow-lg h-11 px-6">
            <Plus className="h-4 w-4" /> Nuovo Preventivo
          </Button>
        </div>

        <Card className="shadow-sm border-none bg-white overflow-hidden">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50 h-12">
                  <TableHead className="font-bold pl-6 uppercase text-[10px]">ID Preventivo</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Data</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Cliente</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Valore Lordo</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Stato</TableHead>
                  <TableHead className="text-right pr-6 uppercase text-[10px]">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accessibleQuotes.map((q) => (
                  <TableRow key={q.id} className="hover:bg-slate-50/50 transition-colors h-16 group">
                    <TableCell className="pl-6 font-black text-primary uppercase text-sm">{q.id}</TableCell>
                    <TableCell className="text-xs font-medium">{format(parseISO(q.createdAt), 'dd/MM/yyyy')}</TableCell>
                    <TableCell className="font-bold text-sm uppercase text-slate-700">{q.clientName}</TableCell>
                    <TableCell className="font-black text-slate-800">€{(q.value * 1.22).toLocaleString('it-IT')}</TableCell>
                    <TableCell>{getStatusBadge(q.status)}</TableCell>
                    <TableCell className="text-right pr-6">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingQuote(q)}>
                          <Eye className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="h-4 w-4" /></Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                            <AlertDialogHeader>
                              <div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div>
                              <AlertDialogTitle className="text-2xl font-black">Elimina Preventivo</AlertDialogTitle>
                              <AlertDialogDescription className="text-sm font-medium text-slate-600">
                                Sei sicuro di voler eliminare il preventivo <strong>{q.id}</strong>? L'operazione è irreversibile.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2">
                              <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                              <AlertDialogAction onClick={() => deleteQuote(q.id)} className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8">Elimina</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {accessibleQuotes.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="h-48 text-center text-muted-foreground italic">Nessun preventivo emesso.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Wizard Nuovo Preventivo */}
        <Dialog open={isNewQuoteOpen} onOpenChange={(open) => { setIsNewQuoteOpen(open); if(!open) resetWizard(); }}>
          <DialogContent className="sm:max-w-[1000px] h-[85vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary text-white rounded-2xl shadow-lg"><PlusCircle className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black">Nuovo Preventivo</DialogTitle>
                    <p className="text-xs text-primary font-bold uppercase">Step {wizardStep} di 4</p>
                  </div>
                </div>
                <div className="flex gap-1.5">{[1,2,3,4].map(s => (<div key={s} className={cn("h-2 w-10 rounded-full transition-all", s <= wizardStep ? "bg-primary" : "bg-slate-200")} />))}</div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-hidden bg-slate-50/30">
              {wizardStep === 1 && (
                <ScrollArea className="h-full p-10">
                  <div className="max-w-3xl mx-auto space-y-8">
                    <RadioGroup value={clientType} onValueChange={(v:any)=>setClientCreationMode(v)} className="grid grid-cols-2 gap-4">
                      <Card className={cn("p-6 cursor-pointer border-2 transition-all", clientType === 'existing' ? "border-primary bg-primary/5" : "bg-white border-transparent")} onClick={()=>setClientCreationMode('existing')}>
                        <div className="flex items-center gap-3">
                          <Building2 className="h-5 w-5 text-primary" />
                          <Label className="font-black uppercase text-xs cursor-pointer">Cliente Esistente</Label>
                        </div>
                      </Card>
                      <Card className={cn("p-6 cursor-pointer border-2 transition-all", clientType === 'manual' ? "border-primary bg-primary/5" : "bg-white border-transparent")} onClick={()=>setClientCreationMode('manual')}>
                        <div className="flex items-center gap-3">
                          <UserPlus className="h-5 w-5 text-primary" />
                          <Label className="font-black uppercase text-xs cursor-pointer">Potenziale Cliente</Label>
                        </div>
                      </Card>
                    </RadioGroup>

                    {clientType === 'existing' ? (
                      <div className="space-y-4">
                        <div className="relative">
                          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                          <Input 
                            placeholder="Cerca cliente..." 
                            className="h-12 pl-12 rounded-xl bg-white border-none shadow-md font-bold" 
                            value={clientSearch}
                            onChange={e=>setClientSearch(e.target.value)}
                          />
                        </div>
                        <div className="grid gap-3">
                          {clients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).slice(0, 5).map(c => (
                            <Card key={c.id} className={cn("p-4 border-2 cursor-pointer transition-all", formData.clientId === c.id ? "border-primary bg-primary/5" : "border-transparent bg-white")} onClick={() => setFormData({...formData, clientId: c.id, clientName: c.name, vatNumber: c.vatNumber, email: c.email, phone: c.phone, address: c.address, city: c.city})}>
                              <div className="flex items-center justify-between">
                                <p className="font-black text-xs uppercase">{c.name}</p>
                                {formData.clientId === c.id && <CheckCircle2 className="h-4 w-4 text-primary" />}
                              </div>
                            </Card>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-8 rounded-3xl shadow-sm">
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase text-slate-400">Ragione Sociale *</Label>
                          <Input value={formData.clientName} onChange={e=>setFormData({...formData, clientName: e.target.value})} className="h-11 rounded-xl" />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase text-slate-400">P.IVA / C.F.</Label>
                          <Input value={formData.vatNumber} onChange={e=>setFormData({...formData, vatNumber: e.target.value})} className="h-11 rounded-xl font-mono" />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase text-slate-400">Email</Label>
                          <Input type="email" value={formData.email} onChange={e=>setFormData({...formData, email: e.target.value})} className="h-11 rounded-xl" />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase text-slate-400">Telefono</Label>
                          <Input value={formData.phone} onChange={e=>setFormData({...formData, phone: e.target.value})} className="h-11 rounded-xl" />
                        </div>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              )}

              {wizardStep === 2 && (
                <div className="flex h-full overflow-hidden">
                  <div className="w-72 border-r bg-white p-6 space-y-4">
                    <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Categorie</Label>
                    <ScrollArea className="h-full">
                      <div className="space-y-1 pr-4">
                        <Button 
                          variant={selectedWizardCategory === 'all' ? 'default' : 'ghost'} 
                          className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left leading-tight" 
                          onClick={() => setSelectedWizardCategory('all')}
                        >
                          Tutte le categorie
                        </Button>
                        {categories.map(cat => (
                          <Button 
                            key={cat.id} 
                            variant={selectedWizardCategory === cat.name ? 'default' : 'ghost'} 
                            className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left leading-tight" 
                            onClick={() => setSelectedWizardCategory(cat.name)}
                          >
                            {cat.name}
                          </Button>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                  <div className="flex-1 flex flex-col min-h-0 bg-slate-50/30">
                    <div className="p-6 border-b bg-white">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Cerca servizio nel catalogo..." className="pl-9 rounded-xl border-none bg-slate-50" value={serviceSearch} onChange={e=>setServiceSearch(e.target.value)} />
                      </div>
                    </div>
                    <ScrollArea className="flex-1 p-8">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {catalogServices.filter(s => 
                          (selectedWizardCategory === 'all' || s.category === selectedWizardCategory) &&
                          s.name.toLowerCase().includes(serviceSearch.toLowerCase())
                        ).map(service => (
                          <Card key={service.id} className={cn("p-5 cursor-pointer border-2 transition-all", formData.items?.some(i=>i.serviceId===service.id) ? "border-primary bg-primary/5" : "border-transparent bg-white shadow-sm")} onClick={() => {
                            const items = formData.items || [];
                            if (items.some(i=>i.serviceId===service.id)) {
                              setFormData({...formData, items: items.filter(i=>i.serviceId!==service.id)});
                            } else {
                              setFormData({...formData, items: [...items, { serviceId: service.id, name: service.name, qty: 1, price: service.price, taxRate: 22, status: 'pending' }]});
                            }
                          }}>
                            <div className="flex justify-between items-center">
                              <div className="space-y-1"><p className="font-black uppercase text-xs text-slate-800">{service.name}</p><p className="text-[10px] font-bold text-muted-foreground uppercase">{service.category} • €{service.price}</p></div>
                              {formData.items?.some(i=>i.serviceId===service.id) && <CheckCircle2 className="h-5 w-5 text-primary" />}
                            </div>
                          </Card>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                </div>
              )}

              {wizardStep === 3 && (
                <ScrollArea className="h-full p-10">
                  <div className="max-w-4xl mx-auto space-y-6">
                    {formData.items?.map((item, idx) => (
                      <Card key={idx} className="p-6 bg-white border-none shadow-md rounded-3xl flex items-center justify-between gap-6">
                        <div className="flex-1">
                          <p className="font-black uppercase text-sm text-slate-800">{item.name}</p>
                          <p className="text-[10px] font-bold text-muted-foreground uppercase">{item.serviceId}</p>
                        </div>
                        <div className="flex items-center gap-6">
                          <div className="space-y-1 text-center">
                            <Label className="text-[9px] font-black uppercase text-slate-400">Quantità</Label>
                            <Input 
                              type="number" 
                              min={1} 
                              className="w-20 h-9 text-center font-bold" 
                              value={item.qty} 
                              onChange={e => {
                                const next = [...(formData.items||[])];
                                next[idx].qty = parseInt(e.target.value) || 1;
                                setFormData({...formData, items: next});
                              }}
                            />
                          </div>
                          <div className="space-y-1 text-right">
                            <Label className="text-[9px] font-black uppercase text-slate-400">Prezzo Un.</Label>
                            <Input 
                              type="number" 
                              className="w-28 h-9 text-right font-black text-primary" 
                              value={item.price} 
                              onChange={e => {
                                const next = [...(formData.items||[])];
                                next[idx].price = parseFloat(e.target.value) || 0;
                                setFormData({...formData, items: next});
                              }}
                            />
                          </div>
                          <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive" onClick={() => setFormData({...formData, items: formData.items?.filter((_, i)=>i!==idx)})}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                </ScrollArea>
              )}

              {wizardStep === 4 && (
                <ScrollArea className="h-full p-10">
                  <div className="max-w-4xl mx-auto space-y-10">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                      <Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-6">
                        <h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest border-b pb-2"><Percent className="h-4 w-4" /> Rettifiche Economiche</h4>
                        <div className="space-y-6">
                          <RadioGroup value={formData.adjustmentType} onValueChange={(v:any)=>setFormData({...formData, adjustmentType: v})} className="grid grid-cols-3 gap-4">
                            <div className={cn("p-4 border rounded-2xl cursor-pointer text-center", formData.adjustmentType === 'none' ? "bg-primary text-white border-primary" : "bg-slate-50")} onClick={()=>setFormData({...formData, adjustmentType:'none', adjustmentPercentage:0})}><Label className="text-[9px] font-black uppercase cursor-pointer">Nessuno</Label></div>
                            <div className={cn("p-4 border rounded-2xl cursor-pointer text-center", formData.adjustmentType === 'discount' ? "bg-green-600 text-white border-green-600" : "bg-slate-50")} onClick={()=>setFormData({...formData, adjustmentType:'discount'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Sconto</Label></div>
                            <div className={cn("p-4 border rounded-2xl cursor-pointer text-center", formData.adjustmentType === 'surcharge' ? "bg-orange-600 text-white border-orange-600" : "bg-slate-50")} onClick={()=>setFormData({...formData, adjustmentType:'surcharge'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Maggior.</Label></div>
                          </RadioGroup>
                          {formData.adjustmentType !== 'none' && (
                            <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-slate-400">Percentuale %</Label><Input type="number" value={formData.adjustmentPercentage} onChange={e=>setFormData({...formData, adjustmentPercentage: parseFloat(e.target.value)||0})} className="h-12 rounded-xl text-lg font-black text-center" /></div>
                          )}
                        </div>
                      </Card>
                      <div className="p-8 rounded-[2.5rem] bg-primary text-white shadow-2xl space-y-6">
                        <p className="text-[10px] font-black uppercase opacity-70 tracking-widest">Riepilogo Offerta</p>
                        <div className="space-y-4">
                          <div className="flex justify-between items-end border-b border-white/20 pb-4">
                            <div><p className="text-[9px] font-bold uppercase opacity-60">Imponibile</p><p className="text-xl font-bold">€{adjustedTotal.toLocaleString('it-IT')}</p></div>
                            <div className="text-right"><p className="text-[9px] font-bold uppercase opacity-60">IVA 22%</p><p className="text-xl font-bold">€{(adjustedTotal * 0.22).toLocaleString('it-IT')}</p></div>
                          </div>
                          <div className="flex justify-between items-center pt-2"><p className="text-xs font-black uppercase tracking-widest">Totale Lordo</p><p className="text-4xl font-black">€{(adjustedTotal * 1.22).toLocaleString('it-IT')}</p></div>
                        </div>
                      </div>
                    </div>
                    <Card className="p-8 bg-white rounded-3xl border-none shadow-md">
                      <Label className="text-[10px] font-black uppercase text-slate-400 mb-2 block">Note aggiuntive per il preventivo</Label>
                      <Input value={formData.notes} onChange={e=>setFormData({...formData, notes: e.target.value})} placeholder="Specifiche su validità, tempi di erogazione o esclusioni..." className="h-14 rounded-xl border-none bg-slate-50" />
                    </Card>
                  </div>
                </ScrollArea>
              )}
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between">
              <Button variant="ghost" onClick={() => wizardStep > 1 ? setStep(wizardStep - 1) : setIsNewQuoteOpen(false)} className="font-bold h-12 px-8 rounded-xl">{wizardStep === 1 ? "Annulla" : "Indietro"}</Button>
              <div className="flex gap-3">
                {wizardStep < 4 ? (
                  <Button onClick={handleNextStep} className="font-black h-12 px-12 rounded-xl gap-2 shadow-lg">Prosegui <ArrowRight className="h-4 w-4" /></Button>
                ) : (
                  <Button onClick={handleSaveQuote} className="font-black h-12 px-12 rounded-xl bg-primary text-white shadow-xl shadow-primary/20 gap-2">
                    Emetti Preventivo <CheckCircle2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Visualizzazione Preventivo */}
        <Dialog open={!!viewingQuote} onOpenChange={(open) => !open && setViewingQuote(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl"><FileText className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight">{viewingQuote?.id}</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">Preventivo Prestazione Servizi</DialogDescription>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={() => viewingQuote && downloadPdf('quote-preview-pdf', `Preventivo_${viewingQuote.id}.pdf`)}>
                    <Printer className="h-4 w-4" /> Stampa PDF
                  </Button>
                  <Badge className="bg-orange-600 text-white font-black uppercase text-[10px] px-4 py-1.5 rounded-full">{viewingQuote?.status}</Badge>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-slate-200/50">
              <div className="p-10 flex flex-col items-center pb-20">
                <div id="quote-preview-pdf" className="w-full max-w-[210mm] bg-white shadow-2xl p-[20mm] min-h-[297mm] text-slate-800 flex flex-col font-serif relative">
                  <div className="flex justify-between items-start border-b-2 border-primary pb-8 mb-10">
                    <div className="space-y-2">
                      {logo && <img src={logo.imageUrl} alt="Logo" width="160" className="mb-4 object-contain" />}
                      <h2 className="text-2xl font-black text-primary uppercase leading-tight">Chemichal S.p.A.</h2>
                      <div className="text-[9px] font-medium leading-relaxed text-slate-500 max-w-[300px]">
                        Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                        P.IVA 01787260767 - Numero Verde 800980404<br />
                        Email: info@chemichal.net - Web: www.chemichal.net
                      </div>
                    </div>
                    <div className="text-right space-y-1">
                      <h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900 leading-none">Proposta Commerciale</h1>
                      <p className="text-sm font-black text-primary uppercase">Offerta: {viewingQuote?.id}</p>
                      <p className="text-[10px] font-bold text-slate-400">Data Emissione: {viewingQuote?.createdAt && format(parseISO(viewingQuote.createdAt), 'dd/MM/yyyy')}</p>
                      <p className="text-[10px] font-bold text-red-500 uppercase">Valido fino al: {viewingQuote?.expiryDate && format(parseISO(viewingQuote.expiryDate), 'dd/MM/yyyy')}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-12 mb-12">
                    <div className="space-y-3">
                      <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Spett.le Committente</h3>
                      <div className="space-y-1">
                        <p className="text-lg font-black text-slate-800 uppercase">{viewingQuote?.clientName}</p>
                        <p className="text-[10px] font-medium text-slate-600">{viewingQuote?.address}, {viewingQuote?.city}</p>
                        <p className="text-[10px] font-medium text-slate-600">P.IVA / C.F.: {viewingQuote?.vatNumber}</p>
                        <p className="text-[10px] font-medium text-slate-600">Email: {viewingQuote?.email}</p>
                      </div>
                    </div>
                    <div className="space-y-3 text-right">
                      <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Riferimento Vinsystem</h3>
                      <p className="text-sm font-black text-slate-800 uppercase">{users.find(u=>u.id===viewingQuote?.createdBy)?.name}</p>
                      <p className="text-[10px] font-medium text-slate-500">Chemichal S.p.A. - Divisione Commerciale</p>
                    </div>
                  </div>

                  <div className="flex-1 space-y-8 mb-12">
                    <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Servizi e Prestazioni</h3>
                    <div className="border rounded-xl overflow-hidden shadow-sm">
                      <Table>
                        <TableHeader className="bg-slate-50">
                          <TableRow>
                            <TableHead className="font-black text-[9px] uppercase text-slate-700 py-4">Descrizione Servizio</TableHead>
                            <TableHead className="font-black text-[9px] uppercase text-center text-slate-700">Quantità</TableHead>
                            <TableHead className="font-black text-[9px] uppercase text-right text-slate-700">Prezzo Un.</TableHead>
                            <TableHead className="font-black text-[9px] uppercase text-right text-slate-700 pr-6">Totale</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {viewingQuote?.items?.map((item, idx) => (
                            <TableRow key={idx} className="border-b border-slate-100">
                              <TableCell className="py-4">
                                <p className="font-black text-[11px] uppercase text-slate-800 leading-tight">{item.name}</p>
                              </TableCell>
                              <TableCell className="text-center font-bold text-xs">{item.qty}</TableCell>
                              <TableCell className="text-right font-medium text-xs">€{item.price.toLocaleString('it-IT')}</TableCell>
                              <TableCell className="text-right font-black text-primary text-xs pr-6">€{(item.price * item.qty).toLocaleString('it-IT')}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-12 mb-16">
                    <div className="space-y-4">
                      <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Condizioni di Fornitura</h3>
                      <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 text-[10px] leading-relaxed text-slate-600">
                        <p>• La presente offerta ha validità di 30 giorni dalla data di emissione.</p>
                        <p>• I prezzi indicati sono al netto di IVA 22%.</p>
                        <p>• Tempi di erogazione: da concordare post accettazione.</p>
                        {viewingQuote?.notes && (
                          <div className="mt-4 pt-4 border-t border-dashed">
                            <p className="font-black text-slate-800 mb-1 uppercase text-[9px]">Note Specifiche:</p>
                            <p className="italic">{viewingQuote.notes}</p>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="space-y-3 bg-slate-50 p-8 rounded-[2.5rem] border border-slate-200 shadow-inner h-fit self-end">
                      <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                        <span>Imponibile</span>
                        <span>€{viewingQuote?.value?.toLocaleString('it-IT')}</span>
                      </div>
                      <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                        <span>IVA 22%</span>
                        <span>€{(viewingQuote?.value! * 0.22).toLocaleString('it-IT')}</span>
                      </div>
                      <div className="h-px bg-slate-300 my-2"></div>
                      <div className="flex justify-between text-xl font-black text-primary">
                        <span>TOTALE OFFERTA</span>
                        <span>€{(viewingQuote?.value! * 1.22).toLocaleString('it-IT')}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200">
                    <div className="flex-1">
                      <p className="text-[9px] font-black uppercase text-slate-400 mb-16 tracking-widest">Il Cliente (Per Accettazione)</p>
                      <div className="h-px w-full bg-slate-200" />
                    </div>
                    <div className="flex-1 text-right">
                      <p className="text-[9px] font-black uppercase text-slate-400 mb-16 tracking-widest">Per Chemichal S.p.A.</p>
                      <p className="text-sm font-black text-slate-800 uppercase">{users.find(u=>u.id===viewingQuote?.createdBy)?.name}</p>
                    </div>
                  </div>
                </div>
              </div>
              <ScrollBar orientation="vertical" />
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50">
              <Button variant="outline" className="font-black rounded-2xl px-10 h-12 uppercase text-[10px]" onClick={() => setViewingQuote(null)}>Chiudi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
