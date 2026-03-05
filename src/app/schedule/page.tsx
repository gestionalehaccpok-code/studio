"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useMemo, useState, useEffect } from "react";
import { format, isAfter, isBefore, addDays, parseISO } from "date-fns";
import { CalendarDays, Wallet, Briefcase, FileWarning, ArrowRight } from "lucide-react";

export default function ScadenzarioPage() {
  const { jobs } = useJobs();
  const { clients } = useClients();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // 1. Scadenze Rate Pagamenti
  const paymentDeadlines = useMemo(() => {
    const deadlines: Array<{ date: string; amount: number; client: string; contractId: string; status: 'overdue' | 'upcoming' }> = [];
    
    jobs.forEach(job => {
      if (job.installments && job.installments.length > 0) {
        const client = clients.find(c => c.id === job.clientId);
        job.installments.forEach(inst => {
          const instDate = parseISO(inst.date);
          const now = new Date();
          
          // Consideriamo "da pagare" se non saldato o parziale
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

  // 3. Lavorazioni Operative Pendenti
  const pendingWorkItems = useMemo(() => {
    const items: Array<{ name: string; client: string; contractId: string; status: string }> = [];
    
    jobs.forEach(job => {
      if (job.status === 'active' && job.items) {
        const client = clients.find(c => c.id === job.clientId);
        job.items.forEach(item => {
          if (item.status !== 'completed') {
            items.push({
              name: item.name,
              client: client?.name || "Cliente Sconosciuto",
              contractId: job.id,
              status: item.status || 'pending'
            });
          }
        });
      }
    });

    return items;
  }, [jobs, clients]);

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Scadenzario Centrale</h1>
            <p className="text-muted-foreground">Monitora pagamenti, scadenze contrattuali e avanzamento lavori.</p>
          </div>
          <div className="p-3 bg-primary/10 rounded-2xl">
            <CalendarDays className="h-8 w-8 text-primary" />
          </div>
        </div>

        <Tabs defaultValue="pagamenti" className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm gap-2">
            <TabsTrigger value="pagamenti" className="gap-2 px-6">
              <Wallet className="h-4 w-4" /> Scadenzario Incassi
            </TabsTrigger>
            <TabsTrigger value="contratti" className="gap-2 px-6">
              <FileWarning className="h-4 w-4" /> Fine Rapporti
            </TabsTrigger>
            <TabsTrigger value="operativo" className="gap-2 px-6">
              <Briefcase className="h-4 w-4" /> Lavorazioni Aperte
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pagamenti">
            <Card className="border-none shadow-sm overflow-hidden bg-white">
              <CardHeader className="bg-slate-50/50 border-b">
                <CardTitle className="text-lg">Prossime Rate in Incasso</CardTitle>
                <CardDescription>Pianificazione dei pagamenti rateali attivi.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="font-bold">Data Scadenza</TableHead>
                      <TableHead className="font-bold">Cliente</TableHead>
                      <TableHead className="font-bold text-right">Importo Rata</TableHead>
                      <TableHead className="font-bold">Protocollo Rif.</TableHead>
                      <TableHead className="text-right font-bold">Stato</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paymentDeadlines.map((p, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-bold">{format(parseISO(p.date), 'dd/MM/yyyy')}</TableCell>
                        <TableCell className="text-sm font-medium">{p.client}</TableCell>
                        <TableCell className="text-right font-black text-primary">€{p.amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</TableCell>
                        <TableCell className="font-mono text-[10px] text-muted-foreground">{p.contractId}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant={p.status === 'overdue' ? 'destructive' : 'secondary'} className="uppercase text-[9px]">
                            {p.status === 'overdue' ? 'Scaduta' : 'In Arrivo'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                    {paymentDeadlines.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="h-24 text-center text-muted-foreground italic">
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
                <CardTitle className="text-lg">Fine Validità Contrattuale</CardTitle>
                <CardDescription>Monitoraggio dei contratti prossimi alla scadenza per rinnovo.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="font-bold">Fine Rapporto</TableHead>
                      <TableHead className="font-bold">Cliente</TableHead>
                      <TableHead className="font-bold">Protocollo</TableHead>
                      <TableHead className="text-right font-bold">Urgenza</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contractExpirations.map((exp) => (
                      <TableRow key={exp.id}>
                        <TableCell className="font-bold text-red-600">{format(parseISO(exp.endDate), 'dd/MM/yyyy')}</TableCell>
                        <TableCell className="text-sm font-medium">{exp.client}</TableCell>
                        <TableCell className="font-mono text-[11px] text-muted-foreground">{exp.id}</TableCell>
                        <TableCell className="text-right">
                          {exp.isUrgent ? (
                            <Badge className="bg-orange-600 text-white animate-pulse">RINNOVO URGENTE</Badge>
                          ) : (
                            <Badge variant="outline">STANDARD</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                    {contractExpirations.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="h-24 text-center text-muted-foreground italic">
                          Nessun contratto in scadenza nei prossimi 60 giorni.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="operativo">
            <Card className="border-none shadow-sm overflow-hidden bg-white">
              <CardHeader className="bg-blue-50/30 border-b">
                <CardTitle className="text-lg">Pipeline Lavorazioni Operative</CardTitle>
                <CardDescription>Riepilogo dei servizi contrattuali ancora da completare.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="font-bold">Servizio / Analisi</TableHead>
                      <TableHead className="font-bold">Cliente</TableHead>
                      <TableHead className="font-bold">Protocollo Rif.</TableHead>
                      <TableHead className="text-right font-bold">Stato Avanzamento</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingWorkItems.map((item, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-bold text-sm">{item.name}</TableCell>
                        <TableCell className="text-xs">{item.client}</TableCell>
                        <TableCell className="font-mono text-[10px] text-muted-foreground">{item.contractId}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant={item.status === 'in_progress' ? 'default' : 'outline'} className="uppercase text-[9px]">
                            {item.status.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                    {pendingWorkItems.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="h-24 text-center text-muted-foreground italic">
                          Tutte le lavorazioni operative sono state completate.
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
