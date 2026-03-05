
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useMemo, useState, useEffect } from "react";
import { format, isAfter, isBefore, addDays, parseISO } from "date-fns";
import { CalendarDays, Wallet, Briefcase, FileWarning, Clock, User, Plus, Search, Check, Info } from "lucide-react";
import { MOCK_USERS } from "@/lib/mock-data";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Contract } from "@/lib/types";

export default function ScadenzarioPage() {
  const { jobs, addJob } = useJobs();
  const { clients } = useClients();
  const { services: catalogServices } = useServices();
  const { toast } = useToast();
  const [isMounted, setIsMounted] = useState(false);

  // New Deadline State
  const [isNewDeadlineOpen, setIsNewDeadlineOpen] = useState(false);
  const [clientSearch, setClientSearch] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [deadlineDate, setDeadlineDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const filteredClients = useMemo(() => {
    return clients.filter(c => 
      c.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
      c.vatNumber.includes(clientSearch)
    );
  }, [clients, clientSearch]);

  const handleCreateDeadline = () => {
    if (!selectedClientId || !selectedServiceId || !deadlineDate) {
      toast({ title: "Attenzione", description: "Compila tutti i campi obbligatori.", variant: "destructive" });
      return;
    }

    const client = clients.find(c => c.id === selectedClientId);
    const service = catalogServices.find(s => s.id === selectedServiceId);

    const newJob: Contract = {
      id: `SCH-${Date.now()}`,
      clientId: selectedClientId,
      title: `Scadenza: ${service?.name}`,
      status: 'active',
      type: 'manutenzione/scadenza',
      startDate: format(new Date(), 'yyyy-MM-dd'),
      endDate: deadlineDate,
      value: service?.price || 0,
      items: [{
        serviceId: selectedServiceId,
        name: service?.name || "Servizio",
        qty: 1,
        price: service?.price || 0,
        taxRate: service?.taxRate || 22,
        status: 'pending'
      }],
      clauses: [],
      paymentStatus: 'non_saldato',
      createdBy: "1" // Marco Rossi
    };

    addJob(newJob);
    toast({ title: "Scadenza Creata", description: `Programmata per ${client?.name}` });
    setIsNewDeadlineOpen(false);
    resetModal();
  };

  const resetModal = () => {
    setSelectedClientId(null);
    setSelectedServiceId(null);
    setClientSearch("");
    setDeadlineDate(format(new Date(), 'yyyy-MM-dd'));
  };

  // 1. Scadenze Rate Pagamenti
  const paymentDeadlines = useMemo(() => {
    const deadlines: Array<{ date: string; amount: number; client: string; contractId: string; status: 'overdue' | 'upcoming' }> = [];
    
    jobs.forEach(job => {
      if (job.installments && job.installments.length > 0) {
        const client = clients.find(c => c.id === job.clientId);
        job.installments.forEach(inst => {
          const instDate = parseISO(inst.date);
          const now = new Date();
          
          if (job.paymentStatus !== 'saldato') {
            deadlines.push({
              date: inst.date,
              amount: inst.amount,
              client: client?.name || "Cliente Sconosciuto",
              contractId: job.id,
              status: isBefore(instDate, now) ? 'overdue' : 'upcoming'
            });
          }
        });
      }
    });

    return deadlines.sort((a, b) => a.date.localeCompare(b.date));
  }, [jobs, clients]);

  // 2. Contratti in Scadenza (Prossimi 60 giorni)
  const contractExpirations = useMemo(() => {
    const now = new Date();
    const threshold = addDays(now, 60);

    return jobs
      .filter(job => job.status === 'active')
      .map(job => {
        const client = clients.find(c => c.id === job.clientId);
        const endDate = parseISO(job.endDate);
        return {
          id: job.id,
          client: client?.name || "Cliente Sconosciuto",
          endDate: job.endDate,
          isUrgent: isBefore(endDate, threshold)
        };
      })
      .filter(item => isAfter(parseISO(item.endDate), now))
      .sort((a, b) => a.endDate.localeCompare(b.endDate));
  }, [jobs, clients]);

  // 3. Lavorazioni Operative Pendenti (Scadenze Servizi)
  const pendingWorkItems = useMemo(() => {
    const items: Array<{ 
      name: string; 
      client: string; 
      contractId: string; 
      status: string; 
      deadline: string;
      assignedTo?: string;
    }> = [];
    
    jobs.forEach(job => {
      if (job.status === 'active' && job.items) {
        const client = clients.find(c => c.id === job.clientId);
        job.items.forEach(item => {
          if (item.status !== 'completed') {
            items.push({
              name: item.name,
              client: client?.name || "Cliente Sconosciuto",
              contractId: job.id,
              status: item.status || 'pending',
              deadline: job.endDate, 
              assignedTo: item.assignedTo
            });
          }
        });
      }
    });

    return items.sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [jobs, clients]);

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Scadenzario Centrale</h1>
            <p className="text-muted-foreground">Monitoraggio integrato di servizi, contratti e flussi finanziari.</p>
          </div>
          <div className="flex items-center gap-2">
            <Dialog open={isNewDeadlineOpen} onOpenChange={setIsNewDeadlineOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2 bg-primary font-bold shadow-lg">
                  <Plus className="h-4 w-4" /> Crea Scadenza
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <CalendarDays className="h-5 w-5 text-primary" /> Nuova Scadenza Programmata
                  </DialogTitle>
                  <DialogDescription>Associa un cliente e un servizio per creare un promemoria operativo.</DialogDescription>
                </DialogHeader>
                <div className="space-y-6 py-4">
                  <div className="space-y-2">
                    <Label className="font-bold">1. Seleziona Cliente</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input 
                        placeholder="Cerca per ragione sociale..." 
                        className="pl-9"
                        value={clientSearch}
                        onChange={(e) => setClientSearch(e.target.value)}
                      />
                    </div>
                    <ScrollArea className="h-[150px] border rounded-md mt-2 p-2 bg-slate-50/50">
                      <div className="space-y-1">
                        {filteredClients.map(client => (
                          <button 
                            key={client.id} 
                            onClick={() => setSelectedClientId(client.id)}
                            className={`w-full flex items-center justify-between p-2 text-xs rounded transition-colors ${selectedClientId === client.id ? 'bg-primary text-white' : 'hover:bg-muted text-slate-700'}`}
                          >
                            <span className="font-medium">{client.name}</span>
                            {selectedClientId === client.id && <Check className="h-3 w-3" />}
                          </button>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="font-bold">2. Servizio</Label>
                      <Select value={selectedServiceId || ""} onValueChange={setSelectedServiceId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Scegli servizio..." />
                        </SelectTrigger>
                        <SelectContent>
                          {catalogServices.map(s => (
                            <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="font-bold">3. Data Scadenza</Label>
                      <Input type="date" value={deadlineDate} onChange={(e) => setDeadlineDate(e.target.value)} />
                    </div>
                  </div>
                </div>
                <DialogFooter className="bg-slate-50 -mx-6 -mb-6 p-6">
                  <Button variant="ghost" onClick={() => setIsNewDeadlineOpen(false)}>Annulla</Button>
                  <Button className="px-8 font-bold" onClick={handleCreateDeadline} disabled={!selectedClientId || !selectedServiceId}>
                    Crea Scadenza
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <div className="p-3 bg-primary/10 rounded-2xl hidden md:block">
              <CalendarDays className="h-8 w-8 text-primary" />
            </div>
          </div>
        </div>

        <Tabs defaultValue="operativo" className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm gap-2">
            <TabsTrigger value="operativo" className="gap-2 px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Briefcase className="h-4 w-4" /> Scadenze Servizi
            </TabsTrigger>
            <TabsTrigger value="pagamenti" className="gap-2 px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Wallet className="h-4 w-4" /> Scadenzario Incassi
            </TabsTrigger>
            <TabsTrigger value="contratti" className="gap-2 px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <FileWarning className="h-4 w-4" /> Fine Rapporti
            </TabsTrigger>
          </TabsList>

          <TabsContent value="operativo">
            <Card className="border-none shadow-sm overflow-hidden bg-white">
              <CardHeader className="bg-blue-50/30 border-b">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Clock className="h-5 w-5 text-blue-600" /> Pipeline Servizi e Lavorazioni
                </CardTitle>
                <CardDescription>Visualizzazione dei servizi in attesa di completamento ordinati per priorità di scadenza.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/50">
                      <TableHead className="font-bold">Scadenza Servizio</TableHead>
                      <TableHead className="font-bold">Descrizione Servizio</TableHead>
                      <TableHead className="font-bold">Cliente</TableHead>
                      <TableHead className="font-bold">Assegnato A</TableHead>
                      <TableHead className="font-bold">Protocollo</TableHead>
                      <TableHead className="text-right font-bold">Stato</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingWorkItems.map((item, idx) => {
                      const assignee = MOCK_USERS.find(u => u.id === item.assignedTo);
                      const isExpired = isBefore(parseISO(item.deadline), new Date());
                      
                      return (
                        <TableRow key={idx} className="hover:bg-slate-50/30">
                          <TableCell className={`font-bold text-sm ${isExpired ? 'text-destructive' : ''}`}>
                            {format(parseISO(item.deadline), 'dd/MM/yyyy')}
                          </TableCell>
                          <TableCell className="font-medium text-sm">{item.name}</TableCell>
                          <TableCell className="text-xs">{item.client}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2 text-[11px]">
                              <User className="h-3 w-3 text-muted-foreground" />
                              {assignee?.name || <span className="italic text-muted-foreground">Non assegnato</span>}
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-[10px] text-muted-foreground">{item.contractId}</TableCell>
                          <TableCell className="text-right">
                            <Badge variant={item.status === 'in_progress' ? 'default' : 'outline'} className="uppercase text-[9px] font-black">
                              {item.status.replace('_', ' ')}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {pendingWorkItems.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="h-48 text-center">
                          <div className="flex flex-col items-center gap-2 text-muted-foreground">
                            <Briefcase className="h-8 w-8 opacity-20" />
                            <p className="italic text-sm">Nessuna lavorazione operativa pendente.</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="pagamenti">
            <Card className="border-none shadow-sm overflow-hidden bg-white">
              <CardHeader className="bg-slate-50/50 border-b">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Wallet className="h-5 w-5 text-green-600" /> Prossime Rate in Incasso
                </CardTitle>
                <CardDescription>Pianificazione dei pagamenti rateali attivi e monitoraggio dei ritardi.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/50">
                      <TableHead className="font-bold">Data Scadenza</TableHead>
                      <TableHead className="font-bold">Cliente</TableHead>
                      <TableHead className="font-bold text-right">Importo Rata</TableHead>
                      <TableHead className="font-bold">Protocollo Rif.</TableHead>
                      <TableHead className="text-right font-bold">Stato</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paymentDeadlines.map((p, idx) => (
                      <TableRow key={idx} className="hover:bg-slate-50/30">
                        <TableCell className={`font-bold ${p.status === 'overdue' ? 'text-destructive' : ''}`}>
                          {format(parseISO(p.date), 'dd/MM/yyyy')}
                        </TableCell>
                        <TableCell className="text-sm font-medium">{p.client}</TableCell>
                        <TableCell className="text-right font-black text-primary">€{p.amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>
                        <TableCell className="font-mono text-[10px] text-muted-foreground">{p.contractId}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant={p.status === 'overdue' ? 'destructive' : 'secondary'} className="uppercase text-[9px] font-black">
                            {p.status === 'overdue' ? 'Scaduta' : 'In Arrivo'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                    {paymentDeadlines.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="h-48 text-center text-muted-foreground italic">
                          Nessuna rata di pagamento programmata.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="contratti">
            <Card className="border-none shadow-sm overflow-hidden bg-white">
              <CardHeader className="bg-orange-50/30 border-b">
                <CardTitle className="text-lg flex items-center gap-2">
                  <FileWarning className="h-5 w-5 text-orange-600" /> Fine Validità Contrattuale
                </CardTitle>
                <CardDescription>Monitoraggio dei contratti prossimi alla scadenza per la pianificazione dei rinnovi.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/50">
                      <TableHead className="font-bold">Fine Rapporto</TableHead>
                      <TableHead className="font-bold">Cliente</TableHead>
                      <TableHead className="font-bold">Protocollo</TableHead>
                      <TableHead className="text-right font-bold">Urgenza</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contractExpirations.map((exp) => (
                      <TableRow key={exp.id} className="hover:bg-slate-50/30">
                        <TableCell className="font-bold text-orange-600">{format(parseISO(exp.endDate), 'dd/MM/yyyy')}</TableCell>
                        <TableCell className="text-sm font-medium">{exp.client}</TableCell>
                        <TableCell className="font-mono text-[11px] text-muted-foreground">{exp.id}</TableCell>
                        <TableCell className="text-right">
                          {exp.isUrgent ? (
                            <Badge className="bg-orange-600 text-white animate-pulse font-black text-[9px]">RINNOVO URGENTE</Badge>
                          ) : (
                            <Badge variant="outline" className="font-black text-[9px]">STANDARD</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                    {contractExpirations.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="h-48 text-center text-muted-foreground italic">
                          Nessun contratto in scadenza nei prossimi 60 giorni.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
