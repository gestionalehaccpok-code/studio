"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  ClipboardList, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  ChevronRight, 
  Building2, 
  CalendarDays,
  PlayCircle,
  PauseCircle,
  Search,
  Filter,
  X
} from "lucide-react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser } from "@/firebase";
import { useState, useMemo, useEffect } from "react";
import { format, parseISO, isBefore } from "date-fns";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function OfficeTasksPage() {
  const { jobs, updateJob } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  
  const [isMounted, setIsMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    // Trova il profilo cercando per ID Firebase o per Email (per gestire dati mock)
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const myTasks = useMemo(() => {
    if (!currentUserProfile || !isMounted) return [];

    const profileId = currentUserProfile.id;
    const tasks: any[] = [];
    
    jobs.forEach(job => {
      if (job.items) {
        job.items.forEach((item, index) => {
          // Controlla se la lavorazione è assegnata all'ID del profilo corrente
          if (item.assignedTo === profileId) {
            const client = clients.find(c => c.id === job.clientId);
            tasks.push({
              ...item,
              itemIndex: index,
              contractId: job.id,
              clientName: client?.name || "N/D",
              deadline: job.endDate,
              contractStartDate: job.startDate
            });
          }
        });
      }
    });

    return tasks.sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [jobs, currentUserProfile, clients, isMounted]);

  const filteredTasks = useMemo(() => {
    return myTasks.filter(t => {
      const matchesSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           t.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           t.contractId.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === "all" || t.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [myTasks, searchQuery, statusFilter]);

  const handleUpdateStatus = (contractId: string, itemIndex: number, newStatus: string) => {
    const job = jobs.find(j => j.id === contractId);
    if (!job || !job.items) return;

    const newItems = [...job.items];
    newItems[itemIndex] = { ...newItems[itemIndex], status: newStatus as any };

    updateJob(contractId, { items: newItems });
    
    toast({
      title: "Stato Aggiornato",
      description: `La lavorazione è stata segnata come ${newStatus.replace('_', ' ')}.`,
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline" className="bg-slate-50 text-slate-600 border-slate-200 uppercase text-[9px] font-black">In attesa</Badge>;
      case 'in_progress':
        return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 uppercase text-[9px] font-black">In corso</Badge>;
      case 'completed':
        return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 uppercase text-[9px] font-black">Completato</Badge>;
      case 'suspended':
        return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 uppercase text-[9px] font-black">Sospeso</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Lavorazioni assegnate a me</h1>
            <p className="text-muted-foreground font-medium">Gestisci l'avanzamento dei servizi di tua competenza.</p>
          </div>
          <div className="flex gap-2">
            <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-4 py-1.5 rounded-full font-bold">
              {myTasks.filter(t => t.status !== 'completed').length} Task Attivi
            </Badge>
          </div>
        </div>

        <Card className="shadow-sm border-none bg-white">
          <CardHeader className="pb-4 border-b">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <Filter className="h-4 w-4" /> Filtri Operativi
              </CardTitle>
              <div className="flex flex-1 max-w-2xl gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Cerca per cliente, servizio o protocollo..." 
                    className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[180px] h-10 rounded-xl bg-slate-50 border-none">
                    <SelectValue placeholder="Tutti gli stati" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti gli stati</SelectItem>
                    <SelectItem value="pending">In attesa</SelectItem>
                    <SelectItem value="in_progress">In corso</SelectItem>
                    <SelectItem value="completed">Completati</SelectItem>
                  </SelectContent>
                </Select>
                {(searchQuery || statusFilter !== "all") && (
                  <Button variant="ghost" size="icon" onClick={() => { setSearchQuery(""); setStatusFilter("all"); }} className="h-10 w-10 rounded-xl">
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50">
                  <TableHead className="font-bold uppercase text-[10px]">Stato</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Servizio / Prestazione</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Cliente</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Scadenza Contratto</TableHead>
                  <TableHead className="font-bold uppercase text-[10px]">Rif. Protocollo</TableHead>
                  <TableHead className="text-right font-bold uppercase text-[10px]">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTasks.map((task, idx) => {
                  const isOverdue = parseISO(task.deadline) < new Date() && task.status !== 'completed';
                  return (
                    <TableRow key={`${task.contractId}-${task.itemIndex}`} className="hover:bg-slate-50/50 transition-colors group">
                      <TableCell>{getStatusBadge(task.status)}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-bold text-sm text-slate-700">{task.name}</span>
                          <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest mt-0.5">Quantità: {task.qty}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="font-medium text-sm">{task.clientName}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className={cn("flex items-center gap-2 font-bold text-xs", isOverdue ? "text-red-600" : "text-slate-600")}>
                          <CalendarDays className="h-3.5 w-3.5" />
                          {format(parseISO(task.deadline), 'dd/MM/yyyy')}
                          {isOverdue && <AlertCircle className="h-3 w-3 animate-pulse" />}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="font-mono text-[10px] font-bold text-muted-foreground uppercase">{task.contractId}</span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {task.status === 'pending' && (
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="h-8 gap-2 border-blue-200 text-blue-600 hover:bg-blue-50 font-bold text-[10px] uppercase"
                              onClick={() => handleUpdateStatus(task.contractId, task.itemIndex, 'in_progress')}
                            >
                              <PlayCircle className="h-3.5 w-3.5" /> Inizia
                            </Button>
                          )}
                          {task.status === 'in_progress' && (
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="h-8 gap-2 border-green-200 text-green-600 hover:bg-green-50 font-bold text-[10px] uppercase"
                              onClick={() => handleUpdateStatus(task.contractId, task.itemIndex, 'completed')}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Completa
                            </Button>
                          )}
                          {task.status === 'completed' && (
                            <Button 
                              size="sm" 
                              variant="ghost" 
                              className="h-8 gap-2 text-muted-foreground font-bold text-[10px] uppercase"
                              onClick={() => handleUpdateStatus(task.contractId, task.itemIndex, 'in_progress')}
                            >
                              <PauseCircle className="h-3.5 w-3.5" /> Riapri
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filteredTasks.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="h-48 text-center">
                      <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground italic">
                        <ClipboardList className="h-10 w-10 opacity-10 mb-2" />
                        <p>Nessuna lavorazione assegnata o corrispondente ai filtri.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
