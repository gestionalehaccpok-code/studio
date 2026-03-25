
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Bell, 
  Check, 
  Archive, 
  Trash2, 
  Calendar, 
  User, 
  Building2, 
  AlertTriangle, 
  Clock,
  ExternalLink,
  ChevronRight,
  Info,
  CheckCircle2,
  X,
  Search,
  Filter,
  Users,
  Briefcase,
  Send,
  MessageCircle,
  CornerDownRight
} from "lucide-react";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useUser } from "@/firebase";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { Notification } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

export default function NotificationsPage() {
  const { notifications, updateStatus, deleteNotification, markAsRead, addReply } = useNotifications();
  const { user: authUser } = useUser();
  const { users } = useUsers();
  const { toast } = useToast();
  
  const [activeTab, setActiveTab] = useState<'pending' | 'completed' | 'archived'>('pending');
  const [searchQuery, setSearchQuery] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isAdminOrOffice = currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'ufficio';

  const filteredNotifications = useMemo(() => {
    let base = notifications.filter(n => n.status === activeTab);
    
    // Filtro per pertinenza
    if (!isAdminOrOffice && currentUserProfile) {
      const myId = currentUserProfile.id;
      const myManagedIds = currentUserProfile.managedConsultantIds || [];
      const myTeamIds = [myId, ...myManagedIds];

      base = base.filter(n => {
        // Notifiche inviate dall'utente stesso (es. rettifiche)
        if (n.metadata?.authorId === myId) return true;
        
        // Notifiche indirizzate all'utente (consulente assegnato o capo area del team)
        if (n.metadata?.consultantId && myTeamIds.includes(n.metadata.consultantId)) return true;
        
        return false;
      });
    }

    return base.filter(n => {
        const matchesSearch = n.message.toLowerCase().includes(searchQuery.toLowerCase()) || 
                             n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                             (n.metadata?.clientName || "").toLowerCase().includes(searchQuery.toLowerCase());
        return matchesSearch;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [notifications, activeTab, searchQuery, isAdminOrOffice, currentUserProfile]);

  const getIcon = (type: string) => {
    switch (type) {
      case 'rectification': return <AlertTriangle className="h-5 w-5 text-amber-600" />;
      case 'suspension': return <X className="h-5 w-5 text-red-600" />;
      case 'status_change': return <CheckCircle2 className="h-5 w-5 text-green-600" />;
      default: return <Info className="h-5 w-5 text-blue-600" />;
    }
  };

  const handleSendReply = (notifId: string) => {
    if (!replyText.trim() || !currentUserProfile) return;
    
    addReply(notifId, replyText.trim(), currentUserProfile.id, currentUserProfile.name);
    setReplyText("");
    setReplyingTo(null);
    toast({ title: "Risposta Inviata", description: "La comunicazione è stata aggiornata." });
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Centro Notifiche</h1>
            <p className="text-muted-foreground font-medium">
              {isAdminOrOffice 
                ? "Gestione centrale delle richieste e comunicazioni operative." 
                : "Monitoraggio delle tue segnalazioni e aggiornamenti sulle lavorazioni."}
            </p>
          </div>
          <div className="flex bg-white p-1 rounded-xl shadow-sm border">
            <Button 
              variant={activeTab === 'pending' ? 'default' : 'ghost'} 
              size="sm" 
              className="rounded-lg font-black text-[10px] uppercase"
              onClick={() => setActiveTab('pending')}
            >
              Pendenti ({filteredNotifications.length})
            </Button>
            <Button 
              variant={activeTab === 'completed' ? 'default' : 'ghost'} 
              size="sm" 
              className="rounded-lg font-black text-[10px] uppercase"
              onClick={() => setActiveTab('completed')}
            >
              Gestite
            </Button>
            <Button 
              variant={activeTab === 'archived' ? 'default' : 'ghost'} 
              size="sm" 
              className="rounded-lg font-black text-[10px] uppercase"
              onClick={() => setActiveTab('archived')}
            >
              Archivio
            </Button>
          </div>
        </div>

        <Card className="shadow-sm border-none bg-white p-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Cerca per cliente, servizio o contenuto..." 
              className="pl-9 h-12 border-none bg-slate-50 shadow-inner rounded-xl text-sm font-bold"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </Card>

        <div className="grid grid-cols-1 gap-4">
          {filteredNotifications.map((n) => (
            <Card 
              key={n.id} 
              className={cn(
                "border-none shadow-sm overflow-hidden transition-all hover:ring-2 ring-primary/5",
                !n.read && n.status === 'pending' ? "bg-blue-50/20" : "bg-white"
              )}
            >
              <div className="p-6 flex flex-col md:flex-row items-start gap-6">
                <div className={cn(
                  "p-3 rounded-2xl shrink-0",
                  n.type === 'rectification' ? "bg-amber-100 text-amber-600" :
                  n.type === 'suspension' ? "bg-red-100 text-red-600" :
                  n.type === 'status_change' ? "bg-green-100 text-green-600" :
                  "bg-blue-100 text-blue-600"
                )}>
                  {getIcon(n.type)}
                </div>
                
                <div className="flex-1 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[8px] font-black uppercase bg-white border-slate-200">
                          {n.type === 'rectification' ? 'Richiesta Rettifica' : 
                           n.type === 'suspension' ? 'Sospensione Lavorazione' : 
                           n.type === 'status_change' ? 'Aggiornamento Stato' : 
                           'Notifica Sistema'}
                        </Badge>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{n.createdAt}</span>
                      </div>
                      <h3 className="text-lg font-black tracking-tight uppercase text-slate-800">{n.title}</h3>
                    </div>
                    
                    <div className="flex gap-2">
                      {n.type === 'suspension' && !n.metadata?.reply && !isAdminOrOffice && n.status === 'pending' && (
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="h-8 rounded-lg font-black text-[9px] uppercase border-primary text-primary hover:bg-primary/5"
                          onClick={() => setReplyingTo(replyingTo === n.id ? null : n.id)}
                        >
                          <MessageCircle className="h-3 w-3 mr-1" /> {replyingTo === n.id ? 'Annulla' : 'Rispondi all\'Ufficio'}
                        </Button>
                      )}

                      {isAdminOrOffice && (
                        <>
                          {n.status === 'pending' && (
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="h-8 rounded-lg font-black text-[9px] uppercase border-green-200 text-green-600 hover:bg-green-50"
                              onClick={() => { updateStatus(n.id, 'completed'); markAsRead(n.id); }}
                            >
                              <Check className="h-3 w-3 mr-1" /> Completa
                            </Button>
                          )}
                          {n.status !== 'archived' && (
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="h-8 rounded-lg font-black text-[9px] uppercase border-slate-200 text-slate-500 hover:bg-slate-50"
                              onClick={() => { updateStatus(n.id, 'archived'); markAsRead(n.id); }}
                            >
                              <Archive className="h-3 w-3 mr-1" /> Archivia
                            </Button>
                          )}
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            className="h-8 w-8 p-0 rounded-lg text-destructive hover:bg-red-50"
                            onClick={() => deleteNotification(n.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-sm text-slate-600 font-medium leading-relaxed whitespace-pre-wrap">
                    {n.message}
                  </div>

                  {n.metadata?.reply && (
                    <div className="mt-4 p-4 bg-primary/[0.03] border border-primary/10 rounded-2xl relative animate-in slide-in-from-top-2">
                      <div className="absolute -top-3 left-6 px-2 bg-white text-[9px] font-black uppercase text-primary border rounded-full flex items-center gap-1.5 shadow-sm">
                        <CornerDownRight className="h-2.5 w-2.5" /> Risposta del Consulente
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase text-slate-500">{n.metadata.reply.authorName}</span>
                          <span className="text-[9px] font-bold text-slate-400">{n.metadata.reply.createdAt}</span>
                        </div>
                        <p className="text-sm font-medium text-slate-700 italic">"{n.metadata.reply.message}"</p>
                      </div>
                    </div>
                  )}

                  {replyingTo === n.id && (
                    <div className="mt-4 space-y-3 animate-in slide-in-from-top-4 duration-300">
                      <Label className="text-[10px] font-black uppercase text-primary ml-1">Tua Risposta / Chiarimento</Label>
                      <Textarea 
                        placeholder="Inserisci qui i chiarimenti richiesti o conferma l'integrazione dei dati..."
                        className="min-h-[100px] rounded-2xl border-primary/20 bg-slate-50 shadow-inner"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                      />
                      <div className="flex justify-end">
                        <Button 
                          className="rounded-xl font-black text-xs uppercase h-10 gap-2 shadow-lg shadow-primary/20"
                          onClick={() => handleSendReply(n.id)}
                          disabled={!replyText.trim()}
                        >
                          Invia Risposta <Send className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  )}

                  {n.metadata && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                      {n.metadata.clientName && (
                        <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase">
                          <Building2 className="h-3 w-3 text-primary" />
                          <span>{n.metadata.clientName}</span>
                        </div>
                      )}
                      {n.metadata.serviceName && (
                        <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase">
                          <Briefcase className="h-3 w-3 text-primary" />
                          <span>{n.metadata.serviceName}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase">
                        <User className="h-3.5 w-3.5 text-primary" />
                        <span>{n.metadata.authorName ? `Segnalata da: ${n.metadata.authorName}` : 'Sistema'}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ))}

          {filteredNotifications.length === 0 && (
            <div className="flex flex-col items-center justify-center h-64 text-center bg-white rounded-[2.5rem] shadow-sm border border-dashed">
              <div className="p-6 bg-slate-50 rounded-full mb-4">
                <Bell className="h-12 w-12 opacity-10" />
              </div>
              <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Nessuna notifica presente</p>
              <p className="text-xs text-muted-foreground italic">Non ci sono aggiornamenti pendenti per il tuo profilo.</p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
