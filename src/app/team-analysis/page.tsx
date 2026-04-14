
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
  Banknote
} from "lucide-react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser } from "@/firebase";
import { useMemo, useState, useEffect } from "react";
import { format, isWithinInterval, parseISO, startOfMonth, endOfMonth, differenceInDays, endOfDay, startOfDay } from "date-fns";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Contract } from "@/lib/types";

type SortConfig = {
  key: string;
  direction: 'asc' | 'desc';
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

  /**
   * Calcola il valore lordo reale di un contratto calcolando l'IVA su ogni singola riga
   * dopo aver applicato lo sconto/maggiorazione globale.
   */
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
        : item.qty;
      
      const itemBase = item.price * billableCount;
      const itemAdjustedTaxable = itemBase * adjFactor;
      const itemVat = itemAdjustedTaxable * ((item.taxRate ?? 22) / 100);

      totalTaxable += itemAdjustedTaxable;
      totalVat += itemVat;
    });

    return totalTaxable + totalVat;
  };

  // Security check: allow superadmin and capo area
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
    
    // Filtra gli utenti in base al ruolo di chi visualizza
    const relevantUsers = users.filter(u => {
      if (isSuperadmin) return u.role === 'consulente' || u.role === 'capo area';
      if (isCapoArea) {
        // Il capo area vede se stesso e i consulenti che gestisce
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
        
        // Include contratti attivi e archiviati nel calcolo delle performance
        const periodJobs = myJobs.filter(j => {
          if (j.status === 'draft' || j.status === 'scheduled') return false;
          const jDate = parseISO(j.startDate);
          return isWithinInterval(jDate, { start, end });
        });

        // Calcolo Fatturato e Incassato con precisione IVA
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

    // Handle Sorting
    if (sortConfig !== null) {
      data.sort((a: any, b: any) => {
        const aValue = a[sortConfig.key];
        const bValue = b[sortConfig.key];

        if (aValue < bValue) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }

    return data;
  }, [isMounted, users, clients, jobs, startDate, endDate, sortConfig, currentUserProfile, isSuperadmin, isCapoArea]);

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
            <p className="text-muted-foreground font-medium">Dati aggregati e monitoraggio KPI per consulenti e capi area.</p>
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
                    <TableHead 
                      className="font-black uppercase text-[10px] text-center cursor-pointer hover:bg-slate-100 transition-colors"
                      onClick={() => requestSort('portafoglio')}
                    >
                      <div className="flex flex-col items-center">
                        <Building2 className="h-3.5 w-3.5 mb-1" />
                        <div className="flex items-center">Portafoglio <SortIcon columnKey="portafoglio" /></div>
                      </div>
                    </TableHead>
                    <TableHead 
                      className="font-black uppercase text-[10px] text-center cursor-pointer hover:bg-slate-100 transition-colors"
                      onClick={() => requestSort('nuoviClienti')}
                    >
                      <div className="flex flex-col items-center">
                        <UserPlus className="h-3.5 w-3.5 mb-1 text-purple-600" />
                        <div className="flex items-center">Nuovi <SortIcon columnKey="nuoviClienti" /></div>
                      </div>
                    </TableHead>
                    <TableHead 
                      className="font-black uppercase text-[10px] text-right cursor-pointer hover:bg-slate-100 transition-colors"
                      onClick={() => requestSort('fatturato')}
                    >
                      <div className="flex flex-col items-end">
                        <Euro className="h-3.5 w-3.5 mb-1 text-green-600" />
                        <div className="flex items-center">Fatturato <SortIcon columnKey="fatturato" /></div>
                      </div>
                    </TableHead>
                    <TableHead 
                      className="font-black uppercase text-[10px] text-right cursor-pointer hover:bg-slate-100 transition-colors"
                      onClick={() => requestSort('incassato')}
                    >
                      <div className="flex flex-col items-end">
                        <Banknote className="h-3.5 w-3.5 mb-1 text-emerald-600" />
                        <div className="flex items-center">Incassato <SortIcon columnKey="incassato" /></div>
                      </div>
                    </TableHead>
                    <TableHead 
                      className="font-black uppercase text-[10px] text-right cursor-pointer hover:bg-slate-100 transition-colors"
                      onClick={() => requestSort('daIncassare')}
                    >
                      <div className="flex flex-col items-end">
                        <Wallet className="h-3.5 w-3.5 mb-1 text-blue-600" />
                        <div className="flex items-center">Da Incassare <SortIcon columnKey="daIncassare" /></div>
                      </div>
                    </TableHead>
                    <TableHead 
                      className="font-black uppercase text-[10px] text-right cursor-pointer hover:bg-slate-100 transition-colors"
                      onClick={() => requestSort('insoluti')}
                    >
                      <div className="flex flex-col items-end">
                        <AlertTriangle className="h-3.5 w-3.5 mb-1 text-red-600" />
                        <div className="flex items-center">Insoluti <SortIcon columnKey="insoluti" /></div>
                      </div>
                    </TableHead>
                    <TableHead 
                      className="font-black uppercase text-[10px] text-center cursor-pointer hover:bg-slate-100 transition-colors"
                      onClick={() => requestSort('scadenzeAttesa')}
                    >
                      <div className="flex flex-col items-center">
                        <Clock className="h-3.5 w-3.5 mb-1 text-orange-600" />
                        <div className="flex items-center">Attesa <SortIcon columnKey="scadenzeAttesa" /></div>
                      </div>
                    </TableHead>
                    <TableHead 
                      className="font-black uppercase text-[10px] text-center pr-6 cursor-pointer hover:bg-slate-100 transition-colors"
                      onClick={() => requestSort('scadenzeEseguite')}
                    >
                      <div className="flex flex-col items-center">
                        <CheckCircle2 className="h-3.5 w-3.5 mb-1 text-emerald-600" />
                        <div className="flex items-center">Eseguite <SortIcon columnKey="scadenzeEseguite" /></div>
                      </div>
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
                      <TableCell className="text-center font-bold text-slate-600">{item.portafoglio}</TableCell>
                      <TableCell className="text-center">
                        {item.nuoviClienti > 0 ? (
                          <Badge className="bg-purple-100 text-purple-700 hover:bg-purple-100 border-none font-black text-[10px] px-2.5">+{item.nuoviClienti}</Badge>
                        ) : <span className="text-slate-300">—</span>}
                      </TableCell>
                      <TableCell className="text-right font-black text-slate-700">€{item.fatturato.toLocaleString('it-IT')}</TableCell>
                      <TableCell className="text-right font-black text-emerald-600">€{item.incassato.toLocaleString('it-IT')}</TableCell>
                      <TableCell className="text-right font-black text-blue-600">€{item.daIncassare.toLocaleString('it-IT')}</TableCell>
                      <TableCell className="text-right font-black text-red-600">€{item.insoluti.toLocaleString('it-IT')}</TableCell>
                      <TableCell className="text-center font-black text-orange-600">{item.scadenzeAttesa}</TableCell>
                      <TableCell className="text-center font-black text-emerald-600 pr-6">{item.scadenzeEseguite}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
