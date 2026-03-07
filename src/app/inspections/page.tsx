"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Eye, Calendar, Building2, ClipboardCheck, Check, PenTool, ChevronRight, ChevronLeft, FlaskConical, Droplets, Pizza, Trash2, MapPin, Beaker, Loader2, FileDown, MessageSquare } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState, useMemo, useEffect, useRef } from "react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser } from "@/firebase";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { InspectionReport, InspectionData, ChecklistItem } from "@/lib/types";
import { ScrollArea } from "@/components/ui/scroll-area";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { downloadPdf } from "@/lib/pdf-export";

const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { label: "Rispetto delle procedure di autocontrollo e di sanificazione di attrezzature e locali", status: 'conforme', notes: "" },
  { label: "Rispetto delle condizioni igieniche degli operatori compreso il vestiario", status: 'conforme', notes: "" },
  { label: "Ordine e pulizia di spogliatoi e servizi igienici", status: 'conforme', notes: "" },
  { label: "Corretta disposizione e conservazione degli alimenti", status: 'conforme', notes: "" },
  { label: "Verifica della corretta tenuta della documentazione aziendale", status: 'conforme', notes: "" },
  { label: "Verifica azioni di monitoraggio contro agenti infestanti", status: 'conforme', notes: "" },
];

export default function InspectionsPage() {
  const { jobs: allContracts } = useJobs();
  const { clients: allClients } = useClients();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const { inspectionSettings } = useServices();
  const { toast } = useToast();
  
  const [reports, setReports] = useState<InspectionReport[]>([]);
  const [isNewReportOpen, setIsNewReportOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isMounted, setIsMounted] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Wizard state
  const [step, setStep] = useState(1);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [clientSearch, setClientSearch] = useState("");
  const [reportNotes, setReportNotes] = useState("");
  
  const [inspectionData, setInspectionData] = useState<InspectionData>({
    tamponi: [], prelieviAcqua: [], prelieviAlimenti: [], checklist: DEFAULT_CHECKLIST
  });

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const accessibleReports = useMemo(() => {
    if (!currentUserProfile) return [];
    const role = currentUserProfile.role;
    const myId = currentUserProfile.id;
    const managedIds = currentUserProfile.managedConsultantIds || [];

    if (role === 'superadmin' || role === 'ufficio') return reports;

    if (role === 'capo area') {
      const myTeamIds = [myId, ...managedIds];
      return reports.filter(r => myTeamIds.includes(r.inspectorId));
    }

    return reports.filter(r => r.inspectorId === myId);
  }, [reports, currentUserProfile]);

  const accessibleClients = useMemo(() => {
    if (!currentUserProfile) return [];
    const role = currentUserProfile.role;
    const myId = currentUserProfile.id;
    const managedIds = currentUserProfile.managedConsultantIds || [];

    if (role === 'superadmin' || role === 'ufficio') return allClients;

    if (role === 'capo area') {
      const myTeamIds = [myId, ...managedIds];
      return allClients.filter(c => (c.assignedUserIds || []).some(id => myTeamIds.includes(id)));
    }

    return allClients.filter(c => (c.assignedUserIds || []).includes(myId));
  }, [allClients, currentUserProfile]);

  useEffect(() => {
    setIsMounted(true);
    const saved = localStorage.getItem('vinsystem_inspection_reports');
    if (saved) setReports(JSON.parse(saved));
  }, []);

  useEffect(() => {
    if (isMounted) localStorage.setItem('vinsystem_inspection_reports', JSON.stringify(reports));
  }, [reports, isMounted]);

  const filteredReports = useMemo(() => {
    return accessibleReports.filter(r => {
      const contract = allContracts.find(c => c.id === r.contractId);
      const client = allClients.find(cl => cl.id === contract?.clientId);
      return r.id.toLowerCase().includes(searchQuery.toLowerCase()) || client?.name.toLowerCase().includes(searchQuery.toLowerCase());
    });
  }, [accessibleReports, allContracts, allClients, searchQuery]);

  const handleSaveReport = () => {
    if (!selectedClientId || !currentUserProfile) return;
    const contract = allContracts.find(c => c.clientId === selectedClientId && c.status === 'active');
    const newReport: InspectionReport = {
      id: `VRB-${format(new Date(), 'yyyy')}-${(reports.length + 1).toString().padStart(3, '0')}`,
      contractId: contract?.id || `PRT-GEN-${Date.now()}`,
      date: format(new Date(), 'dd/MM/yyyy'),
      inspectorId: currentUserProfile.id,
      content: reportNotes,
      status: 'finalized',
      inspectionData: inspectionData
    };
    setReports([newReport, ...reports]);
    setIsNewReportOpen(false);
    resetForm();
    toast({ title: "Verbale Salvato" });
  };

  const resetForm = () => { setStep(1); setSelectedClientId(null); setReportNotes(""); setInspectionData({ tamponi: [], prelieviAcqua: [], prelieviAlimenti: [], checklist: DEFAULT_CHECKLIST }); };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Verbali Ispezione</h1>
            <p className="text-muted-foreground">Emetti verbali tecnici per i clienti a te assegnati.</p>
          </div>
          <Button onClick={() => setIsNewReportOpen(true)} className="gap-2"><Plus className="h-4 w-4" /> Nuovo Verbale</Button>
        </div>

        <Card className="shadow-sm border-none bg-white">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID Verbale</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredReports.map(r => (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs font-black text-primary">{r.id}</TableCell>
                    <TableCell>{r.date}</TableCell>
                    <TableCell className="font-bold">{allClients.find(c => c.id === allContracts.find(con => con.id === r.contractId)?.clientId)?.name}</TableCell>
                    <TableCell className="text-right"><Button variant="ghost" size="sm"><Eye className="h-4 w-4" /></Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Wizard semplificato per brevità */}
        <Dialog open={isNewReportOpen} onOpenChange={setIsNewReportOpen}>
          <DialogContent className="sm:max-w-[800px]">
            <DialogHeader><DialogTitle>Nuovo Verbale</DialogTitle></DialogHeader>
            <div className="p-4">
              {step === 1 && (
                <ScrollArea className="h-[300px]">
                  {accessibleClients.map(c => (
                    <button key={c.id} className="w-full text-left p-3 hover:bg-muted" onClick={() => setSelectedClientId(c.id)}>{c.name}</button>
                  ))}
                </ScrollArea>
              )}
              {step === 2 && <Textarea value={reportNotes} onChange={e => setReportNotes(e.target.value)} />}
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => step > 1 ? setStep(step - 1) : setIsNewReportOpen(false)}>Indietro</Button>
              <Button onClick={() => step < 2 ? setStep(step + 1) : handleSaveReport()}>Avanti</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
