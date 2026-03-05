"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Search, 
  Wand2, 
  Loader2, 
  FileText, 
  ChevronRight, 
  Check, 
  UserPlus, 
  Building2, 
  Calendar,
  Thermometer,
  Droplets,
  FlaskConical,
  Pizza,
  Trash2,
  Clock
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { MOCK_CONTRACTS, MOCK_CLIENTS, MOCK_SERVICES } from "@/lib/mock-data";
import { useState, useEffect, useMemo } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { suggestContractClauses } from "@/ai/flows/ai-contract-clause-suggester";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { addMonths, format } from "date-fns";

type Tampone = { id: string; time: string; description: string };
type PrelievoAcqua = { id: string; time: string; temperature: string; description: string };
type PrelievoAlimenti = { id: string; time: string; description: string };

export default function ContractsPage() {
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [aiContext, setAiContext] = useState("");
  const [suggestedClauses, setSuggestedClauses] = useState<string[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const { toast } = useToast();

  // New Job Modal State
  const [isNewJobOpen, setIsNewJobOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [clientSearch, setClientSearch] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [isAddingNewClient, setIsAddingNewClient] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [selectedJobTypes, setSelectedJobTypes] = useState<string[]>([]);
  
  // Step 3 (Contract Services) State
  const [serviceSearch, setServiceSearch] = useState("");
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [serviceConfigs, setServiceConfigs] = useState<Record<string, { qty: number, price: number }>>({});

  // Step 4 (Inspection Details) State
  const [tamponi, setTamponi] = useState<Tampone[]>([]);
  const [prelieviAcqua, setPrelieviAcqua] = useState<PrelievoAcqua[]>([]);
  const [prelieviAlimenti, setPrelieviAlimenti] = useState<PrelievoAlimenti[]>([]);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleAiSuggest = async () => {
    if (!aiContext) return;
    setIsSuggesting(true);
    try {
      const result = await suggestContractClauses({
        contractType: "Service Agreement",
        context: aiContext,
      });
      setSuggestedClauses(result.suggestedClauses);
      toast({ title: "Suggerimenti generati", description: "L'AI ha prodotto nuove clausole." });
    } catch (err) {
      toast({ title: "Errore", description: "Impossibile generare clausole.", variant: "destructive" });
    } finally {
      setIsSuggesting(false);
    }
  };

  const filteredClients = useMemo(() => {
    return MOCK_CLIENTS.filter(c => 
      c.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
      c.vatNumber.includes(clientSearch)
    );
  }, [clientSearch]);

  const filteredServices = useMemo(() => {
    return MOCK_SERVICES.filter(s => 
      s.name.toLowerCase().includes(serviceSearch.toLowerCase())
    );
  }, [serviceSearch]);

  const totalValue = useMemo(() => {
    return selectedServiceIds.reduce((acc, id) => {
      const config = serviceConfigs[id];
      if (!config) return acc;
      return acc + (config.price * config.qty);
    }, 0);
  }, [selectedServiceIds, serviceConfigs]);

  const resetJobModal = () => {
    setStep(1);
    setClientSearch("");
    setSelectedClientId(null);
    setIsAddingNewClient(false);
    setNewClientName("");
    setSelectedJobTypes([]);
    setSelectedServiceIds([]);
    setServiceConfigs({});
    setServiceSearch("");
    setTamponi([]);
    setPrelieviAcqua([]);
    setPrelieviAlimenti([]);
  };

  const handleCreateJob = () => {
    toast({ 
      title: "Lavorazione Creata", 
      description: `La pratica per ${isAddingNewClient ? newClientName : MOCK_CLIENTS.find(c => c.id === selectedClientId)?.name} è stata avviata correttamente.` 
    });
    setIsNewJobOpen(false);
    resetJobModal();
  };

  const toggleService = (id: string) => {
    const isSelected = selectedServiceIds.includes(id);
    if (isSelected) {
      setSelectedServiceIds(prev => prev.filter(sId => sId !== id));
      const newConfigs = { ...serviceConfigs };
      delete newConfigs[id];
      setServiceConfigs(newConfigs);
    } else {
      const service = MOCK_SERVICES.find(s => s.id === id);
      setSelectedServiceIds(prev => [...prev, id]);
      setServiceConfigs(prev => ({
        ...prev,
        [id]: { qty: 1, price: service?.price || 0 }
      }));
    }
  };

  const updateServiceConfig = (id: string, field: 'qty' | 'price', value: number) => {
    setServiceConfigs(prev => ({
      ...prev,
      [id]: { ...prev[id], [field]: value }
    }));
  };

  const toggleJobType = (type: string) => {
    setSelectedJobTypes(prev => {
      if (prev.includes(type)) {
        return prev.filter(t => t !== type);
      } else {
        let newTypes = [...prev, type];
        if (type === 'nuovo') {
          newTypes = newTypes.filter(t => t !== 'rinnovo');
        } else if (type === 'rinnovo') {
          newTypes = newTypes.filter(t => t !== 'nuovo');
        }
        return newTypes;
      }
    });
  };

  const getEstimatedExpiry = (duration: string) => {
    if (duration === "Una tantum") return "Senza scadenza";
    const monthsMatch = duration.match(/(\d+)/);
    if (!monthsMatch) return "Data non stimabile";
    const months = parseInt(monthsMatch[1]);
    return format(addMonths(new Date(), months), "dd/MM/yyyy");
  };

  const hasContractType = selectedJobTypes.includes('nuovo') || selectedJobTypes.includes('rinnovo');
  const hasVisita = selectedJobTypes.includes('visita');
  const maxSteps = 2 + (hasContractType ? 1 : 0) + (hasVisita ? 1 : 0);

  // Helper to get step content label
  const getStepLabel = (currentStep: number) => {
    if (currentStep === 1) return "Selezione Cliente";
    if (currentStep === 2) return "Tipologia Lavorazione";
    if (currentStep === 3) {
      if (hasContractType) return "Configurazione Servizi";
      if (hasVisita) return "Composizione Verbale";
    }
    if (currentStep === 4) return "Composizione Verbale";
    return "";
  };

  // Inspection Handlers
  const addTampone = () => setTamponi([...tamponi, { id: Date.now().toString(), time: "", description: "" }]);
  const removeTampone = (id: string) => setTamponi(tamponi.filter(t => t.id !== id));
  const updateTampone = (id: string, field: keyof Tampone, value: string) => 
    setTamponi(tamponi.map(t => t.id === id ? { ...t, [field]: value } : t));

  const addPrelievoAcqua = () => setPrelieviAcqua([...prelieviAcqua, { id: Date.now().toString(), time: "", temperature: "", description: "" }]);
  const removePrelievoAcqua = (id: string) => setPrelieviAcqua(prelieviAcqua.filter(p => p.id !== id));
  const updatePrelievoAcqua = (id: string, field: keyof PrelievoAcqua, value: string) => 
    setPrelieviAcqua(prelieviAcqua.map(p => p.id === id ? { ...p, [field]: value } : p));

  const addPrelievoAlimenti = () => setPrelieviAlimenti([...prelieviAlimenti, { id: Date.now().toString(), time: "", description: "" }]);
  const removePrelievoAlimenti = (id: string) => setPrelieviAlimenti(prelieviAlimenti.filter(p => p.id !== id));
  const updatePrelievoAlimenti = (id: string, field: keyof PrelievoAlimenti, value: string) => 
    setPrelieviAlimenti(prelieviAlimenti.map(p => p.id === id ? { ...p, [field]: value } : p));

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Contratti</h1>
            <p className="text-muted-foreground">Gestisci il ciclo di vita dei contratti e le clausole standard.</p>
          </div>
          <div className="flex items-center gap-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2 bg-accent/10 border-accent/20 text-primary hover:bg-accent/20">
                  <Wand2 className="h-4 w-4" /> Assistente Clausole AI
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Wand2 className="h-5 w-5 text-accent" /> Assistente AI per Clausole
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Descrivi il contesto del contratto</label>
                    <Textarea 
                      placeholder="Esempio: Accordo per fornitura servizi IT con clausole di penale per ritardo e riservatezza dati sensibili..."
                      value={aiContext}
                      onChange={(e) => setAiContext(e.target.value)}
                      className="min-h-[120px]"
                    />
                  </div>
                  {suggestedClauses.length > 0 && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Clausole Suggerite</label>
                      <div className="max-h-[250px] overflow-y-auto space-y-2 p-3 bg-muted rounded-md text-sm">
                        {suggestedClauses.map((c, i) => (
                          <div key={i} className="p-2 bg-card rounded border shadow-sm">{c}</div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <DialogFooter>
                  <Button 
                    onClick={handleAiSuggest} 
                    disabled={isSuggesting || !aiContext}
                    className="w-full"
                  >
                    {isSuggesting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generando...</> : "Genera Suggerimenti"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog open={isNewJobOpen} onOpenChange={(open) => {
              setIsNewJobOpen(open);
              if (!open) resetJobModal();
            }}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="h-4 w-4" /> Nuova Lavorazione
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[650px] max-h-[90vh] flex flex-col">
                <DialogHeader>
                  <DialogTitle>Nuova Lavorazione - {getStepLabel(step)} ({step}/{maxSteps})</DialogTitle>
                </DialogHeader>
                
                <div className="flex-1 overflow-y-auto px-1">
                  {step === 1 && (
                    <div className="space-y-4 py-4">
                      <div className="flex items-center justify-between">
                        <Label className="text-base">Seleziona Cliente</Label>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-primary gap-1"
                          onClick={() => setIsAddingNewClient(!isAddingNewClient)}
                        >
                          {isAddingNewClient ? <><Search className="h-3 w-3" /> Cerca Esistente</> : <><UserPlus className="h-3 w-3" /> Nuovo Cliente</>}
                        </Button>
                      </div>

                      {!isAddingNewClient ? (
                        <div className="space-y-3">
                          <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input 
                              placeholder="Cerca per nome o P.IVA..." 
                              className="pl-9"
                              value={clientSearch}
                              onChange={(e) => setClientSearch(e.target.value)}
                            />
                          </div>
                          <ScrollArea className="h-[200px] border rounded-md p-2">
                            <div className="space-y-1">
                              {filteredClients.map(client => (
                                <button
                                  key={client.id}
                                  className={`w-full flex items-center justify-between p-2 text-sm rounded-sm hover:bg-accent transition-colors ${selectedClientId === client.id ? 'bg-accent text-accent-foreground' : ''}`}
                                  onClick={() => setSelectedClientId(client.id)}
                                >
                                  <div className="flex flex-col items-start">
                                    <span className="font-medium">{client.name}</span>
                                    <span className="text-xs text-muted-foreground">{client.vatNumber}</span>
                                  </div>
                                  {selectedClientId === client.id && <Check className="h-4 w-4 text-primary" />}
                                </button>
                              ))}
                            </div>
                          </ScrollArea>
                        </div>
                      ) : (
                        <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
                          <div className="space-y-2">
                            <Label>Nome Azienda / Cliente</Label>
                            <Input 
                              placeholder="Inserisci ragione sociale" 
                              value={newClientName}
                              onChange={(e) => setNewClientName(e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Partita IVA</Label>
                            <Input placeholder="Es: IT00000000000" />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {step === 2 && (
                    <div className="space-y-6 py-4">
                      <div className="space-y-4">
                        <Label className="text-base">Tipologie di Lavorazione (anche multiple)</Label>
                        <div className="grid gap-3 p-4 border rounded-lg bg-muted/20">
                          <div className="flex items-center space-x-3">
                            <Checkbox 
                              id="type-nuovo" 
                              checked={selectedJobTypes.includes('nuovo')}
                              onCheckedChange={() => toggleJobType('nuovo')}
                            />
                            <Label htmlFor="type-nuovo" className="cursor-pointer font-medium">Nuovo Contratto</Label>
                          </div>
                          <div className="flex items-center space-x-3">
                            <Checkbox 
                              id="type-rinnovo" 
                              checked={selectedJobTypes.includes('rinnovo')}
                              onCheckedChange={() => toggleJobType('rinnovo')}
                            />
                            <Label htmlFor="type-rinnovo" className="cursor-pointer font-medium">Rinnovo Contratto</Label>
                          </div>
                          <div className="flex items-center space-x-3 border-t pt-3">
                            <Checkbox 
                              id="type-visita" 
                              checked={selectedJobTypes.includes('visita')}
                              onCheckedChange={() => toggleJobType('visita')}
                            />
                            <Label htmlFor="type-visita" className="cursor-pointer font-medium">Visita Ispettiva</Label>
                          </div>
                        </div>
                      </div>

                      <div className="p-4 bg-primary/5 rounded-lg border border-dashed text-xs text-muted-foreground space-y-1">
                        <p className="font-semibold text-primary/80">Nota:</p>
                        <p>• "Nuovo Contratto" e "Rinnovo Contratto" sono alternativi tra loro.</p>
                        <p>• La "Visita Ispettiva" può essere aggiunta a qualsiasi altra selezione.</p>
                      </div>
                    </div>
                  )}

                  {((step === 3 && hasContractType) || (step === 3 && !hasContractType && hasVisita) || (step === 4 && hasVisita)) && (
                    <>
                      {/* Step Content: Contract Services */}
                      {step === 3 && hasContractType && (
                        <div className="space-y-4 py-4">
                          <div className="flex flex-col gap-4">
                            <Label className="text-base">Configura Servizi a Catalogo</Label>
                            <div className="relative">
                              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                              <Input 
                                placeholder="Cerca servizio..." 
                                className="pl-9"
                                value={serviceSearch}
                                onChange={(e) => setServiceSearch(e.target.value)}
                              />
                            </div>
                          </div>
                          
                          <ScrollArea className="h-[350px] border rounded-md p-4">
                            <div className="space-y-6">
                              {filteredServices.map(service => {
                                const isSelected = selectedServiceIds.includes(service.id);
                                const config = serviceConfigs[service.id];
                                
                                return (
                                  <div key={service.id} className={`flex flex-col gap-3 p-3 rounded-lg border transition-colors ${isSelected ? 'bg-primary/5 border-primary/30' : 'hover:bg-accent/50'}`}>
                                    <div className="flex items-start space-x-3">
                                      <Checkbox 
                                        id={service.id} 
                                        checked={isSelected}
                                        onCheckedChange={() => toggleService(service.id)}
                                      />
                                      <div className="flex-1 grid gap-1">
                                        <label
                                          htmlFor={service.id}
                                          className="text-sm font-bold leading-none cursor-pointer"
                                        >
                                          {service.name}
                                        </label>
                                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                          <Calendar className="h-3 w-3" />
                                          Scadenza stimata: <span className="font-medium text-foreground">{getEstimatedExpiry(service.duration)}</span>
                                        </div>
                                      </div>
                                    </div>

                                    {isSelected && (
                                      <div className="grid grid-cols-2 gap-4 pl-7 animate-in fade-in slide-in-from-top-1">
                                        <div className="space-y-1.5">
                                          <Label className="text-[10px] uppercase text-muted-foreground">Quantità</Label>
                                          <Input 
                                            type="number" 
                                            min="1"
                                            value={config?.qty}
                                            onChange={(e) => updateServiceConfig(service.id, 'qty', parseInt(e.target.value) || 1)}
                                            className="h-8 text-xs"
                                          />
                                        </div>
                                        <div className="space-y-1.5">
                                          <Label className="text-[10px] uppercase text-muted-foreground">Prezzo (€)</Label>
                                          <Input 
                                            type="number" 
                                            value={config?.price}
                                            onChange={(e) => updateServiceConfig(service.id, 'price', parseFloat(e.target.value) || 0)}
                                            className="h-8 text-xs"
                                          />
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </ScrollArea>
                          
                          <div className="flex justify-between items-center p-4 bg-primary/10 rounded-lg border-2 border-primary/20 shadow-inner">
                            <div className="flex flex-col">
                              <span className="text-xs font-semibold text-primary uppercase tracking-tight">Valore Totale</span>
                              <span className="text-2xl font-black text-primary">
                                €{isMounted ? totalValue.toLocaleString() : "..."}
                              </span>
                            </div>
                            <Badge className="bg-primary text-primary-foreground font-bold">
                              {selectedServiceIds.length} Servizi
                            </Badge>
                          </div>
                        </div>
                      )}

                      {/* Step Content: Inspection Details */}
                      {((step === 3 && !hasContractType && hasVisita) || (step === 4 && hasVisita)) && (
                        <div className="space-y-6 py-4 animate-in fade-in slide-in-from-right-4">
                          <div className="space-y-4">
                            <div className="flex items-center justify-between border-b pb-2">
                              <div className="flex items-center gap-2">
                                <FlaskConical className="h-5 w-5 text-purple-500" />
                                <Label className="text-lg font-bold">Tamponi</Label>
                              </div>
                              <Button variant="outline" size="sm" onClick={addTampone} className="gap-2">
                                <Plus className="h-3.5 w-3.5" /> Aggiungi
                              </Button>
                            </div>
                            <div className="space-y-3">
                              {tamponi.map((t) => (
                                <div key={t.id} className="grid grid-cols-12 gap-3 p-3 border rounded-lg bg-muted/10 relative">
                                  <div className="col-span-3">
                                    <Label className="text-[10px] uppercase mb-1 block">Orario</Label>
                                    <Input type="time" value={t.time} onChange={(e) => updateTampone(t.id, 'time', e.target.value)} className="h-8 text-xs" />
                                  </div>
                                  <div className="col-span-8">
                                    <Label className="text-[10px] uppercase mb-1 block">Descrizione Prelievo</Label>
                                    <Input placeholder="Es: Banco carne, Tagliere..." value={t.description} onChange={(e) => updateTampone(t.id, 'description', e.target.value)} className="h-8 text-xs" />
                                  </div>
                                  <div className="col-span-1 flex items-end">
                                    <Button variant="ghost" size="icon" onClick={() => removeTampone(t.id)} className="h-8 w-8 text-destructive">
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>
                              ))}
                              {tamponi.length === 0 && <p className="text-xs text-center text-muted-foreground py-2 italic">Nessun tampone inserito</p>}
                            </div>
                          </div>

                          <div className="space-y-4">
                            <div className="flex items-center justify-between border-b pb-2">
                              <div className="flex items-center gap-2">
                                <Droplets className="h-5 w-5 text-blue-500" />
                                <Label className="text-lg font-bold">Prelievo Acqua</Label>
                              </div>
                              <Button variant="outline" size="sm" onClick={addPrelievoAcqua} className="gap-2">
                                <Plus className="h-3.5 w-3.5" /> Aggiungi
                              </Button>
                            </div>
                            <div className="space-y-3">
                              {prelieviAcqua.map((p) => (
                                <div key={p.id} className="grid grid-cols-12 gap-3 p-3 border rounded-lg bg-muted/10 relative">
                                  <div className="col-span-3">
                                    <Label className="text-[10px] uppercase mb-1 block">Orario</Label>
                                    <Input type="time" value={p.time} onChange={(e) => updatePrelievoAcqua(p.id, 'time', e.target.value)} className="h-8 text-xs" />
                                  </div>
                                  <div className="col-span-3">
                                    <Label className="text-[10px] uppercase mb-1 block">Temp. (°C)</Label>
                                    <Input type="number" step="0.1" value={p.temperature} onChange={(e) => updatePrelievoAcqua(p.id, 'temperature', e.target.value)} className="h-8 text-xs" />
                                  </div>
                                  <div className="col-span-5">
                                    <Label className="text-[10px] uppercase mb-1 block">Descrizione</Label>
                                    <Input placeholder="Es: Rubinetto cucina..." value={p.description} onChange={(e) => updatePrelievoAcqua(p.id, 'description', e.target.value)} className="h-8 text-xs" />
                                  </div>
                                  <div className="col-span-1 flex items-end">
                                    <Button variant="ghost" size="icon" onClick={() => removePrelievoAcqua(p.id)} className="h-8 w-8 text-destructive">
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>
                              ))}
                              {prelieviAcqua.length === 0 && <p className="text-xs text-center text-muted-foreground py-2 italic">Nessun prelievo acqua inserito</p>}
                            </div>
                          </div>

                          <div className="space-y-4">
                            <div className="flex items-center justify-between border-b pb-2">
                              <div className="flex items-center gap-2">
                                <Pizza className="h-5 w-5 text-orange-500" />
                                <Label className="text-lg font-bold">Prelievo Alimenti</Label>
                              </div>
                              <Button variant="outline" size="sm" onClick={addPrelievoAlimenti} className="gap-2">
                                <Plus className="h-3.5 w-3.5" /> Aggiungi
                              </Button>
                            </div>
                            <div className="space-y-3">
                              {prelieviAlimenti.map((p) => (
                                <div key={p.id} className="grid grid-cols-12 gap-3 p-3 border rounded-lg bg-muted/10 relative">
                                  <div className="col-span-3">
                                    <Label className="text-[10px] uppercase mb-1 block">Orario</Label>
                                    <Input type="time" value={p.time} onChange={(e) => updatePrelievoAlimenti(p.id, 'time', e.target.value)} className="h-8 text-xs" />
                                  </div>
                                  <div className="col-span-8">
                                    <Label className="text-[10px] uppercase mb-1 block">Descrizione Prelievo</Label>
                                    <Input placeholder="Es: Pasta fresca, Formaggio..." value={p.description} onChange={(e) => updatePrelievoAlimenti(p.id, 'description', e.target.value)} className="h-8 text-xs" />
                                  </div>
                                  <div className="col-span-1 flex items-end">
                                    <Button variant="ghost" size="icon" onClick={() => removePrelievoAlimenti(p.id)} className="h-8 w-8 text-destructive">
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>
                              ))}
                              {prelieviAlimenti.length === 0 && <p className="text-xs text-center text-muted-foreground py-2 italic">Nessun prelievo alimenti inserito</p>}
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>

                <DialogFooter className="flex flex-row justify-between sm:justify-between w-full pt-4 border-t mt-4">
                  {step > 1 && (
                    <Button variant="outline" onClick={() => setStep(step - 1)}>
                      Indietro
                    </Button>
                  )}
                  <div className="flex gap-2 ml-auto">
                    {step < maxSteps ? (
                      <Button 
                        disabled={(step === 1 && !selectedClientId && !newClientName) || (step === 2 && selectedJobTypes.length === 0)}
                        onClick={() => setStep(step + 1)}
                      >
                        Avanti <ChevronRight className="ml-2 h-4 w-4" />
                      </Button>
                    ) : (
                      <Button 
                        disabled={(hasContractType && selectedServiceIds.length === 0) || (hasVisita && tamponi.length === 0 && prelieviAcqua.length === 0 && prelieviAlimenti.length === 0)}
                        onClick={handleCreateJob}
                        className="font-bold"
                      >
                        Concludi e Salva
                      </Button>
                    )}
                  </div>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <Card className="shadow-sm border-none">
          <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <CardTitle>Elenco Contratti</CardTitle>
              <CardDescription>Visualizza e filtra tutti i contratti in archivio.</CardDescription>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-10" placeholder="Cerca contratto..." />
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Titolo</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Stato</TableHead>
                  <TableHead>Scadenza</TableHead>
                  <TableHead className="text-right">Valore</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {MOCK_CONTRACTS.map((contract) => {
                  const client = MOCK_CLIENTS.find(c => c.id === contract.clientId);
                  return (
                    <TableRow key={contract.id}>
                      <TableCell className="font-medium">{contract.title}</TableCell>
                      <TableCell>{client?.name}</TableCell>
                      <TableCell>{contract.type}</TableCell>
                      <TableCell>
                        <Badge variant={contract.status === 'active' ? 'default' : 'secondary'}>
                          {contract.status === 'active' ? 'Attivo' : 'Bozza'}
                        </Badge>
                      </TableCell>
                      <TableCell>{contract.endDate}</TableCell>
                      <TableCell className="text-right font-semibold">
                        {isMounted ? `€${contract.value.toLocaleString()}` : "..."}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
