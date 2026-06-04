"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Settings2, BookOpen, Trash2, Edit2, Tag, FolderPlus, X, ChevronRight, ClipboardCheck, FlaskConical, Droplets, Pizza, Users, ShieldCheck, Mail, UserPlus, Check, Info, MoreVertical, Layers, Clock, Infinity as InfinityIcon, CalendarDays, KeyRound, AlertTriangle, Eye, EyeOff, Search, LayoutGrid, CreditCard, Link2, ExternalLink, Phone, Server, CheckCircle2, Percent, Euro, ListTodo, GripVertical, ChevronUp, ChevronDown, Building2, Globe, Landmark, Upload, Loader2, Image as ImageIcon, FileText } from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { Service, ServiceType, PredefinedAnalysis, InspectionSettings, User, UserRole, Category, DocumentCategory, PaymentSettings, MailSettings, ChecklistTemplate, CompanySettings } from "@/lib/types";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle, 
  AlertDialogTrigger 
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser, useStorage } from "@/firebase";
import { useRouter } from "next/navigation";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { uploadFileToStorage, deleteFileFromStorage } from "@/lib/storage-utils";

export default function SettingsPage() {
  const { 
    services, 
    categories, 
    documentCategories,
    inspectionSettings, 
    checklistTemplates,
    paymentSettings,
    mailSettings,
    companySettings,
    addService, 
    updateService, 
    deleteService, 
    addCategory, 
    updateCategory, 
    deleteCategory, 
    addDocumentCategory,
    updateDocumentCategory,
    deleteDocumentCategory,
    addChecklistTemplate,
    updateChecklistTemplate,
    deleteChecklistTemplate,
    setInspectionSettings,
    setPaymentSettings,
    setMailSettings,
    setCompanySettings
  } = useServices();
  const { users, addUser, updateUser, deleteUser } = useUsers();
  const { user: authUser } = useUser();
  const storage = useStorage();
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);
  const { toast } = useToast();

  const logoInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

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
  const [isChecklistModalOpen, setIsChecklistModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editingChecklist, setEditingChecklist] = useState<ChecklistTemplate | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // Form states initialized with empty defaults to prevent controlled/uncontrolled warnings
  const [stripeForm, setStripeForm] = useState<PaymentSettings["stripe"]>({
    enabled: false,
    publicKey: "",
    secretKey: "",
    webhookSecret: "",
    mode: 'test'
  });
  const [mailForm, setMailForm] = useState<MailSettings>({
    enabled: false,
    host: "",
    port: 465,
    secure: true,
    user: "",
    pass: ""
  });
  const [companyForm, setCompanyForm] = useState<CompanySettings>({
    name: "",
    legalAddress: "",
    city: "",
    province: "",
    zip: "",
    vatNumber: "",
    fiscalCode: "",
    email: "",
    pec: "",
    phone: "",
    website: "",
    iban: "",
    logoUrl: ""
  });

  useEffect(() => {
    if (paymentSettings?.stripe) setStripeForm(paymentSettings.stripe);
    if (mailSettings) setMailForm(mailSettings);
    if (companySettings) setCompanyForm(companySettings);
  }, [paymentSettings, mailSettings, companySettings]);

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
    description: "",
    defaultChecklistId: ""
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

  const [checklistForm, setChecklistForm] = useState<Partial<ChecklistTemplate>>({
    name: "",
    description: "",
    items: []
  });
  const [newCheckItem, setNewCheckItem] = useState("");

  const [newCategoryName, setNewCategoryName] = useState("");
  const [newSubcategoryName, setNewSubcategoryName] = useState<Record<string, string>>({});

  // Document Categories States
  const [newDocCategoryName, setNewDocCategoryName] = useState("");
  const [newDocSubcategoryName, setNewDocSubcategoryName] = useState<Record<string, string>>({});
  const [docCategoryToRename, setDocCategoryToRename] = useState<DocumentCategory | null>(null);
  const [renamedDocCategoryName, setRenamedDocCategoryName] = useState("");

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
    setServiceForm({ name: "", price: 0, taxRate: 22, type: 'servizio standard', duration: "12", category: "", subcategory: "", description: "", defaultChecklistId: "" });
  };

  const handleSaveUser = () => {
    if (!userForm.name || !userForm.email || (!editingUser && !userForm.password)) {
      toast({ title: "Attenzione", description: "Compila tutti i campi obbligatori.", variant: "destructive" });
      return;
    }

    const cleanEmail = userForm.email?.toLowerCase().trim() || "";
    // Usiamo un ID deterministico per i nuovi utenti per facilitare il provisioning al primo login
    const deterministicId = `pre_${cleanEmail.replace(/[.@]/g, '_')}`;

    const userData = {
      ...userForm,
      email: cleanEmail,
      id: editingUser?.id || deterministicId,
    } as User;

    if (editingUser && !userForm.password) {
      delete userData.password;
    }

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

  const handleSaveChecklist = () => {
    if (!checklistForm.name) return;
    
    const data = {
      ...checklistForm,
      id: editingChecklist?.id || `TPL-${Date.now()}`,
      items: checklistForm.items || []
    } as ChecklistTemplate;

    if (editingChecklist) updateChecklistTemplate(editingChecklist.id, data);
    else addChecklistTemplate(data);

    setIsChecklistModalOpen(false);
    setEditingChecklist(null);
    setChecklistForm({ name: "", description: "", items: [] });
    toast({ title: "Template salvato" });
  };

  const handleSaveStripe = () => {
    setPaymentSettings({ stripe: stripeForm });
    toast({ title: "Configurazione salvata", description: "Le impostazioni di Stripe sono state aggiornate." });
  };

  const handleSaveMail = () => {
    setMailSettings(mailForm);
    toast({ title: "Server Mail Configurato", description: "Le impostazioni SMTP sono state salvate." });
  };

  const handleSaveCompany = () => {
    setCompanySettings(companyForm);
    toast({ title: "Dati Aziendali Salvati", description: "I dati verranno utilizzati in tutti i documenti generati." });
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingLogo(true);
    try {
      const path = `company/logo_${Date.now()}_${file.name}`;
      const url = await uploadFileToStorage(storage, file, path);
      
      setCompanyForm(prev => ({ ...prev, logoUrl: url }));
      toast({ title: "Logo caricato con successo" });
    } catch (err) {
      toast({ title: "Errore caricamento logo", variant: "destructive" });
    } finally {
      setIsUploadingLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = "";
    }
  };

  const openEditUser = (u: User) => {
    setEditingUser(u);
    setUserForm({ ...u, password: "" });
    setIsUserModalOpen(true);
  };

  const openEditService = (s: Service) => {
    setEditingService(s);
    setServiceForm({ ...s });
    setIsServiceModalOpen(true);
  };

  const openEditChecklist = (t: ChecklistTemplate) => {
    setEditingChecklist(t);
    setChecklistForm({ ...t });
    setIsChecklistModalOpen(true);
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

  const handleAddDocCategory = () => {
    if (!newDocCategoryName.trim()) return;
    const newCat: DocumentCategory = {
      id: `dcat-${Date.now()}`,
      name: newDocCategoryName.trim(),
      subcategories: []
    };
    addDocumentCategory(newCat);
    setNewDocCategoryName("");
    toast({ title: "Categoria Documenti Aggiunta" });
  };

  const handleRemoveDocCategory = (id: string) => {
    deleteDocumentCategory(id);
    toast({ title: "Categoria Documenti Rimossa" });
  };

  const handleOpenDocRename = (cat: DocumentCategory) => {
    setDocCategoryToRename(cat);
    setRenamedDocCategoryName(cat.name);
  };

  const handleSaveDocRename = () => {
    if (!docCategoryToRename || !renamedDocCategoryName.trim()) return;
    updateDocumentCategory(docCategoryToRename.id, { ...docCategoryToRename, name: renamedDocCategoryName.trim() });
    setDocCategoryToRename(null);
    setRenamedDocCategoryName("");
    toast({ title: "Categoria Documenti Aggiornata" });
  };

  const handleAddDocSubcategory = (catId: string) => {
    const subName = newDocSubcategoryName[catId];
    if (!subName?.trim()) return;
    
    const cat = documentCategories.find(c => c.id === catId);
    if (cat) {
      const updatedCat = { ...cat, subcategories: [...cat.subcategories, subName.trim()] };
      updateDocumentCategory(catId, updatedCat);
      setNewDocSubcategoryName({ ...newDocSubcategoryName, [catId]: "" });
      toast({ title: "Sottocategoria Documenti Aggiunta" });
    }
  };

  const handleRemoveDocSubcategory = (catId: string, subIdx: number) => {
    const cat = documentCategories.find(c => c.id === catId);
    if (cat) {
      const updatedCat = { ...cat, subcategories: cat.subcategories.filter((_, i) => i !== subIdx) };
      updateDocumentCategory(catId, updatedCat);
      toast({ title: "Sottocategoria Documenti Rimossa" });
    }
  };

  const handleAddAnalysis = (type: keyof InspectionSettings) => {
    const input = document.getElementById(`add-${type}`) as HTMLInputElement;
    const val = input?.value.trim();
    if (!val) return;
    
    const newId = `AN-${Date.now()}`;
    const next = { ...inspectionSettings, [type]: [...(inspectionSettings[type] || []), { id: newId, name: val }] };
    setInspectionSettings(next);
    if (input) input.value = "";
    toast({ title: "Voce aggiunta" });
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

  function handleAddCheckItem() {
    if (!newCheckItem.trim()) return;
    const items = checklistForm.items || [];
    setChecklistForm({...checklistForm, items: [...items, newCheckItem.trim()]});
    setNewCheckItem("");
  }

  function removeCheckItem(idx: number) {
    const items = checklistForm.items || [];
    setChecklistForm({...checklistForm, items: items.filter((_, i) => i !== idx)});
  }

  function moveCheckItem(idx: number, direction: 'up' | 'down') {
    const items = [...(checklistForm.items || [])];
    if (direction === 'up' && idx > 0) {
      [items[idx], items[idx - 1]] = [items[idx - 1], items[idx]];
    } else if (direction === 'down' && idx < items.length - 1) {
      [items[idx], items[idx + 1]] = [items[idx + 1], items[idx]];
    }
    setChecklistForm({...checklistForm, items});
  }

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

        <Tabs defaultValue="company" className="space-y-6">
          <TabsList className="bg-white border p-1 h-12 shadow-sm rounded-xl">
            <TabsTrigger value="company" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Building2 className="h-4 w-4" /> Azienda
            </TabsTrigger>
            <TabsTrigger value="team" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Users className="h-4 w-4" /> Gestione Team
            </TabsTrigger>
            <TabsTrigger value="catalog" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <ShieldCheck className="h-4 w-4" /> Catalogo Servizi
            </TabsTrigger>
            <TabsTrigger value="doc_mgmt" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <FileText className="h-4 w-4" /> Gestione Documenti
            </TabsTrigger>
            <TabsTrigger value="checklists" className="rounded-lg gap-2 font-bold px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
              <ListTodo className="h-4 w-4" /> Checklist Operative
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

          <TabsContent value="company" className="animate-in fade-in-50 duration-500">
            <Card className="border-none shadow-sm overflow-hidden">
              <CardHeader className="bg-white border-b">
                <CardTitle className="text-lg font-bold flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-primary" /> Dati Aziendali Master
                </CardTitle>
                <CardDescription>inserisci i dati aziendali</CardDescription>
              </CardHeader>
              <CardContent className="p-8 space-y-10">
                <div className="flex flex-col md:flex-row items-start gap-10">
                  <div className="space-y-4">
                    <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Logo Aziendale</Label>
                    <div className="relative group">
                      <div className="h-40 w-40 rounded-[2rem] bg-slate-100 border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden shadow-inner transition-all group-hover:border-primary/30">
                        {companyForm.logoUrl ? (
                          <img src={companyForm.logoUrl} alt="Company Logo" className="h-full w-full object-contain p-4" />
                        ) : (
                          <div className="flex flex-col items-center gap-2 text-slate-400">
                            <ImageIcon className="h-8 w-8 opacity-20" />
                            <span className="text-[10px] font-black uppercase">Nessun Logo</span>
                          </div>
                        )}
                        {isUploadingLogo && (
                          <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center">
                            <Loader2 className="h-6 w-6 animate-spin text-primary" />
                          </div>
                        )}
                      </div>
                      <Button 
                        variant="secondary" 
                        size="sm" 
                        className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full font-black text-[9px] uppercase px-4 h-8 shadow-lg gap-2 border border-slate-200"
                        onClick={() => logoInputRef.current?.click()}
                        disabled={isUploadingLogo}
                      >
                        <Upload className="h-3 w-3" /> {companyForm.logoUrl ? "Cambia Logo" : "Carica Logo"}
                      </Button>
                      <input 
                        type="file" 
                        className="hidden" 
                        ref={logoInputRef} 
                        accept="image/*" 
                        onChange={handleLogoUpload} 
                      />
                    </div>
                  </div>

                  <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                    <div className="md:col-span-2 space-y-2">
                      <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Ragione Sociale <span className="text-destructive">*</span></Label>
                      <Input className="h-12 rounded-xl bg-slate-50 border-none shadow-inner font-black text-lg p-6" value={companyForm.name || ""} onChange={e => setCompanyForm({...companyForm, name: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">P.IVA / C.F.</Label>
                      <Input className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={companyForm.vatNumber || ""} onChange={e => setCompanyForm({...companyForm, vatNumber: e.target.value, fiscalCode: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Telefono Centrale</Label>
                      <Input className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={companyForm.phone || ""} onChange={e => setCompanyForm({...companyForm, phone: e.target.value})} />
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="md:col-span-2 space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Indirizzo Sede Legale</Label>
                    <Input className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={companyForm.legalAddress || ""} onChange={e => setCompanyForm({...companyForm, legalAddress: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Comune</Label>
                    <Input className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={companyForm.city || ""} onChange={e => setCompanyForm({...companyForm, city: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Provincia</Label>
                    <Input className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" maxLength={2} value={companyForm.province || ""} onChange={e => setCompanyForm({...companyForm, province: e.target.value.toUpperCase()})} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">CAP</Label>
                    <Input className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" maxLength={5} value={companyForm.zip || ""} onChange={e => setCompanyForm({...companyForm, zip: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Sito Web</Label>
                    <Input className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={companyForm.website || ""} onChange={e => setCompanyForm({...companyForm, website: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Email Pubblica</Label>
                    <Input className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={companyForm.email || ""} onChange={e => setCompanyForm({...companyForm, email: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Email PEC</Label>
                    <Input className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={companyForm.pec || ""} onChange={e => setCompanyForm({...companyForm, pec: e.target.value})} />
                  </div>
                  <div className="md:col-span-2 space-y-2">
                    <Label className="text-[10px] font-black uppercase text-primary ml-1 flex items-center gap-2"><Landmark className="h-3 w-3" /> IBAN per Pagamenti</Label>
                    <Input className="h-11 rounded-xl bg-primary/5 border-none shadow-inner font-mono text-xs font-black text-primary" value={companyForm.iban || ""} onChange={e => setCompanyForm({...companyForm, iban: e.target.value.replace(/\s/g, '').toUpperCase()})} />
                  </div>
                </div>
              </CardContent>
              <CardFooter className="p-8 bg-slate-50/50 border-t flex justify-end">
                <Button onClick={handleSaveCompany} className="rounded-xl font-black px-10 h-12 shadow-lg shadow-primary/20">Salva Dati Azienda</Button>
              </CardFooter>
            </Card>
          </TabsContent>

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

          <TabsContent value="catalog" className="animate-in fade-in-50 duration-500">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <Card className="lg:col-span-1 border-none shadow-sm h-fit">
                <CardHeader className="bg-white border-b">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg font-bold flex items-center gap-2">
                      <Tag className="h-5 w-5 text-primary" /> Categorie
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  <div className="flex gap-2">
                    <Input 
                      placeholder="Nuova categoria..." 
                      className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs" 
                      value={newCategoryName || ""}
                      onChange={e => setNewCategoryName(e.target.value)}
                    />
                    <Button onClick={handleAddCategory} className="h-10 w-10 p-0 rounded-xl">
                      <Plus className="h-5 w-5" />
                    </Button>
                  </div>
                  <div className="space-y-3">
                    {categories.map(cat => (
                      <Card key={cat.id} className="border-none shadow-sm bg-slate-50/50 p-4 rounded-2xl group">
                        <div className="flex items-center justify-between mb-4">
                          {categoryToRename?.id === cat.id ? (
                            <div className="flex gap-2 flex-1">
                              <Input 
                                autoFocus
                                className="h-8 text-xs font-bold" 
                                value={renamedCategoryName || ""}
                                onChange={e => setRenamedCategoryName(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && handleSaveRename()}
                              />
                              <Button size="sm" className="h-8 px-2" onClick={handleSaveRename}><Check className="h-3 w-3" /></Button>
                              <Button variant="ghost" size="sm" className="h-8 px-2" onClick={() => setCategoryToRename(null)}><X className="h-3 w-3" /></Button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 flex-1">
                              <span className="font-black text-xs uppercase text-slate-700">{cat.name}</span>
                              <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100" onClick={() => handleOpenRename(cat)}>
                                <Edit2 className="h-3 w-3" />
                              </Button>
                            </div>
                          )}
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => { setViewingCategory(cat); setActiveSubFilter('all'); }}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleRemoveCategory(cat.id)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div className="flex flex-wrap gap-1.5">
                            {cat.subcategories.map((sub, i) => (
                              <Badge key={i} variant="secondary" className="bg-white border-slate-200 text-[9px] font-bold uppercase gap-1 pr-1">
                                {sub}
                                <X className="h-2 w-2 cursor-pointer hover:text-red-500" onClick={() => handleRemoveSubcategory(cat.id, i)} />
                              </Badge>
                            ))}
                          </div>
                          <div className="flex gap-1.5 pt-2">
                            <Input 
                              placeholder="Agg. sottocategoria..." 
                              className="h-8 text-[10px] rounded-lg bg-white border-none shadow-sm"
                              value={newSubcategoryName[cat.id] || ""}
                              onChange={e => setNewSubcategoryName({ ...newSubcategoryName, [cat.id]: e.target.value })}
                              onKeyDown={e => e.key === 'Enter' && handleAddSubcategory(cat.id)}
                            />
                            <Button variant="outline" size="icon" className="h-8 w-8 p-0 shrink-0" onClick={() => handleAddSubcategory(cat.id)}>
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="lg:col-span-2 border-none shadow-sm">
                <CardHeader className="bg-white border-b flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-lg font-bold flex items-center gap-2">
                      <BookOpen className="h-5 w-5 text-primary" /> Catalogo Prestazioni
                    </CardTitle>
                    <CardDescription>Visualizza e gestisci i servizi divisi per categoria.</CardDescription>
                  </div>
                  <Button onClick={() => { setEditingService(null); setServiceForm({ name: "", price: 0, taxRate: 22, type: 'servizio standard', duration: "12", category: "", subcategory: "", description: "", defaultChecklistId: "" }); setIsServiceModalOpen(true); }} className="gap-2 rounded-xl h-11 px-6 shadow-lg shadow-primary/20">
                    <Plus className="h-4 w-4" /> Nuova Prestazione
                  </Button>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {categories.map(category => {
                      const count = services.filter(s => s.category === category.name).length;
                      return (
                        <Card 
                          key={category.id} 
                          className="p-6 rounded-[2rem] border-2 border-transparent bg-slate-50/50 hover:bg-white hover:border-primary/20 hover:shadow-xl hover:shadow-primary/5 transition-all cursor-pointer group"
                          onClick={() => { setViewingCategory(category); setActiveSubFilter('all'); }}
                        >
                          <div className="flex items-start justify-between">
                            <div className="space-y-4">
                              <div className="p-3 bg-white rounded-2xl shadow-sm text-primary group-hover:bg-primary group-hover:text-white transition-colors border border-slate-100">
                                <Layers className="h-6 w-6" />
                              </div>
                              <div>
                                <h4 className="text-lg font-black uppercase text-slate-800 tracking-tight">{category.name}</h4>
                                <p className="text-[10px] font-bold text-muted-foreground uppercase mt-1">
                                  {count} Prestazioni Standard
                                </p>
                              </div>
                            </div>
                            <div className="bg-white h-10 w-10 rounded-full flex items-center justify-center border shadow-sm group-hover:bg-primary group-hover:text-white transition-colors">
                              <ChevronRight className="h-5 w-5" />
                            </div>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="doc_mgmt" className="animate-in fade-in-50 duration-500">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card className="border-none shadow-sm h-fit">
                <CardHeader className="bg-white border-b">
                  <CardTitle className="text-lg font-bold flex items-center gap-2">
                    <Tag className="h-5 w-5 text-primary" /> Categorie Documenti
                  </CardTitle>
                  <CardDescription>Crea e gestisci le categorie principali per l'archiviazione documentale.</CardDescription>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  <div className="flex gap-2">
                    <Input 
                      placeholder="Nuova categoria documenti..." 
                      className="h-11 rounded-xl bg-slate-50 border-none shadow-inner text-xs" 
                      value={newDocCategoryName || ""}
                      onChange={e => setNewDocCategoryName(e.target.value)}
                    />
                    <Button onClick={handleAddDocCategory} className="h-11 w-11 p-0 rounded-xl">
                      <Plus className="h-5 w-5" />
                    </Button>
                  </div>
                  <div className="space-y-4">
                    {documentCategories.map(cat => (
                      <Card key={cat.id} className="border-none shadow-sm bg-slate-50/50 p-6 rounded-3xl group">
                        <div className="flex items-center justify-between mb-4">
                          {docCategoryToRename?.id === cat.id ? (
                            <div className="flex gap-2 flex-1">
                              <Input 
                                autoFocus
                                className="h-10 text-xs font-bold" 
                                value={renamedDocCategoryName || ""}
                                onChange={e => setRenamedDocCategoryName(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && handleSaveDocRename()}
                              />
                              <Button size="sm" className="h-10 px-4" onClick={handleSaveDocRename}><Check className="h-4 w-4" /></Button>
                              <Button variant="ghost" size="sm" className="h-10 px-4" onClick={() => setDocCategoryToRename(null)}><X className="h-4 w-4" /></Button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 flex-1">
                              <span className="font-black text-sm uppercase text-slate-800">{cat.name}</span>
                              <Button variant="ghost" size="icon" className="h-4 w-4 opacity-0 group-hover:opacity-100" onClick={() => handleOpenDocRename(cat)}>
                                <Edit2 className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleRemoveDocCategory(cat.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        
                        <div className="space-y-3">
                          <Label className="text-[9px] font-black uppercase text-slate-400 tracking-widest ml-1">Sottocategorie Documentali</Label>
                          <div className="flex flex-wrap gap-2">
                            {cat.subcategories.map((sub, i) => (
                              <Badge key={i} variant="secondary" className="bg-white border-slate-200 text-[10px] font-bold uppercase gap-2 py-1 px-3">
                                {sub}
                                <X className="h-3 w-3 cursor-pointer hover:text-red-500" onClick={() => handleRemoveDocSubcategory(cat.id, i)} />
                              </Badge>
                            ))}
                          </div>
                          <div className="flex gap-2 pt-2">
                            <Input 
                              placeholder="Agg. sottocategoria..." 
                              className="h-10 text-[11px] rounded-xl bg-white border-none shadow-sm"
                              value={newDocSubcategoryName[cat.id] || ""}
                              onChange={e => setNewDocSubcategoryName({ ...newDocSubcategoryName, [cat.id]: e.target.value })}
                              onKeyDown={e => e.key === 'Enter' && handleAddDocSubcategory(cat.id)}
                            />
                            <Button variant="outline" size="icon" className="h-10 w-10 p-0 shrink-0 rounded-xl" onClick={() => handleAddDocSubcategory(cat.id)}>
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                    {documentCategories.length === 0 && (
                      <div className="py-12 text-center bg-slate-50/50 border-2 border-dashed rounded-3xl text-slate-400">
                        <FileText className="h-8 w-8 mx-auto mb-2 opacity-20" />
                        <p className="text-[10px] font-black uppercase tracking-widest">Nessuna categoria documenti configurata</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="checklists" className="animate-in fade-in-50 duration-500">
            <div className="grid grid-cols-1 gap-8">
              <Card className="border-none shadow-sm">
                <CardHeader className="bg-white border-b flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-lg font-bold flex items-center gap-2">
                      <ListTodo className="h-5 w-5 text-primary" /> Template Checklist Lavorazioni
                    </CardTitle>
                    <CardDescription>Crea modelli di compiti standard da assegnare alle lavorazioni ufficio.</CardDescription>
                  </div>
                  <Button onClick={() => { setEditingChecklist(null); setChecklistForm({ name: "", description: "", items: [] }); setIsChecklistModalOpen(true); }} className="gap-2 rounded-xl h-11 px-6 shadow-lg shadow-primary/20">
                    <Plus className="h-4 w-4" /> Nuovo Template
                  </Button>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {checklistTemplates.map(tpl => (
                      <Card key={tpl.id} className="p-6 rounded-[2rem] border-2 border-transparent bg-slate-50/50 hover:bg-white hover:border-primary/20 hover:shadow-xl transition-all group relative">
                        <div className="space-y-4">
                          <div className="p-3 bg-white rounded-2xl shadow-sm text-primary w-fit border border-slate-100">
                            <ClipboardCheck className="h-6 w-6" />
                          </div>
                          <div>
                            <h4 className="text-lg font-black uppercase text-slate-800 truncate tracking-tight">{tpl.name}</h4>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase mt-1">
                              {tpl.items?.length || 0} Compiti inseriti
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <Button variant="outline" size="sm" className="flex-1 rounded-xl h-9 text-[10px] font-black uppercase gap-2" onClick={() => openEditChecklist(tpl)}>
                              <Edit2 className="h-3 w-3" /> Gestisci Voci
                            </Button>
                            <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive rounded-xl hover:bg-red-50" onClick={() => deleteChecklistTemplate(tpl.id)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                    {checklistTemplates.length === 0 && (
                      <div className="col-span-full py-20 text-center border-2 border-dashed rounded-[2.5rem] bg-slate-50/50">
                        <ListTodo className="h-12 w-12 text-slate-200 mx-auto mb-4" />
                        <p className="text-sm font-black uppercase text-slate-400 tracking-widest">Nessun template checklist configurato</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="inspections" className="animate-in fade-in-50 duration-500">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {(['tamponi', 'acqua', 'alimenti'] as const).map(type => (
                <Card key={type} className="border-none shadow-sm">
                  <CardHeader className="bg-slate-50 border-b">
                    <CardTitle className="text-lg font-black uppercase flex items-center gap-2">
                      {type === 'tamponi' ? <FlaskConical className="h-5 w-5 text-primary" /> :
                       type === 'acqua' ? <Droplets className="h-5 w-5 text-blue-500" /> :
                       <Pizza className="h-5 w-5 text-orange-500" />}
                      Anagrafica {type}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-6 space-y-6">
                    <div className="flex gap-2">
                      <Input 
                        id={`add-${type}`}
                        placeholder={`Agg. tipo ${type}...`} 
                        className="h-10 rounded-xl bg-slate-50 border-none shadow-inner text-xs" 
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddAnalysis(type);
                          }
                        }}
                      />
                      <Button size="icon" className="h-10 w-10 shrink-0" onClick={() => handleAddAnalysis(type)}>
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="space-y-2">
                      {(inspectionSettings[type] || []).map(item => (
                        <div key={item.id} className="flex items-center justify-between p-3 bg-white border rounded-xl group hover:border-primary/30 transition-all">
                          <span className="text-xs font-bold text-slate-700 uppercase">{item.name}</span>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-7 w-7 text-destructive opacity-0 group-hover:opacity-100"
                            onClick={() => {
                              const next = { ...inspectionSettings, [type]: inspectionSettings[type].filter(x => x.id !== item.id) };
                              setInspectionSettings(next);
                              toast({ title: "Voce rimossa" });
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="mail" className="animate-in fade-in-50 duration-500">
            <Card className="max-w-2xl border-none shadow-sm">
              <CardHeader className="bg-white border-b">
                <CardTitle className="text-lg font-black uppercase flex items-center gap-2">
                  <Server className="h-5 w-5 text-primary" /> Configurazione SMTP
                </CardTitle>
                <CardDescription>Parametri per l'invio automatico dei codici OTP per la sottoscrizione dei contratti.</CardDescription>
              </CardHeader>
              <CardContent className="p-8 space-y-6">
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="space-y-0.5">
                    <Label className="text-sm font-black uppercase text-slate-700">Stato Servizio Email</Label>
                    <p className="text-[10px] text-muted-foreground font-medium">Abilita o disabilita l'invio automatico</p>
                  </div>
                  <Switch 
                    checked={mailForm.enabled || false} 
                    onCheckedChange={(val) => setMailForm({...mailForm, enabled: val})}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Host SMTP</Label>
                    <Input 
                      placeholder="es. smtps.aruba.it" 
                      className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" 
                      value={mailForm.host || ""}
                      onChange={e => setMailForm({...mailForm, host: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Porta</Label>
                    <Input 
                      type="number"
                      placeholder="es. 465" 
                      className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" 
                      value={mailForm.port || ""}
                      onChange={e => setMailForm({...mailForm, port: parseInt(e.target.value) || 0})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Utente / Email</Label>
                    <Input 
                      placeholder="es. info@dominio.it" 
                      className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" 
                      value={mailForm.user || ""}
                      onChange={e => setMailForm({...mailForm, user: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Password SMTP</Label>
                    <div className="relative">
                      <Input 
                        type={showPassword ? "text" : "password"} 
                        className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold pr-10" 
                        value={mailForm.pass || ""}
                        onChange={e => setMailForm({...mailForm, pass: e.target.value})}
                      />
                      <Button variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-slate-400" onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2 p-2">
                  <Checkbox 
                    id="secure" 
                    checked={mailForm.secure || false} 
                    onCheckedChange={(val) => setMailForm({...mailForm, secure: !!val})} 
                  />
                  <Label htmlFor="secure" className="text-xs font-bold text-slate-600 cursor-pointer uppercase">Usa connessione sicura (SSL/TLS)</Label>
                </div>
              </CardContent>
              <CardFooter className="p-8 bg-slate-50/50 border-t flex justify-end">
                <Button onClick={handleSaveMail} className="rounded-xl font-black px-10 h-12 shadow-lg shadow-primary/20">Salva Configurazione</Button>
              </CardFooter>
            </Card>
          </TabsContent>

          <TabsContent value="payments" className="animate-in fade-in-50 duration-500">
            <Card className="max-w-2xl border-none shadow-sm">
              <CardHeader className="bg-white border-b">
                <CardTitle className="text-lg font-black uppercase flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-primary" /> Integrazione Stripe
                </CardTitle>
                <CardDescription>Configura le chiavi API per abilitare i pagamenti online e la generazione di link di pagamento.</CardDescription>
              </CardHeader>
              <CardContent className="p-8 space-y-6">
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="space-y-0.5">
                    <Label className="text-sm font-black uppercase text-slate-700">Modalità Pagamenti</Label>
                    <p className="text-[10px] text-muted-foreground font-medium">Abilita il modulo Stripe nel sistema</p>
                  </div>
                  <Switch 
                    checked={stripeForm.enabled || false} 
                    onCheckedChange={(val) => setStripeForm({...stripeForm, enabled: val})}
                  />
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Stripe Public Key</Label>
                    <Input 
                      placeholder="pk_test_..." 
                      className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-mono text-xs" 
                      value={stripeForm.publicKey || ""}
                      onChange={e => setStripeForm({...stripeForm, publicKey: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Stripe Secret Key</Label>
                    <div className="relative">
                      <Input 
                        type={showPassword ? "text" : "password"} 
                        placeholder="sk_test_..." 
                        className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-mono text-xs pr-10" 
                        value={stripeForm.secretKey || ""}
                        onChange={e => setStripeForm({...stripeForm, secretKey: e.target.value})}
                      />
                      <Button variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-slate-400" onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Webhook Secret</Label>
                    <Input 
                      placeholder="whsec_..." 
                      className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-mono text-xs" 
                      value={stripeForm.webhookSecret || ""}
                      onChange={e => setStripeForm({...stripeForm, webhookSecret: e.target.value})}
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Ambiente Operativo</Label>
                  <RadioGroup value={stripeForm.mode} onValueChange={(v: any) => setStripeForm({...stripeForm, mode: v})} className="flex gap-4">
                    <div className={cn("flex-1 p-4 border-2 rounded-2xl cursor-pointer transition-all flex items-center justify-between", stripeForm.mode === 'test' ? "border-amber-500 bg-amber-50" : "border-slate-100")} onClick={() => setStripeForm({...stripeForm, mode: 'test'})}>
                      <Label className="font-black uppercase text-[10px] cursor-pointer">Test / Sandbox</Label>
                      <RadioGroupItem value="test" id="test" />
                    </div>
                    <div className={cn("flex-1 p-4 border-2 rounded-2xl cursor-pointer transition-all flex items-center justify-between", stripeForm.mode === 'live' ? "border-green-600 bg-green-50" : "border-slate-100")} onClick={() => setStripeForm({...stripeForm, mode: 'live'})}>
                      <Label className="font-black uppercase text-[10px] cursor-pointer">Live / Produzione</Label>
                      <RadioGroupItem value="live" id="live" />
                    </div>
                  </RadioGroup>
                </div>
              </CardContent>
              <CardFooter className="p-8 bg-slate-50/50 border-t flex justify-end">
                <Button onClick={handleSaveStripe} className="rounded-xl font-black px-10 h-12 shadow-lg shadow-primary/20">Salva Impostazioni Stripe</Button>
              </CardFooter>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Modal Gestione Checklist Template */}
        <Dialog open={isChecklistModalOpen} onOpenChange={setIsChecklistModalOpen}>
          <DialogContent className="sm:max-w-[600px] h-auto max-h-[90vh] flex flex-col rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg">
                  <ListTodo className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">{editingChecklist ? 'Modifica Checklist' : 'Nuova Checklist'}</DialogTitle>
                  <p className="font-bold text-[10px] uppercase text-primary mt-1 tracking-widest">Definisci il flusso di compiti standard</p>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-8 space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Nome del Template</Label>
                  <Input 
                    placeholder="es. Pratica HACCP Standard" 
                    className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" 
                    value={checklistForm.name || ""}
                    onChange={e => setChecklistForm({...checklistForm, name: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-slate-400 ml-1">Descrizione (Interna)</Label>
                  <Textarea 
                    placeholder="Opzionale..." 
                    className="rounded-xl bg-slate-50 border-none shadow-inner min-h-[80px]" 
                    value={checklistForm.description || ""}
                    onChange={e => setChecklistForm({...checklistForm, description: e.target.value})}
                  />
                </div>
              </div>

              <Separator className="bg-slate-100" />

              <div className="space-y-4">
                <Label className="text-[10px] font-black uppercase text-primary tracking-widest ml-1">Voci della Checklist</Label>
                <div className="flex gap-2">
                  <Input 
                    placeholder="Aggiungi nuovo compito..." 
                    className="h-11 rounded-xl bg-slate-50 border-none shadow-inner" 
                    value={newCheckItem || ""}
                    onChange={e => setNewCheckItem(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddCheckItem())}
                  />
                  <Button onClick={handleAddCheckItem} className="h-11 px-6 rounded-xl">Aggiungi</Button>
                </div>
                <div className="space-y-2 pt-2">
                  {(checklistForm.items || []).map((item, idx) => (
                    <div key={idx} className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border group hover:border-primary/30 transition-all">
                      <div className="flex flex-col gap-1 shrink-0">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-5 w-5 opacity-30 hover:opacity-100 disabled:opacity-0" 
                          disabled={idx === 0}
                          onClick={() => moveCheckItem(idx, 'up')}
                        >
                          <ChevronUp className="h-3 w-3" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-5 w-5 opacity-30 hover:opacity-100 disabled:opacity-0" 
                          disabled={idx === (checklistForm.items?.length || 0) - 1}
                          onClick={() => moveCheckItem(idx, 'down')}
                        >
                          <ChevronDown className="h-3 w-3" />
                        </Button>
                      </div>
                      <span className="text-xs font-bold text-slate-700 flex-1 pt-1 leading-tight break-words">{item}</span>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 shrink-0" onClick={() => removeCheckItem(idx)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  {(checklistForm.items || []).length === 0 && (
                    <p className="text-center py-10 text-xs italic text-slate-400">Nessun compito inserito.</p>
                  )}
                </div>
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex justify-between shrink-0">
              <Button variant="ghost" onClick={() => setIsChecklistModalOpen(false)} className="font-bold">Annulla</Button>
              <Button onClick={handleSaveChecklist} className="rounded-xl font-black px-10 h-14 bg-primary text-white shadow-lg shadow-primary/20">Salva Template</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Gestione Utente */}
        <Dialog open={isUserModalOpen} onOpenChange={setIsUserModalOpen}>
          <DialogContent className="sm:max-w-[600px] h-auto max-h-[90vh] flex flex-col rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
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
            <div className="flex-1 overflow-y-auto p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="userName" className="text-[10px] font-black uppercase text-slate-400 ml-1">Nominativo Completo</Label>
                  <div className="relative">
                    <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input id="userName" className="pl-10 h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={userForm.name || ""} onChange={e => setUserForm({...userForm, name: e.target.value})} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="userEmail" className="text-[10px] font-black uppercase text-slate-400 ml-1">Email Aziendale</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input id="userEmail" type="email" className="pl-10 h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={userForm.email || ""} onChange={e => setUserForm({...userForm, email: e.target.value.toLowerCase().trim()})} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="userPhone" className="text-[10px] font-black uppercase text-slate-400 ml-1">Recapito Telefonico</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input id="userPhone" className="pl-10 h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={userForm.phone || ""} onChange={e => setUserForm({...userForm, phone: e.target.value})} />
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
                    <Input id="userPass" type={showPassword ? "text" : "password"} className="pl-10 pr-10 h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold" value={userForm.password || ""} onChange={e => setUserForm({...userForm, password: e.target.value})} />
                    <Button variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-slate-400" onClick={() => setShowPassword(!showPassword)}>
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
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
                  <Switch checked={userForm.emailVerified || false} onCheckedChange={(val) => setUserForm({...userForm, emailVerified: val})} />
                </div>

                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white rounded-lg shadow-sm text-slate-400"><CalendarDays className="h-5 w-5" /></div>
                    <div><p className="text-xs font-black uppercase text-slate-700">Accesso Scadenzario</p><p className="text-[10px] font-bold text-muted-foreground">Abilita visualizzazione agenda</p></div>
                  </div>
                  <Switch checked={userForm.canViewSchedule || false} onCheckedChange={(val) => setUserForm({...userForm, canViewSchedule: val})} />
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
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
              <Button variant="ghost" onClick={() => setIsUserModalOpen(false)} className="font-bold rounded-xl h-12 px-8">Annulla</Button>
              <Button onClick={handleSaveUser} className="font-black px-12 rounded-xl h-14 bg-primary text-white shadow-lg shadow-primary/20">
                {editingUser ? 'Salva Modifiche' : 'Registra Account Team'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Nuova Prestazione */}
        <Dialog open={isServiceModalOpen} onOpenChange={setIsServiceModalOpen}>
          <DialogContent className="sm:max-w-[650px] h-auto max-h-[90vh] flex flex-col rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden">
            <DialogHeader className="p-8 border-b bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg">
                  {editingService ? <Edit2 className="h-8 w-8" /> : <Plus className="h-8 w-8" />}
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">{editingService ? 'Modifica Servizio' : 'Nuovo Servizio Catalogo'}</DialogTitle>
                  <p className="font-bold text-[10px] uppercase text-primary mt-1 tracking-widest">Configura i parametri della prestazione</p>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="srvName" className="text-[10px] font-black uppercase text-slate-400 ml-1">Nome Prestazione</Label>
                  <Input 
                    id="srvName"
                    className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold uppercase text-xs" 
                    value={serviceForm.name || ""} 
                    onChange={e => setServiceForm({...serviceForm, name: e.target.value})} 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="srvType" className="text-[10px] font-black uppercase text-slate-400 ml-1">Tipo Intervento</Label>
                  <Select value={serviceForm.type} onValueChange={(v: ServiceType) => setServiceForm({...serviceForm, type: v})}>
                    <SelectTrigger id="srvType" className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="visita ispettiva">Visita Ispettiva</SelectItem>
                      <SelectItem value="formazione">Corsi Formazione</SelectItem>
                      <SelectItem value="servizio standard">Servizio Standard</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="srvCat" className="text-[10px] font-black uppercase text-slate-400 ml-1">Categoria</Label>
                  <Select value={serviceForm.category} onValueChange={v => setServiceForm({...serviceForm, category: v, subcategory: ""})}>
                    <SelectTrigger id="srvCat" className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {categories.map(c => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="srvSub" className="text-[10px] font-black uppercase text-slate-400 ml-1">Sottocategoria</Label>
                  <Select value={serviceForm.subcategory} onValueChange={v => setServiceForm({...serviceForm, subcategory: v})} disabled={!serviceForm.category}>
                    <SelectTrigger id="srvSub" className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {availableSubcategories.map((s, i) => <SelectItem key={i} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="srvPrice" className="text-[10px] font-black uppercase text-slate-400 ml-1">Prezzo Base (€)</Label>
                  <div className="relative">
                    <Euro className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                      id="srvPrice"
                      type="number" 
                      className="h-11 pl-9 rounded-xl bg-slate-50 border-none shadow-inner font-black text-primary" 
                      value={serviceForm.price || 0} 
                      onChange={e => setServiceForm({...serviceForm, price: parseFloat(e.target.value) || 0})} 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="srvIva" className="text-[10px] font-black uppercase text-primary ml-1">Aliquota IVA (%)</Label>
                  <div className="relative">
                    <Percent className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary" />
                    <Input 
                      id="srvIva"
                      type="number" 
                      className="h-11 pl-9 rounded-xl bg-primary/5 border-none shadow-inner font-black text-primary" 
                      value={serviceForm.taxRate ?? 22} 
                      onChange={e => setServiceForm({...serviceForm, taxRate: parseInt(e.target.value) || 0})} 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="srvDur" className="text-[10px] font-black uppercase text-slate-400 ml-1">Ciclo Rinnovo (Mesi)</Label>
                  <Select value={serviceForm.duration} onValueChange={v => setServiceForm({...serviceForm, duration: v})}>
                    <SelectTrigger id="srvDur" className="h-11 rounded-xl bg-slate-50 border-none shadow-inner font-bold"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <ScrollArea className="h-64">
                        <SelectItem value="none">Una Tantum</SelectItem>
                        {Array.from({ length: 60 }, (_, i) => i + 1).map(m => (
                          <SelectItem key={m} value={m.toString()}>{m} Mesi</SelectItem>
                        ))}
                      </ScrollArea>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="srvCheck" className="text-[10px] font-black uppercase text-primary ml-1">Checklist Predefinita</Label>
                  <Select value={serviceForm.defaultChecklistId || "none"} onValueChange={v => setServiceForm({...serviceForm, defaultChecklistId: v === 'none' ? "" : v})}>
                    <SelectTrigger id="srvCheck" className="h-11 rounded-xl bg-primary/5 border-none shadow-inner font-bold"><SelectValue placeholder="Nessuna" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Nessuna checklist</SelectItem>
                      {checklistTemplates.map(tpl => <SelectItem key={tpl.id} value={tpl.id}>{tpl.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="srvDesc" className="text-[10px] font-black uppercase text-slate-400 ml-1">Descrizione Dettagliata</Label>
                <Textarea 
                  id="srvDesc"
                  className="rounded-xl bg-slate-50 border-none shadow-inner min-h-[100px]" 
                  value={serviceForm.description || ""} 
                  onChange={e => setServiceForm({...serviceForm, description: e.target.value})} 
                />
              </div>
            </div>
            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between shrink-0">
              <Button variant="ghost" onClick={() => setIsServiceModalOpen(false)} className="font-bold rounded-xl h-12 px-8">Annulla</Button>
              <Button onClick={handleSaveService} className="font-black px-12 rounded-xl h-14 bg-primary text-white shadow-lg shadow-primary/20">
                {editingService ? 'Salva Modifiche' : 'Aggiungi al Catalogo'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Visualizzazione Servizi Categoria */}
        <Dialog open={!!viewingCategory} onOpenChange={v => !v && setViewingCategory(null)}>
          <DialogContent className="sm:max-w-[900px] h-[80vh] flex flex-col p-0 rounded-[2.5rem] border-none shadow-2xl overflow-hidden">
            <DialogHeader className="p-10 border-b bg-slate-50/50 shrink-0">
              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <div className="p-4 bg-primary text-white rounded-3xl shadow-xl">
                    <Layers className="h-8 w-8" />
                  </div>
                  <div>
                    <DialogTitle className="text-3xl font-black tracking-tight uppercase">{viewingCategory?.name}</DialogTitle>
                    <DialogDescription className="font-black text-[10px] uppercase text-primary tracking-[0.2em] mt-1">Elenco Prestazioni Collegate</DialogDescription>
                  </div>
                </div>
                
                <div className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-2xl shadow-inner border border-slate-100">
                  <Button 
                    variant={activeSubFilter === 'all' ? 'default' : 'ghost'} 
                    size="sm" 
                    className="rounded-xl text-[10px] font-black uppercase px-4 h-8"
                    onClick={() => setActiveSubFilter('all')}
                  >Tutti</Button>
                  {viewingCategory?.subcategories.map(sub => (
                    <Button 
                      key={sub}
                      variant={activeSubFilter === sub ? 'default' : 'ghost'} 
                      size="sm" 
                      className="rounded-xl text-[10px] font-black uppercase px-4 h-8"
                      onClick={() => setActiveSubFilter(sub)}
                    >{sub}</Button>
                  ))}
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 bg-white">
              <Table>
                <TableHeader className="bg-slate-50/50">
                  <TableRow>
                    <TableHead className="font-black uppercase text-[10px] pl-10 h-12">Prestazione</TableHead>
                    <TableHead className="font-black uppercase text-[10px]">Sottocategoria</TableHead>
                    <TableHead className="font-black uppercase text-[10px]">Tipo</TableHead>
                    <TableHead className="font-black uppercase text-[10px]">Prezzo</TableHead>
                    <TableHead className="text-right font-black uppercase text-[10px] pr-10">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredServicesInModal.map(s => (
                    <TableRow key={s.id} className="hover:bg-slate-50/30 transition-colors h-16 group">
                      <TableCell className="pl-10 font-bold text-slate-700 uppercase text-xs">{s.name}</TableCell>
                      <TableCell><Badge variant="outline" className="bg-slate-50 text-[9px] font-bold uppercase">{s.subcategory || "N/D"}</Badge></TableCell>
                      <TableCell><span className="text-[10px] font-black text-primary uppercase opacity-60 tracking-wider">{s.type}</span></TableCell>
                      <TableCell><span className="font-black text-sm">€{s.price.toLocaleString('it-IT')}</span></TableCell>
                      <TableCell className="text-right pr-10">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-primary opacity-0 group-hover:opacity-100" onClick={() => { setViewingCategory(null); openEditService(s); }}>
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="rounded-3xl border-none shadow-2xl">
                              <AlertDialogHeader>
                                <AlertDialogTitle className="text-2xl font-black uppercase">Elimina Servizio</AlertDialogTitle>
                                <AlertDialogDescription className="font-medium text-slate-600">
                                  Sei sicuro di voler eliminare <strong>{s.name}</strong> dal catalogo? Questa azione è irreversibile.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-3xl border-t flex gap-2">
                                <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                <AlertDialogAction onClick={() => { deleteService(s.id); toast({ title: "Servizio eliminato" }); }} className="bg-red-600 hover:bg-red-700 rounded-xl font-black px-8">
                                  Elimina
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredServicesInModal.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="h-64 text-center">
                        <div className="flex flex-col items-center justify-center gap-2 text-slate-300">
                          <Search className="h-12 w-12 opacity-10 mb-2" />
                          <p className="text-sm font-black uppercase tracking-widest">Nessun servizio trovato</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </ScrollArea>
            <DialogFooter className="p-10 border-t bg-slate-50/50 flex justify-end shrink-0">
              <Button variant="outline" className="font-black rounded-2xl h-12 px-12 border-slate-300 uppercase text-xs tracking-widest" onClick={() => setViewingCategory(null)}>Torna al Catalogo</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
