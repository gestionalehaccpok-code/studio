"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Plus, Mail, Phone, ExternalLink, Building2, User, MapPin, Fingerprint, Hash, Globe } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState, useMemo } from "react";
import { useClients } from "@/lib/contexts/ClientsContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Client } from "@/lib/types";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function ClientsPage() {
  const { clients, addClient } = useClients();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const [formData, setFormData] = useState<Partial<Client>>({
    name: "",
    legalRepresentative: "",
    vatNumber: "",
    address: "",
    city: "",
    province: "",
    isLegalSameAsOperating: true,
    legalAddress: "",
    legalCity: "",
    legalProvince: "",
    pec: "",
    sdi: "",
    email: "",
    phone: "",
  });

  const filteredClients = useMemo(() => {
    return clients.filter(c => 
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.vatNumber.includes(searchQuery)
    );
  }, [clients, searchQuery]);

  const handleInputChange = (field: keyof Client, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveClient = () => {
    if (!formData.name || !formData.vatNumber || !formData.email) {
      toast({
        title: "Attenzione",
        description: "Compila i campi obbligatori (Ragione Sociale, P.IVA, Email).",
        variant: "destructive"
      });
      return;
    }

    const newClient: Client = {
      id: `CLI-${Date.now()}`,
      name: formData.name!,
      legalRepresentative: formData.legalRepresentative || "",
      vatNumber: formData.vatNumber!,
      address: formData.address || "",
      city: formData.city || "",
      province: formData.province || "",
      isLegalSameAsOperating: formData.isLegalSameAsOperating || false,
      legalAddress: formData.isLegalSameAsOperating ? formData.address : formData.legalAddress,
      legalCity: formData.isLegalSameAsOperating ? formData.city : formData.legalCity,
      legalProvince: formData.isLegalSameAsOperating ? formData.province : formData.legalProvince,
      pec: formData.pec || "",
      sdi: formData.sdi || "",
      email: formData.email!,
      phone: formData.phone || "",
      contractIds: [],
    };

    addClient(newClient);
    setIsAddModalOpen(false);
    toast({
      title: "Cliente Registrato",
      description: `L'anagrafica di ${newClient.name} è stata salvata con successo.`,
    });
    
    // Reset form
    setFormData({
      name: "",
      legalRepresentative: "",
      vatNumber: "",
      address: "",
      city: "",
      province: "",
      isLegalSameAsOperating: true,
      legalAddress: "",
      legalCity: "",
      legalProvince: "",
      pec: "",
      sdi: "",
      email: "",
      phone: "",
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Anagrafica Clienti</h1>
            <p className="text-muted-foreground">Gestisci il database centralizzato dei tuoi clienti e prospect.</p>
          </div>

          <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" /> Nuovo Cliente
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[800px] max-h-[90vh] flex flex-col p-0 overflow-hidden">
              <DialogHeader className="p-6 border-b">
                <DialogTitle className="flex items-center gap-2 text-2xl">
                  <Building2 className="h-6 w-6 text-primary" /> Nuova Anagrafica Cliente
                </DialogTitle>
              </DialogHeader>
              
              <div className="flex-1 overflow-y-auto p-6">
                <div className="grid gap-8">
                  {/* Sezione 1: Dati Generali */}
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground border-b pb-2">Dati Generali</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Ragione Sociale <span className="text-destructive">*</span></Label>
                        <Input 
                          id="name" 
                          placeholder="es. Vinsystem Srl" 
                          value={formData.name}
                          onChange={(e) => handleInputChange('name', e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="legalRep">Rappresentante Legale</Label>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input 
                            id="legalRep" 
                            className="pl-9"
                            placeholder="Nome e Cognome" 
                            value={formData.legalRepresentative}
                            onChange={(e) => handleInputChange('legalRepresentative', e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Sezione 2: Sede Operativa */}
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground border-b pb-2 flex items-center gap-2">
                      <MapPin className="h-4 w-4" /> Sede Operativa
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="md:col-span-2 space-y-2">
                        <Label htmlFor="address">Indirizzo</Label>
                        <Input 
                          id="address" 
                          placeholder="Via, Piazza, Numero Civico" 
                          value={formData.address}
                          onChange={(e) => handleInputChange('address', e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="city">Città</Label>
                        <Input 
                          id="city" 
                          placeholder="Comune" 
                          value={formData.city}
                          onChange={(e) => handleInputChange('city', e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="province">Provincia (Sigla)</Label>
                        <Input 
                          id="province" 
                          placeholder="es. MI" 
                          maxLength={2}
                          value={formData.province}
                          onChange={(e) => handleInputChange('province', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Sezione 3: Sede Legale */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b pb-2">
                      <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Sede Legale</h3>
                      <div className="flex items-center space-x-2">
                        <Checkbox 
                          id="sameAddress" 
                          checked={formData.isLegalSameAsOperating}
                          onCheckedChange={(checked) => handleInputChange('isLegalSameAsOperating', !!checked)}
                        />
                        <Label htmlFor="sameAddress" className="text-xs cursor-pointer">Coincide con la sede operativa</Label>
                      </div>
                    </div>
                    
                    {!formData.isLegalSameAsOperating && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-in fade-in slide-in-from-top-2">
                        <div className="md:col-span-2 space-y-2">
                          <Label htmlFor="legalAddress">Indirizzo Legale</Label>
                          <Input 
                            id="legalAddress" 
                            placeholder="Via, Piazza, Numero Civico" 
                            value={formData.legalAddress}
                            onChange={(e) => handleInputChange('legalAddress', e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="legalCity">Città</Label>
                          <Input 
                            id="legalCity" 
                            placeholder="Comune" 
                            value={formData.legalCity}
                            onChange={(e) => handleInputChange('legalCity', e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="legalProvince">Provincia (Sigla)</Label>
                          <Input 
                            id="legalProvince" 
                            placeholder="es. RM" 
                            maxLength={2}
                            value={formData.legalProvince}
                            onChange={(e) => handleInputChange('legalProvince', e.target.value)}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Sezione 4: Dati Fiscali e Contatti */}
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground border-b pb-2">Dati Fiscali e Contatti</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="vat">P.IVA / C.F. <span className="text-destructive">*</span></Label>
                        <div className="relative">
                          <Fingerprint className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input 
                            id="vat" 
                            className="pl-9 font-mono"
                            placeholder="Codice fiscale o P.IVA" 
                            value={formData.vatNumber}
                            onChange={(e) => handleInputChange('vatNumber', e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="pec">Email PEC</Label>
                        <Input 
                          id="pec" 
                          type="email"
                          placeholder="es. ufficio@pec.it" 
                          value={formData.pec}
                          onChange={(e) => handleInputChange('pec', e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="sdi">Codice SDI</Label>
                        <div className="relative">
                          <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input 
                            id="sdi" 
                            className="pl-9 font-mono"
                            placeholder="es. M5UXCR1" 
                            maxLength={7}
                            value={formData.sdi}
                            onChange={(e) => handleInputChange('sdi', e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">Email Principale <span className="text-destructive">*</span></Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input 
                            id="email" 
                            className="pl-9"
                            type="email"
                            placeholder="info@azienda.it" 
                            value={formData.email}
                            onChange={(e) => handleInputChange('email', e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="phone">Recapito Telefonico</Label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input 
                            id="phone" 
                            className="pl-9"
                            placeholder="+39 0..." 
                            value={formData.phone}
                            onChange={(e) => handleInputChange('phone', e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <DialogFooter className="p-6 border-t bg-muted/20">
                <Button variant="ghost" onClick={() => setIsAddModalOpen(false)}>Annulla</Button>
                <Button className="px-8 font-bold" onClick={handleSaveClient}>Salva Cliente</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <Card className="shadow-sm border-none">
          <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <CardTitle>Clienti Registrati</CardTitle>
              <CardDescription>Elenco completo delle aziende e contatti nel sistema.</CardDescription>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                className="pl-10" 
                placeholder="Cerca per nome o P.IVA..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome Azienda</TableHead>
                  <TableHead>P. IVA / C.F.</TableHead>
                  <TableHead>Contatti</TableHead>
                  <TableHead>Indirizzo Operativo</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClients.map((client) => (
                  <TableRow key={client.id}>
                    <TableCell className="font-semibold">{client.name}</TableCell>
                    <TableCell className="font-mono text-xs">{client.vatNumber}</TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Mail className="h-3 w-3" /> {client.email}
                        </span>
                        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Phone className="h-3 w-3" /> {client.phone}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3 w-3 text-muted-foreground" />
                        {client.address}, {client.city} ({client.province})
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon">
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredClients.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center text-muted-foreground italic">
                      Nessun cliente trovato per la ricerca effettuata.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
