"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Plus, 
  Settings2, 
  BookOpen, 
  Trash2, 
  Edit2, 
  Tag, 
  FolderPlus, 
  X, 
  ChevronRight, 
  ClipboardCheck, 
  FlaskConical, 
  Droplets, 
  Pizza,
  Users,
  ShieldCheck,
  Mail,
  UserPlus,
  MoreVertical,
  Eye,
  EyeOff,
  User as UserIcon,
  Lock,
  Check
} from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { Service, ServiceType, PredefinedAnalysis, InspectionSettings, User, UserRole, Category } from "@/lib/types";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";

const DURATION_OPTIONS = [
  "Una tantum",
  "1 mese", "2 mesi", "3 mesi", "6 mesi", "12 mesi (1 anno)", 
  "18 mesi", "24 mesi (2 anni)", "36 mesi (3 anni)", 
  "48 mesi (4 anni)", "60 mesi (5 anni)"
];

export default function SettingsPage() {
  const { 
    services, 
    categories, 
    inspectionSettings, 
    addService, 
    updateService, 
    deleteService, 
    setCategories, 
    setInspectionSettings 
  } = useServices();
  
  const { users, addUser, updateUser, deleteUser } = useUsers();
  
  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  
  // User Management Modals state
  const [isAddUserOpen, setIsUserAddOpen] = useState(false);
  const [isUserEditOpen, setIsUserEditOpen] = useState(false);
  
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [editingUserData, setEditingUserData] = useState<User | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const { toast } = useToast();

  // Mock Current User Role
  const currentUser = { role: 'superadmin' };
  const isSuperadmin = currentUser.role === 'superadmin';

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // New Category State
  const [newCategory, setNewCategory] = useState<Category>({
    id: "",
    name: "",
    subcategories: []
  });
  const [tempSubcategory, setTempSubcategory] = useState("");

  // New Analysis State
  const [tempAnalysis, setTempAnalysis] = useState("");

  // New Service State
  const [newService, setNewService] = useState<Partial<Service>>({
    name: "",
    description: "",
    price: 0,
    taxRate: 22,
    duration: "",
    type: "visita ispettiva",
    category: "",
    subcategory: ""
  });

  // User States
  const [showPassword, setShowPassword] = useState(false);
  const [newUserData, setNewUserData] = useState({
    name: "",
    email: "",
    password: "",
    role: "consulente" as UserRole,
    managedConsultantIds: [] as string[]
  });

  const consultants = useMemo(() => {
    return users.filter(u => u.role === 'consulente');
  }, [users]);

  const handleAddServiceAction = () => {
    if (!newService.name || !newService.duration || !newService.category) {
      toast({ title: "Errore", description: "Compila i campi obbligatori (Nome, Categoria, Durata).", variant: "destructive" });
      return;
    }

    const service: Service = {
      id: Math.random().toString(36).substr(2, 9),
      name: newService.name || "",
      description: newService.description || "",
      price: Number(newService.price) || 0,
      taxRate: Number(newService.taxRate) || 22,
      duration: newService.duration || "",
      type: (newService.type as ServiceType) || "visita ispettiva",
      category: newService.category || "",
      subcategory: newService.subcategory || ""
    };

    addService(service);
    setIsAddOpen(false);
    setNewService({ name: "", description: "", price: 0, taxRate: 22, duration: "", type: "visita ispettiva", category: "", subcategory: "" });
    toast({ title: "Servizio Creato", description: "Il nuovo servizio è stato aggiunto al catalogo." });
  };

  const handleEditService = (service: Service) => {
    setEditingService({ ...service });
    setIsEditOpen(true);
  };

  const handleSaveEdit = () => {
    if (!editingService?.name || !editingService?.duration) {
      toast({ title: "Errore", description: "Compila tutti i campi obbligatori.", variant: "destructive" });
      return;
    }

    updateService(editingService.id, editingService);
    setIsEditOpen(false);
    setEditingService(null);
    toast({ title: "Servizio Aggiornato", description: "Le modifiche sono state salvate con successo." });
  };

  const handleDeleteServiceAction = (id: string) => {
    deleteService(id);
    toast({ title: "Servizio Eliminato", description: "Il servizio è stato rimosso dal catalogo." });
  };

  // Category Management
  const openCategoryModal = (cat?: Category) => {
    if (cat) {
      setNewCategory({ ...cat });
    } else {
      setNewCategory({ id: Date.now().toString(), name: "", subcategories: [] });
    }
    setIsCategoryModalOpen(true);
  };

  const handleAddSubcategory = () => {
    if (!tempSubcategory.trim()) return;
    if (newCategory.subcategories.includes(tempSubcategory.trim())) {
      toast({ title: "Attenzione", description: "Sottocategoria già presente." });
      return;
    }
    setNewCategory({
      ...newCategory,
      subcategories: [...newCategory.subcategories, tempSubcategory.trim()]
    });
    setTempSubcategory("");
  };

  const removeSubcategory = (sub: string) => {
    setNewCategory({
      ...newCategory,
      subcategories: newCategory.subcategories.filter(s => s !== sub)
    });
  };

  const handleSaveCategory = () => {
    if (!newCategory.name.trim()) {
      toast({ title: "Errore", description: "Inserisci il nome della categoria.", variant: "destructive" });
      return;
    }

    const index = categories.findIndex(c => c.id === newCategory.id);
    if (index > -1) {
      const updatedCategories = [...categories];
      updatedCategories[index] = newCategory;
      setCategories(updatedCategories);
    } else {
      setCategories([...categories, newCategory]);
    }
    
    setIsCategoryModalOpen(false);
    toast({ title: "Categoria Salvata", description: "La categoria e le sue sottocategorie sono state aggiornate." });
  };

  const handleDeleteCategoryAction = (id: string) => {
    setCategories(categories.filter(c => c.id !== id));
    toast({ title: "Categoria Eliminata", description: "La categoria è stata rimossa." });
  };

  const selectedCategoryData = useMemo(() => {
    const catName = editingService ? editingService.category : newService.category;
    return categories.find(c => c.name === catName);
  }, [newService.category, editingService, categories]);

  // Inspection Settings Management
  const addPredefinedAnalysis = (type: keyof InspectionSettings) => {
    if (!tempAnalysis.trim()) return;
    const newAnalysis: PredefinedAnalysis = { id: Date.now().toString(), name: tempAnalysis.trim() };
    setInspectionSettings({
      ...inspectionSettings,
      [type]: [...inspectionSettings[type], newAnalysis]
    });
    setTempAnalysis("");
    toast({ title: "Analisi Aggiunta", description: "La nuova tipologia di analisi è stata salvata." });
  };

  const removePredefinedAnalysis = (type: keyof InspectionSettings, id: string) => {
    setInspectionSettings({
      ...inspectionSettings,
      [type]: inspectionSettings[type].filter(a => a.id !== id)
    });
    toast({ title: "Analisi Rimossa", description: "L'analisi è stata rimossa dalle opzioni." });
  };

  // User Management
  const handleAddUser = () => {
    if (!newUserData.name || !newUserData.email || !newUserData.password) {
      toast({ title: "Errore", description: "Compila tutti i campi obbligatori.", variant: "destructive" });
      return;
    }
    
    const newUser: User = {
      id: `USR-${Date.now()}`,
      name: newUserData.name,
      email: newUserData.email,
      password: newUserData.password,
      role: newUserData.role,
      managedConsultantIds: newUserData.role === 'capo area' ? newUserData.managedConsultantIds : []
    };

    addUser(newUser);
    
    toast({ 
      title: "Utente Aggiunto", 
      description: `L'utente ${newUser.name} è stato registrato come ${newUser.role}.` 
    });
    setIsUserAddOpen(false);
    setNewUserData({
      name: "",
      email: "",
      password: "",
      role: "consulente",
      managedConsultantIds: []
    });
  };

  const handleOpenEditUser = (user: User) => {
    setEditingUserData({ ...user });
    setIsUserEditOpen(true);
  };

  const handleUpdateUserAction = () => {
    if (!editingUserData) return;
    if (!editingUserData.name || !editingUserData.email) {
      toast({ title: "Errore", description: "Nome ed Email sono obbligatori.", variant: "destructive" });
      return;
    }

    updateUser(editingUserData.id, editingUserData);
    toast({ title: "Profilo Aggiornato", description: `Le modifiche a ${editingUserData.name} sono state salvate.` });
    setIsUserEditOpen(false);
    setEditingUserData(null);
  };

  const toggleConsultantSelection = (id: string, mode: 'add' | 'edit') => {
    if (mode === 'add') {
      setNewUserData(prev => {
        const current = prev.managedConsultantIds;
        if (current.includes(id)) return { ...prev, managedConsultantIds: current.filter(cid => cid !== id) };
        return { ...prev, managedConsultantIds: [...current, id] };
      });
    } else {
      setEditingUserData(prev => {
        if (!prev) return null;
        const current = prev.managedConsultantIds || [];
        if (current.includes(id)) return { ...prev, managedConsultantIds: current.filter(cid => cid !== id) };
        return { ...prev, managedConsultantIds: [...current, id] };
      });
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Impostazioni</h1>
            <p className="text-muted-foreground">Configura i parametri globali del sistema e il catalogo servizi.</p>
          </div>
          {isSuperadmin && (
            <Button variant="outline" className="gap-2 border-primary/30 text-primary hover:bg-primary/5" onClick={() => openCategoryModal()}>
              <FolderPlus className="h-4 w-4" /> Gestisci Categorie
            </Button>
          )}
        </div>

        <Tabs defaultValue="catalog" className="space-y-4">
          <TabsList className="bg-card border shadow-sm p-1 flex w-fit">
            <TabsTrigger value="general" className="gap-2">
              <Settings2 className="h-4 w-4" /> Generale
            </TabsTrigger>
            <TabsTrigger value="catalog" className="gap-2">
              <BookOpen className="h-4 w-4" /> Catalogo Servizi
            </TabsTrigger>
            <TabsTrigger value="inspections" className="gap-2">
              <ClipboardCheck className="h-4 w-4" /> Visite Ispettive
            </TabsTrigger>
            {isSuperadmin && (
              <TabsTrigger value="team" className="gap-2">
                <Users className="h-4 w-4" /> Membri del Team
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="general">
            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle>Preferenze Sistema</CardTitle>
                <CardDescription>Gestisci le impostazioni di base dell'applicazione.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-2 max-w-sm">
                  <Label>Lingua Predefinita</Label>
                  <Select defaultValue="it">
                    <SelectTrigger>
                      <SelectValue placeholder="Seleziona lingua" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="it">Italiano</SelectItem>
                      <SelectItem value="en">English</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2 max-w-sm">
                  <Label>Valuta</Label>
                  <Input disabled value="EUR (€)" />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="catalog">
            <Card className="border-none shadow-sm">
              <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                  <CardTitle>Catalogo Servizi</CardTitle>
                  <CardDescription>Definisci i servizi che possono essere inclusi nei contratti.</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                   {isSuperadmin && (
                    <Button variant="outline" className="gap-2" onClick={() => setIsAddOpen(true)}>
                      <Plus className="h-4 w-4" /> Aggiungi Servizio
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>Categoria / Sotto.</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Durata</TableHead>
                      <TableHead>Prezzo Base</TableHead>
                      <TableHead className="text-right">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {services.map((service) => (
                      <TableRow key={service.id}>
                        <TableCell className="font-medium">{service.name}</TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <span className="text-xs font-semibold text-primary">{service.category || 'N/A'}</span>
                            <span className="text-[10px] text-muted-foreground uppercase">{service.subcategory || '-'}</span>
                          </div>
                        </TableCell>
                        <TableCell className="capitalize">
                          <Badge variant="outline" className="text-[10px] h-5">{service.type}</Badge>
                        </TableCell>
                        <TableCell className="text-sm">{service.duration}</TableCell>
                        <TableCell className="text-sm font-bold">
                          {isMounted ? `€${service.price.toLocaleString()}` : "..."}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {isSuperadmin && (
                              <>
                                <Button 
                                  variant="ghost" 
                                  size="icon" 
                                  className="h-8 w-8"
                                  onClick={() => handleEditService(service)}
                                >
                                  <Edit2 className="h-4 w-4" />
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="icon" 
                                  className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                                  onClick={() => handleDeleteServiceAction(service.id)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {services.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="h-32 text-center text-muted-foreground italic">
                          Nessun servizio creato nel catalogo.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="inspections">
            <div className="grid gap-6">
              {[
                { type: 'tamponi' as keyof InspectionSettings, label: 'Analisi Tamponi Superfici', icon: FlaskConical, color: 'text-purple-600', bg: 'bg-purple-50' },
                { type: 'acqua' as keyof InspectionSettings, label: 'Analisi Prelievi Acqua', icon: Droplets, color: 'text-blue-600', bg: 'bg-blue-50' },
                { type: 'alimenti' as keyof InspectionSettings, label: 'Analisi Prelievi Alimenti', icon: Pizza, color: 'text-orange-600', bg: 'bg-orange-50' }
              ].map((section) => (
                <Card key={section.type} className="border-none shadow-sm">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${section.bg} ${section.color}`}>
                        <section.icon className="h-5 w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">{section.label}</CardTitle>
                        <CardDescription>Definisci le analisi selezionabili durante il verbale.</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex gap-2">
                      <Input 
                        placeholder={`Nuova analisi ${section.type}...`} 
                        value={tempAnalysis}
                        onChange={(e) => setTempAnalysis(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && addPredefinedAnalysis(section.type)}
                      />
                      <Button size="sm" onClick={() => addPredefinedAnalysis(section.type)} disabled={!tempAnalysis}>
                        <Plus className="h-4 w-4" /> Aggiungi
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-2">
                      {inspectionSettings[section.type].map((item) => (
                        <Badge key={item.id} variant="secondary" className="pl-3 pr-1 py-1 gap-2 bg-white border">
                          {item.name}
                          <button onClick={() => removePredefinedAnalysis(section.type, item.id)} className="text-muted-foreground hover:text-destructive">
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                      {inspectionSettings[section.type].length === 0 && (
                        <p className="text-xs text-muted-foreground italic py-2">Nessuna analisi configurata.</p>
                      )}
                    </div>
                  </CardContent>
                </Card> section.type
              ))}
            </div>
          </TabsContent>

          {isSuperadmin && (
            <TabsContent value="team">
              <Card className="shadow-sm border-none">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Membri del Team</CardTitle>
                    <CardDescription>Visualizza e modifica i permessi degli utenti aziendali.</CardDescription>
                  </div>
                  <Dialog open={isAddUserOpen} onOpenChange={setIsUserAddOpen}>
                    <DialogTrigger asChild>
                      <Button className="gap-2">
                        <UserPlus className="h-4 w-4" /> Aggiungi Utente
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[550px] max-h-[90vh] flex flex-col p-0">
                      <DialogHeader className="p-6 border-b">
                        <DialogTitle className="flex items-center gap-2">
                          <UserPlus className="h-5 w-5 text-primary" /> Registrazione Nuovo Utente
                        </DialogTitle>
                      </DialogHeader>
                      <div className="flex-1 overflow-y-auto p-6 space-y-6">
                        <div className="space-y-4">
                          <div className="grid gap-2">
                            <Label htmlFor="userName">Nome e Cognome</Label>
                            <div className="relative">
                              <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input 
                                id="userName" 
                                placeholder="Mario Rossi" 
                                className="pl-9"
                                value={newUserData.name}
                                onChange={e => setNewUserData({...newUserData, name: e.target.value})}
                              />
                            </div>
                          </div>
                          <div className="grid gap-2">
                            <Label htmlFor="userEmail">Email Aziendale</Label>
                            <div className="relative">
                              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input 
                                id="userEmail" 
                                type="email" 
                                placeholder="m.rossi@chemical.net" 
                                className="pl-9"
                                value={newUserData.email}
                                onChange={e => setNewUserData({...newUserData, email: e.target.value})}
                              />
                            </div>
                          </div>
                          <div className="grid gap-2">
                            <Label htmlFor="userPass">Password di Accesso</Label>
                            <div className="relative">
                              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input 
                                id="userPass" 
                                type={showPassword ? "text" : "password"} 
                                placeholder="••••••••" 
                                className="pl-9 pr-10"
                                value={newUserData.password}
                                onChange={e => setNewUserData({...newUserData, password: e.target.value})}
                              />
                              <button 
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary"
                              >
                                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </button>
                            </div>
                          </div>
                          <div className="grid gap-2">
                            <Label>Tipologia Utente (Ruolo)</Label>
                            <Select 
                              value={newUserData.role} 
                              onValueChange={(val: UserRole) => setNewUserData({...newUserData, role: val, managedConsultantIds: []})}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Seleziona ruolo..." />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="superadmin">Superadmin (Accesso Totale)</SelectItem>
                                <SelectItem value="capo area">Capo Area (Gestione Team)</SelectItem>
                                <SelectItem value="consulente">Consulente (Operativo)</SelectItem>
                                <SelectItem value="ufficio">Ufficio (Amministrativo)</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        {newUserData.role === 'capo area' && (
                          <div className="space-y-4 pt-4 border-t animate-in fade-in slide-in-from-top-2">
                            <div className="flex items-center justify-between">
                              <Label className="text-primary font-bold">Associa Consulenti al Capo Area</Label>
                              <Badge variant="outline">{newUserData.managedConsultantIds.length} selezionati</Badge>
                            </div>
                            <ScrollArea className="h-[200px] border rounded-lg bg-muted/20 p-2">
                              <div className="space-y-1">
                                {consultants.map(consultant => (
                                  <div 
                                    key={consultant.id} 
                                    className="flex items-center space-x-3 p-2 rounded hover:bg-white transition-colors cursor-pointer"
                                    onClick={() => toggleConsultantSelection(consultant.id, 'add')}
                                  >
                                    <Checkbox 
                                      id={`cons-${consultant.id}`} 
                                      checked={newUserData.managedConsultantIds.includes(consultant.id)}
                                      onCheckedChange={() => toggleConsultantSelection(consultant.id, 'add')}
                                    />
                                    <div className="flex-1 flex items-center gap-2">
                                      <Avatar className="h-6 w-6">
                                        <AvatarImage src={`https://picsum.photos/seed/${consultant.name}/50/50`} />
                                        <AvatarFallback>{consultant.name[0]}</AvatarFallback>
                                      </Avatar>
                                      <span className="text-sm font-medium">{consultant.name}</span>
                                    </div>
                                    {newUserData.managedConsultantIds.includes(consultant.id) && <Check className="h-4 w-4 text-primary" />}
                                  </div>
                                ))}
                                {consultants.length === 0 && (
                                  <p className="text-xs text-muted-foreground italic text-center p-4">Nessun consulente disponibile nel sistema.</p>
                                )}
                              </div>
                            </ScrollArea>
                          </div>
                        )}
                      </div>
                      <DialogFooter className="p-6 border-t bg-muted/10">
                        <Button variant="ghost" onClick={() => setIsUserAddOpen(false)}>Annulla</Button>
                        <Button onClick={handleAddUser} className="px-8 font-bold">Crea Utente</Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Utente</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Ruolo</TableHead>
                        <TableHead>Stato</TableHead>
                        <TableHead className="text-right">Azioni</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users.map((user) => (
                        <TableRow key={user.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="h-8 w-8">
                                <AvatarImage src={`https://picsum.photos/seed/${user.name}/50/50`} />
                                <AvatarFallback>{user.name[0]}</AvatarFallback>
                              </Avatar>
                              <span className="font-medium">{user.name}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2 text-muted-foreground text-sm">
                              <Mail className="h-3.5 w-3.5" /> {user.email}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <ShieldCheck className={`h-4 w-4 ${
                                user.role === 'superadmin' ? 'text-red-500' :
                                user.role === 'capo area' ? 'text-blue-500' :
                                'text-slate-400'
                              }`} />
                              <span className="text-sm capitalize font-medium">{user.role}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-green-600 bg-green-50 border-green-200">Attivo</Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 text-primary hover:bg-primary/10"
                                onClick={() => handleOpenEditUser(user)}
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 text-destructive hover:bg-destructive/10"
                                onClick={() => {
                                  deleteUser(user.id);
                                  toast({ title: "Utente Rimosso", description: `${user.name} è stato eliminato dal sistema.` });
                                }}
                              >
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

              {/* Modal Modifica Utente */}
              <Dialog open={isUserEditOpen} onOpenChange={setIsUserEditOpen}>
                <DialogContent className="sm:max-w-[550px] max-h-[90vh] flex flex-col p-0">
                  <DialogHeader className="p-6 border-b">
                    <DialogTitle className="flex items-center gap-2">
                      <Edit2 className="h-5 w-5 text-primary" /> Modifica Profilo Utente
                    </DialogTitle>
                  </DialogHeader>
                  <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {editingUserData && (
                      <>
                        <div className="space-y-4">
                          <div className="grid gap-2">
                            <Label>Nome e Cognome</Label>
                            <div className="relative">
                              <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input 
                                className="pl-9"
                                value={editingUserData.name}
                                onChange={e => setEditingUserData({...editingUserData, name: e.target.value})}
                              />
                            </div>
                          </div>
                          <div className="grid gap-2">
                            <Label>Email Aziendale</Label>
                            <div className="relative">
                              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input 
                                className="pl-9"
                                type="email"
                                value={editingUserData.email}
                                onChange={e => setEditingUserData({...editingUserData, email: e.target.value})}
                              />
                            </div>
                          </div>
                          <div className="grid gap-2">
                            <Label>Nuova Password (opzionale)</Label>
                            <div className="relative">
                              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input 
                                type={showPassword ? "text" : "password"} 
                                placeholder="Lascia vuoto per non cambiare" 
                                className="pl-9 pr-10"
                                value={editingUserData.password || ""}
                                onChange={e => setEditingUserData({...editingUserData, password: e.target.value})}
                              />
                              <button 
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                              >
                                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </button>
                            </div>
                          </div>
                          <div className="grid gap-2">
                            <Label>Ruolo</Label>
                            <Select 
                              value={editingUserData.role} 
                              onValueChange={(val: UserRole) => setEditingUserData({...editingUserData, role: val})}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="superadmin">Superadmin</SelectItem>
                                <SelectItem value="capo area">Capo Area</SelectItem>
                                <SelectItem value="consulente">Consulente</SelectItem>
                                <SelectItem value="ufficio">Ufficio</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        {editingUserData.role === 'capo area' && (
                          <div className="space-y-4 pt-4 border-t">
                            <Label className="text-primary font-bold">Gestione Consulenti Associati</Label>
                            <ScrollArea className="h-[200px] border rounded-lg bg-muted/20 p-2">
                              <div className="space-y-1">
                                {consultants.filter(c => c.id !== editingUserData.id).map(consultant => (
                                  <div 
                                    key={consultant.id} 
                                    className="flex items-center space-x-3 p-2 rounded hover:bg-white transition-colors cursor-pointer"
                                    onClick={() => toggleConsultantSelection(consultant.id, 'edit')}
                                  >
                                    <Checkbox 
                                      id={`edit-cons-${consultant.id}`} 
                                      checked={(editingUserData.managedConsultantIds || []).includes(consultant.id)}
                                      onCheckedChange={() => toggleConsultantSelection(consultant.id, 'edit')}
                                    />
                                    <span className="text-sm">{consultant.name}</span>
                                  </div>
                                ))}
                              </div>
                            </ScrollArea>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                  <DialogFooter className="p-6 border-t bg-muted/10">
                    <Button variant="ghost" onClick={() => setIsUserEditOpen(false)}>Annulla</Button>
                    <Button onClick={handleUpdateUserAction} className="px-8 font-bold">Salva Modifiche</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </TabsContent>
          )}
        </Tabs>

        {/* Modal Nuovo Servizio */}
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader><DialogTitle>Nuovo Servizio</DialogTitle></DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Nome Servizio</Label>
                <Input id="name" placeholder="es. Visita Ispettiva Sicurezza" value={newService.name} onChange={(e) => setNewService({...newService, name: e.target.value})} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Descrizione Servizio</Label>
                <Textarea 
                  id="description" 
                  placeholder="Descrizione dettagliata delle attività incluse..." 
                  value={newService.description} 
                  onChange={(e) => setNewService({...newService, description: e.target.value})} 
                  className="min-h-[100px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Categoria</Label>
                  <Select value={newService.category} onValueChange={(val) => setNewService({...newService, category: val, subcategory: ""})}>
                    <SelectTrigger><SelectValue placeholder="Scegli categoria" /></SelectTrigger>
                    <SelectContent>{categories.map(cat => (<SelectItem key={cat.id} value={cat.name}>{cat.name}</SelectItem>))}</SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Sottocategoria</Label>
                  <Select disabled={!newService.category} value={newService.subcategory} onValueChange={(val) => setNewService({...newService, subcategory: val})}>
                    <SelectTrigger><SelectValue placeholder="Scegli sotto." /></SelectTrigger>
                    <SelectContent>{selectedCategoryData?.subcategories.map(sub => (<SelectItem key={sub} value={sub}>{sub}</SelectItem>))}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="price">Prezzo (€)</Label>
                  <Input id="price" type="number" value={newService.price} onChange={(e) => setNewService({...newService, price: Number(e.target.value)})} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="tax">IVA (%)</Label>
                  <Input id="tax" type="number" value={newService.taxRate} onChange={(e) => setNewService({...newService, taxRate: Number(e.target.value)})} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="duration">Durata</Label>
                  <Select value={newService.duration} onValueChange={(value) => setNewService({...newService, duration: value})}>
                    <SelectTrigger id="duration"><SelectValue placeholder="Scegli durata" /></SelectTrigger>
                    <SelectContent>{DURATION_OPTIONS.map((opt) => (<SelectItem key={opt} value={opt}>{opt}</SelectItem>))}</SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="type">Tipologia</Label>
                  <Select value={newService.type} onValueChange={(value) => setNewService({...newService, type: value as ServiceType})}>
                    <SelectTrigger id="type"><SelectValue placeholder="Scegli tipologia" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="visita ispettiva">Visita Ispettiva</SelectItem>
                      <SelectItem value="formazione">Formazione</SelectItem>
                      <SelectItem value="servizio standard">Servizio Standard</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter><Button onClick={handleAddServiceAction} className="w-full">Salva Servizio</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Modifica Servizio */}
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader><DialogTitle>Modifica Servizio</DialogTitle></DialogHeader>
            {editingService && (
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-name">Nome Servizio</Label>
                  <Input id="edit-name" value={editingService.name} onChange={(e) => setEditingService({...editingService, name: e.target.value})} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-description">Descrizione Servizio</Label>
                  <Textarea 
                    id="edit-description" 
                    value={editingService.description} 
                    onChange={(e) => setEditingService({...editingService, description: e.target.value})} 
                    className="min-h-[100px]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>Categoria</Label>
                    <Select value={editingService.category} onValueChange={(val) => setEditingService({...editingService, category: val, subcategory: ""})}>
                      <SelectTrigger><SelectValue placeholder="Scegli categoria" /></SelectTrigger>
                      <SelectContent>{categories.map(cat => (<SelectItem key={cat.id} value={cat.name}>{cat.name}</SelectItem>))}</SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label>Sottocategoria</Label>
                    <Select disabled={!editingService.category} value={editingService.subcategory} onValueChange={(val) => setEditingService({...editingService, subcategory: val})}>
                      <SelectTrigger><SelectValue placeholder="Scegli sotto." /></SelectTrigger>
                      <SelectContent>{selectedCategoryData?.subcategories.map(sub => (<SelectItem key={sub} value={sub}>{sub}</SelectItem>))}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="edit-price">Prezzo (€)</Label>
                    <Input id="edit-price" type="number" value={editingService.price} onChange={(e) => setEditingService({...editingService, price: Number(e.target.value)})} />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="edit-tax">IVA (%)</Label>
                    <Input id="edit-tax" type="number" value={editingService.taxRate} onChange={(e) => setEditingService({...editingService, taxRate: Number(e.target.value)})} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="edit-duration">Durata</Label>
                    <Select value={editingService.duration} onValueChange={(value) => setEditingService({...editingService, duration: value})}>
                      <SelectTrigger id="edit-duration"><SelectValue placeholder="Scegli durata" /></SelectTrigger>
                      <SelectContent>{DURATION_OPTIONS.map((opt) => (<SelectItem key={opt} value={opt}>{opt}</SelectItem>))}</SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="edit-type">Tipologia</Label>
                    <Select value={editingService.type} onValueChange={(value) => setEditingService({...editingService, type: value as ServiceType})}>
                      <SelectTrigger id="edit-type"><SelectValue placeholder="Scegli tipologia" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="visita ispettiva">Visita Ispettiva</SelectItem>
                        <SelectItem value="formazione">Formazione</SelectItem>
                        <SelectItem value="servizio standard">Servizio Standard</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            )}
            <DialogFooter><Button onClick={handleSaveEdit} className="w-full">Salva Modifiche</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isCategoryModalOpen} onOpenChange={setIsCategoryModalOpen}>
          <DialogContent className="sm:max-w-[700px] flex flex-col max-h-[90vh]">
            <DialogHeader><DialogTitle className="flex items-center gap-2"><Tag className="h-5 w-5 text-primary" /> Gestione Categorie</DialogTitle></DialogHeader>
            <div className="flex-1 overflow-hidden flex gap-6 py-4">
              <div className="w-1/3 border-r pr-4 space-y-4">
                <Label className="text-xs uppercase font-bold text-muted-foreground">Elenco Categorie</Label>
                <ScrollArea className="h-[350px]">
                  <div className="space-y-1">
                    {categories.map((cat) => (
                      <div key={cat.id} className={`group flex items-center justify-between p-2 rounded-md cursor-pointer transition-colors ${newCategory.id === cat.id ? 'bg-primary/10 text-primary' : 'hover:bg-muted'}`} onClick={() => setNewCategory({...cat})}>
                        <span className="text-sm font-medium truncate">{cat.name}</span>
                        <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                          {isSuperadmin && (<Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={(e) => { e.stopPropagation(); handleDeleteCategoryAction(cat.id); }}><Trash2 className="h-3 w-3" /></Button>)}
                          <ChevronRight className="h-4 w-4" />
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
                <Button variant="outline" className="w-full gap-2 border-dashed" onClick={() => openCategoryModal()}><Plus className="h-4 w-4" /> Nuova Categoria</Button>
              </div>
              <div className="flex-1 space-y-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Nome Categoria</Label>
                    <Input placeholder="es. Sicurezza" value={newCategory.name} onChange={(e) => setNewCategory({...newCategory, name: e.target.value})} />
                  </div>
                  <Separator />
                  <div className="space-y-4">
                    <div className="flex items-center justify-between"><Label className="text-xs uppercase font-bold text-muted-foreground">Sottocategorie</Label><Badge variant="secondary">{newCategory.subcategories.length}</Badge></div>
                    <div className="flex gap-2">
                      <Input placeholder="Aggiungi..." value={tempSubcategory} onChange={(e) => setTempSubcategory(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && handleAddSubcategory()} />
                      <Button size="icon" onClick={handleAddSubcategory} disabled={!tempSubcategory}><Plus className="h-4 w-4" /></Button>
                    </div>
                    <ScrollArea className="h-[200px] border rounded-md p-2 bg-muted/20">
                      <div className="flex flex-wrap gap-2">
                        {newCategory.subcategories.map((sub, i) => (
                          <Badge key={i} variant="outline" className="bg-white gap-1.5 pl-2 pr-1 py-1 text-sm border-primary/20">
                            {sub}<button onClick={() => removeSubcategory(sub)} className="text-muted-foreground hover:text-destructive"><X className="h-3 w-3" /></button>
                          </Badge>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter className="border-t pt-4">
              <Button variant="ghost" onClick={() => setIsCategoryModalOpen(false)}>Chiudi</Button>
              {isSuperadmin && (<Button onClick={handleSaveCategory}>Salva Categoria</Button>)}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
