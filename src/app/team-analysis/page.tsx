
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
  X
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

export default function TeamAnalysisPage() {
  const { jobs } = useJobs();
  const { clients } = useClients();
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

  // Security check
  useEffect(() => {
    if (isMounted && currentUserProfile && currentUserProfile.role !== 'superadmin') {
      router.push('/dashboard');
    }
  }, [isMounted, currentUserProfile, router]);

  const teamAnalysis = useMemo(() => {
    if (!isMounted || !startDate || !endDate) return [];

    const start = startOfDay(parseISO(startDate));
    const end = endOfDay(parseISO(endDate));
    const now = new Date();

    return users
      .filter(u => u.role === 'consulente' || u.role === 'capo area')
      .map(user => {
        const myClients = clients.filter(c => (c.assignedUserIds || []).includes(user.id));
        
        const newClients = myClients.filter(c => {
          if (!c.createdAt) return false;
          return isWithinInterval(parseISO(c.createdAt), { start, end });
        }).length;

        const myJobs = jobs.filter(j => j.createdBy === user.id || myClients.some(c => c.id === j.clientId));
        const periodJobs = myJobs.filter(j => {
          if (j.status === 'draft' || j.status === 'archived' || j.status === 'scheduled') return false;
          return isWithinInterval(parseISO(j.startDate), { start, end });
        });

        const fatturato = periodJobs.reduce((acc, j) => acc + (j.value || 0), 0);

        let daIncassare = 0;
        let insoluti = 0;

        myJobs.forEach(j => {
          if (j.status !== 'active') return;
          const total = j.value || 0;
          const collected = (j.initialPayment || 0) + 
                            (j.payments || []).reduce((acc, p) => acc + p.amount, 0) + 
                            (j.installments || []).filter(i => i.paid).reduce((acc, i) => acc + i.amount, 0);
          const residual = Math.max(0, total - collected);

          if (residual > 0.01) {
            const jobDate = parseISO(j.startDate);
            const daysPassed = differenceInDays(now, jobDate);
            if (daysPassed > 60) {
              insoluti += residual;
            } else if (isWithinInterval(jobDate, { start, end })) {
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
                else scadenzeAttesa++;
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
          daIncassare,
          insoluti,
          scadenzeAttesa,
          scadenzeEseguite
        };
      })
      .sort((a, b) => b.fatturato - a.fatturato);
  }, [isMounted, users, clients, jobs, startDate, endDate]);

  if (!isMounted || !currentUserProfile || currentUserProfile.role !== 'superadmin') return null;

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
                <Target className="h-6 w-6 text-primary" /> Performance Consulenti
              </CardTitle>
              <CardDescription className="text-[10px] font-bold uppercase">Dati basati sul periodo selezionato</CardDescription>
            </div>
            <Badge className="bg-primary text-white font-black px-3 h-6 uppercase text-[10px]">Superuser Analysis</Badge>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="w-full">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/30 h-14">
                    <TableHead className="font-black uppercase text-[10px] pl-6 min-w-[180px]">Consulente</TableHead>
                    <TableHead className="font-black uppercase text-[10px] text-center"><div className="flex flex-col items-center"><Building2 className="h-3.5 w-3.5 mb-1" /><span>Portafoglio</span></div></TableHead>
                    <TableHead className="font-black uppercase text-[10px] text-center"><div className="flex flex-col items-center"><UserPlus className="h-3.5 w-3.5 mb-1 text-purple-600" /><span>Nuovi</span></div></TableHead>
                    <TableHead className="font-black uppercase text-[10px] text-right"><div className="flex flex-col items-end"><Euro className="h-3.5 w-3.5 mb-1 text-green-600" /><span>Fatturato</span></div></TableHead>
                    <TableHead className="font-black uppercase text-[10px] text-right"><div className="flex flex-col items-end"><Wallet className="h-3.5 w-3.5 mb-1 text-blue-600" /><span>Da Incassare</span></div></TableHead>
                    <TableHead className="font-black uppercase text-[10px] text-right"><div className="flex flex-col items-end"><AlertTriangle className="h-3.5 w-3.5 mb-1 text-red-600" /><span>Insoluti</span></div></TableHead>
                    <TableHead className="font-black uppercase text-[10px] text-center"><div className="flex flex-col items-center"><Clock className="h-3.5 w-3.5 mb-1 text-orange-600" /><span>Attesa</span></div></TableHead>
                    <TableHead className="font-black uppercase text-[10px] text-center pr-6"><div className="flex flex-col items-center"><CheckCircle2 className="h-3.5 w-3.5 mb-1 text-emerald-600" /><span>Eseguite</span></div></TableHead>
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
                      <TableCell className="text-right font-black text-green-600">€{item.fatturato.toLocaleString('it-IT')}</TableCell>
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
