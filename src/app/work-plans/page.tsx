
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Calendar, User, Search, Check, Trash2, Edit2, Info, Clock, CheckCircle2, XCircle, Building2, ChevronRight, Loader2, ListTodo } from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { useWorkPlans } from "@/lib/contexts/WorkPlansContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser } from "@/firebase";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";
import { WorkPlan, WorkPlanVisit } from "@/lib/types";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function WorkPlansPage() {
  const { workPlans, addWorkPlan, updateWorkPlan, deleteWorkPlan } = useWorkPlans();
  const { clients } = useClients();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const { toast } = useToast();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isVisitModalOpen, setIsVisitModalOpen] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [editingVisitIdx, setEditingVisitIdx] = useState<number | null>(null);
  const [clientSearch, setClientSearch] = useState("");
  
  const [formData, setFormData] = useState<{
    dates: string[];
    selectedClientIds: string[];
  }>({
    dates: [format(new Date(), 'yyyy-MM-dd')],
    selectedClientIds: []
  });

  const [visitForm, setVisitForm] = useState<{
    reason: string;
    status: WorkPlanVisit['status'];
  }>({
    reason: "",
    status: 'in_attesa'
  });

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = useMemo(() => {
    return currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio';
  }, [currentUserProfile]);

  const accessiblePlans = useMemo(() => {
    if (!currentUserProfile) return [];
    if (isAdminOrOffice) return workPlans;
    return workPlans.filter(p => p.createdBy === currentUserProfile.id);
  }, [workPlans, currentUserProfile, isAdminOrOffice]);

  const handleSavePlan = () => {
    if (!currentUserProfile || formData.selectedClientIds.length === 0) {
      toast({ title: "Attenzione", description: "Seleziona almeno un cliente e una data.", variant: "destructive" });
      return;
    }

    const visits: WorkPlanVisit[] = formData.selectedClientIds.map(id => ({
      clientId: id,
      clientName: clients.find(c => c.id === id)?.name || "N/D",
      reason: "",
      status: 'in_attesa'
    }));

    const newPlan: WorkPlan = {
      id: `PLN-${Date.now()}`,
      dates: formData.dates,
      createdBy: currentUserProfile.id,
      createdAt: new Date().toISOString(),
      visits
    };

    addWorkPlan(newPlan);
    setIsAddModalOpen(false);
    setFormData({ dates: [format(new Date(), 'yyyy-MM-dd')], selectedClientIds: [] });
    toast({ title: "Piano di Lavoro creato", description: "Le visite sono state programmate correttamente." });
  };

  const openVisitModal = (planId: string, idx: number) => {
    const plan = workPlans.find(p => p.id === planId);
    if (!plan) return;
    const visit = plan.visits[idx];
    setSelectedPlanId(planId);
    setEditingVisitIdx(idx);
    setVisitForm({
      reason: visit.reason,
      status: visit.status
    });
    setIsVisitModalOpen(true);
  };

  const handleUpdateVisit = () => {
    if (selectedPlanId === null || editingVisitIdx === null) return;
    const plan = workPlans.find(p => p.id === selectedPlanId);
    if (!plan) return;

    const newVisits = [...plan.visits];
    newVisits[editingVisitIdx] = {
      ...newVisits[editingVisitIdx],
      reason: visitForm.reason,
      status: visitForm.status
    };

    updateWorkPlan(selectedPlanId, { visits: newVisits });
    setIsVisitModalOpen(false);
    setSelectedPlanId(null);
    setEditingVisitIdx(null);
    toast({ title: "Visita aggiornata" });
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Piani di Lavoro</h1>
            <p className="text-muted-foreground font-medium text-sm">Programma le visite presso i clienti e monitorane l'esito.</p>
          </div>
          <Button className="rounded-xl shadow-lg gap-2 h-11 px-6 font-bold" onClick={() => setIsAddModalOpen(true)}>
            <Plus className="h-4 w-4" /> Nuovo Piano
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {accessiblePlans.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((plan) => {
            const creator = users.find(u => u.id === plan.createdBy);
            return (
              <Card key={plan.id} className="border-none shadow-sm hover:ring-2 ring-primary/10 transition-all bg-white overflow-hidden flex flex-col">
                <CardHeader className="bg-slate-50/50 border-b pb-4">
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant="outline" className="font-mono text-[9px] uppercase font-black text-primary border-primary/20">
                      ID {plan.id.split('-')[1]}
                    </Badge>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deleteWorkPlan(plan.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <CardTitle className="text-sm font-black flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-primary" />
                      {plan.dates.map(d => format(parseISO(d), 'dd/MM/yyyy')).join(', ')}
                    </CardTitle>
                    <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase">
                      <User className="h-3 w-3" /> {creator?.name}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 p-4 bg-white">
                  <div className="space-y-3">
                    {plan.visits.map((visit, vIdx) => (
                      <div 
                        key={vIdx} 
                        className={cn(
                          "p-3 rounded-xl border flex flex-col gap-2 transition-all cursor-pointer group",
                          visit.status === 'completato' ? "bg-green-50/30 border-green-100" :
                          visit.status === 'non_completato' ? "bg-red-50/30 border-red-100" : "bg-slate-50 border-slate-100 hover:bg-white hover:border-primary/20"
                        )}
                        onClick={() => openVisitModal(plan.id, vIdx)}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-slate-700 truncate max-w-[180px]">{visit.clientName}</span>
                          <Badge className={cn(
                            "text-[8px] font-black uppercase px-1.5 h-4",
                            visit.status === 'completato' ? "bg-green-600" :
                            visit.status === 'non_completato' ? "bg-red-600" : "bg-slate-400"
                          )}>
                            {visit.status.replace('_', ' ')}
                          </Badge>
                        </div>
                        {visit.reason && (
                          <p className="text-[10px] text-slate-500 font-medium italic line-clamp-1">"{visit.reason}"</p>
                        )}
                        <div className="flex justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                          <span className="text-[8px] font-black text-primary uppercase flex items-center gap-1">
                            Modifica esito <ChevronRight className="h-2 w-2" />
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
                <CardFooter className="bg-slate-50/30 border-t py-3 px-4 flex justify-between items-center">
                  <span className="text-[9px] font-black text-slate-400 uppercase">Totale {plan.visits.length} Visite</span>
                  <div className="flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3 text-green-600" />
                    <span className="text-[9px] font-black text-green-600">{plan.visits.filter(v => v.status === 'completato').length} OK</span>
                  </div>
                </CardFooter>
              </Card>
            );
          })}
          {accessiblePlans.length === 0 && (
            <div className="col-span-full h-64 flex flex-col items-center justify-center text-muted-foreground italic border-2 border-dashed rounded-3xl">
              <ListTodo className="h-12 w-12 opacity-10 mb-2" />
              <p>Nessun piano di lavoro programmato.</p>
            </div>
          )}
        </div>

        {/* MODAL NUOVO PIANO */}
        <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
          <DialogContent className="sm:max-w-[700px] h-[85vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <DialogTitle className="text-2xl font-black flex items-center gap-3">
                <Calendar className="h-6 w-6 text-primary" /> Programmazione Piano di Lavoro
              </DialogTitle>
              <DialogDescription>Seleziona i giorni e i clienti per l'attività programmata.</DialogDescription>
            </DialogHeader>
            <div className="flex-1 overflow-hidden flex flex-col p-6 space-y-8">
              <div className="space-y-4">
                <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-1">1. Date di Effettuazione</Label>
                <div className="flex flex-wrap gap-2">
                  {formData.dates.map((d, i) => (
                    <div key={i} className="flex gap-2 items-center animate-in zoom-in-95">
                      <Input 
                        type="date" 
                        value={d} 
                        onChange={(e) => {
                          const nd = [...formData.dates];
                          nd[i] = e.target.value;
                          setFormData({...formData, dates: nd});
                        }}
                        className="h-10 rounded-xl"
                      />
                      {formData.dates.length > 1 && (
                        <Button variant="ghost" size="icon" className="h-10 w-10 text-destructive" onClick={() => setFormData({...formData, dates: formData.dates.filter((_, idx) => idx !== i)})}>
                          <XCircle className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button variant="outline" className="rounded-xl h-10 border-dashed gap-2 text-xs font-bold" onClick={() => setFormData({...formData, dates: [...formData.dates, format(new Date(), 'yyyy-MM-dd')]})}>
                    <Plus className="h-3 w-3" /> Aggiungi Giorno
                  </Button>
                </div>
              </div>

              <div className="flex-1 flex flex-col space-y-4 min-h-0">
                <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-1">2. Selezione Clienti</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Cerca per ragione sociale..." 
                    className="pl-10 h-11 rounded-xl bg-slate-50 border-none"
                    value={clientSearch}
                    onChange={(e) => setClientSearch(e.target.value)}
                  />
                </div>
                <ScrollArea className="flex-1 border rounded-2xl bg-white p-2">
                  {clients.filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase())).map(c => {
                    const isSelected = formData.selectedClientIds.includes(c.id);
                    return (
                      <div 
                        key={c.id} 
                        className={cn(
                          "p-3 rounded-xl cursor-pointer mb-1 transition-all flex items-center justify-between border",
                          isSelected ? "bg-primary border-primary text-white shadow-md scale-[1.01]" : "hover:bg-slate-50 border-transparent"
                        )}
                        onClick={() => {
                          const current = formData.selectedClientIds;
                          const next = isSelected ? current.filter(id => id !== c.id) : [...current, c.id];
                          setFormData({...formData, selectedClientIds: next});
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <div className={cn("p-2 rounded-lg", isSelected ? "bg-white/20" : "bg-slate-100 text-slate-400")}>
                            <Building2 className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-bold text-sm">{c.name}</p>
                            <p className={cn("text-[9px] uppercase font-black tracking-widest", isSelected ? "text-white/70" : "text-muted-foreground")}>{c.city} • P.IVA {c.vatNumber}</p>
                          </div>
                        </div>
                        {isSelected && <Check className="h-4 w-4" />}
                      </div>
                    );
                  })}
                </ScrollArea>
              </div>
            </div>
            <DialogFooter className="p-6 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <span className="text-xs font-black uppercase text-primary">{formData.selectedClientIds.length} Clienti selezionati</span>
              <div className="flex gap-3">
                <Button variant="ghost" onClick={() => setIsAddModalOpen(false)} className="rounded-xl font-bold">Annulla</Button>
                <Button onClick={handleSavePlan} disabled={formData.selectedClientIds.length === 0} className="px-8 font-black rounded-xl h-11 shadow-lg shadow-primary/20">
                  Crea Piano di Lavoro
                </Button>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODAL DETTAGLIO / ESITO VISITA */}
        <Dialog open={isVisitModalOpen} onOpenChange={setIsVisitModalOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-3xl overflow-hidden p-0 border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-primary/5">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-primary text-white rounded-2xl shadow-sm">
                  <Info className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">Esito della Visita</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">
                    {selectedPlanId && editingVisitIdx !== null ? workPlans.find(p => p.id === selectedPlanId)?.visits[editingVisitIdx].clientName : "Dettagli"}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="p-8 space-y-8">
              <div className="space-y-3">
                <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest ml-1">Motivo della Visita / Note Tecniche</Label>
                <Textarea 
                  value={visitForm.reason} 
                  onChange={(e) => setVisitForm({...visitForm, reason: e.target.value})} 
                  placeholder="Descrivi l'obiettivo della visita o l'esito dell'attività..." 
                  className="min-h-[150px] rounded-2xl bg-slate-50 border-none shadow-inner p-4 text-sm font-medium"
                />
              </div>

              <div className="space-y-3">
                <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest ml-1">Stato della Visita</Label>
                <div className="grid grid-cols-3 gap-3">
                  <Button 
                    variant={visitForm.status === 'in_attesa' ? 'default' : 'outline'} 
                    onClick={() => setVisitForm({...visitForm, status: 'in_attesa'})}
                    className="flex flex-col h-20 gap-2 rounded-2xl"
                  >
                    <Clock className="h-5 w-5" />
                    <span className="text-[9px] font-black uppercase">In attesa</span>
                  </Button>
                  <Button 
                    variant={visitForm.status === 'completato' ? 'default' : 'outline'} 
                    onClick={() => setVisitForm({...visitForm, status: 'completato'})}
                    className={cn("flex flex-col h-20 gap-2 rounded-2xl", visitForm.status === 'completato' && "bg-green-600 hover:bg-green-700")}
                  >
                    <CheckCircle2 className="h-5 w-5" />
                    <span className="text-[9px] font-black uppercase">Completato</span>
                  </Button>
                  <Button 
                    variant={visitForm.status === 'non_completato' ? 'default' : 'outline'} 
                    onClick={() => setVisitForm({...visitForm, status: 'non_completato'})}
                    className={cn("flex flex-col h-20 gap-2 rounded-2xl", visitForm.status === 'non_completato' && "bg-red-600 hover:bg-red-700")}
                  >
                    <XCircle className="h-5 w-5" />
                    <span className="text-[9px] font-black uppercase">Fallito</span>
                  </Button>
                </div>
              </div>
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50">
              <Button variant="ghost" onClick={() => setIsVisitModalOpen(false)} className="font-bold rounded-xl px-8 h-12">Chiudi</Button>
              <Button onClick={handleUpdateVisit} className="bg-primary text-white font-black px-10 rounded-xl h-12 shadow-lg gap-2">
                Salva Modifiche <Check className="h-4 w-4" />
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
