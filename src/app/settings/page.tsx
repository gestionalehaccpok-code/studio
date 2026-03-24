
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Settings2, BookOpen, Trash2, Edit2, Tag, FolderPlus, X, ChevronRight, ClipboardCheck, FlaskConical, Droplets, Pizza, Users, ShieldCheck, Mail, UserPlus, Check, Info, MoreVertical, Layers, Clock, Infinity as InfinityIcon, CalendarDays, KeyRound, AlertTriangle, Eye, EyeOff, Search, LayoutGrid, CreditCard, Link2, ExternalLink, Phone } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { Service, ServiceType, PredefinedAnalysis, InspectionSettings, User, UserRole, Category, PaymentSettings } from "@/lib/types";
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
    addService, 
    updateService, 
    deleteService, 
    addCategory, 
    updateCategory, 
    deleteCategory, 
    setInspectionSettings,
    setPaymentSettings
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

  useEffect(() => {
    if (paymentSettings) {
      setStripeForm(paymentSettings.stripe);
    }
  }, [paymentSettings]);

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

        <Dialog open={!!viewingCategory} onOpenChange={(open) => !open && setViewingCategory(null)}>
          <DialogContent className="sm:max-w-[1000px] h-[85vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary text-white rounded-lg">
                    <Tag className="h-6 w-6" />
                  </div>
                  <div>
                    <DialogTitle className="text-2xl font-black uppercase tracking-tight">{viewingCategory?.name}</DialogTitle>
                    <DialogDescription className="font-bold text-[10px] uppercase text-primary">Elenco prestazioni nel catalogo</DialogDescription>
                  </div>
                </div>
                <Button onClick={() => { setServiceForm({...serviceForm, category: viewingCategory?.name}); setIsServiceModalOpen(true); }} className="gap-2 rounded-xl h-9 font-bold">
                  <Plus className="h-4 w-4" /> Aggiungi Servizio
                </Button>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-hidden flex flex-col">
              {viewingCategory && viewingCategory.subcategories.length > 0 && (
                <div className="px-6 py-4 bg-white border-b flex flex-wrap gap-2">
                  <Button 
                    variant={activeSubFilter === 'all' ? 'default' : 'outline'} 
                    size="sm" 
                    onClick={() => setActiveSubFilter('all')}
                    className="h-7 text-[9px] font-black uppercase rounded-full"
                  >
                    Tutte
                  </Button>
                  {viewingCategory.subcategories.map((sub, idx) => (
                    <Button 
                      key={idx} 
                      variant={activeSubFilter === sub ? 'default' : 'outline'} 
                      size="sm" 
                      onClick={() => setActiveSubFilter(sub)}
                      className="h-7 text-[9px] font-black uppercase rounded-full"
                    >
                      {sub}
                    </Button>
                  ))}
                </div>
              )}

              <ScrollArea className="flex-1 p-6">
                <div className="border rounded-xl overflow-hidden bg-white shadow-sm">
                  <Table>
                    <TableHeader className="bg-slate-50/50">
                      <TableRow>
                        <TableHead className="font-bold uppercase text-[10px]">Nome Servizio</TableHead>
                        <TableHead className="font-bold uppercase text-[10px]">Sottocategoria</TableHead>
                        <TableHead className="font-bold uppercase text-[10px]">Tipo</TableHead>
                        <TableHead className="font-bold uppercase text-[10px] text-right">Prezzo</TableHead>
                        <TableHead className="text-right font-bold uppercase text-[10px]">Azioni</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredServicesInModal.map((s) => (
                        <TableRow key={s.id} className="hover:bg-slate-50/50 transition-colors">
                          <TableCell className="font-bold text-sm text-slate-700">{s.name}</TableCell>
                          <TableCell>
                            {s.subcategory ? (
                              <Badge variant="outline" className="text-[9px] font-black uppercase bg-primary/5 text-primary border-primary/10">
                                {s.subcategory}
                              </Badge>
                            ) : <span className="text-[10px] italic text-muted-foreground">Nessuna</span>}
                          </TableCell>
                          <TableCell className="text-[10px] capitalize text-muted-foreground font-medium">{s.type}</TableCell>
                          <TableCell className="text-right font-black text-primary">€{s.price.toLocaleString('it-IT')}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => openEditService(s)}>
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => deleteService(s.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                      {filteredServicesInModal.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={5} className="h-32 text-center text-muted-foreground italic">
                            Nessun servizio trovato per i filtri selezionati.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </ScrollArea>
            </div>

            <DialogFooter className="p-6 border-t bg-slate-50/50">
              <Button variant="outline" onClick={() => setViewingCategory(null)} className="rounded-xl px-8 font-bold">Chiudi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isUserModalOpen} onOpenChange={(open) => { setIsUserModalOpen(open); if(!open) setEditingUser(null); }}>
          <DialogContent className="sm:max-w-[550px] rounded-3xl overflow-hidden p-0 border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-primary/10 text-primary rounded-2xl">
                  {editingUser ? <Edit2 className="h-8 w-8" /> : <UserPlus className="h-8 w-8" />}
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">
                    {editingUser ? 'Gestione Profilo' : 'Crea Nuovo Account'}
                  </DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary tracking-widest mt-1">
                    Riservato all'Amministrazione
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="p-8 space-y-6">
              <div className="grid gap-6">
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Nominativo Completo</Label>
                  <Input 
                    value={userForm.name || ""} 
                    onChange={(e) => setUserForm({...userForm, name: e.target.value})} 
                    placeholder="es. Mario Rossi" 
                    className="h-12 rounded-xl bg-slate-50 border-none shadow-inner"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Email Aziendale (Identificativo Login)</Label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input 
                        type="email" 
                        value={userForm.email || ""} 
                        onChange={(e) => setUserForm({...userForm, email: e.target.value})} 
                        placeholder="nome@chemichal.net" 
                        className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-mono pl-12"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Recapito Telefonico</Label>
                    <div className="relative">
                      <Phone className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input 
                        type="tel" 
                        value={userForm.phone || ""} 
                        onChange={(e) => setUserForm({...userForm, phone: e.target.value})} 
                        placeholder="+39 000..." 
                        className="h-12 rounded-xl bg-slate-50 border-none shadow-inner pl-12"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Password di Accesso</Label>
                  <div className="relative">
                    <Input 
                      type={showPassword ? "text" : "password"}
                      value={userForm.password || ""} 
                      onChange={(e) => setUserForm({...userForm, password: e.target.value})} 
                      placeholder="Imposta password..." 
                      className="h-12 rounded-xl bg-slate-50 border-none shadow-inner pr-12"
                    />
                    <button 
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary transition-colors"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                  <p className="text-[10px] text-muted-foreground italic ml-1">L'utente potrà accedere direttamente usando questa password.</p>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Ruolo Operativo</Label>
                    <Select value={userForm.role} onValueChange={(v: UserRole) => setUserForm({...userForm, role: v})}>
                      <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none shadow-inner">
                        <SelectValue placeholder="Seleziona ruolo" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="superadmin">Superadmin</SelectItem>
                        <SelectItem value="ufficio">Ufficio</SelectItem>
                        <SelectItem value="capo area">Capo Area</SelectItem>
                        <SelectItem value="consulente">Consulente</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 flex flex-col justify-end">
                    <div className="flex items-center space-x-2 h-12 bg-primary/5 rounded-xl border border-primary/10 px-4">
                      <Checkbox 
                        id="viewSchedule" 
                        checked={userForm.canViewSchedule || false}
                        onCheckedChange={(checked) => setUserForm({...userForm, canViewSchedule: !!checked})}
                      />
                      <Label htmlFor="viewSchedule" className="text-[9px] font-black uppercase text-primary cursor-pointer">Abilita Scadenzario</Label>
                    </div>
                  </div>
                </div>

                {userForm.role === 'capo area' && (
                  <div className="space-y-3 pt-4 border-t">
                    <Label className="text-[10px] font-black uppercase text-blue-600 flex items-center gap-2">
                      <Users className="h-3 w-3" /> Membri del Team (Consulenti Gestiti)
                    </Label>
                    <div className="grid grid-cols-1 gap-2 p-4 bg-slate-50 rounded-2xl border border-dashed max-h-[180px] overflow-y-auto">
                      {users.filter(u => u.role === 'consulente').map(cons => (
                        <div key={cons.id} className="flex items-center space-x-3 p-2 bg-white rounded-xl border shadow-sm transition-all hover:ring-2 ring-primary/10">
                          <Checkbox 
                            id={`cons-${cons.id}`} 
                            checked={(userForm.managedConsultantIds || []).includes(cons.id)}
                            onCheckedChange={(checked) => {
                              const current = userForm.managedConsultantIds || [];
                              const next = checked ? [...current, cons.id] : current.filter(id => id !== cons.id);
                              setUserForm({...userForm, managedConsultantIds: next});
                            }}
                          />
                          <Label htmlFor={`cons-${cons.id}`} className="flex-1 cursor-pointer text-xs font-bold text-slate-700">{cons.name}</Label>
                        </div>
                      ))}
                      {users.filter(u => u.role === 'consulente').length === 0 && (
                        <p className="text-[10px] italic text-muted-foreground text-center py-2">Nessun consulente disponibile nel sistema.</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" className="font-bold rounded-2xl h-12 px-8" onClick={() => setIsUserModalOpen(false)}>Annulla</Button>
              <Button onClick={handleSaveUser} className="font-black px-10 rounded-xl h-12 shadow-lg shadow-primary/20 gap-2">
                {editingUser ? 'Applica Modifiche' : 'Crea Profilo'} <Check className="h-4 w-4" />
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isServiceModalOpen} onOpenChange={(open) => { setIsServiceModalOpen(open); if(!open) setEditingService(null); }}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {editingService ? <Edit2 className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
                {editingService ? 'Modifica Servizio' : 'Nuovo Servizio Catalogo'}
              </DialogTitle>
            </DialogHeader>
            <div className="grid gap-6 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 space-y-2">
                  <Label>Denominazione Servizio</Label>
                  <Input value={serviceForm.name || ""} onChange={(e) => setServiceForm({...serviceForm, name: e.target.value})} placeholder="es. DVR - Documento Valutazione Rischi" />
                </div>
                <div className="space-y-2">
                  <Label>Tipologia</Label>
                  <Select value={serviceForm.type} onValueChange={(v: ServiceType) => setServiceForm({...serviceForm, type: v})}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="visita ispettiva">Visita Ispettiva</SelectItem>
                      <SelectItem value="formazione">Formazione</SelectItem>
                      <SelectItem value="servizio standard">Servizio Standard</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-3">
                  <Label>Durata Servizio</Label>
                  <Select 
                    value={serviceForm.duration === 'none' ? 'none' : 'months'} 
                    onValueChange={(v) => {
                      if (v === 'none') {
                        setServiceForm({...serviceForm, duration: 'none'});
                      } else {
                        setServiceForm({...serviceForm, duration: '12'});
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="months">Tempo Determinato (Mesi)</SelectItem>
                      <SelectItem value="none">Nessuna Scadenza</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  {serviceForm.duration !== 'none' && (
                    <div className="pt-2 animate-in fade-in slide-in-from-top-1">
                      <Input 
                        type="number" 
                        min={1}
                        max={60}
                        placeholder="Mesi..."
                        value={serviceForm.duration && !isNaN(parseInt(serviceForm.duration)) ? serviceForm.duration : "12"} 
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          const safeVal = isNaN(val) ? "1" : Math.min(60, Math.max(1, val)).toString();
                          setServiceForm({...serviceForm, duration: safeVal});
                        }} 
                      />
                      <p className="text-[10px] text-muted-foreground italic mt-1">Inserisci la durata da 1 a 60 mesi.</p>
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Categoria Principale</Label>
                  <Select value={serviceForm.category || ""} onValueChange={(v) => setServiceForm({...serviceForm, category: v, subcategory: ""})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Scegli categoria" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(c => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Sottocategoria</Label>
                  <Select 
                    value={serviceForm.subcategory || ""} 
                    onValueChange={(v) => setServiceForm(prev => ({...prev, subcategory: v}))}
                    disabled={!serviceForm.category}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={serviceForm.category ? "Scegli sottocategoria" : "Seleziona prima una categoria"} />
                    </SelectTrigger>
                    <SelectContent>
                      {availableSubcategories.map((sub, idx) => (
                        <SelectItem key={idx} value={sub}>{sub}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Prezzo (€)</Label>
                  <Input 
                    type="number" 
                    value={serviceForm.price ?? 0} 
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setServiceForm({...serviceForm, price: isNaN(val) ? 0 : val});
                    }} 
                  />
                </div>
                <div className="space-y-2">
                  <Label>Aliquota IVA (%)</Label>
                  <Input 
                    type="number" 
                    value={serviceForm.taxRate ?? 22} 
                    onChange={(e) => {
                      const val = parseInt(e.target.value);
                      setServiceForm({...serviceForm, taxRate: isNaN(val) ? 22 : val});
                    }} 
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Descrizione Estesa</Label>
                <Textarea value={serviceForm.description || ""} onChange={(e) => setServiceForm({...serviceForm, description: e.target.value})} placeholder="Dettagli sulle prestazioni incluse..." />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsServiceModalOpen(false)}>Annulla</Button>
              <Button onClick={handleSaveService} className="font-bold px-8">Salva Servizio</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isCategoryModalOpen} onOpenChange={setIsCategoryModalOpen}>
          <DialogContent className="sm:max-w-[700px] h-[80vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b bg-slate-50/50">
              <DialogTitle className="flex items-center gap-2 text-2xl font-black">
                <Layers className="h-6 w-6 text-primary" /> Gestione Categorie e Sottocategorie
              </DialogTitle>
              <DialogDescription>Configura l'organizzazione gerarchica del catalogo servizi.</DialogDescription>
            </DialogHeader>
            
            <div className="flex-1 overflow-hidden flex flex-col">
              <div className="p-6 border-b space-y-4">
                <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Aggiungi Nuova Categoria Principale</Label>
                <div className="flex gap-2">
                  <Input 
                    placeholder="es. Consulenza Tecnica" 
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    className="h-11 rounded-xl"
                  />
                  <Button onClick={handleAddCategory} className="rounded-xl px-6 font-bold h-11">
                    <Plus className="h-4 w-4 mr-2" /> Aggiungi
                  </Button>
                </div>
              </div>

              <ScrollArea className="flex-1 p-6">
                <div className="space-y-6">
                  {categories.map((cat) => (
                    <div key={cat.id} className="p-4 rounded-2xl border bg-white shadow-sm space-y-4 group">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-primary/5 rounded-lg text-primary">
                            <Tag className="h-5 w-5" />
                          </div>
                          {categoryToRename?.id === cat.id ? (
                            <div className="flex gap-2 items-center flex-1">
                              <Input 
                                value={renamedCategoryName} 
                                onChange={(e) => setRenamedCategoryName(e.target.value)}
                                className="h-8 font-bold text-lg"
                                autoFocus
                              />
                              <Button size="sm" onClick={handleSaveRename}><Check className="h-4 w-4" /></Button>
                              <Button size="sm" variant="ghost" onClick={() => setCategoryToRename(null)}><X className="h-4 w-4" /></Button>
                            </div>
                          ) : (
                            <span className="font-black text-lg text-slate-800">{cat.name}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          {!(categoryToRename?.id === cat.id) && (
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleOpenRename(cat)}>
                              <Edit2 className="h-4 w-4" />
                            </Button>
                          )}
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemoveCategory(cat.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      <div className="pl-10 space-y-3">
                        <div className="flex flex-wrap gap-2">
                          {cat.subcategories.map((sub, idx) => (
                            <Badge key={idx} variant="secondary" className="pl-3 pr-1 py-1 rounded-full gap-1 bg-slate-100 text-slate-600 font-bold border-none">
                              {sub}
                              <Button variant="ghost" size="icon" className="h-4 w-4 hover:bg-slate-200 rounded-full" onClick={() => handleRemoveSubcategory(cat.id, idx)}>
                                <X className="h-2.5 w-2.5" />
                              </Button>
                            </Badge>
                          ))}
                          {cat.subcategories.length === 0 && (
                            <span className="text-xs italic text-muted-foreground">Nessuna sottocategoria inserita.</span>
                          )}
                        </div>

                        <div className="flex gap-2 pt-2">
                          <Input 
                            placeholder="Nuova sottocategoria..." 
                            className="h-8 text-xs bg-slate-50 border-none shadow-inner"
                            value={newSubcategoryName[cat.id] || ""}
                            onChange={(e) => setNewSubcategoryName({ ...newSubcategoryName, [cat.id]: e.target.value })}
                            onKeyDown={(e) => e.key === 'Enter' && handleAddSubcategory(cat.id)}
                          />
                          <Button size="sm" variant="outline" className="h-8 px-3 font-bold text-[10px] uppercase" onClick={() => handleAddSubcategory(cat.id)}>
                            <Plus className="h-3 w-3 mr-1" /> Add
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>

            <DialogFooter className="p-6 border-t bg-slate-50/50">
              <Button variant="outline" onClick={() => setIsCategoryModalOpen(false)} className="rounded-xl px-8 font-bold">Chiudi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
