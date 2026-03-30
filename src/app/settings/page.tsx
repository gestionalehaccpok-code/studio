"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Settings2, BookOpen, Trash2, Edit2, Tag, FolderPlus, X, ChevronRight, ClipboardCheck, FlaskConical, Droplets, Pizza, Users, ShieldCheck, Mail, UserPlus, Check, Info, MoreVertical, Layers, Clock, Infinity as InfinityIcon, CalendarDays, KeyRound, AlertTriangle, Eye, EyeOff, Search, LayoutGrid, CreditCard, Link2, ExternalLink, Phone, Server } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { Service, ServiceType, PredefinedAnalysis, InspectionSettings, User, UserRole, Category, PaymentSettings, MailSettings } from "@/lib/types";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";

export default function SettingsPage() {
  const { 
    services, 
    categories, 
    inspectionSettings, 
    paymentSettings,
    mailSettings,
    addService, 
    updateService, 
    deleteService, 
    addCategory, 
    updateCategory, 
    deleteCategory, 
    setInspectionSettings,
    setPaymentSettings,
    setMailSettings
  } = useServices();
  const { users, addUser, updateUser, deleteUser } = useUsers();
  const { user: authUser } = useUser();
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);
  const { toast } = useToast();

  // Access check
  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  useEffect(() => {
    setIsMounted(true);
    if (isMounted && currentUserProfile && !['superadmin'].includes(currentUserProfile.role)) {
      router.push('/dashboard');
    }
  }, [isMounted, currentUserProfile, router]);

  // Modals States
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // Stripe Settings State
  const [stripeForm, setStripeForm] = useState<PaymentSettings["stripe"]>(paymentSettings.stripe);
  // Mail Settings State
  const [mailForm, setMailForm] = useState<MailSettings>(mailSettings);

  useEffect(() => {
    if (paymentSettings) setStripeForm(paymentSettings.stripe);
    if (mailSettings) setMailForm(mailSettings);
  }, [paymentSettings, mailSettings]);

  // Active Category View
  const [viewingCategory, setViewingCategory] = useState<Category | null>(null);
  const [activeSubFilter, setActiveSubFilter] = useState<string>("all");

  // Rename Category States
  const [categoryToRename, setCategoryToRename] = useState<Category | null>(null);
  const [renamedCategoryName, setRenamedCategoryName] = useState("");

  // Forms States
  const [serviceForm, setServiceForm] = useState<Partial<Service>>({
    name: "",
    price: 0,
    taxRate: 22,
    type: 'servizio standard',
    duration: "12",
    category: "",
    subcategory: "",
    description: ""
  });

  const [userForm, setUserForm] = useState<Partial<User>>({
    name: "",
    email: "",
    phone: "",
    password: "",
    role: "consulente",
    managedConsultantIds: [],
    canViewSchedule: false
  });

  const [newCategoryName, setNewCategoryName] = useState("");
  const [newSubcategoryName, setNewSubcategoryName] = useState<Record<string, string>>({});

  const handleSaveService = () => {
    if (!serviceForm.name || !serviceForm.type) return;
    
    const serviceData = {
      ...serviceForm,
      id: editingService?.id || `SRV-${Date.now()}`,
    } as Service;

    if (editingService) {
      updateService(editingService.id, serviceData);
      toast({ title: "Servizio aggiornato" });
    } else {
      addService(serviceData);
      toast({ title: "Servizio aggiunto al catalogo" });
    }
    setIsServiceModalOpen(false);
    setEditingService(null);
    setServiceForm({ name: "", price: 0, taxRate: 22, type: 'servizio standard', duration: "12", category: "", subcategory: "", description: "" });
  };

  const handleSaveUser = () => {
    if (!userForm.name || !userForm.email) {
      toast({ title: "Attenzione", description: "Compila nome ed email correttamente.", variant: "destructive" });
      return;
    }

    const userData = {
      ...userForm,
      id: editingUser?.id || `USR-${Date.now()}`,
    } as User;

    if (editingUser) {
      updateUser(editingUser.id, userData);
      toast({ title: "Profilo utente aggiornato" });
    } else {
      addUser(userData);
      toast({ 
        title: "Nuovo Membro Registrato", 
        description: `L'account di ${userData.name} è stato creato con successo.` 
      });
    }
    setIsUserModalOpen(false);
    setEditingUser(null);
    setShowPassword(false);
    setUserForm({ name: "", email: "", phone: "", password: "", role: "consulente", managedConsultantIds: [], canViewSchedule: false });
  };

  const handleSaveStripe = () => {
    setPaymentSettings({ stripe: stripeForm });
    toast({ title: "Configurazione salvata", description: "Le impostazioni di Stripe sono state aggiornate." });
  };

  const handleSaveMail = () => {
    setMailSettings(mailForm);
    toast({ title: "Server Mail Configurato", description: "Le impostazioni SMTP sono state salvate." });
  };

  const openEditUser = (u: User) => {
    setEditingUser(u);
    setUserForm({ ...u });
    setIsUserModalOpen(true);
  };

  const openEditService = (s: Service) => {
    setEditingService(s);
    setServiceForm({ ...s });
    setIsServiceModalOpen(true);
  };

  const handleAddCategory = () => {
    if (!newCategoryName.trim()) return;
    const newCat: Category = {
      id: `cat-${Date.now()}`,
      name: newCategoryName.trim(),
      subcategories: []
    };
    addCategory(newCat);
    setNewCategoryName("");
    toast({ title: "Categoria Aggiunta" });
  };

  const handleRemoveCategory = (id: string) => {
    deleteCategory(id);
    toast({ title: "Categoria Rimossa" });
  };

  const handleOpenRename = (cat: Category) => {
    setCategoryToRename(cat);
    setRenamedCategoryName(cat.name);
  };

  const handleSaveRename = () => {
    if (!categoryToRename || !renamedCategoryName.trim()) return;
    updateCategory(categoryToRename.id, { ...categoryToRename, name: renamedCategoryName.trim() });
    setCategoryToRename(null);
    setRenamedCategoryName("");
    toast({ title: "Categoria Aggiornata" });
  };

  const handleAddSubcategory = (catId: string) => {
    const subName = newSubcategoryName[catId];
    if (!subName?.trim()) return;
    
    const cat = categories.find(c => c.id === catId);
    if (cat) {
      const updatedCat = { ...cat, subcategories: [...cat.subcategories, subName.trim()] };
      updateCategory(catId, updatedCat);
      setNewSubcategoryName({ ...newSubcategoryName, [catId]: "" });
      toast({ title: "Sottocategoria Aggiunta" });
    }
  };

  const handleRemoveSubcategory = (catId: string, subIdx: number) => {
    const cat = categories.find(c => c.id === catId);
    if (cat) {
      const updatedCat = { ...cat, subcategories: cat.subcategories.filter((_, i) => i !== subIdx) };
      updateCategory(catId, updatedCat);
      toast({ title: "Sottocategoria Rimossa" });
    }
  };

  const currentCategoryObj = categories.find(c => c.name === serviceForm.category);
  const availableSubcategories = currentCategoryObj?.subcategories || [];

  const servicesByCategory = useMemo(() => {
    const grouped: Record<string, Service[]> = {};
    services.forEach(s => {
      const cat = s.category || "Altro";
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(s);
    });
    return grouped;
  }, [services]);

  const filteredServicesInModal = useMemo(() => {
    if (!viewingCategory) return [];
    const catServices = servicesByCategory[viewingCategory.name] || [];
    if (activeSubFilter === 'all') return catServices;
    return catServices.filter(s => s.subcategory === activeSubFilter);
  }, [viewingCategory, servicesByCategory, activeSubFilter]);

  if (!isMounted || (currentUserProfile && !['superadmin'].includes(currentUserProfile.role))) return null;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tight mb-2">Impostazioni Piattaforma</h1>
            <p className="text-muted-foreground">Configura il team, il catalogo servizi e i parametri di sistema.</p>
          </div>
        </div>

        <Tabs defaultValue="team" className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="team" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Users className="h-4 w-4" /> Gestione Team
            </TabsTrigger>
            <TabsTrigger value="catalog" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <ShieldCheck className="h-4 w-4" /> Catalogo Servizi
            </TabsTrigger>
            <TabsTrigger value="inspections" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <ClipboardCheck className="h-4 w-4" /> Config. Ispezioni
            </TabsTrigger>
            <TabsTrigger value="mail" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Mail className="h-4 w-4" /> Server Mail
            </TabsTrigger>
            <TabsTrigger value="payments" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <CreditCard className="h-4 w-4" /> Pagamenti
            </TabsTrigger>
          </TabsList>

          <TabsContent value="team" className="animate-in fade-in-50 duration-500">
            <Card className="border-none shadow-sm overflow-hidden">
              <CardHeader className="bg-white border-b flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-bold">Membri del Team</CardTitle>
                  <CardDescription>Crea nuovi account e assegna loro una password per l'accesso immediato.</CardDescription>
                </div>
                <Button onClick={() => setIsUserModalOpen(true)} className="gap-2 rounded-xl h-11 px-6 shadow-lg shadow-primary/20">
                  <UserPlus className="h-4 w-4" /> Crea Nuovo Account
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/50">
                      <TableHead className="font-bold uppercase text-[10px] pl-6">Utente</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Email Aziendale</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Ruolo Assegnato</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Permessi</TableHead>
                      <TableHead className="text-right font-bold uppercase text-[10px] pr-6">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((u) => (
                      <TableRow key={u.id} className="hover:bg-slate-50/50 transition-colors">
                        <TableCell className="pl-6">
                          <span className="font-bold text-sm text-slate-800">{u.name}</span>
                        </TableCell>
                        <TableCell className="text-xs font-medium text-slate-500 font-mono">{u.email}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn(
                            "uppercase text-[9px] font-black px-2 tracking-widest",
                            u.role === 'superadmin' ? "border-red-200 text-red-600 bg-red-50" :
                            u.role === 'capo area' ? "border-blue-200 text-blue-600 bg-blue-50" :
                            u.role === 'ufficio' ? "border-purple-200 text-purple-600 bg-purple-50" :
                            "border-slate-200 text-slate-600 bg-slate-50"
                          )}>
                            {u.role}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            {u.role === 'capo area' && (
                              <span className="text-[10px] font-black text-blue-600 uppercase tracking-tighter">
                                Team Leader ({u.managedConsultantIds?.length || 0} Consulenti)
                              </span>
                            )}
                            {u.canViewSchedule && (
                              <Badge variant="outline" className="w-fit text-[8px] font-black uppercase bg-green-50 text-green-700 border-green-200 gap-1 px-1.5 h-4">
                                <CalendarDays className="h-2 w-2" /> Scadenzario Attivo
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => openEditUser(u)}>
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            {u.email !== authUser?.email && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => deleteUser(u.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="catalog" className="animate-in fade-in-50 duration-500">
            <div className="space-y-6">
              <Card className="border-none shadow-sm overflow-hidden">
                <CardHeader className="bg-white border-b flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-lg font-bold">Catalogo Servizi per Categoria</CardTitle>
                    <CardDescription>Consulta e gestisci i servizi raggruppati per area tematica.</CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setIsCategoryModalOpen(true)} className="gap-2 rounded-xl">
                      <Layers className="h-4 w-4" /> Gestione Categorie
                    </Button>
                    <Button onClick={() => setIsServiceModalOpen(true)} className="gap-2 rounded-xl">
                      <Plus className="h-4 w-4" /> Nuovo Servizio
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {categories.map((cat) => {
                      const catServices = servicesByCategory[cat.name] || [];
                      return (
                        <Card key={cat.id} className="group hover:ring-2 ring-primary/20 transition-all cursor-pointer bg-white" onClick={() => { setViewingCategory(cat); setActiveSubFilter('all'); }}>
                          <CardHeader className="pb-2">
                            <div className="flex items-center justify-between">
                              <div className="p-2 bg-primary/10 text-primary rounded-lg group-hover:bg-primary group-hover:text-white transition-colors">
                                <Tag className="h-5 w-5" />
                              </div>
                              <Badge variant="secondary" className="font-black text-[10px]">{catServices.length} Servizi</Badge>
                            </div>
                            <CardTitle className="text-base font-black uppercase mt-4 group-hover:text-primary transition-colors">{cat.name}</CardTitle>
                          </CardHeader>
                          <CardContent className="pb-4">
                            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">
                              {cat.subcategories.length} Sottocategorie definite
                            </p>
                          </CardContent>
                          <CardFooter className="pt-0">
                            <Button variant="ghost" className="w-full text-[10px] font-black uppercase gap-2">
                              Visualizza Prestazioni <ChevronRight className="h-3 w-3" />
                            </Button>
                          </CardFooter>
                        </Card>
                      );
                    })}
                    
                    {servicesByCategory["Altro"] && (
                      <Card className="hover:ring-2 ring-slate-200 transition-all cursor-pointer bg-slate-50 border-dashed" onClick={() => { setViewingCategory({ id: 'none', name: 'Altro', subcategories: [] }); setActiveSubFilter('all'); }}>
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <div className="p-2 bg-slate-200 text-slate-500 rounded-lg">
                              <MoreVertical className="h-5 w-5" />
                            </div>
                            <Badge variant="outline" className="font-black text-[10px]">{servicesByCategory["Altro"].length}</Badge>
                          </div>
                          <CardTitle className="text-base font-black uppercase mt-4">Altri Servizi</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">Servizi non categorizzati</p>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="inspections" className="animate-in fade-in-50 duration-500">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {(['tamponi', 'acqua', 'alimenti'] as const).map((type) => (
                <Card key={type} className="border-none shadow-sm">
                  <CardHeader className="bg-slate-50/50 border-b">
                    <CardTitle className="text-sm font-black uppercase flex items-center gap-2">
                      {type === 'tamponi' ? <FlaskConical className="h-4 w-4 text-primary" /> :
                       type === 'acqua' ? <Droplets className="h-4 w-4 text-blue-500" /> :
                       <Pizza className="h-4 w-4 text-orange-500" />}
                      {type}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4">
                    <div className="space-y-2">
                      {(inspectionSettings[type] || []).map((a) => (
                        <div key={a.id} className="flex items-center justify-between p-2 bg-white rounded-lg border text-xs font-medium">
                          <span>{a.name}</span>
                          <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" 
                            onClick={() => {
                              setInspectionSettings({
                                ...inspectionSettings,
                                [type]: inspectionSettings[type].filter(x => x.id !== a.id)
                              });
                            }}>
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                      <div className="pt-2 flex gap-2">
                        <Input id={`new-${type}`} placeholder="Nuova analisi..." className="h-8 text-xs" />
                        <Button size="sm" className="h-8 w-8 p-0" 
                          onClick={() => {
                            const input = document.getElementById(`new-${type}`) as HTMLInputElement;
                            if (!input.value) return;
                            setInspectionSettings({
                              ...inspectionSettings,
                              [type]: [...(inspectionSettings[type] || []), { id: `AN-${Date.now()}`, name: input.value }]
                            });
                            input.value = "";
                          }}>
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="mail" className="animate-in fade-in-50 duration-500">
            <div className="max-w-4xl mx-auto space-y-6">
              <Card className="border-none shadow-sm overflow-hidden">
                <CardHeader className="bg-white border-b flex flex-row items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-primary text-white rounded-2xl shadow-lg">
                      <Server className="h-6 w-6" />
                    </div>
                    <div>
                      <CardTitle className="text-xl font-black tracking-tight">Configurazione SMTP</CardTitle>
                      <CardDescription>Parametri per l'invio automatico delle email di validazione (OTP).</CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Label htmlFor="mail-toggle" className="text-[10px] font-black uppercase text-muted-foreground">Abilita Invio Automatico</Label>
                    <Switch 
                      id="mail-toggle" 
                      checked={mailForm.enabled} 
                      onCheckedChange={(val) => setMailForm({...mailForm, enabled: val})}
                    />
                  </div>
                </CardHeader>
                <CardContent className="p-8 space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <div className="space-y-2">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest ml-1">Host SMTP</Label>
                        <Input 
                          value={mailForm.host}
                          onChange={(e) => setMailForm({...mailForm, host: e.target.value})}
                          placeholder="es. smtps.aruba.it" 
                          className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest ml-1">Porta</Label>
                          <Input 
                            type="number"
                            value={mailForm.port}
                            onChange={(e) => setMailForm({...mailForm, port: parseInt(e.target.value) || 465})}
                            placeholder="465" 
                            className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-bold"
                          />
                        </div>
                        <div className="space-y-2 flex flex-col justify-end pb-3">
                          <div className="flex items-center space-x-2">
                            <Checkbox 
                              id="mail-secure" 
                              checked={mailForm.secure} 
                              onCheckedChange={(val) => setMailForm({...mailForm, secure: !!val})}
                            />
                            <Label htmlFor="mail-secure" className="text-[10px] uppercase font-bold">Usa SSL/TLS</Label>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="space-y-2">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest ml-1">Username (Email Mittente)</Label>
                        <div className="relative">
                          <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input 
                            value={mailForm.user}
                            onChange={(e) => setMailForm({...mailForm, user: e.target.value})}
                            placeholder="vinsystem@chemichal.net" 
                            className="h-12 rounded-xl bg-slate-50 border-none shadow-inner pl-12 font-bold"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest ml-1">Password SMTP</Label>
                        <div className="relative">
                          <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input 
                            type="password"
                            value={mailForm.pass}
                            onChange={(e) => setMailForm({...mailForm, pass: e.target.value})}
                            placeholder="••••••••" 
                            className="h-12 rounded-xl bg-slate-50 border-none shadow-inner pl-12"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="bg-slate-50/50 p-6 border-t flex justify-end">
                  <Button onClick={handleSaveMail} className="px-8 font-black rounded-xl h-11 shadow-lg shadow-primary/20">
                    Salva Configurazione Mail
                  </Button>
                </CardFooter>
              </Card>

              <Alert className="bg-amber-50 border-amber-100 rounded-2xl">
                <Info className="h-5 w-5 text-amber-600" />
                <AlertDescription className="text-xs text-amber-800 font-bold leading-relaxed ml-2">
                  L'abilitazione dell'invio automatico bypasserà l'apertura delle app locali (Outlook, Gmail, etc.) e invierà i codici direttamente tramite il server Chemichal. Assicurati che le credenziali siano corrette per evitare errori durante la firma dei contratti.
                </AlertDescription>
              </Alert>
            </div>
          </TabsContent>

          <TabsContent value="payments" className="animate-in fade-in-50 duration-500">
            <div className="max-w-4xl mx-auto space-y-6">
              <Card className="border-none shadow-sm overflow-hidden">
                <CardHeader className="bg-white border-b flex flex-row items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg">
                      <CreditCard className="h-6 w-6" />
                    </div>
                    <div>
                      <CardTitle className="text-xl font-black tracking-tight">Integrazione Stripe</CardTitle>
                      <CardDescription>Collega il sistema di pagamento per gestire saldi e incassi digitali.</CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Label htmlFor="stripe-toggle" className="text-[10px] font-black uppercase text-muted-foreground">Stato</Label>
                    <Switch 
                      id="stripe-toggle" 
                      checked={stripeForm.enabled} 
                      onCheckedChange={(val) => setStripeForm({...stripeForm, enabled: val})}
                    />
                  </div>
                </CardHeader>
                <CardContent className="p-8 space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <div className="space-y-2">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest ml-1">Modalità Operativa</Label>
                        <Select value={stripeForm.mode} onValueChange={(v: 'test' | 'live') => setStripeForm({...stripeForm, mode: v})}>
                          <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="test">Test Mode (Sandbox)</SelectItem>
                            <SelectItem value="live">Live Mode (Produzione)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest ml-1">Stripe Publishable Key</Label>
                        <div className="relative">
                          <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input 
                            value={stripeForm.publicKey}
                            onChange={(e) => setStripeForm({...stripeForm, publicKey: e.target.value})}
                            placeholder="pk_test_..." 
                            className="h-12 rounded-xl bg-slate-50 border-none shadow-inner pl-12 font-mono text-xs"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest ml-1">Stripe Secret Key</Label>
                        <div className="relative">
                          <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input 
                            type="password"
                            value={stripeForm.secretKey}
                            onChange={(e) => setStripeForm({...stripeForm, secretKey: e.target.value})}
                            placeholder="sk_test_..." 
                            className="h-12 rounded-xl bg-slate-50 border-none shadow-inner pl-12 font-mono text-xs"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="space-y-2">
                        <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest ml-1">Webhook Secret (Endpoint)</Label>
                        <div className="relative">
                          <Link2 className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input 
                            value={stripeForm.webhookSecret}
                            onChange={(e) => setStripeForm({...stripeForm, webhookSecret: e.target.value})}
                            placeholder="whsec_..." 
                            className="h-12 rounded-xl bg-slate-50 border-none shadow-inner pl-12 font-mono text-xs"
                          />
                        </div>
                        <p className="text-[10px] text-muted-foreground italic px-1">Necessario per ricevere conferme automatiche di pagamento.</p>
                      </div>

                      <div className="p-6 bg-slate-50 rounded-2xl border border-dashed flex flex-col gap-4">
                        <div className="flex items-center gap-3">
                          <div className={cn(
                            "h-3 w-3 rounded-full animate-pulse",
                            stripeForm.enabled && stripeForm.publicKey ? "bg-green-500" : "bg-slate-300"
                          )} />
                          <span className="text-xs font-black uppercase text-slate-600">Stato Connessione</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                          Una volta collegato Stripe, il sistema potrà generare link di pagamento unici per ogni contratto o rata, permettendo ai clienti di pagare con carta di credito o Apple/Google Pay.
                        </p>
                        <Button variant="outline" size="sm" className="w-fit text-[10px] font-black uppercase gap-2" asChild>
                          <a href="https://dashboard.stripe.com/apikeys" target="_blank" rel="noopener noreferrer">
                            Dashboard Stripe <ExternalLink className="h-3 w-3" />
                          </a>
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="bg-slate-50/50 p-6 border-t flex justify-end">
                  <Button onClick={handleSaveStripe} className="px-8 font-black rounded-xl h-11 shadow-lg shadow-primary/20">
                    Salva Configurazione Pagamenti
                  </Button>
                </CardFooter>
              </Card>

              <Alert className="bg-blue-50 border-blue-100 rounded-2xl">
                <Info className="h-5 w-5 text-blue-600" />
                <AlertDescription className="text-xs text-blue-800 font-bold leading-relaxed ml-2">
                  L'abilitazione di Stripe attiverà automaticamente l'opzione "Paga Ora" nel portale cliente e nelle email di promemoria scadenze. Assicurati che le chiavi inserite siano corrette per la modalità selezionata.
                </AlertDescription>
              </Alert>
            </div>
          </TabsContent>
        </Tabs>

        {/* ... (rest of modals) ... */}
      </div>
    </DashboardLayout>
  );
}
