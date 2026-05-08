"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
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
  PlusCircle,
  ArrowLeft,
  MessageSquare,
  ListFilter,
  ChevronDown,
  Pencil,
  Loader2,
  ShieldCheck,
  CreditCard,
  Truck,
  Copy
} from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useQuotes } from "@/lib/contexts/QuotesContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useUser } from "@/firebase";
import { useToast } from "@/hooks/use-toast";
import { format, addDays, addMonths, parseISO, startOfDay, endOfDay, isWithinInterval } from "date-fns";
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
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { downloadPdf } from "@/lib/pdf-export";
import ClientForm from "@/components/clients/ClientForm";
import { sendDocumentNotificationEmail } from "@/app/lib/mail-actions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function QuotesPage() {
  const { quotes, addQuote, updateQuote, deleteQuote } = useQuotes();
  const { clients, addClient } = useClients();
  const { services: catalogServices, categories, companySettings, mailSettings } = useServices();
  const { users } = useUsers();
  const { addNotification } = useNotifications();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  const searchParams = useSearchParams();

  const [isMounted, setIsMounted] = useState(false);
  const [isNewQuoteOpen, setIsNewQuoteOpen] = useState(false);
  const [viewingQuote, setViewingQuote] = useState<Quote | null>(null);
  const [editingQuoteId, setEditingQuoteId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  
  // Filters State
  const [searchId, setSearchId] = useState("");
  const [searchClient, setSearchClient] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterConsultant, setFilterConsultant] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Wizard State
  const [wizardStep, setStep] = useState(1);
  const [clientType, setClientCreationMode] = useState<"existing" | "manual">("existing");
  const [clientSearch, setClientSearch] = useState("");
  const [selectedWizardCategory, setSelectedWizardCategory] = useState<string>("all");
  const [selectedWizardSubcategory, setSelectedWizardSubcategory] = useState<string>("all");
  const [serviceSearch, setServiceSearch] = useState("");

  const [formData, setFormData] = useState<Partial<Quote>>({
    clientName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    province: "",
    vatNumber: "",
    items: [],
    adjustmentType: 'none',
    adjustmentPercentage: 0,
    notes: "",
    validityMonths: 1,
    deliveryTerms: "Da concordare post accettazione",
    paymentTerms: "Bonifico Bancario / Assegno circolare"
  });

  const [newClientData, setNewClientData] = useState<Partial<Client>>({
    name: "", vatNumber: "", email: "", city: "", address: "", province: "", assignedUserIds: []
  });

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Auto-open quote from URL ID
  useEffect(() => {
    if (isMounted) {
      const qId = searchParams.get('id');
      if (qId) {
        const found = quotes.find(q => q.id === qId);
        if (found) setViewingQuote(found);
      }
    }
  }, [isMounted, searchParams, quotes]);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => {
    return currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio';
  }, [currentUserProfile]);

  const accessibleClientsForSearch = useMemo(() => {
    if (!currentUserProfile) return [];
    const role = currentUserProfile.role;
    const myId = currentUserProfile.id;
    const managedIds = currentUserProfile.managedConsultantIds || [];

    let baseClients = clients;
    if (role === 'superadmin' || role === 'ufficio') {
      baseClients = clients;
    } else if (role === 'capo area') {
      const myTeamIds = [myId, ...managedIds];
      baseClients = clients.filter(c => (c.assignedUserIds || []).some(id => myTeamIds.includes(id)));
    } else {
      baseClients = clients.filter(c => (c.assignedUserIds || []).includes(myId));
    }
    return baseClients.filter(c => !c.isArchived);
  }, [clients, currentUserProfile]);

  const accessibleQuotes = useMemo(() => {
    if (!currentUserProfile || !isMounted) return [];
    if (isAdminOrOffice) return quotes;
    return quotes.filter(q => q.createdBy === currentUserProfile.id);
  }, [quotes, currentUserProfile, isMounted, isAdminOrOffice]);

  const filteredQuotes = useMemo(() => {
    return accessibleQuotes.filter(q => {
      const matchesId = !searchId || q.id.toLowerCase().includes(searchId.toLowerCase());
      const matchesClient = !searchClient || (q.clientName || "").toLowerCase().includes(searchClient.toLowerCase());
      const matchesStatus = filterStatus === 'all' || q.status === filterStatus;
      const matchesConsultant = filterConsultant === 'all' || q.createdBy === filterConsultant;
      
      let matchesDate = true;
      if (dateFrom || dateTo) {
        try {
          const qDate = parseISO(q.createdAt);
          const start = dateFrom ? startOfDay(parseISO(dateFrom)) : new Date(0);
          const end = dateTo ? endOfDay(parseISO(dateTo)) : new Date(8640000000000000);
          matchesDate = isWithinInterval(qDate, { start, end });
        } catch (e) {
          matchesDate = true;
        }
      }
      
      return matchesId && matchesClient && matchesStatus && matchesConsultant && matchesDate;
    }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [accessibleQuotes, searchId, searchClient, filterStatus, filterConsultant, dateFrom, dateTo]);

  const financialSummary = useMemo(() => {
    const items = formData.items || [];
    const adjType = formData.adjustmentType || 'none';
    const adjPerc = formData.adjustmentPercentage || 0;
    const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);

    let totalTaxable = 0;
    let totalVat = 0;

    items.forEach(item => {
      const billableQty = item.trainees && item.trainees.length > 0 
        ? item.trainees.filter(t => !t.isFree).length 
        : (item.qty || 1);
      
      const itemBase = item.price * billableQty;
      const itemAdjustedTaxable = itemBase * adjFactor;
      const itemVat = itemAdjustedTaxable * ((item.taxRate ?? 22) / 100);

      totalTaxable += itemAdjustedTaxable;
      totalVat += itemVat;
    });

    return {
      taxable: totalTaxable,
      vat: totalVat,
      grandTotal: totalTaxable + totalVat
    };
  }, [formData.items, formData.adjustmentType, formData.adjustmentPercentage]);

  const adjustedTotal = financialSummary.taxable;
  const grandTotal = financialSummary.grandTotal;
  const totalVat = financialSummary.vat;

  const handleDuplicateItem = (idx: number) => {
    const next = [...(formData.items || [])];
    const itemToDuplicate = JSON.parse(JSON.stringify(next[idx]));
    next.splice(idx + 1, 0, itemToDuplicate);
    setFormData({ ...formData, items: next });
    toast({ title: "Riga Duplicata" });
  };

  const handleNextStep = () => {
    if (wizardStep === 1) {
      if (clientType === 'existing') {
        if (!formData.clientId) {
          toast({ title: "Attenzione", description: "Seleziona un cliente esistente.", variant: "destructive" });
          return;
        }
      } else {
        if (!newClientData.name || !newClientData.email || !newClientData.vatNumber) {
          toast({ title: "Attenzione", description: "Compila i dati obbligatori del nuovo cliente.", variant: "destructive" });
          return;
        }
        setFormData({
          ...formData,
          clientName: newClientData.name,
          vatNumber: newClientData.vatNumber,
          email: newClientData.email,
          phone: newClientData.phone,
          address: newClientData.address,
          city: newClientData.city,
          province: newClientData.province
        });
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

    const expiryDate = format(addMonths(new Date(), formData.validityMonths || 1), 'yyyy-MM-dd');
    const quoteId = editingQuoteId || `PRV-${Date.now()}`;

    if (editingQuoteId) {
      const updatedQuote = {
        ...formData,
        value: adjustedTotal,
        items: formData.items || [],
        expiryDate
      };
      updateQuote(editingQuoteId, updatedQuote);
      toast({ title: "Preventivo Aggiornato" });
    } else {
      const newQuote: Quote = {
        ...formData,
        id: quoteId,
        status: 'pending',
        value: adjustedTotal,
        createdAt: new Date().toISOString(),
        expiryDate,
        createdBy: currentUserProfile.id,
        items: formData.items || []
      } as Quote;

      addQuote(JSON.parse(JSON.stringify(newQuote)));

      addNotification({
        title: "Nuovo Preventivo Emesso",
        message: `Emessa nuova proposta commerciale ${newQuote.id} per il cliente ${newQuote.clientName}.`,
        type: 'system',
        metadata: {
          authorId: currentUserProfile.id,
          authorName: currentUserProfile.name,
          clientName: newQuote.clientName
        }
      });
      toast({ title: "Preventivo Emesso" });
    }

    // Invio Email Notifica con Link Documento
    if (mailSettings?.enabled && formData.email) {
      sendDocumentNotificationEmail(
        mailSettings, 
        formData.email, 
        quoteId, 
        'preventivo', 
        formData.clientName || "Cliente", 
        window.location.origin
      ).catch(e => console.error("Errore invio email preventivo:", e));
    }

    setIsNewQuoteOpen(false);
    resetWizard();
  };

  const handleUpdateStatus = async (id: string, status: Quote['status']) => {
    const quote = quotes.find(q => q.id === id);
    if (!quote) return;

    if (status === 'converted' && !quote.clientId) {
      // Create the client in the master data if it was a prospect
      const newId = `CLI-${Date.now()}`;
      const clientPayload: Client = {
        id: newId,
        name: quote.clientName,
        vatNumber: quote.vatNumber || "",
        email: quote.email || "",
        phone: quote.phone || "",
        address: quote.address || "",
        city: quote.city || "",
        province: quote.province || "",
        assignedUserIds: [currentUserProfile?.id || ""],
        createdAt: new Date().toISOString(),
        contractIds: [],
        documents: [],
        orgChart: [],
        isArchived: false,
        isLegalSameAsOperating: true,
        legalRepresentative: ""
      } as Client;
      
      await addClient(JSON.parse(JSON.stringify(clientPayload)));
      updateQuote(id, { status, clientId: newId });
      toast({ title: "Preventivo Convertito", description: "Cliente registrato in anagrafica e preventivo convertito." });
    } else {
      updateQuote(id, { status });
      toast({ title: "Stato Aggiornato", description: `Il preventivo è ora ${status.replace('_', ' ')}.` });
    }
  };

  const handleEditQuote = (quote: Quote) => {
    setEditingQuoteId(quote.id);
    setFormData({ ...quote });
    
    if (quote.clientId) {
      setClientCreationMode('existing');
    } else {
      setClientCreationMode('manual');
      setNewClientData({
        name: quote.clientName,
        vatNumber: quote.vatNumber,
        email: quote.email,
        phone: quote.phone,
        address: quote.address,
        city: quote.city,
        province: quote.province,
        assignedUserIds: []
      });
    }
    
    setIsNewQuoteOpen(true);
    setStep(1);
  };

  const resetWizard = () => {
    setStep(1);
    setEditingQuoteId(null);
    setFormData({
      clientName: "",
      email: "",
      phone: "",
      address: "",
      city: "",
      province: "",
      vatNumber: "",
      items: [],
      adjustmentType: 'none',
      adjustmentPercentage: 0,
      notes: "",
      validityMonths: 1,
      deliveryTerms: "Da concordare post accettazione",
      paymentTerms: "Bonifico Bancario / Assegno circolare"
    });
    setNewClientData({ name: "", vatNumber: "", email: "", city: "", address: "", province: "", assignedUserIds: [] });
    setClientSearch("");
    setClientCreationMode("existing");
    setSelectedWizardCategory("all");
    setSelectedWizardSubcategory("all");
  };

  const handleGenerateQuoteDocument = () => {
    const content = document.getElementById('quote-preview-pdf');
    if (!content) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map(style => style.outerHTML)
      .join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Preventivo - ${viewingQuote?.id}</title>
          ${styles}
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&family=PT+Sans:wght@400;700&display=swap');
            
            body { 
              background: #f1f5f9 !important; 
              padding: 20mm 0 !important; 
              margin: 0 !important; 
              font-family: 'PT Sans', serif;
              -webkit-print-color-adjust: exact;
            }
            
            #quote-preview-pdf { 
              background: white !important;
              box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1) !important; 
              border: none !important; 
              margin: 0 auto !important; 
              width: 210mm !important; 
              padding: 15mm !important; 
              box-sizing: border-box !important; 
              min-height: 297mm !important;
              display: flex;
              flex-direction: column;
            }

            @page { 
              size: A4; 
              margin: 15mm; 
            }

            @media print {
              body { background: white !important; padding: 0 !important; }
              #quote-preview-pdf { 
                box-shadow: none !important; 
                margin: 0 !important; 
                width: 100% !important; 
                padding: 0 !important;
              }
              .no-print { display: none !important; }
              
              tr { page-break-inside: avoid !important; }
              thead { display: table-header-group; }
              tfoot { display: table-footer-group; }
              
              .page-break-avoid { page-break-inside: avoid !important; }
              h1, h2, h3, h4 { page-break-after: avoid !important; }
            }

            table { width: 100%; border-collapse: collapse; }
            th, td { border-bottom: 1px solid #e2e8f0; }
            .font-serif { font-family: 'PT Sans', serif; }
            .font-sans { font-family: 'Inter', sans-serif; }
          </style>
        </head>
        <body>
          <div class="flex flex-col items-center">
            ${content.outerHTML}
          </div>
          <script>
            window.onload = () => {
              setTimeout(() => {
                // window.print();
              }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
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

  const currentLogo = companySettings.logoUrl || PlaceHolderImages.find(img => img.id === 'chemichal-logo')?.imageUrl;

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Gestione Preventivi</h1>
            <p className="text-muted-foreground font-medium text-sm">Monitoraggio commerciale e proposte di servizio.</p>
          </div>
          <Button onClick={() => { resetWizard(); setIsNewQuoteOpen(true); }} className="gap-2 rounded-xl shadow-lg h-11 px-6">
            <Plus className="h-4 w-4" /> Nuovo Preventivo
          </Button>
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-6 items-end">
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><Search className="h-3 w-3" /> Cerca ID</Label>
              <Input placeholder="PRV-..." value={searchId || ""} onChange={e=>setSearchId(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><Building2 className="h-3 w-3" /> Cliente</Label>
              <Input placeholder="Ragione sociale..." value={searchClient || ""} onChange={e=>setSearchClient(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><History className="h-3 w-3" /> Stato</Label>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutti" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutti gli stati</SelectItem>
                  <SelectItem value="pending">In attesa</SelectItem>
                  <SelectItem value="accepted">Accettati</SelectItem>
                  <SelectItem value="rejected">Rifiutati</SelectItem>
                  <SelectItem value="converted">Convertiti</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><Clock className="h-3 w-3" /> Dal</Label>
              <Input type="date" value={dateFrom || ""} onChange={e=>setDateFrom(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><Clock className="h-3 w-3" /> Al</Label>
              <Input type="date" value={dateTo || ""} onChange={e=>setDateTo(e.target.value)} className="h-10 rounded-xl bg-slate-50 border-none text-xs" />
            </div>
            {isAdminOrOffice && (
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5"><Briefcase className="h-3 w-3" /> Consulente</Label>
                <Select value={filterConsultant} onValueChange={setFilterConsultant}>
                  <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs"><SelectValue placeholder="Tutti" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti i consulenti</SelectItem>
                    {users.filter(u => u.role !== 'ufficio').map(u => (
                      <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <div className="flex justify-end mt-4">
            <Button variant="ghost" size="sm" onClick={() => { setSearchId(""); setSearchClient(""); setFilterStatus("all"); setFilterConsultant("all"); setDateFrom(""); setDateTo(""); }} className="text-[10px] font-black uppercase gap-2"><X className="h-3 w-3" /> Resetta Filtri</Button>
          </div>
        </Card>

        <Card className="shadow-sm border-none bg-white overflow-hidden">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50 h-12">
                  <TableHead className="font-bold pl-6 uppercase text-[10px]">Protocollo</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Data Emissione</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Committente</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Consulente</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Valore Lordo</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Stato</TableHead>
                  <TableHead className="text-right pr-6 uppercase text-[10px]">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredQuotes.map((q) => {
                  const creator = users.find(u => u.id === q.createdBy);
                  const isOwner = currentUserProfile?.id === q.createdBy;
                  
                  return (
                    <TableRow key={q.id} className="hover:bg-slate-50/50 transition-colors h-16 group">
                      <TableCell className="pl-6 font-black text-primary uppercase text-sm">
                        <div className="flex flex-col">
                          {q.id}
                          {!q.clientId && <Badge variant="outline" className="w-fit text-[7px] h-3.5 px-1 uppercase border-amber-200 bg-amber-50 text-amber-700">Prospect</Badge>}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs font-medium">{format(parseISO(q.createdAt), 'dd-MM-yyyy')}</TableCell>
                      <TableCell className="font-bold text-sm uppercase text-slate-700">{q.clientName}</TableCell>
                      <TableCell className="text-[10px] font-black uppercase text-slate-500">{creator?.name || 'N/D'}</TableCell>
                      <TableCell className="font-black text-slate-800">€{(q.value * 1.22).toLocaleString('it-IT')}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getStatusBadge(q.status)}
                          {isOwner && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-6 w-6"><ChevronDown className="h-3 w-3" /></Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {q.status === 'pending' && (
                                  <>
                                    <DropdownMenuItem className="text-xs font-bold uppercase text-green-600" onClick={() => handleUpdateStatus(q.id, 'accepted')}><Check className="h-3 w-3 mr-2" /> Segna come Accettato</DropdownMenuItem>
                                    <DropdownMenuItem className="text-xs font-bold uppercase text-red-600" onClick={() => handleUpdateStatus(q.id, 'rejected')}><X className="h-3 w-3 mr-2" /> Segna come Rifiutato</DropdownMenuItem>
                                  </>
                                )}
                                {q.status === 'accepted' && (
                                  <DropdownMenuItem className="text-xs font-bold uppercase text-blue-600" onClick={() => handleUpdateStatus(q.id, 'converted')}><ArrowRight className="h-3 w-3 mr-2" /> Converti in Cliente</DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setViewingQuote(q)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-600" onClick={() => handleEditQuote(q)} title="Modifica">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          {(isAdminOrOffice || isOwner) && (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="h-4 w-4" /></Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl">
                                <AlertDialogHeader>
                                  <div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4"><Trash2 className="h-8 w-8" /></div>
                                  <AlertDialogTitle className="text-2xl font-black">Elimina Preventivo</AlertDialogTitle>
                                  <AlertDialogDescription asChild>
                                    <div className="text-sm font-medium text-slate-600">
                                      Sei sicuro di voler eliminare definitivamente la proposta <strong>{q.id}</strong>?
                                    </div>
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-[2.5rem] border-t flex gap-2">
                                  <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                  <AlertDialogAction 
                                    onClick={() => deleteQuote(q.id)} 
                                    className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8"
                                  >
                                    Elimina
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filteredQuotes.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="h-48 text-center">
                      <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground opacity-50">
                        <FileText className="h-10 w-10" />
                        <p className="text-sm font-bold uppercase">Nessun preventivo trovato</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Wizard Nuovo/Modifica Preventivo */}
        <Dialog open={isNewQuoteOpen} onOpenChange={(open) => { setIsNewQuoteOpen(open); if(!open) resetWizard(); }}>
          <DialogContent className="sm:max-w-[1100px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg">
                  {editingQuoteId ? <Pencil className="h-8 w-8" /> : <PlusCircle className="h-8 w-8" />}
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black">{editingQuoteId ? 'Modifica Preventivo' : 'Emissione Proposta Commerciale'}</DialogTitle>
                  <p className="text-xs text-primary font-bold uppercase">Step {wizardStep} di 5</p>
                </div>
              </div>
              <div className="flex gap-1.5">{[1,2,3,4,5].map(s => (<div key={s} className={cn("h-2 w-10 rounded-full transition-all duration-500", s <= wizardStep ? "bg-primary" : "bg-slate-200")} />))}</div>
            </DialogHeader>

            <div className="flex-1 overflow-hidden bg-slate-50/30">
              {wizardStep === 1 && (
                <ScrollArea className="h-full p-10">
                  <div className="max-w-4xl mx-auto space-y-10 pb-12">
                    <RadioGroup value={clientType} onValueChange={(v:any)=>setClientCreationMode(v)} className="grid grid-cols-2 gap-6">
                      <Card className={cn("p-8 cursor-pointer border-2 transition-all shadow-sm hover:shadow-md rounded-[2rem]", clientType === 'existing' ? "border-primary bg-primary/5" : "bg-white border-transparent")} onClick={()=>setClientCreationMode('existing')}>
                        <div className="flex flex-col items-center text-center gap-4">
                          <div className={cn("p-4 rounded-2xl", clientType === 'existing' ? "bg-primary text-white" : "bg-slate-100 text-slate-400")}><Building2 className="h-8 w-8" /></div>
                          <div className="space-y-1">
                            <Label className="font-black uppercase text-sm cursor-pointer">Cliente Esistente</Label>
                            <p className="text-[10px] text-muted-foreground font-medium uppercase">Seleziona dall'anagrafica aziendale</p>
                          </div>
                        </div>
                      </Card>
                      <Card className={cn("p-8 cursor-pointer border-2 transition-all shadow-sm hover:shadow-md rounded-[2rem]", clientType === 'manual' ? "border-primary bg-primary/5" : "bg-white border-transparent")} onClick={()=>setClientCreationMode('manual')}>
                        <div className="flex flex-col items-center text-center gap-4">
                          <div className={cn("p-4 rounded-2xl", clientType === 'manual' ? "bg-primary text-white" : "bg-slate-100 text-slate-400")}><UserPlus className="h-8 w-8" /></div>
                          <div className="space-y-1">
                            <Label className="font-black uppercase text-sm cursor-pointer">Potenziale Cliente</Label>
                            <p className="text-[10px] text-muted-foreground font-medium uppercase">Inserimento dati prospect</p>
                          </div>
                        </div>
                      </Card>
                    </RadioGroup>

                    <Separator />

                    {clientType === 'existing' ? (
                      <div className="space-y-6">
                        <div className="relative">
                          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                          <Input 
                            placeholder="Cerca cliente (min. 2 lettere)..." 
                            className="h-14 pl-12 rounded-2xl bg-white border-none shadow-xl text-lg font-bold" 
                            value={clientSearch || ""}
                            onChange={e=>setClientSearch(e.target.value)}
                          />
                        </div>
                        {clientSearch.trim().length >= 2 ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {accessibleClientsForSearch.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase()) || (c.vatNumber && c.vatNumber.includes(clientSearch))).slice(0, 8).map(c => (
                              <Card key={c.id} className={cn("p-6 border-2 cursor-pointer transition-all flex items-center justify-between rounded-3xl", formData.clientId === c.id ? "border-primary bg-primary/5 ring-2 ring-primary/10" : "border-transparent bg-white shadow-sm")} onClick={() => setFormData({...formData, clientId: c.id, clientName: c.name, vatNumber: c.vatNumber, email: c.email, phone: c.phone, address: c.address, city: c.city, province: c.province})}>
                                <div className="min-w-0 pr-4">
                                  <p className="font-black text-xs uppercase truncate">{c.name}</p>
                                  <p className="text-[10px] font-bold text-muted-foreground uppercase">{c.address}, {c.city} ({c.province})</p>
                                </div>
                                {formData.clientId === c.id && <CheckCircle2 className="h-5 w-5 text-primary" />}
                              </Card>
                            ))}
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center h-64 text-center space-y-4 bg-white/50 rounded-3xl border border-dashed">
                            <div className="p-4 bg-slate-100 rounded-full text-slate-400"><Search className="h-10 w-10" /></div>
                            <div className="space-y-1"><p className="font-black text-slate-600 uppercase">Inizia a digitare...</p><p className="text-xs text-muted-foreground font-medium">Inserisci almeno 2 caratteri per visualizzare i clienti.</p></div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="bg-white p-10 rounded-[2.5rem] shadow-xl space-y-8">
                        <div className="flex items-center gap-3 border-b pb-4">
                          <div className="p-2 bg-primary/10 text-primary rounded-lg"><UserPlus className="h-5 w-5" /></div>
                          <h4 className="text-sm font-black uppercase text-slate-800">Dati Potenziale Cliente</h4>
                        </div>
                        <ClientForm formData={newClientData} setFormData={setNewClientData} hideAssignment />
                      </div>
                    )}
                  </div>
                </ScrollArea>
              )}

              {wizardStep === 2 && (
                <div className="flex h-full overflow-hidden">
                  <div className="w-72 border-r bg-white p-6 space-y-4">
                    <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">Categorie Catalogo</Label>
                    <ScrollArea className="h-full">
                      <div className="space-y-1 pr-4">
                        <Button 
                          variant={selectedWizardCategory === 'all' ? 'default' : 'ghost'} 
                          className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left leading-tight whitespace-normal" 
                          onClick={() => { setSelectedWizardCategory('all'); setSelectedWizardSubcategory('all'); }}
                        >
                          Tutte le categorie
                        </Button>
                        {categories.map(cat => (
                          <Button 
                            key={cat.id} 
                            variant={selectedWizardCategory === cat.name ? 'default' : 'ghost'} 
                            className="w-full justify-start text-xs font-bold rounded-xl h-auto py-3 text-left leading-tight whitespace-normal" 
                            onClick={() => { setSelectedWizardCategory(cat.name); setSelectedWizardSubcategory('all'); }}
                          >
                            {cat.name}
                          </Button>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                  <div className="flex-1 flex flex-col min-h-0">
                    <div className="p-6 border-b bg-white space-y-4">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Cerca prestazione o servizio..." className="pl-9 h-11 rounded-xl border-none bg-slate-50 shadow-inner font-medium" value={serviceSearch || ""} onChange={e=>setServiceSearch(e.target.value)} />
                      </div>
                      
                      {selectedWizardCategory !== 'all' && (
                        <div className="flex flex-wrap gap-2">
                          <Button 
                            variant={selectedWizardSubcategory === 'all' ? 'default' : 'outline'} 
                            size="sm" 
                            onClick={() => setSelectedWizardSubcategory('all')} 
                            className="h-7 text-[9px] font-black uppercase rounded-full"
                          >
                            Tutte le Sottocategorie
                          </Button>
                          {categories.find(c => c.name === selectedWizardCategory)?.subcategories.map((sub, idx) => (
                            <Button 
                              key={idx} 
                              variant={selectedWizardSubcategory === sub ? 'default' : 'outline'} 
                              size="sm" 
                              onClick={() => setSelectedWizardSubcategory(sub)} 
                              className="h-7 text-[9px] font-black uppercase rounded-full"
                            >
                              {sub}
                            </Button>
                          ))}
                        </div>
                      )}
                    </div>
                    <ScrollArea className="flex-1 p-8 bg-slate-50/30">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {catalogServices.filter(s => 
                          (selectedWizardCategory === 'all' || s.category === selectedWizardCategory) &&
                          (selectedWizardSubcategory === 'all' || s.subcategory === selectedWizardSubcategory) &&
                          s.name.toLowerCase().includes(serviceSearch.toLowerCase())
                        ).map(service => (
                          <Card key={service.id} className={cn("p-5 cursor-pointer border-2 transition-all hover:shadow-md rounded-3xl", formData.items?.some(i=>i.serviceId===service.id) ? "border-primary bg-primary/5" : "border-transparent bg-white shadow-sm")} onClick={() => {
                            const items = formData.items || [];
                            if (items.some(i=>i.serviceId===service.id)) {
                              setFormData({...formData, items: items.filter(i=>i.serviceId!==service.id)});
                            } else {
                              setFormData({...formData, items: [...items, { serviceId: service.id, name: service.name, description: service.description, qty: 1, price: service.price, taxRate: service.taxRate ?? 22, status: 'pending' }]});
                            }
                          }}>
                            <div className="flex justify-between items-center">
                              <div className="space-y-1"><p className="font-black uppercase text-xs text-slate-800 leading-tight">{service.name}</p><p className="text-[10px] font-bold text-muted-foreground uppercase">{service.category} • €{service.price.toLocaleString('it-IT')}</p></div>
                              {formData.items?.some(i=>i.serviceId===service.id) ? <CheckCircle2 className="h-5 w-5 text-primary" /> : <ChevronRight className="h-4 w-4 text-slate-300" />}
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
                  <div className="max-w-4xl mx-auto space-y-6 pb-12">
                    <h3 className="text-xl font-black uppercase tracking-tight px-2 flex items-center gap-2">
                      <Layers className="h-4 w-4 text-primary" /> Configurazione Righe Preventivo
                    </h3>
                    {formData.items?.map((item, idx) => (
                      <Card key={idx} className="p-8 bg-white border-none shadow-lg rounded-[2rem] flex flex-col gap-6 relative overflow-hidden group">
                        <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
                        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
                          <div className="flex-1 min-w-0">
                            <p className="font-black uppercase text-base text-slate-800 leading-tight mb-1">{item.name}</p>
                            <p className="text-[10px] font-bold text-primary uppercase opacity-70 tracking-widest">{item.serviceId}</p>
                            {item.description && (
                              <p className="text-[11px] text-muted-foreground mt-2 line-clamp-2 italic">{item.description}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-8 shrink-0">
                            <div className="space-y-2 text-center">
                              <Label className="text-[10px] font-black uppercase text-slate-400">Quantità</Label>
                              <Input 
                                type="number" 
                                min={1} 
                                className="w-20 h-11 text-center font-black rounded-xl bg-slate-50 border-none shadow-inner" 
                                value={item.qty || 1} 
                                onChange={e => {
                                  const next = [...(formData.items||[])];
                                  next[idx].qty = parseInt(e.target.value) || 1;
                                  setFormData({...formData, items: next});
                                }}
                              />
                            </div>
                            <div className="space-y-2 text-right">
                              <Label className="text-[10px] font-black uppercase text-slate-400">Prezzo Un. (€)</Label>
                              <div className="relative">
                                <Euro className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                <Input 
                                  type="number" 
                                  step="0.01"
                                  className="w-32 h-11 text-right font-black text-primary rounded-xl bg-slate-50 border-none shadow-inner pl-9" 
                                  value={item.price || 0} 
                                  onChange={e => {
                                    const next = [...(formData.items||[])];
                                    next[idx].price = parseFloat(e.target.value) || 0;
                                    setFormData({...formData, items: next});
                                  }}
                                />
                              </div>
                            </div>
                            <div className="flex gap-1">
                              <Button variant="ghost" size="icon" className="h-11 w-11 text-primary hover:bg-primary/5 rounded-xl" onClick={() => handleDuplicateItem(idx)} title="Duplica riga">
                                <Copy className="h-5 w-5" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-11 w-11 text-destructive hover:bg-red-50 rounded-xl" onClick={() => setFormData({...formData, items: formData.items?.filter((_, i)=>i!==idx)})} title="Rimuovi riga">
                                <Trash2 className="h-5 w-5" />
                              </Button>
                            </div>
                          </div>
                        </div>
                        
                        <div className="space-y-3 pt-2">
                          <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Note / Dettagli riga</Label>
                          <Textarea 
                            placeholder="Specifica dettagli o varianti per questa voce..." 
                            className="min-h-[80px] rounded-xl bg-slate-50 border-none shadow-inner text-xs font-medium"
                            value={item.itemNotes || ""}
                            onChange={e => {
                              const next = [...(formData.items || [])];
                              next[idx].itemNotes = e.target.value;
                              setFormData({ ...formData, items: next });
                            }}
                          />
                        </div>
                      </Card>
                    ))}
                  </div>
                </ScrollArea>
              )}

              {wizardStep === 4 && (
                <ScrollArea className="h-full p-10">
                  <div className="max-w-4xl mx-auto space-y-8 pb-12">
                    <div className="space-y-2 px-2">
                      <h3 className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
                        <Truck className="h-5 w-5 text-primary" /> Condizioni di Fornitura
                      </h3>
                      <p className="text-xs text-muted-foreground font-medium">Definisci i termini temporali e le modalità della proposta.</p>
                    </div>

                    <Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-lg space-y-8">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-3">
                          <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Validità Offerta</Label>
                          <Select value={formData.validityMonths?.toString() || "1"} onValueChange={v => setFormData({...formData, validityMonths: parseInt(v)})}>
                            <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold">
                              <SelectValue placeholder="Seleziona..." />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="1">1 Mese (Standard)</SelectItem>
                              <SelectItem value="2">2 Mesi</SelectItem>
                              <SelectItem value="3">3 Mesi</SelectItem>
                              <SelectItem value="6">6 Mesi</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-3">
                          <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Tempi di Erogazione</Label>
                          <Input 
                            placeholder="es. Entro 15gg lavorativi..." 
                            className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold"
                            value={formData.deliveryTerms || ""}
                            onChange={e => setFormData({...formData, deliveryTerms: e.target.value})}
                          />
                        </div>
                      </div>
                      <div className="space-y-3">
                        <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Modalità di Pagamento</Label>
                        <Input 
                          placeholder="es. Bonifico Bancario / Assegno..." 
                          className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold"
                          value={formData.paymentTerms || ""}
                          onChange={e => setFormData({...formData, paymentTerms: e.target.value})}
                        />
                      </div>
                    </Card>

                    <div className="bg-blue-50 border border-blue-100 p-6 rounded-[2rem] flex items-start gap-4">
                      <div className="p-2 bg-white rounded-xl shadow-sm text-primary">
                        <Info className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs font-black text-blue-800 uppercase mb-1">Informazione</p>
                        <p className="text-[11px] text-blue-600 leading-relaxed font-medium">
                          Queste clausole verranno riportate testualmente nella sezione "Condizioni di Fornitura" del documento finale. 
                          La data di scadenza del preventivo verrà calcolata automaticamente sommando i mesi di validità alla data odierna.
                        </p>
                      </div>
                    </div>
                  </div>
                </ScrollArea>
              )}

              {wizardStep === 5 && (
                <ScrollArea className="h-full p-10">
                  <div className="max-w-4xl mx-auto space-y-10 pb-20">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                      <Card className="p-8 rounded-[2.5rem] bg-white border-none shadow-xl space-y-8">
                        <div className="space-y-2">
                          <h4 className="text-[11px] font-black uppercase text-primary flex items-center gap-2 tracking-widest border-b pb-2"><Percent className="h-4 w-4" /> Rettifiche Economiche</h4>
                          <p className="text-[10px] text-muted-foreground font-medium uppercase px-1">Applica sconti o maggiorazioni globali</p>
                        </div>
                        <div className="space-y-8">
                          <RadioGroup value={formData.adjustmentType || 'none'} onValueChange={(v:any)=>setFormData({...formData, adjustmentType: v})} className="grid grid-cols-3 gap-4">
                            <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center transition-all", formData.adjustmentType === 'none' ? "bg-primary text-white border-primary shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setFormData({...formData, adjustmentType:'none', adjustmentPercentage:0})}><Label className="text-[9px] font-black uppercase cursor-pointer">Nessuna</Label></div>
                            <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center transition-all", formData.adjustmentType === 'discount' ? "bg-green-600 text-white border-green-600 shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setFormData({...formData, adjustmentType:'discount'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Sconto</Label></div>
                            <div className={cn("p-4 border-2 rounded-2xl cursor-pointer text-center transition-all", formData.adjustmentType === 'surcharge' ? "bg-orange-600 text-white border-orange-600 shadow-lg" : "bg-slate-50 border-transparent")} onClick={()=>setFormData({...formData, adjustmentType:'surcharge'})}><Label className="text-[9px] font-black uppercase cursor-pointer">Maggior.</Label></div>
                          </RadioGroup>
                          {formData.adjustmentType !== 'none' && (
                            <div className="space-y-3 animate-in slide-in-from-top-2">
                              <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Percentuale Rettifica (%)</Label>
                              <Input type="number" value={formData.adjustmentPercentage || 0} onChange={e=>setFormData({...formData, adjustmentPercentage: parseFloat(e.target.value)||0})} className="h-14 rounded-2xl text-2xl font-black text-center border-none bg-slate-50 shadow-inner" />
                            </div>
                          )}
                        </div>
                      </Card>
                      <div className="p-10 rounded-[2.5rem] bg-primary text-white shadow-2xl space-y-8 flex flex-col justify-center">
                        <p className="text-[10px] font-black uppercase opacity-70 tracking-widest text-center">Riepilogo Finale Offerta</p>
                        <div className="space-y-6">
                          <div className="flex justify-between items-end border-b border-white/20 pb-4">
                            <div><p className="text-[9px] font-bold uppercase opacity-60">Tot. Imponibile Rett.</p><p className="text-2xl font-bold">€{adjustedTotal.toLocaleString('it-IT')}</p></div>
                            <div className="text-right"><p className="text-[9px] font-bold uppercase opacity-60">IVA Totale</p><p className="text-2xl font-bold">€{totalVat.toLocaleString('it-IT')}</p></div>
                          </div>
                          <div className="flex justify-between items-center pt-2">
                            <p className="text-xs font-black uppercase tracking-widest">Totale Lordo</p>
                            <p className="text-5xl font-black tracking-tighter">€{grandTotal.toLocaleString('it-IT')}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                    <Card className="p-8 bg-white rounded-[2.5rem] border-none shadow-xl space-y-4">
                      <div className="flex items-center gap-2 text-primary">
                        <MessageSquare className="h-4 w-4" />
                        <Label className="text-[11px] font-black uppercase tracking-widest">Note e Condizioni Particolari</Label>
                      </div>
                      <Textarea value={formData.notes || ""} onChange={e=>setFormData({...formData, notes: e.target.value})} placeholder="Specifica ulteriori dettagli non inclusi negli step precedenti..." className="min-h-[120px] rounded-[1.5rem] border-none bg-slate-50 shadow-inner p-6 text-base font-medium" />
                    </Card>
                  </div>
                </ScrollArea>
              )}
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
              <Button variant="ghost" onClick={() => wizardStep > 1 ? setStep(wizardStep - 1) : setIsNewQuoteOpen(false)} className="font-bold h-12 px-8 rounded-xl">
                {wizardStep === 1 ? "Annulla" : "Indietro"}
              </Button>
              <div className="flex gap-3">
                {wizardStep < 5 ? (
                  <Button onClick={handleNextStep} className="font-black h-12 px-12 rounded-xl gap-2 shadow-lg">
                    Prosegui <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button onClick={handleSaveQuote} className="font-black h-12 px-12 rounded-xl bg-primary text-white shadow-xl shadow-primary/20 gap-2 hover:scale-105 transition-transform">
                    {editingQuoteId ? 'Salva Modifiche' : 'Emetti Proposta'} <CheckCircle2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Visualizzazione Preventivo */}
        <Dialog open={!!viewingQuote} onOpenChange={(open) => !open && setViewingQuote(null)}>
          <DialogContent className="sm:max-w-[1100px] h-[95vh] flex flex-col p-0 overflow-hidden rounded-[2.5rem] border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm"><FileText className="h-8 w-8" /></div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight uppercase">{viewingQuote?.id}</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary mt-1 tracking-widest">Proposta Commerciale Prestazione Servizi</DialogDescription>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" className="rounded-xl font-black text-[10px] uppercase gap-2 h-10 px-5 shadow-sm bg-white" onClick={handleGenerateQuoteDocument}>
                    <FileText className="h-4 w-4" /> Genera Documento
                  </Button>
                  <Badge className="bg-orange-600 text-white font-black uppercase text-[10px] px-4 py-1.5 rounded-full flex items-center shadow-sm">{viewingQuote?.status}</Badge>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-slate-200/50">
              <div className="p-10 flex flex-col items-center pb-20">
                <div id="quote-preview-pdf" className="w-full max-w-[210mm] bg-white shadow-2xl p-[10mm] min-h-[297mm] text-slate-800 flex flex-col font-serif relative box-border">
                  <div className="flex justify-between items-start border-b-2 border-primary pb-8 mb-10">
                    <div className="space-y-2">
                      {currentLogo && <img src={currentLogo} alt="Logo" width="160" className="mb-4 object-contain" />}
                      <h2 className="text-2xl font-black text-primary uppercase leading-tight">{companySettings.name}</h2>
                      <div className="text-[9px] font-medium leading-relaxed text-slate-500 max-w-[300px]">
                        Sede Legale: {companySettings.legalAddress} {companySettings.zip} {companySettings.city} ({companySettings.province})<br />
                        P.IVA {companySettings.vatNumber} - Numero Verde {companySettings.phone}<br />
                        Email: {companySettings.email} - Web: {companySettings.website}
                      </div>
                    </div>
                    <div className="text-right space-y-1">
                      <h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900 leading-none">Proposta Commerciale</h1>
                      <p className="text-sm font-black text-primary uppercase">Offerta: {viewingQuote?.id}</p>
                      <p className="text-[10px] font-bold text-slate-400">Data Emissione: {viewingQuote?.createdAt && format(parseISO(viewingQuote.createdAt), 'dd-MM-yyyy')}</p>
                      <p className="text-[10px] font-bold text-red-500 uppercase">Valido fino al: {viewingQuote?.expiryDate && format(parseISO(viewingQuote.expiryDate), 'dd-MM-yyyy')}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-12 mb-12">
                    <div className="space-y-3">
                      <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Spett.le Committente</h3>
                      <div className="space-y-1">
                        <p className="text-lg font-black text-slate-800 uppercase">{viewingQuote?.clientName}</p>
                        <p className="text-[10px] font-medium text-slate-600">{viewingQuote?.address}, {viewingQuote?.city} ({viewingQuote?.province})</p>
                        <p className="text-[10px] font-medium text-slate-600">P.IVA / C.F.: {viewingQuote?.vatNumber}</p>
                        <p className="text-[10px] font-medium text-slate-600">Email: {viewingQuote?.email}</p>
                      </div>
                    </div>
                    <div className="space-y-3 text-right">
                      <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Riferimento Vinsystem</h3>
                      {(() => {
                        const creator = users.find(u => u.id === viewingQuote?.createdBy);
                        return (
                          <>
                            <p className="text-sm font-black text-slate-800 uppercase">{creator?.name}</p>
                            <p className="text-[9px] font-medium text-slate-400 lowercase">{creator?.email}</p>
                            {creator?.phone && <p className="text-[9px] font-medium text-slate-400">{creator?.phone}</p>}
                            <p className="text-[10px] font-medium text-slate-500 mt-1">{companySettings.name} - Divisione Commerciale</p>
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  <div className="flex-1 space-y-8 mb-12">
                    <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Servizi e Prestazioni</h3>
                    <div className="border rounded-xl overflow-hidden shadow-sm">
                      <Table>
                        <TableHeader className="bg-slate-50">
                          <TableRow>
                            <TableHead className="font-black text-[9px] uppercase text-slate-700 py-4">Descrizione Servizio / Prestazione</TableHead>
                            <TableHead className="font-black text-[9px] uppercase text-center text-slate-700">Quantità</TableHead>
                            <TableHead className="font-black text-[9px] uppercase text-right text-slate-700">Prezzo Un.</TableHead>
                            <TableHead className="font-black text-[9px] uppercase text-right text-slate-700 pr-6">Totale Riga</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {viewingQuote?.items?.map((item, idx) => {
                            const billableQty = item.trainees && item.trainees.length > 0 ? item.trainees.filter(t => !t.isFree).length : (item.qty || 1);
                            const adjType = viewingQuote.adjustmentType || 'none';
                            const adjPerc = viewingQuote.adjustmentPercentage || 0;
                            const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);
                            const itemAdjustedTotal = (item.price * billableQty) * adjFactor;

                            return (
                              <TableRow key={idx} className="border-b border-slate-100" style={{ pageBreakInside: 'avoid' }}>
                                <TableCell className="py-4">
                                  <p className="font-black text-[11px] uppercase text-slate-800 leading-tight mb-1">{item.name}</p>
                                  {(item.description || item.itemNotes) && (
                                    <div className="space-y-1">
                                      {item.description && <p className="text-[9px] text-slate-500 italic leading-relaxed">{item.description}</p>}
                                      {item.itemNotes && <p className="text-[9px] text-primary font-bold leading-relaxed">{item.itemNotes}</p>}
                                    </div>
                                  )}
                                </TableCell>
                                <TableCell className="text-center font-bold text-xs">{item.qty}</TableCell>
                                <TableCell className="text-right font-medium text-xs">€{item.price.toLocaleString('it-IT')}</TableCell>
                                <TableCell className="text-right font-black text-primary text-xs pr-6">€{itemAdjustedTotal.toLocaleString('it-IT')}</TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-12 mb-16 page-break-avoid">
                    <div className="space-y-4">
                      <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Condizioni di Fornitura</h3>
                      <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 text-[10px] leading-relaxed text-slate-600 space-y-2">
                        <p>• <strong>Validità Offerta:</strong> {viewingQuote?.validityMonths || 1} Mese/i dalla data di emissione.</p>
                        <p>• <strong>Tempi di Erogazione:</strong> {viewingQuote?.deliveryTerms || 'Da concordare'}.</p>
                        <p>• <strong>Modalità di Pagamento:</strong> {viewingQuote?.paymentTerms || 'Bonifico Bancario / Assegno'}.</p>
                        <p>• <strong>Regime Fiscale:</strong> I prezzi si intendono al netto di IVA.</p>
                        {viewingQuote?.notes && (
                          <div className="mt-4 pt-4 border-t border-dashed border-slate-300">
                            <p className="font-black text-slate-800 mb-1 uppercase text-[9px]">Note Specifiche:</p>
                            <p className="italic leading-relaxed">{viewingQuote.notes}</p>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="space-y-3 bg-slate-50 p-8 rounded-[2.5rem] border border-slate-200 shadow-inner h-fit self-end">
                      <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                        <span>Totale Imponibile</span>
                        <span>€{viewingQuote?.value?.toLocaleString('it-IT')}</span>
                      </div>
                      <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                        <span>IVA Totale</span>
                        <span>
                          {(() => {
                            const adjType = viewingQuote?.adjustmentType || 'none';
                            const adjPerc = viewingQuote?.adjustmentPercentage || 0;
                            const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);
                            const vats = (viewingQuote?.items || []).reduce((acc, it) => {
                              const billableCount = (it.trainees && it.trainees.length > 0) ? it.trainees.filter(t => !t.isFree).length : (it.qty || 1);
                              const itemTaxable = (it.price * billableCount) * adjFactor;
                              return acc + (itemTaxable * (it.taxRate || 0) / 100);
                            }, 0);
                            return `€${vats.toLocaleString('it-IT')}`;
                          })()}
                        </span>
                      </div>
                      <div className="h-px bg-slate-300 my-2"></div>
                      <div className="flex justify-between text-xl font-black text-primary">
                        <span>TOTALE OFFERTA</span>
                        <span>
                          {(() => {
                            const taxable = viewingQuote?.value || 0;
                            const adjType = viewingQuote?.adjustmentType || 'none';
                            const adjPerc = viewingQuote?.adjustmentPercentage || 0;
                            const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);
                            const vats = (viewingQuote?.items || []).reduce((acc, it) => {
                              const billableCount = (it.trainees && it.trainees.length > 0) ? it.trainees.filter(t => !t.isFree).length : (it.qty || 1);
                              const itemTaxable = (it.price * billableCount) * adjFactor;
                              return acc + (itemTaxable * (it.taxRate || 0) / 100);
                            }, 0);
                            return `€${(taxable + vats).toLocaleString('it-IT')}`;
                          })()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200 page-break-avoid">
                    <div className="flex-1">
                      <p className="text-[9px] font-black uppercase text-slate-400 mb-16 tracking-widest text-center">Il Cliente (Per Accettazione)</p>
                      <div className="h-px w-full bg-slate-200" />
                    </div>
                    <div className="flex-1 text-right">
                      <p className="text-[9px] font-black uppercase text-slate-400 mb-16 tracking-widest">Per {companySettings.name}</p>
                      {(() => {
                        const creator = users.find(u => u.id === viewingQuote?.createdBy);
                        return (
                          <>
                            <p className="text-sm font-black text-slate-800 uppercase">{creator?.name}</p>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              </div>
              <ScrollBar orientation="vertical" />
            </ScrollArea>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0">
              <Button variant="outline" className="font-black rounded-2xl px-10 h-12 uppercase text-[10px] tracking-widest" onClick={() => setViewingQuote(null)}>Chiudi Anteprima</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}