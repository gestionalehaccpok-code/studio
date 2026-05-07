
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  ClipboardList, 
  Clock, 
  CheckCircle2, 
  Users, 
  Briefcase, 
  TrendingUp, 
  AlertTriangle, 
  Activity,
  BarChart3,
  Calendar,
  ChevronRight,
  Zap,
  Timer,
  LayoutGrid,
  Filter,
  X
} from "lucide-react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser } from "@/firebase";
import { useMemo, useState, useEffect } from "react";
import { format, parseISO, differenceInDays, startOfMonth, endOfMonth, isWithinInterval, startOfDay, endOfDay } from "date-fns";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { 
  ChartContainer, 
  ChartTooltip, 
  ChartTooltipContent,
  type ChartConfig
} from "@/components/ui/chart";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, CartesianGrid, LabelList, Cell } from "recharts";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

const chartConfig = {
  value: {
    label: "Lavorazioni",
  },
} satisfies ChartConfig;

export default function OfficeAnalysisPage() {
  const { jobs } = useJobs();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  useEffect(() => {
    setIsMounted(true);
    const now = new Date();
    setStartDate(format(startOfMonth(now), 'yyyy-MM-dd'));
    setEndDate(format(endOfMonth(now), 'yyyy-MM-dd'));
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  // Accesso solo a superadmin
  useEffect(() => {
    if (isMounted && currentUserProfile && currentUserProfile.role !== 'superadmin') {
      router.push('/dashboard');
    }
  }, [isMounted, currentUserProfile, router]);

  const analysisData = useMemo(() => {
    if (!isMounted || !startDate || !endDate) return null;

    const start = startOfDay(parseISO(startDate));
    const end = endOfDay(parseISO(endDate));

    // Filtra contratti acquisiti nel periodo (stipula nel range)
    const periodContracts = jobs.filter(j => 
      (j.status === 'active' || j.status === 'archived') && 
      isWithinInterval(parseISO(j.startDate), { start, end })
    );

    const officeUsers = users.filter(u => u.role === 'ufficio' || u.role === 'superadmin');

    // Calcolo metriche globali
    const totalItems = periodContracts.reduce((acc, j) => acc + (j.items?.length || 0), 0);
    const completedItems = periodContracts.reduce((acc, j) => 
      acc + (j.items?.filter(it => it.status === 'completed').length || 0), 0
    );
    const suspendedItems = periodContracts.reduce((acc, j) => 
      acc + (j.items?.filter(it => it.status === 'suspended').length || 0), 0
    );

    // Calcolo tempi medi di completamento: Presa in carico -> Evasione
    let totalDaysToComplete = 0;
    let completedCount = 0;

    periodContracts.forEach(j => {
      j.items?.forEach(it => {
        if (it.status === 'completed') {
          // Troviamo i timestamp dei compiti completati nella checklist operativa della riga
          const checklist = it.operationalChecklist || [];
          const completionDates = checklist
            .filter(c => c.completed && c.completedAt)
            .map(c => {
              const [d, t] = c.completedAt!.split(' ');
              const [day, month, year] = d.split('-');
              return new Date(`${year}-${month}-${day}T${t}`);
            });

          if (completionDates.length > 0) {
            const latestCompletion = new Date(Math.max(...completionDates.map(d => d.getTime())));
            
            /**
             * LOGICA PRESA IN CARICO:
             * Poiché non abbiamo un timestamp di 'assegnazione' esplicito, definiamo la "Presa in Carico"
             * come il momento in cui viene completato il PRIMO compito della checklist.
             * Se la checklist ha un solo elemento, il tempo di lavorazione effettivo è 0 (completato all'istante),
             * quindi usiamo la data di stipula come fallback per non falsare troppo la media verso il basso.
             */
            let startTime: Date;
            if (completionDates.length > 1) {
              // Tempo tra il primo e l'ultimo check (Lavorazione effettiva)
              startTime = new Date(Math.min(...completionDates.map(d => d.getTime())));
            } else {
              // Tempo tra acquisizione pratica e unico check (Attesa + Esecuzione)
              startTime = parseISO(j.startDate);
            }
            
            const diff = differenceInDays(latestCompletion, startTime);
            totalDaysToComplete += Math.max(0, diff);
            completedCount++;
          }
        }
      });
    });

    const avgLeadTime = completedCount > 0 ? (totalDaysToComplete / completedCount).toFixed(1) : "—";

    // Performance per utente Ufficio
    const userStats = officeUsers.map(user => {
      const assignedJobs = jobs.filter(j => (j.globalAssignedToIds || []).includes(user.id));
      const myCompleted = assignedJobs.reduce((acc, j) => 
        acc + (j.items?.filter(it => it.status === 'completed').length || 0), 0
      );
      const mySuspended = assignedJobs.reduce((acc, j) => 
        acc + (j.items?.filter(it => it.status === 'suspended').length || 0), 0
      );
      
      return {
        id: user.id,
        name: user.name,
        assigned: assignedJobs.length,
        completed: myCompleted,
        suspended: mySuspended,
        efficiency: assignedJobs.length > 0 ? Math.round((myCompleted / (assignedJobs.length * 5)) * 100) : 0 // Esempio parametro
      };
    }).sort((a, b) => b.completed - a.completed);

    // Distribuzione stati per grafico
    const statusDistribution = [
      { name: 'In Attesa', value: periodContracts.reduce((acc, j) => acc + (j.items?.filter(it => it.status === 'pending').length || 0), 0), fill: 'hsl(var(--muted-foreground))' },
      { name: 'In Lavorazione', value: periodContracts.reduce((acc, j) => acc + (j.items?.filter(it => it.status === 'in_progress').length || 0), 0), fill: 'hsl(var(--primary))' },
      { name: 'Sospesi', value: suspendedItems, fill: 'hsl(var(--destructive))' },
      { name: 'Completati', value: completedItems, fill: '#10b981' },
    ];

    return {
      totalItems,
      completedItems,
      suspendedItems,
      avgLeadTime,
      userStats,
      statusDistribution,
      periodContractsCount: periodContracts.length
    };
  }, [isMounted, startDate, endDate, jobs, users]);

  if (!isMounted || !currentUserProfile || currentUserProfile.role !== 'superadmin') return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Analisi Efficienza Ufficio</h1>
            <p className="text-muted-foreground font-medium text-sm">Monitoraggio dei tempi di evasione e del carico di lavoro amministrativo.</p>
          </div>
          <Card className="p-4 shadow-sm border-none bg-white flex flex-col md:flex-row items-end gap-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase text-muted-foreground flex items-center gap-1.5"><Calendar className="h-3 w-3" /> Periodo Stipula Dal</Label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-9 font-bold bg-slate-50 border-none shadow-inner" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase text-muted-foreground flex items-center gap-1.5"><Calendar className="h-3 w-3" /> Al</Label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-9 font-bold bg-slate-50 border-none shadow-inner" />
            </div>
            <Button variant="ghost" size="sm" onClick={() => { 
              const now = new Date();
              setStartDate(format(startOfMonth(now), 'yyyy-MM-dd')); 
              setEndDate(format(endOfMonth(now), 'yyyy-MM-dd')); 
            }} className="text-[10px] uppercase font-bold h-9">Reset</Button>
          </Card>
        </div>

        {analysisData && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="bg-white border-none shadow-sm overflow-hidden">
                <div className="p-6 flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase text-primary tracking-widest">Lavorazioni Acquisite</p>
                    <p className="text-3xl font-black text-slate-800">{analysisData.totalItems}</p>
                    <p className="text-[9px] font-bold text-muted-foreground uppercase">{analysisData.periodContractsCount} Contratti stipulati</p>
                  </div>
                  <div className="p-4 bg-primary/10 text-primary rounded-2xl"><Briefcase className="h-8 w-8" /></div>
                </div>
              </Card>
              <Card className="bg-white border-none shadow-sm overflow-hidden">
                <div className="p-6 flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase text-emerald-600 tracking-widest">Tempo Medio Evasione</p>
                    <p className="text-3xl font-black text-slate-800">{analysisData.avgLeadTime} <span className="text-sm font-bold text-slate-400">giorni</span></p>
                    <p className="text-[9px] font-bold text-muted-foreground uppercase">Dalla presa in carico all'invio</p>
                  </div>
                  <div className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl"><Timer className="h-8 w-8" /></div>
                </div>
              </Card>
              <Card className="bg-white border-none shadow-sm overflow-hidden">
                <div className="p-6 flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase text-amber-600 tracking-widest">Rateo Sospensioni</p>
                    <p className="text-3xl font-black text-slate-800">{analysisData.totalItems > 0 ? Math.round((analysisData.suspendedItems / analysisData.totalItems) * 100) : 0}%</p>
                    <p className="text-[9px] font-bold text-muted-foreground uppercase">{analysisData.suspendedItems} Pratiche bloccate</p>
                  </div>
                  <div className="p-4 bg-amber-50 text-amber-600 rounded-2xl"><AlertTriangle className="h-8 w-8" /></div>
                </div>
              </Card>
              <Card className="bg-white border-none shadow-sm overflow-hidden">
                <div className="p-6 flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase text-blue-600 tracking-widest">Completamento</p>
                    <p className="text-3xl font-black text-slate-800">{analysisData.totalItems > 0 ? Math.round((analysisData.completedItems / analysisData.totalItems) * 100) : 0}%</p>
                    <p className="text-[9px] font-bold text-muted-foreground uppercase">{analysisData.completedItems} Prestazioni evase</p>
                  </div>
                  <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl"><CheckCircle2 className="h-8 w-8" /></div>
                </div>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Grafico Distribuzione Stati */}
              <Card className="lg:col-span-1 border-none shadow-sm bg-white overflow-hidden">
                <CardHeader className="bg-slate-50/50 border-b">
                  <CardTitle className="text-sm font-black uppercase tracking-tight">Status Portafoglio Periodo</CardTitle>
                </CardHeader>
                <CardContent className="pt-10">
                  <div className="h-[300px] w-full">
                    <ChartContainer config={chartConfig}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analysisData.statusDistribution} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 900 }} />
                          <YAxis hide />
                          <Bar dataKey="value" radius={[8, 8, 0, 0]} barSize={40}>
                            {analysisData.statusDistribution.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.fill} />
                            ))}
                            <LabelList dataKey="value" position="top" style={{ fontSize: 12, fontWeight: 900, fill: '#64748b' }} />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Performance Operatori Ufficio */}
              <Card className="lg:col-span-2 border-none shadow-sm bg-white overflow-hidden">
                <CardHeader className="bg-slate-50/50 border-b flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-black uppercase tracking-tight">Produttività Operatori Ufficio</CardTitle>
                    <CardDescription className="text-[10px] font-bold uppercase">Pratiche assegnate vs Lavorazioni completate</CardDescription>
                  </div>
                  <div className="p-2 bg-white rounded-lg border shadow-sm text-primary"><Activity className="h-4 w-4" /></div>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50/30">
                        <TableHead className="font-black uppercase text-[10px] pl-6 h-12">Operatore</TableHead>
                        <TableHead className="font-black uppercase text-[10px] text-center">Pratiche Gestite</TableHead>
                        <TableHead className="font-black uppercase text-[10px] text-center">Prestazioni Evase</TableHead>
                        <TableHead className="font-black uppercase text-[10px] text-center">Sospensioni</TableHead>
                        <TableHead className="font-black uppercase text-[10px] text-right pr-6">Indicatori</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {analysisData.userStats.map((stat) => (
                        <TableRow key={stat.id} className="hover:bg-slate-50/50 transition-colors h-16">
                          <TableCell className="pl-6">
                            <span className="font-black text-xs text-slate-700 uppercase">{stat.name}</span>
                          </TableCell>
                          <TableCell className="text-center font-bold text-sm text-slate-600">{stat.assigned}</TableCell>
                          <TableCell className="text-center">
                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-100 font-black text-[10px] px-2.5 h-6">{stat.completed}</Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <span className="font-bold text-xs text-amber-600">{stat.suspended}</span>
                          </TableCell>
                          <TableCell className="text-right pr-6">
                            <div className="flex flex-col items-end gap-1">
                              <span className="text-[9px] font-black text-slate-400 uppercase">Intensità</span>
                              <div className="w-24 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                <div className="bg-primary h-full" style={{ width: `${Math.min(100, (stat.completed / (analysisData.completedItems || 1)) * 100)}%` }} />
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="bg-gradient-to-br from-primary to-[#61B9ED] text-white border-none shadow-xl rounded-[2.5rem] p-8">
                <div className="space-y-6">
                  <div className="p-3 bg-white/20 rounded-2xl w-fit shadow-inner"><Zap className="h-8 w-8" /></div>
                  <div className="space-y-2">
                    <h4 className="text-xl font-black uppercase leading-tight">Insight Rete Consulenti</h4>
                    <p className="text-xs text-white/80 leading-relaxed font-medium">Analizzando il rateo di sospensioni per i contratti acquisiti, puoi identificare quali aree necessitano di maggiore formazione sulla raccolta dei dati tecnici preliminari.</p>
                  </div>
                  <Separator className="bg-white/20" />
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[9px] font-black uppercase opacity-60">Pratiche/Contratto</p>
                      <p className="text-2xl font-black">{analysisData.periodContractsCount > 0 ? (analysisData.totalItems / analysisData.periodContractsCount).toFixed(1) : 0}</p>
                    </div>
                    <div>
                      <p className="text-[9px] font-black uppercase opacity-60">Carico Medio/Operatore</p>
                      <p className="text-2xl font-black">{analysisData.userStats.length > 0 ? (analysisData.totalItems / analysisData.userStats.length).toFixed(1) : 0}</p>
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="md:col-span-2 border-none shadow-sm bg-white rounded-[2.5rem] p-8 space-y-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-slate-50 text-primary rounded-xl border shadow-sm"><LayoutGrid className="h-5 w-5" /></div>
                  <h4 className="text-sm font-black uppercase tracking-widest text-slate-800">Comportamento per Categoria Servizio</h4>
                </div>
                <div className="p-10 border-2 border-dashed rounded-[2rem] bg-slate-50/50 flex flex-col items-center justify-center text-center space-y-4">
                  <BarChart3 className="h-12 w-12 text-slate-200" />
                  <div>
                    <p className="text-sm font-black uppercase text-slate-400">Analisi Qualitativa in elaborazione</p>
                    <p className="text-xs text-muted-foreground italic font-medium">L'AI sta aggregando i dati sui tempi medi di completamento divisi per categoria tecnica (HACCP, Sicurezza, Formazione).</p>
                  </div>
                </div>
              </Card>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
