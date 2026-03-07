"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Beaker, FlaskConical, Droplets, Pizza, Search, Plus, ListChecks, Save, Trash2, Eye, Calendar, MapPin, Clock, Thermometer, AlertCircle, FileText, Loader2, Share2, Archive, History, Filter, X } from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser } from "@/firebase";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useLab } from "@/lib/contexts/LabContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LabSample, ShipmentList, AnalysisType, ListStatus, InspectionReport } from "@/lib/types";
import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { ScrollArea } from "@/components/ui/scroll-area";
import { downloadPdf, sharePdf } from "@/lib/pdf-export";

export default function LaboratoryPage() {
  const { jobs: allJobs } = useJobs();
  const { clients: allClients } = useClients();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const { shipmentLists, addShipmentList, updateShipmentList, deleteShipmentList, addSamplesToList } = useLab();
  const { toast } = useToast();
  const router = useRouter();
  
  const [reports, setReports] = useState<InspectionReport[]>([]);
  const [selectedSamples, setSelectedSamples] = useState<string[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [selectedList, setSelectedList] = useState<ShipmentList | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeAnalysisTab, setActiveAnalysisTab] = useState<AnalysisType>('tampone');
  const [isExporting, setIsExporting] = useState(false);
  
  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  useEffect(() => {
    setIsMounted(true);
    if (isMounted && currentUserProfile && !['superadmin', 'ufficio'].includes(currentUserProfile.role)) {
      router.push('/dashboard');
    }
    const savedReports = localStorage.getItem('vinsystem_inspection_reports');
    if (savedReports) setReports(JSON.parse(savedReports));
  }, [isMounted, currentUserProfile, router]);

  const allSamples = useMemo(() => {
    const samples: LabSample[] = [];
    reports.forEach(report => {
      const contract = allJobs.find(j => j.id === report.contractId);
      const client = allClients.find(c => c.id === contract?.clientId);
      if (report.inspectionData) {
        report.inspectionData.tamponi?.forEach(t => samples.push({ id: t.id, contractId: report.id, clientName: client?.name || "N/D", clientAddress: "", date: report.date, time: t.time, type: 'tampone', analysis: t.analysisName || "", point: t.pointDescription }));
        report.inspectionData.prelieviAcqua?.forEach(w => samples.push({ id: w.id, contractId: report.id, clientName: client?.name || "N/D", clientAddress: "", date: report.date, time: w.time, type: 'acqua', analysis: w.analysisName || "", point: w.pointDescription, temp: w.temperature }));
        report.inspectionData.prelieviAlimenti?.forEach(a => samples.push({ id: a.id, contractId: report.id, clientName: client?.name || "N/D", clientAddress: "", date: report.date, time: a.time, type: 'alimento', analysis: a.analysisName || "", point: a.pointDescription }));
      }
    });
    return samples;
  }, [reports, allJobs, allClients]);

  const pendingSamples = useMemo(() => {
    const shippedIds = shipmentLists.flatMap(list => list.samples.map(s => s.id));
    return allSamples.filter(s => !shippedIds.includes(s.id));
  }, [allSamples, shipmentLists]);

  if (!isMounted || (currentUserProfile && !['superadmin', 'ufficio'].includes(currentUserProfile.role))) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <h1 className="text-3xl font-bold">Laboratorio Analisi</h1>
        <Tabs defaultValue="pending">
          <TabsList><TabsTrigger value="pending">Campioni Pendenti</TabsTrigger><TabsTrigger value="history">Liste Spedizione</TabsTrigger></TabsList>
          <TabsContent value="pending" className="pt-6">
            <Card><CardContent><Table><TableHeader><TableRow><TableHead>Cliente</TableHead><TableHead>Analisi</TableHead><TableHead>Tipo</TableHead></TableRow></TableHeader><TableBody>{pendingSamples.map(s => (<TableRow key={s.id}><TableCell>{s.clientName}</TableCell><TableCell>{s.analysis}</TableCell><TableCell>{s.type}</TableCell></TableRow>))}</TableBody></Table></CardContent></Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
