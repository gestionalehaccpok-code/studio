"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Settings2, BookOpen, Trash2, Edit2, Tag } from "lucide-react";
import { MOCK_SERVICES } from "@/lib/mock-data";
import { useState, useEffect } from "react";
import { Service, ServiceType } from "@/lib/types";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

const DURATION_OPTIONS = [
  "Una tantum",
  "1 mese", "2 mesi", "3 mesi", "6 mesi", "12 mesi (1 anno)", 
  "18 mesi", "24 mesi (2 anni)", "36 mesi (3 anni)", 
  "48 mesi (4 anni)", "60 mesi (5 anni)"
];

const CATEGORY_OPTIONS = [
  "Sicurezza sul Lavoro",
  "Igiene Alimentare (HACCP)",
  "Privacy & GDPR",
  "Ambiente & Rifiuti",
  "Medicina del Lavoro",
  "Formazione Specialistica",
  "Consulenza Gestionale"
];

export default function SettingsPage() {
  const [services, setServices] = useState<Service[]>(MOCK_SERVICES);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // New Service State
  const [newService, setNewService] = useState<Partial<Service>>({
    name: "",
    price: 0,
    taxRate: 22,
    duration: "",
    type: "visita ispettiva",
    category: "",
    subcategory: ""
  });

  const handleAddService = () => {
    if (!newService.name || !newService.duration) {
      toast({ title: "Errore", description: "Compila tutti i campi obbligatori.", variant: "destructive" });
      return;
    }

    const service: Service = {
      id: Math.random().toString(36).substr(2, 9),
      name: newService.name || "",
      price: Number(newService.price) || 0,
      taxRate: Number(newService.taxRate) || 22,
      duration: newService.duration || "",
      type: (newService.type as ServiceType) || "visita ispettiva",
      category: newService.category || "",
      subcategory: newService.subcategory || ""
    };

    setServices([...services, service]);
    setIsAddOpen(false);
    setNewService({ name: "", price: 0, taxRate: 22, duration: "", type: "visita ispettiva", category: "", subcategory: "" });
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

    setServices(services.map(s => s.id === editingService.id ? editingService : s));
    setIsEditOpen(false);
    setEditingService(null);
    toast({ title: "Servizio Aggiornato", description: "Le modifiche sono state salvate con successo." });
  };

  const deleteService = (id: string) => {
    setServices(services.filter(s => s.id !== id));
    toast({ title: "Servizio Eliminato", description: "Il servizio è stato rimosso dal catalogo." });
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Impostazioni</h1>
          <p className="text-muted-foreground">Configura i parametri globali del sistema e il catalogo servizi.</p>
        </div>

        <Tabs defaultValue="catalog" className="space-y-4">
          <TabsList className="bg-card border shadow-sm p-1">
            <TabsTrigger value="general" className="gap-2">
              <Settings2 className="h-4 w-4" /> Generale
            </TabsTrigger>
            <TabsTrigger value="catalog" className="gap-2">
              <BookOpen className="h-4 w-4" /> Catalogo Servizi
            </TabsTrigger>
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
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Catalogo Servizi</CardTitle>
                  <CardDescription>Definisci i servizi che possono essere inclusi nei contratti.</CardDescription>
                </div>
                <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
                  <DialogTrigger asChild>
                    <Button className="gap-2">
                      <Plus className="h-4 w-4" /> Aggiungi Servizio
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                      <DialogTitle>Nuovo Servizio</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      <div className="grid gap-2">
                        <Label htmlFor="name">Nome Servizio</Label>
                        <Input 
                          id="name" 
                          placeholder="es. Visita Ispettiva Sicurezza" 
                          value={newService.name}
                          onChange={(e) => setNewService({...newService, name: e.target.value})}
                        />
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                          <Label>Categoria</Label>
                          <Select 
                            value={newService.category} 
                            onValueChange={(val) => setNewService({...newService, category: val})}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Scegli categoria" />
                            </SelectTrigger>
                            <SelectContent>
                              {CATEGORY_OPTIONS.map(cat => (
                                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid gap-2">
                          <Label>Sottocategoria</Label>
                          <Input 
                            placeholder="es. Audit" 
                            value={newService.subcategory}
                            onChange={(e) => setNewService({...newService, subcategory: e.target.value})}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                          <Label htmlFor="price">Prezzo (€)</Label>
                          <Input 
                            id="price" 
                            type="number" 
                            value={newService.price}
                            onChange={(e) => setNewService({...newService, price: Number(e.target.value)})}
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="tax">IVA (%)</Label>
                          <Input 
                            id="tax" 
                            type="number" 
                            value={newService.taxRate}
                            onChange={(e) => setNewService({...newService, taxRate: Number(e.target.value)})}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                          <Label htmlFor="duration">Durata</Label>
                          <Select 
                            value={newService.duration} 
                            onValueChange={(value) => setNewService({...newService, duration: value})}
                          >
                            <SelectTrigger id="duration">
                              <SelectValue placeholder="Scegli durata" />
                            </SelectTrigger>
                            <SelectContent>
                              {DURATION_OPTIONS.map((opt) => (
                                <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="type">Tipologia</Label>
                          <Select 
                            value={newService.type} 
                            onValueChange={(value) => setNewService({...newService, type: value as ServiceType})}
                          >
                            <SelectTrigger id="type">
                              <SelectValue placeholder="Scegli tipologia" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="visita ispettiva">Visita Ispettiva</SelectItem>
                              <SelectItem value="formazione">Formazione</SelectItem>
                              <SelectItem value="servizio standard">Servizio Standard</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button onClick={handleAddService} className="w-full">Salva Servizio</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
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
                              onClick={() => deleteService(service.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {services.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                          Nessun servizio nel catalogo.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Edit Dialog */}
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Modifica Servizio</DialogTitle>
            </DialogHeader>
            {editingService && (
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-name">Nome Servizio</Label>
                  <Input 
                    id="edit-name" 
                    value={editingService.name}
                    onChange={(e) => setEditingService({...editingService, name: e.target.value})}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>Categoria</Label>
                    <Select 
                      value={editingService.category} 
                      onValueChange={(val) => setEditingService({...editingService, category: val})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Scegli categoria" />
                      </SelectTrigger>
                      <SelectContent>
                        {CATEGORY_OPTIONS.map(cat => (
                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label>Sottocategoria</Label>
                    <Input 
                      placeholder="es. Audit" 
                      value={editingService.subcategory}
                      onChange={(e) => setEditingService({...editingService, subcategory: e.target.value})}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="edit-price">Prezzo (€)</Label>
                    <Input 
                      id="edit-price" 
                      type="number" 
                      value={editingService.price}
                      onChange={(e) => setEditingService({...editingService, price: Number(e.target.value)})}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="edit-tax">IVA (%)</Label>
                    <Input 
                      id="edit-tax" 
                      type="number" 
                      value={editingService.taxRate}
                      onChange={(e) => setEditingService({...editingService, taxRate: Number(e.target.value)})}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="edit-duration">Durata</Label>
                    <Select 
                      value={editingService.duration} 
                      onValueChange={(value) => setEditingService({...editingService, duration: value})}
                    >
                      <SelectTrigger id="edit-duration">
                        <SelectValue placeholder="Scegli durata" />
                      </SelectTrigger>
                      <SelectContent>
                        {DURATION_OPTIONS.map((opt) => (
                          <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="edit-type">Tipologia</Label>
                    <Select 
                      value={editingService.type} 
                      onValueChange={(value) => setEditingService({...editingService, type: value as ServiceType})}
                    >
                      <SelectTrigger id="edit-type">
                        <SelectValue placeholder="Scegli tipologia" />
                      </SelectTrigger>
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
            <DialogFooter>
              <Button onClick={handleSaveEdit} className="w-full">Salva Modifiche</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
