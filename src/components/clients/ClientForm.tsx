"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Building2, User, MapPin, Fingerprint, Hash, Mail, Phone, Users } from "lucide-react";
import { Client, User as SystemUser } from "@/lib/types";
import { useUsers } from "@/lib/contexts/UsersContext";
import { Badge } from "@/components/ui/badge";

interface ClientFormProps {
  formData: Partial<Client>;
  setFormData: (data: any) => void;
  isEdit?: boolean;
}

export default function ClientForm({ formData, setFormData, isEdit = false }: ClientFormProps) {
  const { users } = useUsers();
  
  const handleInputChange = (field: keyof Client, value: any) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));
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

      {/* Sezione 5: Assegnazione Team */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground border-b pb-2 flex items-center gap-2">
          <Users className="h-4 w-4" /> Assegnazione Team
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
    </div>
  );
}
