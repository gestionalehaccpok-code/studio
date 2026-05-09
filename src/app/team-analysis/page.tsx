
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  Users, 
  Euro,
  UserPlus,
  Calendar,
  Target,
  Clock,
  Wallet,
  AlertTriangle,
  Building2,
  CheckCircle2,
  Search,
  Filter,
  X,
  ChevronUp,
  ChevronDown,
  ArrowUpDown,
  Banknote,
  ListIcon,
  ChevronRight,
  Briefcase,
  History,
  Loader2,
  MapPin,
  ArrowRight
} from "lucide-react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser } from "@/firebase";
import { useMemo, useState, useEffect } from "react";
import { format, isWithinInterval, parseISO, startOfMonth, endOfMonth, differenceInDays, endOfDay, startOfDay, parse } from "date-fns";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Contract } from "@/lib/types";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";

type SortConfig = {
  key: string;
  direction: 'asc' | 'desc';
};

type DetailView = {
  type: 'clients' | 'contracts' | 'deadlines' | null;
  title: string;
  userId: string;
  userName: string;
  subType?: 'new_clients' | 'revenue' | 'collected' | 'pending' | 'overdue' | 'deadline_pending' | 'deadline_completed';
};

export default function TeamAnalysisPage() {
  const { jobs } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'fatturato', direction: 'desc' });
  const [detailView, setDetailView] = useState<DetailView>({ type: null, title: "", userId: "", userName: "" });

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

  const isSuperadmin = currentUserProfile?.role === 'superadmin';
  const isCapoArea = currentUserProfile?.role === 'capo area';

  const calculateTotalLordo = (j: Contract) => {
    const items = j.items || [];
    const adjType = j.adjustmentType || 'none';
    const adjPerc = j.adjustmentPercentage || 0;
    const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);

    let totalTaxable = 0;
    let totalVat = 0;

    items.forEach(item => {
      const billableCount = (item.trainees && item.trainees.length > 0) 
        ? item.trainees.filter(t => !t.isFree).length 
        : (item.qty || 1);
      
      const itemBase = item.price * billableCount;
      const itemAdjustedTaxable = itemBase * adjFactor;
      const itemVat = itemAdjustedTaxable * ((item.taxRate ?? 22) / 100);

      totalTaxable += itemAdjustedTaxable;
      totalVat += itemVat;
    });

    return totalTaxable + totalVat;
  };

  useEffect(() => {
    if (isMounted && currentUserProfile && !['superadmin', 'capo area'].includes(currentUserProfile.role)) {
      router.push('/dashboard');
    }
  }, [isMounted, currentUserProfile, router]);

  const teamAnalysis = useMemo(() => {
    if (!isMounted || !startDate || !endDate || !currentUserProfile) return [];

    const start = startOfDay(parseISO(startDate));
    const end = endOfDay(parseISO(endDate));
    const now = startOfDay(new Date());

    const managedIds = currentUserProfile.managedConsultantIds || [];
    
    const relevantUsers = users.filter(u => {
      if (isSuperadmin) return u.role === 'consulente' || u.role === 'capo area';
      if (isCapoArea) {
        return u.id === currentUserProfile.id || managedIds.includes(u.id);
      }
      return false;
    });

    const data = relevantUsers.map(user => {
        const myClients = clients.filter(c => (c.assignedUserIds || []).includes(user.id));
        
        const newClients = myClients.filter(c => {
          if (!c.createdAt) return false;
          return isWithinInterval(parseISO(c.createdAt), { start, end });
        }).length;

        const myJobs = jobs.filter(j => j.createdBy === user.id || myClients.some(c => c.id === j.clientId));
        
        const periodJobs = myJobs.filter(j => {
          if (j.status === 'draft' || j.status === 'scheduled') return false;
          const jDate = parseISO(j.startDate);
          return isWithinInterval(jDate, { start, end });
        });

        const fatturato = periodJobs.reduce((acc, j) => acc + calculateTotalLordo(j), 0);
        
        const incassato = periodJobs.reduce((acc, j) => {
          const collected = (j.initialPayment || 0) + 
                            (j.payments || []).reduce((pAcc, p) => pAcc + p.amount, 0) + 
                            (j.installments || []).filter(i => i.paid).reduce((iAcc, inst) => iAcc + inst.amount, 0);
          return acc + collected;
        }, 0);

        let daIncassare = 0;
        let insoluti = 0;

        myJobs.forEach(j => {
          if (j.status !== 'active' && j.status !== 'archived') return;
          const totalLordo = calculateTotalLordo(j);
          const collected = (j.initialPayment || 0) + 
                            (j.payments || []).reduce((pAcc, p) => pAcc + p.amount, 0) + 
                            (j.installments || []).filter(i => i.paid).reduce((iAcc, inst) => iAcc + inst.amount, 0);
          const residual = Math.max(0, totalLordo - collected);

          if (residual > 0.01) {
            const jobDate = parseISO(j.startDate);
            const daysPassed = differenceInDays(now, jobDate);
            if (daysPassed > 60) {
              insoluti += residual;
            } else {
              daIncassare += residual;
            }
          }
        });

        let scadenzeAttesa = 0;
        let scadenzeEseguite = 0;

        jobs.filter(j => j.status === 'scheduled' && (j.createdBy === user.id || myClients.some(c => c.id === j.clientId)))
          .forEach(j => {
            j.items?.forEach(item => {
              if (!item.plannedDeadline) return;
              const d = parseISO(item.plannedDeadline);
              if (isWithinInterval(d, { start, end })) {
                if (item.status === 'completed') scadenzeEseguite++;
                else if (item.status === 'pending' || item.status === 'in_progress') scadenzeAttesa++;
              }
            });
          });

        return {
          id: user.id,
          name: user.name,
          role: user.role,
          portafoglio: myClients.length,
          nuoviClienti: newClients,
          fatturato,
          incassato,
          daIncassare,
          insoluti,
          scadenzeAttesa,
          scadenzeEseguite
        };
      });

    if (sortConfig !== null) {
      data.sort((a: any, b: any) => {
        const aValue = a[sortConfig.key];
        const bValue = b[sortConfig.key];
        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return data;
  }, [isMounted, users, clients, jobs, startDate, endDate, sortConfig, currentUserProfile, isSuperadmin, isCapoArea]);

  const detailContent = useMemo(() => {
    if (!detailView.type || !detailView.userId) return [];
    
    const start = startOfDay(parseISO(startDate));
    const end = endOfDay(parseISO(endDate));
    const now = startOfDay(new Date());
    const user = users.find(u => u.id === detailView.userId);
    if (!user) return [];

    const myClients = clients.filter(c => (c.assignedUserIds || []).includes(user.id));
    const myJobs = jobs.filter(j => j.createdBy === user.id || myClients.some(c => c.id === j.clientId));

    if (detailView.type === 'clients') {
      if (detailView.subType === 'new_clients') {
        return myClients.filter(c => c.createdAt && isWithinInterval(parseISO(c.createdAt), { start, end }));
      }
      return myClients;
    }

    if (detailView.type === 'contracts') {
      const periodJobs = myJobs.filter(j => j.status !== 'draft' && j.status !== 'scheduled');
      
      let filtered = periodJobs;
      if (detailView.subType === 'revenue') {
        filtered = periodJobs.filter(j => isWithinInterval(parseISO(j.startDate), { start, end }));
      } else if (detailView.subType === 'pending') {
        filtered = periodJobs.filter(j => {
          const total = calculateTotalLordo(j);
          const coll = (j.initialPayment || 0) + (j.payments || []).reduce((a, p) => a + p.amount, 0) + (j.installments || []).filter(i => i.paid).reduce((a, i) => a + i.amount, 0);
          const residual = total - coll;
          const days = differenceInDays(now, parseISO(j.startDate));
          return residual > 0.01 && days <= 60;
        });
      } else if (detailView.subType === 'overdue') {
        filtered = periodJobs.filter(j => {
          const total = calculateTotalLordo(j);
          const coll = (j.initialPayment || 0) + (j.payments || []).reduce((a, p) => a + p.amount, 0) + (j.installments || []).filter(i => i.paid).reduce((a, i) => a + i.amount, 0);
          const residual = total - coll;
          const days = differenceInDays(now, parseISO(j.startDate));
          return residual > 0.01 && days > 60;
        });
      }
      
      return filtered.map(j => {
        const client = clients.find(c => c.id === j.clientId);
        return {
          ...j,
          clientName: client?.name || "N/D",
          clientAddress: client?.address || "Indirizzo non disponibile",
          clientCity: client?.city || "",
          clientProvince: client?.province || ""
        };
      });
    }

    if (detailView.type === 'deadlines') {
      const items: any[] = [];
      jobs.filter(j => j.status === 'scheduled' && (j.createdBy === user.id || myClients.some(c => c.id === j.clientId)))
        .forEach(j => {
          j.items?.forEach((it, idx) => {
            if (!it.plannedDeadline) return;
            const d = parseISO(it.plannedDeadline);
            if (isWithinInterval(d, { start, end })) {
              if (detailView.subType === 'deadline_completed' && it.status !== 'completed') return;
              if (detailView.subType === 'deadline_pending' && it.status === 'completed') return;
              
              const client = clients.find(c => c.id === j.clientId);
              items.push({ 
                ...it, 
                clientName: client?.name || "N/D", 
                clientAddress: client?.address || "Indirizzo N/D",
                clientCity: client?.city || "",
                clientProvince: client?.province || "",
                jobId: j.id, 
                itemIndex: idx 
              });
            }
          });
        });
      return items.sort((a,b) => a.plannedDeadline.localeCompare(b.plannedDeadline));
    }

    return [];
  }, [detailView, startDate, endDate, users, clients, jobs]);

  const requestSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'desc';
    if (sortConfig.key === key && sortConfig.direction === 'desc') {
      direction = 'asc';
    }
    setSortConfig({ key, direction });
  };

  const SortIcon = ({ columnKey }: { columnKey: string }) => {
    if (sortConfig.key !== columnKey) return <ArrowUpDown className="h-3 w-3 ml-1 opacity-20" />;
    return sortConfig.direction === 'desc' ? <ChevronDown className="h-3 w-3 ml-1 text-primary" /> : <ChevronUp className="h-3 w-3 ml-1 text-primary" />;
  };

  if (!isMounted || !currentUserProfile || !['superadmin', 'capo area'].includes(currentUserProfile.role)) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Analisi Performance Team</h1>
            <p className="text-muted-foreground font-medium text-sm">Dati aggregati e monitoraggio KPI per consulenti e capi area.</p>
          </div>
          <Card className="p-4 shadow-sm border-none bg-white flex flex-col md:flex-row items-end gap-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5">
                <Calendar className="h-3 w-3" /> Filtro Periodo Dal
              </Label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-9 font-bold bg-slate-50 border-none shadow-inner" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5">
                <Calendar className="h-3 w-3" /> Al
              </Label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-9 font-bold bg-slate-50 border-none shadow-inner" />
            </div>
            <Button variant="ghost" size="sm" onClick={() => { 
              const now = new Date();
              setStartDate(format(startOfMonth(now), 'yyyy-MM-dd')); 
              setEndDate(format(endOfMonth(now), 'yyyy-MM-dd')); 
            }} className="text-[10px] uppercase font-bold h-9">Reset</Button>
          </Card>
        </div>

        <Card className="shadow-sm border-none bg-white overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-xl font-black flex items-center gap-2 uppercase tracking-tighter">
                <Target className="h-6 w-6 text-primary" /> 
                {isSuperadmin ? "Performance Globali Team" : "Performance Mio Team"}
              </CardTitle>
              <CardDescription className="text-[10px] font-bold uppercase">Dati comprensivi di contratti attivi e archiviati • Calcolo IVA analitico per riga</CardDescription>
            </div>
            <Badge className="bg-primary text-white font-black px-3 h-6 uppercase text-[10px]">
              {isSuperadmin ? "Superadmin Analysis" : "Capo Area Analysis"}
            </Badge>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="w-full">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/30 h-14">
                    <TableHead 
                      className="font-black uppercase text-[10px] pl-6 min-w-[180px] cursor-pointer hover:bg-slate-100 transition-colors group"
                      onClick={() => requestSort('name')}
                    >
                      <div className="flex items-center">Consulente <SortIcon columnKey="name" /></div>
                    </TableHead>
                    <TableHead className="font-black uppercase text-[10px] text-center cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => requestSort('portafoglio')}>
                      <div className="flex flex-col items-center"><Building2 className="h-3.5 w-3.5 mb-1" /><div className="flex items-center">Portafoglio <SortIcon columnKey="portafoglio" /></div></div>
                    </TableHead>
                    <TableHead className="font-black uppercase text-[10px] text-center cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => requestSort('nuoviClienti')}>
                      <div className="flex flex-col items-center"><UserPlus className="h-3.5 w-3.5 mb-1 text-purple-600" /><div className="flex items-center">Nuovi <SortIcon columnKey="nuoviClienti" /></div></div>
                    </TableHead>
                    <TableHead className="font-black uppercase text-[10px] text-right cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => requestSort('fatturato')}>
                      <div className="flex flex-col items-end"><Euro className="h-3.5 w-3.5 mb-1 text-green-600" /><div className="flex items-center">Fatturato <SortIcon columnKey="fatturato" /></div></div>
                    </TableHead>
                    <TableHead className="font-black uppercase text-[10px] text-right cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => requestSort('incassato')}>
                      <div className="flex flex-col items-end"><Banknote className="h-3.5 w-3.5 mb-1 text-emerald-600" /><div className="flex items-center">Incassato <SortIcon columnKey="incassato" /></div></div>
                    </TableHead>
                    <TableHead className="font-black uppercase text-[10px] text-right cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => requestSort('daIncassare')}>
                      <div className="flex flex-col items-end"><Wallet className="h-3.5 w-3.5 mb-1 text-blue-600" /><div className="flex items-center">Da Incassare <SortIcon columnKey="daIncassare" /></div></div>
                    </TableHead>
                    <TableHead className="font-black uppercase text-[10px] text-right cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => requestSort('insoluti')}>
                      <div className="flex flex-col items-end"><AlertTriangle className="h-3.5 w-3.5 mb-1 text-red-600" /><div className="flex items-center">Insoluti <SortIcon columnKey="insoluti" /></div></div>
                    </TableHead>
                    <TableHead className="font-black uppercase text-[10px] text-center cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => requestSort('scadenzeAttesa')}>
                      <div className="flex flex-col items-center"><Clock className="h-3.5 w-3.5 mb-1 text-orange-600" /><div className="flex items-center">Attesa <SortIcon columnKey="scadenzeAttesa" /></div></div>
                    </TableHead>
                    <TableHead className="font-black uppercase text-[10px] text-center pr-6 cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => requestSort('scadenzeEseguite')}>
                      <div className="flex flex-col items-center"><CheckCircle2 className="h-3.5 w-3.5 mb-1 text-emerald-600" /><div className="flex items-center">Eseguite <SortIcon columnKey="scadenzeEseguite" /></div></div>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {teamAnalysis.map((item) => (
                    <TableRow key={item.id} className="hover:bg-slate-50/50 transition-colors h-16">
                      <TableCell className="pl-6">
                        <div className="flex flex-col">
                          <span className="font-black text-sm text-slate-800 uppercase leading-tight">{item.name}</span>
                          <span className="text-[9px] font-black uppercase text-primary tracking-widest">{item.role}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Button variant="ghost" className="h-10 px-4 font-bold text-slate-600 hover:bg-slate-100" onClick={() => setDetailView({ type: 'clients', userId: item.id, userName: item.name, title: 'Dettaglio Portafoglio Clienti' })}>{item.portafoglio}</Button>
                      </TableCell>
                      <TableCell className="text-center">
                        {item.nuoviClienti > 0 ? (
                          <Button variant="ghost" className="h-8 px-2.5 bg-purple-100 text-purple-700 hover:bg-purple-200 border-none font-black text-[10px]" onClick={() => setDetailView({ type: 'clients', subType: 'new_clients', userId: item.id, userName: item.name, title: 'Nuovi Clienti nel Periodo' })}>+{item.nuoviClienti}</Button>
                        ) : <span className="text-slate-300">—</span>}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" className="h-10 px-2 font-black text-slate-700 hover:bg-slate-100" onClick={() => setDetailView({ type: 'contracts', subType: 'revenue', userId: item.id, userName: item.name, title: 'Fatturato Analitico Periodo' })}>€{item.fatturato.toLocaleString('it-IT')}</Button>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" className="h-10 px-2 font-black text-emerald-600 hover:bg-emerald-50" onClick={() => setDetailView({ type: 'contracts', subType: 'revenue', userId: item.id, userName: item.name, title: 'Incassi su Fatturato Periodo' })}>€{item.incassato.toLocaleString('it-IT')}</Button>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" className="h-10 px-2 font-black text-blue-600 hover:bg-blue-50" onClick={() => setDetailView({ type: 'contracts', subType: 'pending', userId: item.id, userName: item.name, title: 'Residui da Incassare (<60gg)' })}>€{item.daIncassare.toLocaleString('it-IT')}</Button>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" className="h-10 px-2 font-black text-red-600 hover:bg-red-50" onClick={() => setDetailView({ type: 'contracts', subType: 'overdue', userId: item.id, userName: item.name, title: 'Insoluti Storici (>60gg)' })}>€{item.insoluti.toLocaleString('it-IT')}</Button>
                      </TableCell>
                      <TableCell className="text-center">
                        <Button variant="ghost" className="h-10 px-4 font-black text-orange-600 hover:bg-orange-50" onClick={() => setDetailView({ type: 'deadlines', subType: 'deadline_pending', userId: item.id, userName: item.name, title: 'Scadenze in Attesa nel Periodo' })}>{item.scadenzeAttesa}</Button>
                      </TableCell>
                      <TableCell className="text-center pr-6">
                        <Button variant="ghost" className="h-10 px-4 font-black text-emerald-600 hover:bg-emerald-50" onClick={() => setDetailView({ type: 'deadlines', subType: 'deadline_completed', userId: item.id, userName: item.name, title: 'Scadenze Eseguite nel Periodo' })}>{item.scadenzeEseguite}</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Modal Dettaglio Analitico */}
        <Dialog open={!!detailView.type} onOpenChange={(v) => !v && setDetailView({ type: null, title: "", userId: "", userName: "" })}>
          <DialogContent className="sm:max-w-[900px] h-[80vh] flex flex-col p-0 rounded-[2.5rem] border-none shadow-2xl overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg">
                  <ListIcon className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black uppercase tracking-tight">{detailView.title}</DialogTitle>
                  <p className="text-[10px] font-black uppercase text-primary mt-1 tracking-widest">Consulente: {detailView.userName} • {startDate} — {endDate}</p>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-hidden bg-white">
              <ScrollArea className="h-full">
                <div className="p-8">
                  {detailView.type === 'clients' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {detailContent.map((c: any) => (
                        <Card key={c.id} className="p-5 border-none shadow-sm bg-slate-50/50 rounded-2xl hover:bg-white hover:ring-2 ring-primary/5 transition-all group">
                          <div className="flex items-center justify-between gap-4">
                            <div className="min-w-0 flex-1">
                              <p className="font-black text-sm uppercase text-slate-800 truncate">{c.name}</p>
                              <div className="flex flex-col gap-1 mt-1.5">
                                <span className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1"><MapPin className="h-3 w-3" /> {c.address}, {c.city} ({c.province})</span>
                                <span className="text-[10px] font-bold text-slate-400 uppercase">Dal: {c.createdAt ? format(parseISO(c.createdAt), 'dd-MM-yyyy') : '—'}</span>
                              </div>
                            </div>
                            <Button variant="ghost" size="icon" className="h-10 w-10 text-primary opacity-0 group-hover:opacity-100" onClick={() => router.push(`/clients/${c.id}`)}>
                              <ChevronRight className="h-6 w-6" />
                            </Button>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}

                  {detailView.type === 'contracts' && (
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-slate-50 h-12">
                          <TableHead className="font-black uppercase text-[10px] pl-4">ID Pratica</TableHead>
                          <TableHead className="font-black uppercase text-[10px]">Cliente / Ubicazione</TableHead>
                          <TableHead className="font-black uppercase text-[10px] text-right">Lordo</TableHead>
                          <TableHead className="font-black uppercase text-[10px] text-right">Incassato</TableHead>
                          <TableHead className="font-black uppercase text-[10px] text-right">Residuo</TableHead>
                          <TableHead className="text-right pr-4 font-black uppercase text-[10px]">Azioni</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {detailContent.map((j: any) => {
                          const total = calculateTotalLordo(j);
                          const coll = (j.initialPayment || 0) + (j.payments || []).reduce((a:number, p:any) => a + p.amount, 0) + (j.installments || []).filter((i:any) => i.paid).reduce((a:number, i:any) => a + i.amount, 0);
                          const res = Math.max(0, total - coll);
                          return (
                            <TableRow key={j.id} className="hover:bg-slate-50/50 h-20">
                              <TableCell className="pl-4 font-mono text-[10px] font-black text-primary uppercase">{j.id}</TableCell>
                              <TableCell>
                                <div className="flex flex-col">
                                  <span className="font-bold text-xs uppercase text-slate-600">{j.clientName}</span>
                                  <span className="text-[9px] font-medium text-slate-400 uppercase flex items-center gap-1 mt-1">
                                    <MapPin className="h-2.5 w-2.5" /> {j.clientAddress}, {j.clientCity} ({j.clientProvince})
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell className="text-right font-bold text-xs">€{total.toLocaleString('it-IT')}</TableCell>
                              <TableCell className="text-right font-black text-emerald-600 text-xs">€{coll.toLocaleString('it-IT')}</TableCell>
                              <TableCell className="text-right font-black text-red-600 text-xs">€{res.toLocaleString('it-IT')}</TableCell>
                              <TableCell className="text-right pr-4">
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => router.push(`/contracts?id=${j.id}`)}>
                                  <ArrowRight className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  )}

                  {detailView.type === 'deadlines' && (
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-slate-50 h-12">
                          <TableHead className="font-black uppercase text-[10px] pl-4">Data</TableHead>
                          <TableHead className="font-black uppercase text-[10px]">Cliente / Ubicazione</TableHead>
                          <TableHead className="font-black uppercase text-[10px]">Prestazione</TableHead>
                          <TableHead className="font-black uppercase text-[10px] text-right">Prezzo</TableHead>
                          <TableHead className="text-right pr-4 font-black uppercase text-[10px]">Azioni</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {detailContent.map((it: any, idx: number) => (
                          <TableRow key={idx} className="hover:bg-slate-50/50 h-20">
                            <TableCell className="pl-4 font-black text-primary text-[11px]">{format(parseISO(it.plannedDeadline), 'dd-MM-yyyy')}</TableCell>
                            <TableCell>
                              <div className="flex flex-col">
                                <span className="font-bold text-xs uppercase text-slate-600">{it.clientName}</span>
                                <span className="text-[9px] font-medium text-slate-400 uppercase flex items-center gap-1 mt-1">
                                  <MapPin className="h-2.5 w-2.5" /> {it.clientAddress}, {it.clientCity} ({it.clientProvince})
                                </span>
                              </div>
                            </TableCell>
                            <TableCell><span className="text-[10px] font-black uppercase text-slate-500">{it.name}</span></TableCell>
                            <TableCell className="text-right font-black text-slate-800 text-xs">€{it.price.toLocaleString('it-IT')}</TableCell>
                            <TableCell className="text-right pr-4">
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => router.push(`/schedule`)}>
                                <ArrowRight className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}

                  {detailContent.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-20 opacity-20">
                      <Search className="h-12 w-12 mb-2" />
                      <p className="text-sm font-black uppercase tracking-widest">Nessun dato disponibile</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 shrink-0">
              <Button variant="outline" className="font-black rounded-xl h-11 px-8 uppercase text-xs" onClick={() => setDetailView({ type: null, title: "", userId: "", userName: "" })}>Chiudi Dettaglio</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}

