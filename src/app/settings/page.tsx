"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Settings2, BookOpen, Trash2, Edit2, Tag, FolderPlus, X, ChevronRight, ClipboardCheck, FlaskConical, Droplets, Pizza, Users, ShieldCheck, Mail, UserPlus, User as UserIcon, Check, Info } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { Service, ServiceType, PredefinedAnalysis, InspectionSettings, User, UserRole, Category } from "@/lib/types";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser } from "@/firebase";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function SettingsPage() {
  const { services, categories, inspectionSettings, addService, updateService, deleteService, setCategories, setInspectionSettings } = useServices();
  const { users, addUser, updateUser, deleteUser } = useUsers();
  const { user: authUser } = useUser();
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);
  const { toast } = useToast();

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  useEffect(() => {
    setIsMounted(true);
    if (isMounted && currentUserProfile && !['superadmin', 'ufficio'].includes(currentUserProfile.role)) {
      router.push('/dashboard');
    }
  }, [isMounted, currentUserProfile, router]);

  if (!isMounted || (currentUserProfile && !['superadmin', 'ufficio'].includes(currentUserProfile.role))) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <h1 className="text-3xl font-bold">Impostazioni Piattaforma</h1>
        <Tabs defaultValue="catalog">
          <TabsList><TabsTrigger value="catalog">Catalogo</TabsTrigger><TabsTrigger value="team">Team</TabsTrigger></TabsList>
          <TabsContent value="catalog" className="pt-6">
            <Card><CardHeader><CardTitle>Gestione Servizi</CardTitle></CardHeader><CardContent><Table><TableHeader><TableRow><TableHead>Servizio</TableHead><TableHead>Prezzo</TableHead></TableRow></TableHeader><TableBody>{services.map(s => (<TableRow key={s.id}><TableCell>{s.name}</TableCell><TableCell>€{s.price}</TableCell></TableRow>))}</TableBody></Table></CardContent></Card>
          </TabsContent>
          <TabsContent value="team" className="pt-6">
            <Card><CardHeader><CardTitle>Gestione Utenti</CardTitle></CardHeader><CardContent><Table><TableHeader><TableRow><TableHead>Nome</TableHead><TableHead>Ruolo</TableHead></TableRow></TableHeader><TableBody>{users.map(u => (<TableRow key={u.id}><TableCell>{u.name}</TableCell><TableCell>{u.role}</TableCell></TableRow>))}</TableBody></Table></CardContent></Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
