
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  FileText, 
  Users, 
  Briefcase, 
  Euro,
  UserPlus,
  ArrowUpRight,
  History,
  Calendar,
  BarChart3,
  CreditCard,
  Target,
  ClipboardList,
  Clock,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  ShieldCheck,
  Star,
  Wallet,
  AlertTriangle,
  Building2
} from "lucide-react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser } from "@/firebase";
import { useMemo, useState, useEffect } from "react";
import { format, isWithinInterval, parseISO, startOfMonth, endOfMonth, differenceInDays } from "date-fns";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  ChartContainer, 
  ChartTooltip, 
  ChartTooltipContent 
} from "@/components/ui/chart";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, CartesianGrid, LabelList } from "recharts";

export default function DashboardPage() {
  const { jobs } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const [isMounted, setIsMounted] = useState(false);

  // Date Filter State (Default: Current Month)
  const [startDate, setStartDate] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'));

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isOfficeUser = currentUserProfile?.role === 'ufficio';
  const isSuperadmin = currentUserProfile?.role === 'superadmin';
  const isConsultant = currentUserProfile?.role === 'consulente';

  const accessibleData = useMemo(() => {
    if (!currentUserProfile) return { jobs: [], clients: [] };

    const role = currentUserProfile.role;
    const myId = currentUserProfile.id;
    const managedIds = currentUserProfile.managedConsultantIds || [];

    let filteredJobs = jobs;
    let filteredClients = clients;

    if (role === 'superadmin' || role === 'ufficio') {
      // Admin sees everything
    } else if (role === 'capo area') {
      const myTeamIds = [myId, ...managedIds];
      filteredClients = clients.filter(c => 
        (c.assignedUserIds || []).some(id => myTeamIds.includes(id))
      );
      filteredJobs = jobs.filter(j => 
        myTeamIds.includes(j.createdBy || "") || 
        filteredClients.some(c => c.id === j.clientId)
      );
    } else {
      // Consulente
      filteredClients = clients.filter(c => (c.assignedUserIds || []).includes(myId));
      filteredJobs = jobs.filter(j => j.createdBy === myId || filteredClients.some(c => c.id === j.clientId));
    }

    return { jobs: filteredJobs, clients: filteredClients };
  }, [currentUserProfile, jobs, clients]);

  const stats = useMemo(() => {
    const start = parseISO(startDate);
    const end = parseISO(endDate);
    const now = new Date();

    // Filter by date interval AND only ACTIVE/TERMINATED/SCHEDULED contracts for performance stats
    const filteredJobs = accessibleData.jobs.filter(job => {
      const jobDate = parseISO(job.startDate);
      return (job.status === 'active' || job.status === 'terminated' || job.status === 'scheduled') && isWithinInterval(jobDate, { start, end });
    });

    const totalRevenue = filteredJobs.reduce((acc, job) => acc + (job.value || 0), 0);
    const totalClientsCount = accessibleData.clients.length;

    // Calculate Collection Stats
    let daIncassareTotal = 0;
    let insolutiTotal = 0;

    accessibleData.jobs.forEach(job => {
      const subt = job.items?.reduce((acc, item) => acc + (item.price * item.qty), 0) || 0;
      const adj = (subt * ((job.adjustmentPercentage || 0) / 100));
      const net = job.adjustmentType === 'discount' ? Math.max(0, subt - adj) : subt + adj;
      const total = net * 1.22; // Using 22% VAT simplified for dashboard logic
      
      const manualPayments = job.payments?.reduce((acc, p) => acc + p.amount, 0) || 0;
      const paidInstallments = job.installments?.reduce((acc, i) => i.paid ? acc + i.amount : acc, 0) || 0;
      const totalPaid = (job.initialPayment || 0) + manualPayments + paidInstallments;
      
      const residual = Math.max(0, total - totalPaid);
      
      if (residual > 0.01) {
        const jobStartDate = parseISO(job.startDate);
        const daysDiff = differenceInDays(now, jobStartDate);
        
        if (daysDiff > 60) {
          insolutiTotal += residual;
        } else {
          daIncassareTotal += residual;
        }
      }
    });

    const newClients = accessibleData.clients.filter(client => {
      if (!client.createdAt) return false;
      const clientDate = parseISO(client.createdAt);
      return isWithinInterval(clientDate, { start, end });
    }).length;

    const renewablesCount = filteredJobs.filter(j => j.type?.toLowerCase().includes('rinnovo')).length;
    const averageValue = filteredJobs.length > 0 ? totalRevenue / filteredJobs.length : 0;

    const baseStats = [
      { 
        name: "Fatturato", 
        value: `€${totalRevenue.toLocaleString('it-IT', { minimumFractionDigits: 2 })}`, 
        icon: Euro, 
        color: "text-green-600", 
        bg: "bg-green-100",
        description: "Valore nel periodo"
      },
      { 
        name: "Da Incassare", 
        value: `€${daIncassareTotal.toLocaleString('it-IT', { minimumFractionDigits: 2 })}`, 
        icon: Wallet, 
        color: "text-blue-600", 
        bg: "bg-blue-100",
        description: "Residui entro i 60gg"
      },
      { 
        name: "Insoluti", 
        value: `€${insolutiTotal.toLocaleString('it-IT', { minimumFractionDigits: 2 })}`, 
        icon: AlertTriangle, 
        color: "text-red-600", 
        bg: "bg-red-100",
        description: "Oltre 60gg dalla stipula"
      },
      { 
        name: "Nuovi Clienti", 
        value: newClients.toString(), 
        icon: UserPlus, 
        color: "text-purple-600", 
        bg: "bg-purple-100",
        description: "Acquisiti nel periodo"
      },
      { 
        name: "Anagrafica Clienti", 
        value: totalClientsCount.toString(), 
        icon: Building2, 
        color: "text-slate-600", 
        bg: "bg-slate-100",
        description: "Totale database"
      },
      { 
        name: "Valore Medio", 
        value: `€${averageValue.toLocaleString('it-IT', { minimumFractionDigits: 2 })}`, 
        icon: Target, 
        color: "text-rose-600", 
        bg: "bg-rose-100",
        description: "Ticket medio acquisizione"
      },
    ];

    if (currentUserProfile && (currentUserProfile.role === 'ufficio' || currentUserProfile.role === 'superadmin')) {
      const myId = currentUserProfile.id;
      const myAssignedItems = jobs.filter(j => j.status === 'active')
        .flatMap(j => (j.items || []))
        .filter(item => item.assignedToIds?.includes(myId));

      const totalAssigned = myAssignedItems.length;
      const inProgress = myAssignedItems.filter(i => i.status === 'in_progress').length;
      const suspended = myAssignedItems.filter(i => i.status === 'suspended').length;

      const adminStats = [
        { 
          name: "Lavorazioni Assegnate", 
          value: totalAssigned.toString(), 
          icon: ClipboardList, 
          color: "text-primary", 
          bg: "bg-primary/10",
          description: "Totale servizi a tuo carico"
        },
        { 
          name: "Lavorazioni in Corso", 
          value: inProgress.toString(), 
          icon: Clock, 
          color: "text-blue-600", 
          bg: "bg-blue-100",
          description: "Task attualmente aperti"
        },
        { 
          name: "Lavorazioni Sospese", 
          value: suspended.toString(), 
          icon: AlertCircle, 
          color: "text-red-600", 
          bg: "bg-red-100",
          description: "Task in attesa di sblocco"
        }
      ];

      // Per superadmin mostriamo i KPI aziendali prioritari
      if (isSuperadmin) {
        return [...baseStats];
      }

      // Per ufficio mostriamo sia task che incassi
      if (isOfficeUser) {
        return [...adminStats, ...baseStats.slice(1, 4)];
      }

      return [...adminStats, ...baseStats.slice(0, 3)];
    }

    return baseStats;
  }, [accessibleData, startDate, endDate, currentUserProfile, jobs, isOfficeUser, isSuperadmin]);

  const analyticalData = useMemo(() => {
    if (!isMounted) return null;

    const start = parseISO(startDate);
    const end = parseISO(endDate);

    const filteredJobs = accessibleData.jobs.filter(job => {
      const jobDate = parseISO(job.startDate);
      return (job.status === 'active' || job.status === 'terminated' || job.status === 'scheduled') && isWithinInterval(jobDate, { start, end });
    });

    const clientRevenue: Record<string, number> = {};
    const serviceRevenue: Record<string, number> = {};
    let totalServiceRevenue = 0;

    filteredJobs.forEach(job => {
      if (job.clientId) {
        clientRevenue[job.clientId] = (clientRevenue[job.clientId] || 0) + (job.value || 0);
      }

      job.items?.forEach(item => {
        const itemVal = (item.price || 0) * (item.qty || 1);
        serviceRevenue[item.name] = (serviceRevenue[item.name] || 0) + itemVal;
        totalServiceRevenue += itemVal;
      });
    });

    const sortedClients = Object.entries(clientRevenue)
      .map(([id, total]) => ({
        id,
        client: clients.find(c => c.id === id),
        total
      }))
      .sort((a, b) => b.total - a.total);

    // Get Top 5 Spenders
    const topSpenders = sortedClients.slice(0, 5);
    
    // Get Low 5 Spenders (exclude those with zero revenue if possible)
    const positiveRevenueClients = sortedClients.filter(c => c.total > 0);
    const lowSpenders = positiveRevenueClients.slice(-5).reverse();

    const topServices = Object.entries(serviceRevenue)
      .map(([name, revenue]) => ({ 
        name, 
        revenue,
        percentage: totalServiceRevenue > 0 ? ((revenue / totalServiceRevenue) * 100).toFixed(1) : "0"
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)
      .reverse();

    return { topSpenders, lowSpenders, topServices };
  }, [accessibleData, clients, isMounted, startDate, endDate]);

  const recentAcquisitions = useMemo(() => {
    return [...accessibleData.jobs]
      .filter(j => j.status === 'active' || j.status === 'terminated' || j.status === 'scheduled')
      .sort((a, b) => b.startDate.localeCompare(a.startDate))
      .slice(0, 5);
  }, [accessibleData.jobs]);

  const resetFilters = () => {
    setStartDate(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
    setEndDate(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Dashboard {currentUserProfile?.role || 'Utente'}</h1>
            <p className="text-muted-foreground font-medium">Monitoraggio performance e flussi operativi.</p>
          </div>

          <Card className="p-4 shadow-sm border-none bg-white flex flex-col md:flex-row items-end gap-4">
            <div className="space-y-1.5 flex-1">
              <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5">
                <Calendar className="h-3 w-3" /> Dal
              </Label>
              <Input 
                type="date" 
                value={startDate} 
                onChange={(e) => setStartDate(e.target.value)}
                className="h-9 font-bold bg-slate-50 border-none shadow-inner"
              />
            </div>
            <div className="space-y-1.5 flex-1">
              <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5">
                <Calendar className="h-3 w-3" /> Al
              </Label>
              <Input 
                type="date" 
                value={endDate} 
                onChange={(e) => setEndDate(e.target.value)}
                className="h-9 font-bold bg-slate-50 border-none shadow-inner"
              />
            </div>
            <Button variant="ghost" size="sm" onClick={resetFilters} className="text-[10px] uppercase font-bold h-9">
              Reset
            </Button>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {stats.map((stat) => (
            <Card key={stat.name} className="shadow-sm border-none bg-card hover:ring-2 ring-primary/10 transition-all cursor-default overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs uppercase tracking-widest font-black text-muted-foreground">{stat.name}</CardTitle>
                <div className={`${stat.bg} ${stat.color} p-2.5 rounded-xl shadow-sm`}>
                  <stat.icon className="h-5 w-5" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-black tracking-tight mb-1">
                  {isMounted ? stat.value : "..."}
                </div>
                <p className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                  {stat.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {(isSuperadmin || isConsultant) && analyticalData && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
            <Card className="col-span-4 shadow-sm border-none bg-white overflow-hidden">
              <CardHeader className="bg-slate-50/50 border-b">
                <CardTitle className="text-lg font-black flex items-center gap-2">
                  <Star className="h-5 w-5 text-primary" /> Top 5 Servizi (per Fatturato)
                </CardTitle>
                <CardDescription>Classifica basata sul volume d'affari generato da ogni servizio nel periodo scelto.</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analyticalData.topServices} layout="vertical" margin={{ left: 40, right: 60 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                      <XAxis type="number" hide />
                      <YAxis 
                        dataKey="name" 
                        type="category" 
                        axisLine={false} 
                        tickLine={false} 
                        width={120} 
                        style={{ fontSize: '10px', fontWeight: 'bold' }} 
                      />
                      <Bar 
                        dataKey="revenue" 
                        fill="hsl(var(--primary))" 
                        radius={[0, 4, 4, 0]} 
                        barSize={20}
                      >
                        <LabelList 
                          dataKey="percentage" 
                          position="right" 
                          formatter={(val: any) => `${val}%`}
                          style={{ fontSize: '10px', fontWeight: 'bold', fill: 'hsl(var(--muted-foreground))' }}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <div className="col-span-3 space-y-6">
              <Card className="shadow-sm border-none bg-white overflow-hidden">
                <CardHeader className="bg-green-50/50 border-b border-green-100">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-green-100 text-green-600 rounded-lg">
                      <TrendingUp className="h-4 w-4" />
                    </div>
                    <CardTitle className="text-sm font-black uppercase tracking-widest text-green-700">Top 5 Spender</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {analyticalData.topSpenders.length > 0 ? (
                    <div className="divide-y divide-green-50">
                      {analyticalData.topSpenders.map((item, i) => (
                        <div key={item.id} className="p-4 flex items-center justify-between hover:bg-green-50/30 transition-colors">
                          <div className="flex flex-col">
                            <span className="text-sm font-black text-slate-800">{item.client?.name}</span>
                            <span className="text-[9px] font-mono text-muted-foreground uppercase">{item.client?.vatNumber}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-sm font-black text-green-600">€{item.total.toLocaleString('it-IT')}</span>
                            {i === 0 && <Badge className="block bg-green-100 text-green-700 text-[7px] uppercase h-3 px-1 mt-0.5">VIP</Badge>}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="p-6 text-sm text-muted-foreground italic">Nessun dato disponibile.</p>
                  )}
                </CardContent>
              </Card>

              <Card className="shadow-sm border-none bg-white overflow-hidden">
                <CardHeader className="bg-red-50/50 border-b border-red-100">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-red-100 text-red-600 rounded-lg">
                      <TrendingDown className="h-4 w-4" />
                    </div>
                    <CardTitle className="text-sm font-black uppercase tracking-widest text-red-700">Low 5 Spender</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {analyticalData.lowSpenders.length > 0 ? (
                    <div className="divide-y divide-red-50">
                      {analyticalData.lowSpenders.map((item) => (
                        <div key={item.id} className="p-4 flex items-center justify-between hover:bg-red-50/30 transition-colors">
                          <div className="flex flex-col">
                            <span className="text-sm font-black text-slate-800">{item.client?.name}</span>
                            <span className="text-[9px] font-mono text-muted-foreground uppercase">{item.client?.vatNumber}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-sm font-black text-red-600">€{item.total.toLocaleString('it-IT')}</span>
                            <Badge variant="outline" className="block text-[7px] uppercase h-3 px-1 mt-0.5 border-red-200 text-red-600 bg-white">UPSELL</Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="p-6 text-sm text-muted-foreground italic">Nessun dato disponibile.</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {(currentUserProfile?.role === 'capo area') && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
            <Card className="col-span-4 shadow-sm border-none bg-white">
              <CardHeader className="border-b bg-slate-50/50">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg font-black flex items-center gap-2">
                      <BarChart3 className="h-5 w-5 text-primary" /> Ultime Acquisizioni
                    </CardTitle>
                    <CardDescription>Ultimi contratti registrati di tua competenza.</CardDescription>
                  </div>
                  <Badge variant="outline" className="bg-white">Tempo Reale</Badge>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {recentAcquisitions.length > 0 ? (
                  <div className="divide-y">
                    {recentAcquisitions.map((job) => {
                      const client = accessibleData.clients.find(c => c.id === job.clientId);
                      return (
                        <div key={job.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                          <div className="flex flex-col gap-0.5">
                            <span className="font-bold text-sm">{client?.name || "Cliente"}</span>
                            <span className="text-[10px] font-mono text-muted-foreground uppercase">{job.id} • {job.type}</span>
                          </div>
                          <div className="text-right flex flex-col gap-1">
                            <span className="font-black text-primary">€{job.value.toLocaleString('it-IT')}</span>
                            <span className="text-[9px] text-muted-foreground">{job.startDate}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="h-[200px] flex items-center justify-center text-muted-foreground italic text-sm">
                    Nessun contratto registrato.
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="col-span-3 shadow-sm border-none bg-white">
              <CardHeader className="border-b bg-slate-50/50">
                <CardTitle className="text-lg font-black flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-primary" /> Stato Finanziario
                </CardTitle>
                <CardDescription>Riepilogo flussi di tua competenza.</CardDescription>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    <span>Performance Fatturato</span>
                    <Badge className="bg-green-100 text-green-700">TARGET OK</Badge>
                  </div>
                  <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-green-500 w-[75%]" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 rounded-2xl border">
                    <p className="text-[9px] uppercase font-black text-muted-foreground mb-1">In corso</p>
                    <p className="text-lg font-black">{accessibleData.jobs.filter(j => j.status === 'active').length}</p>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl border">
                    <p className="text-[9px] uppercase font-black text-muted-foreground mb-1">Completati</p>
                    <p className="text-lg font-black">{accessibleData.jobs.filter(j => j.status === 'terminated').length}</p>
                  </div>
                </div>

                <div className="bg-primary/5 p-4 rounded-2xl border border-primary/10 flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg text-primary">
                    <ArrowUpRight className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[10px] uppercase font-black text-primary tracking-widest">Trend Periodo</p>
                    <p className="text-sm font-medium leading-tight">Il volume d'affari è allineato alle previsioni mensili.</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
