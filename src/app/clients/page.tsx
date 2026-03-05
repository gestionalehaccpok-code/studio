"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Plus, Mail, Phone, ExternalLink, Building2, User, MapPin, Fingerprint, Hash, Globe, Settings2, FileText, Briefcase, Eye } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState, useMemo, useEffect } from "react";
import { useClients } from "@/lib/contexts/ClientsContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Client } from "@/lib/types";
import { ScrollArea } from "@/components/ui/scroll-area";
import ClientForm from "@/components/clients/ClientForm";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MOCK_USERS, MOCK_CONTRACTS } from "@/lib/mock-data";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useJobs } from "@/lib/contexts/JobsContext";

export default function ClientsPage() {
  const { clients, addClient, updateClient } = useClients();
  const { jobs } = useJobs();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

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
    assignedUserIds: [],
  });

  const filteredClients = useMemo(() => {
    return clients.filter(c => 
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.vatNumber.includes(searchQuery)
    );
  }, [clients, searchQuery]);

  const handleSaveClient = () => {
    if (!formData.name || !formData.vatNumber || !formData.email) {
      toast({
        title: "Attenzione",
        description: "Compila i campi obbligatori (Ragione Sociale, P.IVA, Email).",
        variant: "destructive"
      });
      return;
    }

    const clientData: Client = {
      id: selectedClient?.id || `CLI-${Date.now()}`,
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
      contractIds: selectedClient?.contractIds || [],
      assignedUserIds: formData.assignedUserIds || [],
    };

    if (selectedClient) {
      updateClient(selectedClient.id, clientData);
      toast({ title: "Anagrafica Aggiornata", description: `Dati di ${clientData.name} salvati correttamente.` });
      setIsManageModalOpen(false);
    } else {
      addClient(clientData);
      toast({ title: "Cliente Registrato", description: `L'anagrafica di ${clientData.name} è stata salvata con successo.` });
      setIsAddModalOpen(false);
    }
    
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
      assignedUserIds: [],
    });
    setSelectedClient(null);
  };

  const openManageModal = (client: Client) => {
    setSelectedClient(client);
    setFormData({ ...client });
    setIsManageModalOpen(true);
  };

  const clientLavorazioni = useMemo(() => {
    if (!selectedClient) return [];
    return jobs.filter(j => j.clientId === selectedClient.id);
  }, [selectedClient, jobs]);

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
                <ClientForm formData={formData} setFormData={setFormData} />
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
                  <TableHead>Referenti Assegnati</TableHead>
                  <TableHead>Contatti</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClients.map((client) => (
                  <TableRow key={client.id}>
                    <TableCell className="font-semibold">{client.name}</TableCell>
                    <TableCell className="font-mono text-xs">{client.vatNumber}</TableCell>
                    <TableCell>
                      <div className="flex -space-x-2">
                        {(client.assignedUserIds || []).map(userId => {
                          const user = MOCK_USERS.find(u => u.id === userId);
                          if (!user) return null;
                          return (
                            <Avatar key={userId} className="h-7 w-7 border-2 border-white ring-1 ring-slate-100">
                              <AvatarImage src={`https://picsum.photos/seed/${user.name}/50/50`} />
                              <AvatarFallback className="text-[10px]">{user.name[0]}</AvatarFallback>
                            </Avatar>
                          );
                        })}
                        {(!client.assignedUserIds || client.assignedUserIds.length === 0) && (
                          <span className="text-[10px] text-muted-foreground italic">Non assegnato</span>
                        )}
                      </div>
                    </TableCell>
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
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => openManageModal(client)}>
                        <Settings2 className="h-4 w-4" />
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

        {/* Modal Gestione Cliente (Actions) */}
        <Dialog open={isManageModalOpen} onOpenChange={setIsManageModalOpen}>
          <DialogContent className="sm:max-w-[900px] h-[85vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 border-b">
              <DialogTitle className="flex items-center gap-2 text-2xl">
                <Building2 className="h-6 w-6 text-primary" /> 
                Gestione Cliente: {selectedClient?.name}
              </DialogTitle>
            </DialogHeader>
            
            <Tabs defaultValue="anagrafica" className="flex-1 flex flex-col min-h-0">
              <div className="px-6 border-b bg-muted/20">
                <TabsList className="bg-transparent border-none p-0 h-12 gap-6">
                  <TabsTrigger value="anagrafica" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2">
                    <User className="h-4 w-4" /> Dati Anagrafici
                  </TabsTrigger>
                  <TabsTrigger value="lavorazioni" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 gap-2">
                    <Briefcase className="h-4 w-4" /> Lavorazioni e Contratti
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="flex-1 overflow-hidden">
                <TabsContent value="anagrafica" className="h-full m-0 p-6 overflow-y-auto">
                  <ClientForm formData={formData} setFormData={setFormData} isEdit />
                  <div className="mt-8 flex justify-end gap-2">
                    <Button variant="ghost" onClick={() => setIsManageModalOpen(false)}>Annulla</Button>
                    <Button className="px-8 font-bold" onClick={handleSaveClient}>Salva Modifiche</Button>
                  </div>
                </TabsContent>

                <TabsContent value="lavorazioni" className="h-full m-0 p-6 overflow-y-auto">
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold">Storico Lavorazioni</h3>
                      <Badge variant="secondary">{clientLavorazioni.length} Lavorazioni</Badge>
                    </div>

                    <div className="border rounded-lg overflow-hidden">
                      <Table>
                        <TableHeader className="bg-muted/50">
                          <TableRow>
                            <TableHead>Protocollo</TableHead>
                            <TableHead>Oggetto</TableHead>
                            <TableHead>Tipo</TableHead>
                            <TableHead>Stato</TableHead>
                            <TableHead className="text-right">Valore</TableHead>
                            <TableHead className="text-right">Azioni</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {clientLavorazioni.map(job => (
                            <TableRow key={job.id}>
                              <TableCell className="font-mono text-xs font-bold">{job.id}</TableCell>
                              <TableCell className="font-medium text-sm">{job.title}</TableCell>
                              <TableCell>
                                <Badge variant="outline" className="text-[10px] uppercase">{job.type}</Badge>
                              </TableCell>
                              <TableCell>
                                <Badge variant={job.status === 'active' ? 'default' : 'secondary'} className="capitalize">
                                  {job.status === 'active' ? 'In Corso' : 'Archiviato'}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right font-bold text-sm">
                                {isMounted ? `€${job.value.toLocaleString()}` : "..."}
                              </TableCell>
                              <TableCell className="text-right">
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                  <Eye className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                          {clientLavorazioni.length === 0 && (
                            <TableRow>
                              <TableCell colSpan={6} className="h-24 text-center text-muted-foreground italic">
                                Nessun contratto o verifica ispettiva registrata per questo cliente.
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                </TabsContent>
              </div>
            </Tabs>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
