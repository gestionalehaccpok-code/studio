"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Settings2, BookOpen, Trash2, Edit2, Tag, FolderPlus, X, ChevronRight, ClipboardCheck, FlaskConical, Droplets, Pizza, Users, ShieldCheck, Mail, UserPlus, User as UserIcon, Check, Info, MoreVertical, Layers, Clock, Infinity as InfinityIcon, CalendarDays } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { Service, ServiceType, PredefinedAnalysis, InspectionSettings, User, UserRole, Category } from "@/lib/types";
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

export default function SettingsPage() {
  const { services, categories, inspectionSettings, addService, updateService, deleteService, setCategories, setInspectionSettings } = useServices();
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
    if (!userForm.name || !userForm.email) return;

    const userData = {
      ...userForm,
      id: editingUser?.id || `USR-${Date.now()}`,
    } as User;

    if (editingUser) {
      updateUser(editingUser.id, userData);
      toast({ title: "Profilo utente aggiornato" });
    } else {
      addUser(userData);
      toast({ title: "Nuovo membro aggiunto al team" });
    }
    setIsUserModalOpen(false);
    setEditingUser(null);
    setUserForm({ name: "", email: "", role: "consulente", managedConsultantIds: [], canViewSchedule: false });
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
    setCategories([...categories, newCat]);
    setNewCategoryName("");
    toast({ title: "Categoria Aggiunta" });
  };

  const handleRemoveCategory = (id: string) => {
    setCategories(categories.filter(c => c.id !== id));
    toast({ title: "Categoria Rimossa" });
  };

  const handleAddSubcategory = (catId: string) => {
    const subName = newSubcategoryName[catId];
    if (!subName?.trim()) return;
    
    const updatedCats = categories.map(c => {
      if (c.id === catId) {
        return { ...c, subcategories: [...c.subcategories, subName.trim()] };
      }
      return c;
    });
    
    setCategories(updatedCats);
    setNewSubcategoryName({ ...newSubcategoryName, [catId]: "" });
    toast({ title: "Sottocategoria Aggiunta" });
  };

  const handleRemoveSubcategory = (catId: string, subIdx: number) => {
    const updatedCats = categories.map(c => {
      if (c.id === catId) {
        return { ...c, subcategories: c.subcategories.filter((_, i) => i !== subIdx) };
      }
      return c;
    });
    setCategories(updatedCats);
    toast({ title: "Sottocategoria Rimossa" });
  };

  const currentCategoryObj = categories.find(c => c.name === serviceForm.category);
  const availableSubcategories = currentCategoryObj?.subcategories || [];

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
          </TabsList>

          {/* TAB TEAM */}
          <TabsContent value="team" className="animate-in fade-in-50 duration-500">
            <Card className="border-none shadow-sm overflow-hidden">
              <CardHeader className="bg-white border-b flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-bold">Membri del Team</CardTitle>
                  <CardDescription>Gestisci i collaboratori e definisci i loro ruoli.</CardDescription>
                </div>
                <Button onClick={() => setIsUserModalOpen(true)} className="gap-2 rounded-xl">
                  <UserPlus className="h-4 w-4" /> Aggiungi Membro
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="font-bold uppercase text-[10px]">Utente</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Email</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Ruolo</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Permessi Speciali</TableHead>
                      <TableHead className="text-right font-bold uppercase text-[10px]">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((u) => (
                      <TableRow key={u.id} className="hover:bg-slate-50/50 transition-colors">
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-slate-100 rounded-lg text-slate-400">
                              <UserIcon className="h-4 w-4" />
                            </div>
                            <span className="font-bold text-sm text-sidebar-foreground">{u.name}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs font-medium text-slate-500">{u.email}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn(
                            "uppercase text-[9px] font-black px-2",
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
                              <span className="text-[10px] font-medium text-blue-600 italic">
                                Gestisce {u.managedConsultantIds?.length || 0} consulenti
                              </span>
                            )}
                            {u.canViewSchedule && (
                              <Badge variant="outline" className="w-fit text-[8px] font-black uppercase bg-green-50 text-green-700 border-green-200 gap-1 px-1.5 h-4">
                                <CalendarDays className="h-2 w-2" /> Scadenzario Attivo
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => openEditUser(u)}>
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => deleteUser(u.id)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB CATALOGO */}
          <TabsContent value="catalog" className="animate-in fade-in-50 duration-500">
            <Card className="border-none shadow-sm overflow-hidden">
              <CardHeader className="bg-white border-b flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-bold">Catalogo Servizi</CardTitle>
                  <CardDescription>Definisci le prestazioni offerte e i relativi prezzi.</CardDescription>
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
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/50">
                      <TableHead className="font-bold uppercase text-[10px]">Servizio</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Gerarchia Categoria</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Tipo</TableHead>
                      <TableHead className="font-bold uppercase text-[10px]">Durata</TableHead>
                      <TableHead className="font-bold uppercase text-[10px] text-right">Prezzo Base</TableHead>
                      <TableHead className="font-bold uppercase text-[10px] text-right">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {services.map((s) => (
                      <TableRow key={s.id} className="hover:bg-slate-50/50 transition-colors">
                        <TableCell className="font-bold text-sm text-slate-700">{s.name}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <Badge variant="secondary" className="text-[9px] uppercase font-bold bg-slate-100 text-slate-600 border-none">
                              {s.category || 'Generale'}
                            </Badge>
                            {s.subcategory && (
                              <>
                                <ChevronRight className="h-3 w-3 text-muted-foreground" />
                                <Badge variant="outline" className="text-[9px] uppercase font-black border-primary/20 text-primary bg-primary/5">
                                  {s.subcategory}
                                </Badge>
                              </>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs capitalize text-muted-foreground">{s.type}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                            {s.duration === 'none' ? (
                              <>
                                <InfinityIcon className="h-3 w-3 text-primary" />
                                Nessuna Scadenza
                              </>
                            ) : (
                              <>
                                <Clock className="h-3 w-3 text-muted-foreground" />
                                {s.duration || "12"} mesi
                              </>
                            )}
                          </div>
                        </TableCell>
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
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB ISPEZIONI */}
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
        </Tabs>

        {/* MODALE UTENTE */}
        <Dialog open={isUserModalOpen} onOpenChange={(open) => { setIsUserModalOpen(open); if(!open) setEditingUser(null); }}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {editingUser ? <Edit2 className="h-5 w-5" /> : <UserPlus className="h-5 w-5" />}
                {editingUser ? 'Modifica Membro Team' : 'Aggiungi Nuovo Membro'}
              </DialogTitle>
              <DialogDescription>
                Inserisci i dati del profilo. Se l'utente non ha mai effettuato l'accesso, dovrà registrarsi autonomamente con questa email.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid gap-4">
                <div className="space-y-2">
                  <Label>Nome e Cognome</Label>
                  <Input value={userForm.name || ""} onChange={(e) => setUserForm({...userForm, name: e.target.value})} placeholder="es. Mario Rossi" />
                </div>
                <div className="space-y-2">
                  <Label>Email Aziendale</Label>
                  <Input type="email" value={userForm.email || ""} onChange={(e) => setUserForm({...userForm, email: e.target.value})} placeholder="nome@chemical.net" />
                </div>
                <div className="space-y-2">
                  <Label>Ruolo</Label>
                  <Select value={userForm.role} onValueChange={(v: UserRole) => setUserForm({...userForm, role: v})}>
                    <SelectTrigger>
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

                {/* Flag Autorizzazione Scadenzario per Consulenti */}
                {userForm.role === 'consulente' && (
                  <div className="flex items-center space-x-2 p-4 bg-primary/5 rounded-xl border border-primary/10">
                    <Checkbox 
                      id="viewSchedule" 
                      checked={userForm.canViewSchedule || false}
                      onCheckedChange={(checked) => setUserForm({...userForm, canViewSchedule: !!checked})}
                    />
                    <Label htmlFor="viewSchedule" className="flex flex-col cursor-pointer">
                      <span className="font-bold text-sm">Abilita visualizzazione Scadenzario</span>
                      <span className="text-[10px] text-muted-foreground uppercase font-medium">Consente al consulente di accedere alla pianificazione centrale.</span>
                    </Label>
                  </div>
                )}

                {userForm.role === 'capo area' && (
                  <div className="space-y-2 pt-4 border-t">
                    <Label className="text-[10px] font-black uppercase text-primary">Consulenti Gestiti dal Team</Label>
                    <div className="grid grid-cols-1 gap-2 p-3 bg-muted/30 rounded-xl border max-h-[200px] overflow-y-auto">
                      {users.filter(u => u.role === 'consulente').map(cons => (
                        <div key={cons.id} className="flex items-center space-x-3 p-1 hover:bg-white rounded transition-colors">
                          <Checkbox 
                            id={`cons-${cons.id}`} 
                            checked={(userForm.managedConsultantIds || []).includes(cons.id)}
                            onCheckedChange={(checked) => {
                              const current = userForm.managedConsultantIds || [];
                              const next = checked ? [...current, cons.id] : current.filter(id => id !== cons.id);
                              setUserForm({...userForm, managedConsultantIds: next});
                            }}
                          />
                          <Label htmlFor={`cons-${cons.id}`} className="flex-1 cursor-pointer text-xs font-bold">{cons.name}</Label>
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
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsUserModalOpen(false)}>Annulla</Button>
              <Button onClick={handleSaveUser} className="font-bold px-8">
                {editingUser ? 'Salva Modifiche' : 'Crea Profilo'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODALE SERVIZIO */}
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
                    onValueChange={(v) => setServiceForm({...serviceForm, subcategory: v})}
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

        {/* MODALE GESTIONE CATEGORIE */}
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
                          <span className="font-black text-lg text-slate-800">{cat.name}</span>
                        </div>
                        <Button variant="ghost" size="icon" className="text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemoveCategory(cat.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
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
