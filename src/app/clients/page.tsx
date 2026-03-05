"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Plus, Mail, Phone, Building2, User, Settings2, Briefcase, Eye, ClipboardCheck, FlaskConical, Droplets, Pizza, Calendar, Thermometer, Printer, FileDown, Loader2, MessageSquare } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState, useMemo, useEffect } from "react";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Client, InspectionReport, Contract } from "@/lib/types";
import ClientForm from "@/components/clients/ClientForm";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useJobs } from "@/lib/contexts/JobsContext";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { downloadPdf } from "@/lib/pdf-export";
import { format } from "date-fns";

export default function ClientsPage() {
  const { clients, addClient, updateClient } = useClients();
  const { jobs } = useJobs();
  const { users } = useUsers();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [reports, setReports] = useState<InspectionReport[]>([]);
  const [viewingReport, setViewingReport] = useState<InspectionReport | null>(null);
  const [viewingContract, setViewingContract] = useState<Contract | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const logo = PlaceHolderImages.find(img => img.id === 'chemichal-logo');

  useEffect(() => {
    setIsMounted(true);
    const savedReports = localStorage.getItem('vinsystem_inspection_reports');
    if (savedReports) {
      try {
        setReports(JSON.parse(savedReports));
      } catch (e) {
        console.error("Errore caricamento verbali", e);
      }
    }
  }, []);

  const [formData, setFormData] = useState<Partial<Client>>({
    name: "",
    legalRepresentative: "",
    vatNumber: "",
    address: "",
    city: "",
    province: "",
    isLegalSameAsOperating: true,
    legalAddress: "",
    legalCity: "",
    legalProvince: "",
    pec: "",
    sdi: "",
    email: "",
    phone: "",
    assignedUserIds: [],
  });

  const filteredClients = useMemo(() => {
    return clients.filter(c => 
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.vatNumber.includes(searchQuery)
    );
  }, [clients, searchQuery]);

  const handleSaveClient = () => {
    if (!formData.name || !formData.vatNumber || !formData.email) {
      toast({
        title: "Attenzione",
        description: "Compila i campi obbligatori (Ragione Sociale, P.IVA, Email).",
        variant: "destructive"
      });
      return;
    }

    const clientData: Client = {
      id: selectedClient?.id || `CLI-${Date.now()}`,
      name: formData.name!,
      legalRepresentative: formData.legalRepresentative || "",
      vatNumber: formData.vatNumber!,
      address: formData.address || "",
      city: formData.city || "",
      province: formData.province || "",
      isLegalSameAsOperating: formData.isLegalSameAsOperating || false,
      legalAddress: formData.isLegalSameAsOperating ? formData.address : formData.legalAddress,
      legalCity: formData.isLegalSameAsOperating ? formData.city : formData.legalCity,
      legalProvince: formData.isLegalSameAsOperating ? formData.province : formData.legalProvince,
      pec: formData.pec || "",
      sdi: formData.sdi || "",
      email: formData.email!,
      phone: formData.phone || "",
      contractIds: selectedClient?.contractIds || [],
      assignedUserIds: formData.assignedUserIds || [],
      createdAt: selectedClient?.createdAt || format(new Date(), 'yyyy-MM-dd'),
    };

    if (selectedClient) {
      updateClient(selectedClient.id, clientData);
      toast({ title: "Anagrafica Aggiornata", description: `Dati di ${clientData.name} salvati correttamente.` });
      setIsManageModalOpen(false);
    } else {
      addClient(clientData);
      toast({ title: "Cliente Registrato", description: `L'anagrafica di ${clientData.name} è stata salvata con successo.` });
      setIsAddModalOpen(false);
    }
    
    setFormData({
      name: "",
      legalRepresentative: "",
      vatNumber: "",
      address: "",
      city: "",
      province: "",
      isLegalSameAsOperating: true,
      legalAddress: "",
      legalCity: "",
      legalProvince: "",
      pec: "",
      sdi: "",
      email: "",
      phone: "",
      assignedUserIds: [],
    });
    setSelectedClient(null);
  };

  const openManageModal = (client: Client) => {
    setSelectedClient(client);
    setFormData({ ...client });
    setIsManageModalOpen(true);
  };

  const clientLavorazioni = useMemo(() => {
    if (!selectedClient) return [];
    return jobs.filter(j => j.clientId === selectedClient.id);
  }, [selectedClient, jobs]);

  const clientReports = useMemo(() => {
    if (!selectedClient) return [];
    const clientContractIds = clientLavorazioni.map(j => j.id);
    return reports.filter(r => clientContractIds.includes(r.contractId));
  }, [selectedClient, clientLavorazioni, reports]);

  const contractFinancials = useMemo(() => {
    if (!viewingContract || !viewingContract.items) return { subtotal: 0, tax: 0 };
    return viewingContract.items.reduce((acc, item) => {
      const lineSubtotal = item.price * item.qty;
      acc.subtotal += lineSubtotal;
      acc.tax += (lineSubtotal * (item.taxRate / 100));
      return acc;
    }, { subtotal: 0, tax: 0 });
  }, [viewingContract]);

  const handleDownloadReportPdf = async () => {
    if (!viewingReport) return;
    setIsExporting(true);
    await downloadPdf('client-report-preview', `Verbale_${viewingReport.id}.pdf`);
    setIsExporting(false);
  };

  const handleDownloadContractPdf = async () => {
    if (!viewingContract) return;
    setIsExporting(true);
    await downloadPdf('client-contract-preview', `Contratto_${viewingContract.id}.pdf`);
    setIsExporting(false);
  };

  const handleShareReportWhatsApp = async () => {
    if (!selectedClient || !viewingReport) return;
    setIsExporting(true);
    await downloadPdf('client-report-preview', `Verbale_${viewingReport.id}.pdf`);
    setIsExporting(false);
    const text = `Gentile cliente, le inviamo il verbale tecnico ${viewingReport.id} del ${viewingReport.date}. Restiamo a disposizione. Saluti Chemichal SpA`;
    const url = `https://wa.me/${selectedClient.phone.replace(/\s+/g, '')}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
    toast({ title: "Invio avviato", description: "Il PDF è pronto. Allegalo ora nella chat WhatsApp." });
  };

  const handleShareContractWhatsApp = async () => {
    if (!selectedClient || !viewingContract) return;
    setIsExporting(true);
    await downloadPdf('client-contract-preview', `Contratto_${viewingContract.id}.pdf`);
    setIsExporting(false);
    const text = `Gentile cliente, le inviamo il contratto ${viewingContract.id}. Restiamo a disposizione per ogni chiarimento. Saluti Chemichal SpA`;
    const url = `https://wa.me/${selectedClient.phone.replace(/\s+/g, '')}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
    toast({ title: "Invio avviato", description: "Il PDF è pronto. Allegalo ora nella chat WhatsApp." });
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Anagrafica Clienti</h1>
            <p className="text-muted-foreground">Gestisci il database centralizzato dei tuoi clienti e prospect.</p>
          </div>

          <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" /> Nuovo Cliente
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[800px] max-h-[90vh] flex flex-col p-0 overflow-hidden">
              <DialogHeader className="p-6 border-b">
                <DialogTitle className="flex items-center gap-2 text-2xl">
                  <Building2 className="h-6 w-6 text-primary" /> Nuova Anagrafica Cliente
                </DialogTitle>
              </DialogHeader>
              <div className="flex-1 overflow-y-auto p-6">
                <ClientForm formData={formData} setFormData={setFormData} />
              </div>
              <DialogFooter className="p-6 border-t bg-muted/20">
                <Button variant="ghost" onClick={() => setIsAddModalOpen(false)}>Annulla</Button>
                <Button className="px-8 font-bold" onClick={handleSaveClient}>Salva Cliente</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <Card className="shadow-sm border-none">
          <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <CardTitle>Clienti Registrati</CardTitle>
              <CardDescription>Elenco completo delle aziende e contatti nel sistema.</CardDescription>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                className="pl-10" 
                placeholder="Cerca per nome o P.IVA..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome Azienda</TableHead>
                  <TableHead>P. IVA / C.F.</TableHead>
                  <TableHead>Referenti Assegnati</TableHead>
                  <TableHead>Contatti</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClients.map((client) => (
                  <TableRow key={client.id}>
                    <TableCell className="font-semibold">{client.name}</TableCell>
                    <TableCell className="font-mono text-xs">{client.vatNumber}</TableCell>
                    <TableCell>
                      <div className="flex -space-x-2">
                        {(client.assignedUserIds || []).map(userId => {
                          const user = users.find(u => u.id === userId);
                          if (!user) return null;
                          return (
                            <Avatar key={userId} className="h-7 w-7 border-2 border-white ring-1 ring-slate-100">
                              <AvatarImage src={`https://picsum.photos/seed/${user.name}/50/50`} />
                              <AvatarFallback className="text-[10px]">{user.name[0]}</AvatarFallback>
                            </Avatar>
                          );
                        })}
                        {(!client.assignedUserIds || client.assignedUserIds.length === 0) && (
                          <span className="text-[10px] text-muted-foreground italic">Non assegnato</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Mail className="h-3 w-3" /> {client.email}
                        </span>
                        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Phone className="h-3 w-3" /> {client.phone}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => openManageModal(client)}>
                        <Settings2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredClients.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center text-muted-foreground italic">
                      Nessun cliente trovato per la ricerca effettuata.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Modal Gestione Cliente (Actions) */}
        <Dialog open={isManageModalOpen} onOpenChange={setIsManageModalOpen}>
          <DialogContent className="sm:max-w-[1000px] h-[85vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b">
              <DialogTitle className="flex items-center gap-2 text-2xl">
                <Building2 className="h-6 w-6 text-primary" /> 
                Gestione Cliente: {selectedClient?.name}
              </DialogTitle>
            </DialogHeader>
            
            <Tabs defaultValue="anagrafica" className="flex-1 flex flex-col min-h-0">
              <div className="px-6 border-b bg-muted/20">
                <TabsList className="bg-transparent border-none p-0 h-12 gap-6">
                  <TabsTrigger value="anagrafica" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2">
                    <User className="h-4 w-4" /> Dati Anagrafici
                  </TabsTrigger>
                  <TabsTrigger value="lavorazioni" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2">
                    <Briefcase className="h-4 w-4" /> Lavorazioni e Verbali
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="flex-1 overflow-hidden">
                <TabsContent value="anagrafica" className="h-full m-0 p-6 overflow-y-auto">
                  <ClientForm formData={formData} setFormData={setFormData} isEdit />
                  <div className="mt-8 flex justify-end gap-2">
                    <Button variant="ghost" onClick={() => setIsManageModalOpen(false)}>Annulla</Button>
                    <Button className="px-8 font-bold" onClick={handleSaveClient}>Salva Modifiche</Button>
                  </div>
                </TabsContent>

                <TabsContent value="lavorazioni" className="h-full m-0 p-0 overflow-hidden">
                  <ScrollArea className="h-full p-6">
                    <div className="space-y-10">
                      {/* GRUPPO 1: CONTRATTI */}
                      <section className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Briefcase className="h-5 w-5 text-primary" />
                            <h3 className="text-lg font-bold">Contratti</h3>
                          </div>
                          <Badge variant="secondary">{clientLavorazioni.length} Contratti</Badge>
                        </div>

                        <div className="border rounded-lg overflow-hidden bg-white shadow-sm">
                          <Table>
                            <TableHeader className="bg-muted/50">
                              <TableRow>
                                <TableHead className="font-bold text-[10px] uppercase">Protocollo</TableHead>
                                <TableHead className="font-bold text-[10px] uppercase">Oggetto</TableHead>
                                <TableHead className="font-bold text-[10px] uppercase">Tipo</TableHead>
                                <TableHead className="font-bold text-[10px] uppercase">Stato</TableHead>
                                <TableHead className="text-right font-bold text-[10px] uppercase">Importo</TableHead>
                                <TableHead className="text-right font-bold text-[10px] uppercase">Azioni</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {clientLavorazioni.map(job => (
                                <TableRow key={job.id}>
                                  <TableCell className="font-mono text-xs font-bold text-primary">{job.id}</TableCell>
                                  <TableCell className="font-medium text-sm">{job.title}</TableCell>
                                  <TableCell>
                                    <Badge variant="outline" className="text-[9px] uppercase">{job.type}</Badge>
                                  </TableCell>
                                  <TableCell>
                                    <Badge variant={job.status === 'active' ? 'default' : 'secondary'} className="capitalize text-[10px]">
                                      {job.status === 'active' ? 'In Corso' : 'Archiviato'}
                                    </Badge>
                                  </TableCell>
                                  <TableCell className="text-right font-bold text-sm">
                                    {isMounted ? `€${job.value.toLocaleString('it-IT', { minimumFractionDigits: 2 })}` : "..."}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setViewingContract(job)}>
                                      <Eye className="h-4 w-4" />
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              ))}
                              {clientLavorazioni.length === 0 && (
                                <TableRow>
                                  <TableCell colSpan={6} className="h-20 text-center text-muted-foreground italic text-xs">
                                    Nessun contratto attivo o storico trovato.
                                  </TableCell>
                                </TableRow>
                              )}
                            </TableBody>
                          </Table>
                        </div>
                      </section>

                      {/* GRUPPO 2: VERBALI ISPEZIONE */}
                      <section className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <ClipboardCheck className="h-5 w-5 text-orange-600" />
                            <h3 className="text-lg font-bold">Verbali Ispezione Tecnica</h3>
                          </div>
                          <Badge variant="secondary" className="bg-orange-100 text-orange-700">{clientReports.length} Verbali</Badge>
                        </div>

                        <div className="border rounded-lg overflow-hidden bg-white shadow-sm">
                          <Table>
                            <TableHeader className="bg-muted/50">
                              <TableRow>
                                <TableHead className="font-bold text-[10px] uppercase">ID Verbale</TableHead>
                                <TableHead className="font-bold text-[10px] uppercase">Data</TableHead>
                                <TableHead className="font-bold text-[10px] uppercase">Rif. Protocollo</TableHead>
                                <TableHead className="font-bold text-[10px] uppercase">Stato</TableHead>
                                <TableHead className="text-right font-bold text-[10px] uppercase">Azioni</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {clientReports.map(report => (
                                <TableRow key={report.id}>
                                  <TableCell className="font-mono text-xs font-black text-orange-600">{report.id}</TableCell>
                                  <TableCell className="text-xs font-medium">{report.date}</TableCell>
                                  <TableCell className="font-mono text-[10px] text-muted-foreground">{report.contractId}</TableCell>
                                  <TableCell>
                                    <Badge variant="outline" className="uppercase text-[9px] text-green-600 border-green-200">Finalizzato</Badge>
                                  </TableCell>
                                  <TableCell className="text-right">
                                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setViewingReport(report)}>
                                      <Eye className="h-4 w-4" />
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              ))}
                              {clientReports.length === 0 && (
                                <TableRow>
                                  <TableCell colSpan={5} className="h-20 text-center text-muted-foreground italic text-xs">
                                    Nessun verbale ispettivo emesso per questo cliente.
                                  </TableCell>
                                </TableRow>
                              )}
                            </TableBody>
                          </Table>
                        </div>
                      </section>
                    </div>
                  </ScrollArea>
                </TabsContent>
              </div>
            </Tabs>
          </DialogContent>
        </Dialog>

        {/* Modal Visualizzazione Verbale (da Clienti) */}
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
                    onClick={handleShareReportWhatsApp}
                    disabled={isExporting}
                  >
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageSquare className="h-4 w-4" />}
                    WhatsApp
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="gap-2" 
                    onClick={handleDownloadReportPdf}
                    disabled={isExporting}
                  >
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
                    Scarica PDF
                  </Button>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-10 bg-slate-100/50">
              <div id="client-report-preview" className="bg-white shadow-xl p-12 min-h-[1000px] border max-w-[700px] mx-auto text-slate-800">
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
                        <p className="font-bold">{selectedClient?.name}</p>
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
                            <FlaskConical className="h-3 w-3" /> Campionamenti Tamponi
                          </h4>
                          <Table className="border rounded-md overflow-hidden">
                            <TableHeader className="bg-slate-50"><TableRow className="h-8"><TableHead className="text-[9px] h-8">Analisi</TableHead><TableHead className="text-[9px] h-8">Ora</TableHead><TableHead className="text-[9px] h-8">Punto Prelievo</TableHead></TableRow></TableHeader>
                            <TableBody>{viewingReport.inspectionData.tamponi.map((t, idx) => (<TableRow key={idx} className="h-8"><TableCell className="text-[10px] font-bold py-1">{t.analysisName}</TableCell><TableCell className="text-[10px] py-1">{t.time}</TableCell><TableCell className="text-[10px] italic py-1">{t.pointDescription}</TableCell></TableRow>))}</TableBody>
                          </Table>
                        </div>
                      )}

                      {(viewingReport.inspectionData.prelieviAcqua?.length > 0) && (
                        <div className="space-y-2">
                          <h4 className="text-[10px] font-black uppercase tracking-widest text-blue-700 flex items-center gap-2">
                            <Droplets className="h-3 w-3" /> Campionamenti Acqua
                          </h4>
                          <Table className="border rounded-md overflow-hidden">
                            <TableHeader className="bg-slate-50"><TableRow className="h-8"><TableHead className="text-[9px] h-8">Tipologia</TableHead><TableHead className="text-[9px] h-8">Ora</TableHead><TableHead className="text-[9px] h-8">Temp.</TableHead><TableHead className="text-[9px] h-8">Punto Prelievo</TableHead></TableRow></TableHeader>
                            <TableBody>{viewingReport.inspectionData.prelieviAcqua.map((a, idx) => (<TableRow key={idx} className="h-8"><TableCell className="text-[10px] font-bold py-1">{a.analysisName}</TableCell><TableCell className="text-[10px] py-1">{a.time}</TableCell><TableCell className="text-[10px] font-bold text-blue-600 py-1">{a.temperature}°C</TableCell><TableCell className="text-[10px] italic py-1">{a.pointDescription}</TableCell></TableRow>))}</TableBody>
                          </Table>
                        </div>
                      )}

                      {(viewingReport.inspectionData.prelieviAlimenti?.length > 0) && (
                        <div className="space-y-2">
                          <h4 className="text-[10px] font-black uppercase tracking-widest text-orange-700 flex items-center gap-2">
                            <Pizza className="h-3 w-3" /> Campionamenti Alimenti
                          </h4>
                          <Table className="border rounded-md overflow-hidden">
                            <TableHeader className="bg-slate-50"><TableRow className="h-8"><TableHead className="text-[9px] h-8">Analisi</TableHead><TableHead className="text-[9px] h-8">Ora</TableHead><TableHead className="text-[9px] h-8">Punto Prelievo</TableHead></TableRow></TableHeader>
                            <TableBody>{viewingReport.inspectionData.prelieviAlimenti.map((al, idx) => (<TableRow key={idx} className="h-8"><TableCell className="text-[10px] font-bold py-1">{al.analysisName}</TableCell><TableCell className="text-[10px] py-1">{al.time}</TableCell><TableCell className="text-[10px] italic py-1">{al.pointDescription}</TableCell></TableRow>))}</TableBody>
                          </Table>
                        </div>
                      )}
                    </div>
                  )}

                  {viewingReport?.content && (
                    <div className="space-y-2">
                      <h3 className="text-[10px] font-black uppercase tracking-widest text-primary border-b">Note Tecniche</h3>
                      <div className="whitespace-pre-wrap text-[11px] leading-relaxed font-body text-slate-700">{viewingReport.content}</div>
                    </div>
                  )}
                </div>

                <div className="mt-24 grid grid-cols-2 gap-12 pt-12 border-t">
                  <div className="text-center"><p className="text-[8px] uppercase font-bold text-muted-foreground mb-4">L'Ispettore Tecnico</p><div className="border-b border-dashed border-slate-300 h-16 flex items-center justify-center"><span className="text-[10px] font-bold">Incaricato Chemichal</span></div></div>
                  <div className="text-center">
                    <p className="text-[8px] uppercase font-bold text-muted-foreground mb-4">Il Rappresentante Legale</p>
                    <div className="border-b border-dashed border-slate-300 h-16 flex items-center justify-center">
                       {viewingReport?.signature?.method === 'grafica' && viewingReport.signature.data ? (
                          <img src={viewingReport.signature.data} alt="Firma" className="max-h-12 object-contain" />
                       ) : viewingReport?.signature?.method === 'otp' ? (
                          <div className="text-[8px] text-center space-y-0.5"><p className="font-black">FIRMATA DIGITALMENTE</p><p>Data: {viewingReport.signature.otpDetails?.timestamp}</p><p>Tel: {viewingReport.signature.otpDetails?.phone}</p></div>
                       ) : null}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter className="p-6 border-t bg-card"><Button variant="ghost" onClick={() => setViewingReport(null)}>Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Visualizzazione Contratto (da Clienti) */}
        <Dialog open={!!viewingContract} onOpenChange={(open) => !open && setViewingContract(null)}>
          <DialogContent className="sm:max-w-[850px] max-h-[90vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b bg-card">
              <div className="flex items-center justify-between">
                <DialogTitle className="text-2xl font-black">Contratto {viewingContract?.id}</DialogTitle>
                <div className="flex gap-2">
                  <Badge variant={viewingContract?.status === 'active' ? 'default' : 'secondary'}>{viewingContract?.status?.toUpperCase()}</Badge>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="gap-2" 
                    onClick={handleShareContractWhatsApp}
                    disabled={isExporting}
                  >
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageSquare className="h-4 w-4" />}
                    WhatsApp
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="h-8 gap-2" 
                    onClick={handleDownloadContractPdf}
                    disabled={isExporting}
                  >
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
                    Scarica PDF
                  </Button>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-10 bg-slate-100/50">
               <div id="client-contract-preview" className="bg-white shadow-xl p-12 min-h-[1000px] border max-w-[700px] mx-auto text-slate-800 flex flex-col">
                  <div className="flex justify-between items-start border-b-2 border-primary pb-6 mb-8">
                    <div className="space-y-1">
                      {logo && (
                        <Image 
                          src={logo.imageUrl} 
                          alt={logo.description} 
                          width={180} 
                          height={60} 
                          className="mb-2 object-contain" 
                          data-ai-hint={logo.imageHint}
                        />
                      )}
                      <h2 className="text-2xl font-black text-primary uppercase">Chemichal S.p.A.</h2>
                      <p className="text-[10px] leading-relaxed">
                        Sede Legale: Vico III° Santa Sofia, snc 85032 Teana (PZ)<br />
                        Numero Verde 800980404 - chemichal.net - info@chemichal.net<br />
                        P.IVA 01787260767
                      </p>
                    </div>
                    <div className="text-right">
                      <h1 className="text-3xl font-black tracking-tighter uppercase">Contratto</h1>
                      <p className="text-sm font-bold text-muted-foreground">ID: {viewingContract?.id}</p>
                      <p className="text-xs">Data: {viewingContract?.startDate}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-12 mb-12">
                    <div className="space-y-3">
                      <h3 className="text-[10px] font-black uppercase tracking-widest text-primary border-b">Dati Committente</h3>
                      <div className="space-y-1">
                        <p className="text-sm font-black">{selectedClient?.name}</p>
                        <p className="text-xs">{selectedClient?.address}</p>
                        <p className="text-xs">{selectedClient?.city} ({selectedClient?.province})</p>
                        <p className="text-xs">P.IVA / CF: {selectedClient?.vatNumber}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex-1">
                    <h3 className="text-[10px] font-black uppercase tracking-widest text-primary mb-4">Servizi Inclusi</h3>
                    <Table>
                      <TableHeader>
                        <TableRow className="border-b-2">
                          <TableHead className="h-8 text-[10px] font-black">DESCRIZIONE</TableHead>
                          <TableHead className="h-8 text-[10px] font-black text-center">QTÀ</TableHead>
                          <TableHead className="h-8 text-[10px] font-black text-right">TOTALE</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {viewingContract?.items?.map((item, idx) => (
                          <TableRow key={idx} className="border-b">
                            <TableCell className="text-xs font-bold py-4">{item.name}</TableCell>
                            <TableCell className="text-xs text-center">{item.qty}</TableCell>
                            <TableCell className="text-xs text-right font-black">€{(item.price * item.qty * (1 + item.taxRate / 100)).toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  <div className="mt-12 space-y-4 bg-slate-50 p-6 border-t-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold">Totale Imponibile</span>
                      <span>€{isMounted ? contractFinancials.subtotal.toLocaleString('it-IT', { minimumFractionDigits: 2 }) : "..."}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold">Totale IVA</span>
                      <span>€{isMounted ? contractFinancials.tax.toLocaleString('it-IT', { minimumFractionDigits: 2 }) : "..."}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-black uppercase">Totale Contratto</span>
                      <span className="text-2xl font-black text-primary">€{isMounted ? (viewingContract?.value || 0).toLocaleString('it-IT', { minimumFractionDigits: 2 }) : "..."}</span>
                    </div>
                  </div>

                  <div className="mt-12 grid grid-cols-2 gap-12 pt-12 border-t">
                    <div></div>
                    <div className="space-y-4">
                      <p className="text-[8px] uppercase font-bold text-muted-foreground">Firma Committente</p>
                      <div className="min-h-24 border-b border-dashed flex flex-col items-center justify-center text-primary">
                        {viewingContract?.signature?.method === 'grafica' && viewingContract.signature.data ? (
                          <img src={viewingContract.signature.data} alt="Firma" className="max-h-20 object-contain" />
                        ) : viewingContract?.signature?.method === 'otp' ? (
                          <div className="text-[10px] text-center space-y-1">
                            <p className="font-black uppercase">Firmato Digitalmente (OTP)</p>
                            <p>Data: {viewingContract.signature.otpDetails?.timestamp}</p>
                            <p>Tel: {viewingContract.signature.otpDetails?.phone}</p>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
               </div>
            </div>
            <DialogFooter className="p-6 border-t bg-card"><Button variant="ghost" onClick={() => setViewingContract(null)}>Chiudi</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
