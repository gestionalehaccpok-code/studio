"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser } from "@/firebase";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useMemo, useState, useEffect, useRef } from "react";
import { format, isAfter, isBefore, addDays, parseISO, addMonths, startOfDay } from "date-fns";
import { 
  CalendarDays, 
  Wallet, 
  Briefcase, 
  FileWarning, 
  Clock, 
  User, 
  Plus, 
  Search, 
  Check, 
  Info, 
  FileText, 
  MousePointer2, 
  ArrowLeft, 
  Layers, 
  Trash2, 
  AlertTriangle, 
  Building2, 
  Tag, 
  Edit2, 
  GraduationCap, 
  Fingerprint, 
  Mail, 
  Phone, 
  MapPin, 
  UserPlus, 
  Filter, 
  X, 
  Scan, 
  PlusCircle, 
  Loader2, 
  MessageSquare 
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Contract, ContractLineItem, TraineeInfo } from "@/lib/types";
import { Separator } from "@/components/ui/separator";
import { extractTraineeData } from "@/ai/flows/ai-trainee-data-extractor";

export default function ScadenzarioPage() {
  const { jobs, addJob, updateJob, deleteJob, deleteJobs } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const { services: catalogServices } = useServices();
  const { toast } = useToast();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const accessibleClients = useMemo(() => {
    if (!currentUserProfile) return [];
    const { role, id: myId, managedConsultantIds = [] } = currentUserProfile;
    if (['superadmin', 'ufficio'].includes(role)) return clients;
    const myTeamIds = [myId, ...managedConsultantIds];
    return clients.filter(c => (c.assignedUserIds || []).some(uid => myTeamIds.includes(uid)));
  }, [clients, currentUserProfile]);

  const accessibleJobs = useMemo(() => {
    if (!currentUserProfile) return [];
    const { role, id: myId, managedConsultantIds = [] } = currentUserProfile;
    if (['superadmin', 'ufficio'].includes(role)) return jobs;
    const myTeamIds = [myId, ...managedConsultantIds];
    return jobs.filter(j => myTeamIds.includes(j.createdBy || ""));
  }, [jobs, currentUserProfile]);

  const pendingWorkItems = useMemo(() => {
    const items: any[] = [];
    accessibleJobs.forEach(job => {
      if (job.status === 'active' && job.items) {
        const client = accessibleClients.find(c => c.id === job.clientId);
        job.items.forEach(item => {
          if (item.status !== 'completed') {
            if (item.trainees && item.trainees.length > 0) {
              item.trainees.forEach((trainee, tIdx) => {
                items.push({ id: job.id, serviceId: item.serviceId, traineeIdx: tIdx, name: item.name, client: client?.name || "N/D", deadline: job.endDate, status: item.status || 'pending', traineeName: trainee.name });
              });
            } else {
              items.push({ id: job.id, serviceId: item.serviceId, name: item.name, client: client?.name || "N/D", deadline: job.endDate, status: item.status || 'pending' });
            }
          }
        });
      }
    });
    return items.sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [accessibleJobs, accessibleClients]);

  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <h1 className="text-3xl font-bold">Scadenzario Centrale</h1>
        <Card><CardContent className="p-0">
          <Table>
            <TableHeader><TableRow><TableHead>Scadenza</TableHead><TableHead>Servizio</TableHead><TableHead>Cliente</TableHead><TableHead>Stato</TableHead></TableRow></TableHeader>
            <TableBody>
              {pendingWorkItems.map((item, idx) => (
                <TableRow key={idx}>
                  <TableCell className="font-bold text-primary">{item.deadline}</TableCell>
                  <TableCell>{item.name} {item.traineeName && <span className="text-xs text-muted-foreground">({item.traineeName})</span>}</TableCell>
                  <TableCell>{item.client}</TableCell>
                  <TableCell><Badge variant="outline" className="capitalize">{item.status.replace('_', ' ')}</Badge></TableCell>
                </TableRow>
              ))}
              {pendingWorkItems.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="h-32 text-center text-muted-foreground italic">
                    Nessuna scadenza imminente trovata per i criteri selezionati.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent></Card>
      </div>
    </DashboardLayout>
  );
}
