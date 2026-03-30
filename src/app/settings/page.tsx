"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Settings2, BookOpen, Trash2, Edit2, Tag, FolderPlus, X, ChevronRight, ClipboardCheck, FlaskConical, Droplets, Pizza, Users, ShieldCheck, Mail, UserPlus, Check, Info, MoreVertical, Layers, Clock, Infinity as InfinityIcon, CalendarDays, KeyRound, AlertTriangle, Eye, EyeOff, Search, LayoutGrid, CreditCard, Link2, ExternalLink, Phone, Server, CheckCircle2 } from "lucide-react";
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
    canViewSchedule: false,
    emailVerified: false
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
    if (!userForm.name || !userForm.email || (!editingUser && !userForm.password)) {
      toast({ title: "Attenzione", description: "Compila tutti i campi obbligatori.", variant: "destructive" });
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
    setUserForm({ name: "", email: "", phone: "", password: "", role: "consulente", managedConsultantIds: [], canViewSchedule: false, emailVerified: false });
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
                <Button onClick={() => { setEditingUser(null); setUserForm({ name: "", email: "", phone: "", password: "", role: "consulente", managedConsultantIds: [], canViewSchedule: false, emailVerified: false }); setIsUserModalOpen(true); }} className="gap-2 rounded-xl h-11 px-6 shadow-lg shadow-primary/20">
                  <UserPlus className="h-4 w-4" /> Crea Nuovo Account
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/50">
                      <TableHead className="font-bold uppercase text-[10px] pl-6">Utente</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Email Aziendale</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Ruolo</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Stato Email</TableHead>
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
                          {u.emailVerified ? (
                            <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-none font-black text-[9px] gap-1 px-2 uppercase">
                              <CheckCircle2 className="h-3 w-3" /> Verificata
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50 font-black text-[9px] gap-1 px-2 uppercase">
                              <AlertTriangle className="h-3 w-3" /> In Attesa
                            </Badge>
                          )}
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

          {/* ... (rest of TabsContent sections for catalog, inspections, mail, payments) ... */}
        </Tabs>

        {/* Modal Gestione Utente */}
        <Dialog open={isUserModalOpen} onOpenChange={setIsUserModalOpen}>
          <DialogContent className="sm:max-w-[600px] rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg">
                  {editingUser ? <Edit2 className="h-8 w-8" /> : <UserPlus className="h-8 w-8" />}
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">{editingUser ? 'Modifica Profilo' : 'Nuovo Account Team'}</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary mt-1 tracking-widest">Configura credenziali e permessi</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="userName" className="text-[10px] font-black uppercase text-slate-400 ml-1">Nominativo Completo</Label>
                  <div className="relative">
                    <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input id="userName" className="pl-10 h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={userForm.name} onChange={e => setUserForm({...userForm, name: e.target.value})} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="userEmail" className="text-[10px] font-black uppercase text-slate-400 ml-1">Email Aziendale</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input id="userEmail" type="email" className="pl-10 h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={userForm.email} onChange={e => setUserForm({...userForm, email: e.target.value.toLowerCase().trim()})} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="userPhone" className="text-[10px] font-black uppercase text-slate-400 ml-1">Recapito Telefonico</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input id="userPhone" className="pl-10 h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={userForm.phone} onChange={e => setUserForm({...userForm, phone: e.target.value})} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="userRole" className="text-[10px] font-black uppercase text-slate-400 ml-1">Ruolo Assegnato</Label>
                  <Select value={userForm.role} onValueChange={(v: UserRole) => setUserForm({...userForm, role: v})}>
                    <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="superadmin">Superadmin</SelectItem>
                      <SelectItem value="capo area">Capo Area</SelectItem>
                      <SelectItem value="consulente">Consulente</SelectItem>
                      <SelectItem value="ufficio">Personale Ufficio</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="userPass" className="text-[10px] font-black uppercase text-slate-400 ml-1">{editingUser ? 'Nuova Password (lascia vuoto per non cambiare)' : 'Password Accesso'}</Label>
                  <div className="relative">
                    <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input id="userPass" type={showPassword ? "text" : "password"} className="pl-10 pr-10 h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={userForm.password} onChange={e => setUserForm({...userForm, password: e.target.value})} />
                    <Button variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-slate-400" onClick={() => setShowPassword(!showPassword)}>
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
              </div>

              <Separator className="bg-slate-100" />

              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-primary/5 rounded-2xl border border-primary/10">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white rounded-lg shadow-sm text-primary"><ShieldCheck className="h-5 w-5" /></div>
                    <div><p className="text-xs font-black uppercase text-slate-700">Verifica Manuale Email</p><p className="text-[10px] font-bold text-muted-foreground">Forza lo stato verificato nel database</p></div>
                  </div>
                  <Switch checked={userForm.emailVerified} onCheckedChange={(val) => setUserForm({...userForm, emailVerified: val})} />
                </div>

                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white rounded-lg shadow-sm text-slate-400"><CalendarDays className="h-5 w-5" /></div>
                    <div><p className="text-xs font-black uppercase text-slate-700">Accesso Scadenzario</p><p className="text-[10px] font-bold text-muted-foreground">Abilita visualizzazione agenda</p></div>
                  </div>
                  <Switch checked={userForm.canViewSchedule} onCheckedChange={(val) => setUserForm({...userForm, canViewSchedule: val})} />
                </div>
              </div>

              {userForm.role === 'capo area' && (
                <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
                  <Label className="text-[10px] font-black uppercase text-primary ml-1">Team Gestito (Seleziona Consulenti)</Label>
                  <div className="grid grid-cols-2 gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    {users.filter(u => u.role === 'consulente').map(u => (
                      <div key={u.id} className="flex items-center space-x-3">
                        <Checkbox 
                          id={`manage-${u.id}`} 
                          checked={(userForm.managedConsultantIds || []).includes(u.id)}
                          onCheckedChange={(checked) => {
                            const ids = userForm.managedConsultantIds || [];
                            setUserForm({
                              ...userForm,
                              managedConsultantIds: checked ? [...ids, u.id] : ids.filter(id => id !== u.id)
                            });
                          }}
                        />
                        <Label htmlFor={`manage-${u.id}`} className="text-xs font-bold uppercase text-slate-600 truncate cursor-pointer">{u.name}</Label>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={() => setIsUserModalOpen(false)} className="font-bold rounded-xl h-12 px-8">Annulla</Button>
              <Button onClick={handleSaveUser} className="font-black px-12 rounded-xl h-14 bg-primary text-white shadow-lg shadow-primary/20">
                {editingUser ? 'Salva Modifiche' : 'Registra Account Team'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ... (Existing category/service modals) ... */}
      </div>
    </DashboardLayout>
  );
}
