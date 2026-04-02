"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { 
  Building2, 
  User, 
  MapPin, 
  Fingerprint, 
  Hash, 
  Mail, 
  Phone, 
  Users, 
  Scan, 
  Loader2, 
  Link2, 
  ShieldCheck, 
  Calendar,
  Settings2
} from "lucide-react";
import { Client, User as SystemUser } from "@/lib/types";
import { useUsers } from "@/lib/contexts/UsersContext";
import { Badge } from "@/components/ui/badge";
import { useRef, useState, useMemo } from "react";
import { useToast } from "@/hooks/use-toast";
import { extractClientData } from "@/ai/flows/ai-client-data-extractor";
import { useUser } from "@/firebase";
import { Separator } from "@/components/ui/separator";

interface ClientFormProps {
  formData: Partial<Client>;
  setFormData: (data: any) => void;
  isEdit?: boolean;
  hideAssignment?: boolean;
}

export default function ClientForm({ formData, setFormData, isEdit = false, hideAssignment = false }: ClientFormProps) {
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isScanning, setIsScanning] = useState(false);
  
  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdmin = currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio';
  const isConsultant = currentUserProfile?.role === 'consulente';

  const handleInputChange = (field: keyof Client, value: any) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));
  };

  const handleAiScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsScanning(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      try {
        const extractedData = await extractClientData({ imageDataUri: base64 });
        
        // Merge extracted data with current form data
        setFormData((prev: any) => ({
          ...prev,
          name: extractedData.name || prev.name,
          vatNumber: extractedData.vatNumber || prev.vatNumber,
          legalRepresentative: extractedData.legalRepresentative || prev.legalRepresentative,
          address: extractedData.address || prev.address,
          city: extractedData.city || prev.city,
          province: (extractedData.province || prev.province || "").toUpperCase().substring(0, 2),
          email: extractedData.email || prev.email,
          phone: extractedData.phone || prev.phone,
          pec: extractedData.pec || prev.pec,
          sdi: extractedData.sdi || prev.sdi,
        }));

        toast({
          title: "Scansione Completata",
          description: "I dati rilevati sono stati inseriti nel modulo. Verifica la correttezza prima di salvare.",
        });
      } catch (err) {
        console.error(err);
        toast({
          title: "Errore Scansione",
          description: "L'AI non è riuscita ad analizzare il documento. Riprova con un file più leggibile.",
          variant: "destructive"
        });
      } finally {
        setIsScanning(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    reader.readAsDataURL(file);
  };

  const internalStaff = users.filter(u => u.role === 'capo area' || u.role === 'consulente');

  const toggleUserAssignment = (userId: string) => {
    const current = formData.assignedUserIds || [];
    if (current.includes(userId)) {
      handleInputChange('assignedUserIds', current.filter(id => id !== userId));
    } else {
      handleInputChange('assignedUserIds', [...current, userId]);
    }
  };

  return (
    <div className="grid gap-8">
      {/* AI Scan Header */}
      {!isEdit && (
        <div className="bg-primary/5 border border-primary/10 rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary text-white rounded-xl shadow-lg shadow-primary/20">
              {isScanning ? <Loader2 className="h-6 w-6 animate-spin" /> : <Scan className="h-6 w-6" />}
            </div>
            <div>
              <h4 className="font-black text-sm uppercase tracking-tight">Compilazione Rapida AI</h4>
              <p className="text-xs text-muted-foreground font-medium">Carica una foto o un PDF (biglietto da visita, fattura o documento) per compilare i dati automaticamente.</p>
            </div>
          </div>
          <Button 
            variant="outline" 
            className="w-full md:w-auto h-11 px-8 gap-2 font-bold border-primary text-primary hover:bg-primary/5 rounded-xl transition-all"
            onClick={() => fileInputRef.current?.click()}
            disabled={isScanning}
          >
            {isScanning ? "Analisi in corso..." : "Scansiona File / Foto"}
          </Button>
          <input 
            type="file" 
            className="hidden" 
            ref={fileInputRef} 
            accept="image/*,.pdf" 
            onChange={handleAiScan} 
          />
        </div>
      )}

      {/* Sezione 1: Dati Generali */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground border-b pb-2">Dati Generali</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="name">Ragione Sociale <span className="text-destructive">*</span></Label>
            <Input 
              id="name" 
              placeholder="es. Vinsystem Srl" 
              value={formData.name || ""}
              onChange={(e) => handleInputChange('name', e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="groupName">Gruppo Aziendale / Holding</Label>
            <div className="relative">
              <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                id="groupName" 
                className="pl-9"
                placeholder="es. Gruppo Chemichal, Holding Rossi..." 
                value={formData.groupName || ""}
                onChange={(e) => handleInputChange('groupName', e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="legalRep">Rappresentante Legale</Label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                id="legalRep" 
                className="pl-9"
                placeholder="Nome e Cognome" 
                value={formData.legalRepresentative || ""}
                onChange={(e) => handleInputChange('legalRepresentative', e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="osaResponsible">Responsabile OSA</Label>
            <div className="relative">
              <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                id="osaResponsible" 
                className="pl-9"
                placeholder="Nome e Cognome" 
                value={formData.osaResponsible || ""}
                onChange={(e) => handleInputChange('osaResponsible', e.target.value)}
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
              value={formData.address || ""}
              onChange={(e) => handleInputChange('address', e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="city">Città</Label>
            <Input 
              id="city" 
              placeholder="Comune" 
              value={formData.city || ""}
              onChange={(e) => handleInputChange('city', e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="province">Provincia (Sigla)</Label>
            <Input 
              id="province" 
              placeholder="es. MI" 
              maxLength={2}
              value={formData.province || ""}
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
                value={formData.legalAddress || ""}
                onChange={(e) => handleInputChange('legalAddress', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="legalCity">Città</Label>
              <Input 
                id="legalCity" 
                placeholder="Comune" 
                value={formData.legalCity || ""}
                onChange={(e) => handleInputChange('legalCity', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="legalProvince">Provincia (Sigla)</Label>
              <Input 
                id="legalProvince" 
                placeholder="es. RM" 
                maxLength={2}
                value={formData.legalProvince || ""}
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
                value={formData.vatNumber || ""}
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
              value={formData.pec || ""}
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
                value={formData.sdi || ""}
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
                value={formData.email || ""}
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
                value={formData.phone || ""}
                onChange={(e) => handleInputChange('phone', e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Sezione 5: Dati di Sistema (Solo Superadmin in Modifica) */}
      {isEdit && isAdmin && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-widest text-primary border-b pb-2 flex items-center gap-2">
            <Settings2 className="h-4 w-4" /> Dati di Sistema
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-primary/5 p-6 rounded-2xl border border-primary/10">
            <div className="space-y-2">
              <Label htmlFor="createdAt">Data di Inserimento</Label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary" />
                <Input 
                  id="createdAt" 
                  type="date"
                  className="pl-10 h-11 rounded-xl bg-white border-none shadow-sm font-black text-primary"
                  value={formData.createdAt ? formData.createdAt.split('T')[0] : ""}
                  onChange={(e) => {
                    const newDate = e.target.value;
                    if (newDate) {
                      const isoDate = new Date(newDate).toISOString();
                      handleInputChange('createdAt', isoDate);
                    }
                  }}
                />
              </div>
              <p className="text-[10px] text-muted-foreground italic px-1">Questa data determina la posizione del cliente nello scadenzario storico.</p>
            </div>
          </div>
        </div>
      )}

      {/* Sezione 6: Assegnazione Team - Nascosta per i Consulenti o se richiesto */}
      {!isConsultant && !hideAssignment && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground border-b pb-2 flex items-center gap-2">
            <span className="p-1 bg-primary/10 rounded-md"><Users className="h-4 w-4 text-primary" /></span> Assegnazione Team
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-muted/20 p-4 rounded-lg">
            {internalStaff.map(user => (
              <div key={user.id} className="flex items-center space-x-3 p-2 rounded hover:bg-white transition-colors">
                <Checkbox 
                  id={`user-${user.id}`} 
                  checked={(formData.assignedUserIds || []).includes(user.id)}
                  onCheckedChange={() => toggleUserAssignment(user.id)}
                />
                <div className="flex-1">
                  <Label htmlFor={`user-${user.id}`} className="cursor-pointer flex flex-col">
                    <span className="font-bold">{user.name}</span>
                    <span className="text-[10px] uppercase text-muted-foreground">{user.role}</span>
                  </Label>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
