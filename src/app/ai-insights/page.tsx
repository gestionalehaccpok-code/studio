"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Sparkles, 
  Send, 
  Bot, 
  User, 
  Loader2, 
  BarChart3, 
  History, 
  CalendarClock, 
  Lightbulb,
  MessageSquare,
  RefreshCw,
  TrendingUp,
  AlertCircle,
  ChevronRight,
  Wallet,
  Clock,
  FlaskConical,
  Target,
  Library
} from "lucide-react";
import { useState, useMemo, useRef, useEffect } from "react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUtility } from "@/lib/contexts/UtilityContext";
import { useUser } from "@/firebase";
import { analyzeBusinessData } from "@/ai/flows/ai-data-assistant";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface Message {
  role: 'user' | 'assistant';
  content: string;
  insights?: string[];
  timestamp: string;
}

export default function AiInsightsPage() {
  const { jobs, isLoading: isJobsLoading } = useJobs();
  const { clients, isLoading: isClientsLoading } = useClients();
  const { users, isLoading: isUsersLoading } = useUsers();
  const { services, inspectionSettings } = useServices();
  const { files, isLoading: isUtilityLoading } = useUtility();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const isDataLoading = isJobsLoading || isClientsLoading || isUsersLoading || isUtilityLoading;

  // Inizializzazione messaggi post-idratazione
  useEffect(() => {
    setMessages([
      {
        role: 'assistant',
        content: "Buongiorno! Sono l'Assistente Analitico di Vinsystem. Ho accesso in tempo reale all'Anagrafica Clienti, allo Scadenzario e alla documentazione Utility. Posso aiutarti ad analizzare portafoglio, scadenze e produttività. Cosa desideri sapere?",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      const scrollContainer = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTo({ top: scrollContainer.scrollHeight, behavior: 'smooth' });
      }
    }
  }, [messages, isTyping]);

  // Identifica l'utente corrente per il filtraggio dei dati
  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  // Calcola i dati accessibili in base al ruolo
  const accessibleData = useMemo(() => {
    if (!currentUserProfile) return { clients: [], jobs: [], users: [], utility: [] };
    
    const role = currentUserProfile.role;
    const myId = currentUserProfile.id;
    const managedIds = currentUserProfile.managedConsultantIds || [];

    let filteredClients = clients;
    let filteredUsers = users;

    if (role === 'superadmin' || role === 'ufficio') {
      filteredClients = clients;
      filteredUsers = users;
    } else if (role === 'capo area') {
      const teamIds = [myId, ...managedIds];
      filteredClients = clients.filter(c => (c.assignedUserIds || []).some(uid => teamIds.includes(uid)));
      filteredUsers = users.filter(u => teamIds.includes(u.id));
    } else {
      filteredClients = clients.filter(c => (c.assignedUserIds || []).includes(myId));
      filteredUsers = users.filter(u => u.id === myId);
    }

    const clientIdsSet = new Set(filteredClients.map(c => c.id));
    const teamIdsSet = role === 'capo area' ? new Set([myId, ...managedIds]) : new Set([myId]);

    const filteredJobs = jobs.filter(j => {
      if (role === 'superadmin' || role === 'ufficio') return true;
      return teamIdsSet.has(j.createdBy || "") || clientIdsSet.has(j.clientId);
    });

    return {
      clients: filteredClients,
      jobs: filteredJobs,
      users: filteredUsers,
      utility: files
    };
  }, [clients, jobs, users, files, currentUserProfile]);

  // Crea uno snapshot leggero ma completo dei dati per il contesto AI
  const dataSnapshot = useMemo(() => {
    if (isDataLoading) return "{}";

    const compactClients = accessibleData.clients.map(c => ({ 
      id: c.id, 
      n: c.name, 
      prov: c.province, 
      city: c.city, 
      vat: c.vatNumber, 
      group: c.groupName 
    }));

    const compactUsers = accessibleData.users.map(u => ({ id: u.id, n: u.name, r: u.role }));
    
    // Ordiniamo per data decrescente e prendiamo solo i primi 300 per motivi di token/performance
    const compactJobs = [...accessibleData.jobs]
      .filter(j => j.status !== 'draft')
      .sort((a, b) => (b.startDate || "").localeCompare(a.startDate || ""))
      .slice(0, 300)
      .map(j => {
        const client = accessibleData.clients.find(c => c.id === j.clientId);
        return {
          id: j.id,
          cid: j.clientId,
          cn: client?.name || "N/D",
          s: j.status,
          v: j.value,
          d: j.startDate,
          cb: j.createdBy,
          pay_s: j.paymentStatus,
          items: (j.items || []).map(i => {
            const srvInfo = services.find(s => s.id === i.serviceId);
            return { 
              sid: i.serviceId, 
              n: i.name, 
              cat: srvInfo?.category || "Altro",
              p: i.price, 
              deadline: i.plannedDeadline, 
              st: i.status
            };
          })
        };
      });

    const compactUtility = accessibleData.utility.map(f => ({
      id: f.id,
      n: f.name,
      by: f.uploadedBy,
      at: f.uploadedAt
    }));

    return JSON.stringify({
      ts: new Date().toISOString(),
      role: currentUserProfile?.role,
      cli: compactClients,
      usr: compactUsers,
      jobs: compactJobs,
      util: compactUtility
    });
  }, [accessibleData, services, currentUserProfile, isDataLoading]);

  const handleSendMessage = async () => {
    if (!input.trim() || isTyping) return;

    if (isDataLoading) {
      toast({ title: "Sincronizzazione", description: "Attendi il completamento del caricamento dati." });
      return;
    }

    const userMessage: Message = {
      role: 'user',
      content: input.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsTyping(true);

    try {
      const result = await analyzeBusinessData({
        query: userMessage.content,
        context: dataSnapshot
      });

      const assistantMessage: Message = {
        role: 'assistant',
        content: result.answer,
        insights: result.insights,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error("AI Insight Error:", error);
      const errorMessage: Message = {
        role: 'assistant',
        content: "Spiacente, si è verificato un errore durante l'elaborazione della tua richiesta. Per favore, prova a formulare la domanda in modo più semplice o riprova tra poco.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, errorMessage]);
      toast({
        title: "Errore Assistente",
        description: "Impossibile elaborare la richiesta in questo momento.",
        variant: "destructive"
      });
    } finally {
      setIsTyping(false);
    }
  };

  const suggestedQuestions = [
    "Quali documenti sono disponibili nell'area Utility?",
    "Quanti clienti abbiamo in provincia di Matera?",
    "Quali sono le lavorazioni ufficio in ritardo ad oggi?",
    "Analizza la produttività del mio portafoglio questo mese.",
    "Elenca i campionamenti effettuati nell'ultimo trimestre.",
    "Mostrami tutti i clienti appartenenti a gruppi aziendali.",
    "Quali template abbiamo per l'HACCP?"
  ];

  return (
    <DashboardLayout>
      <div className="h-[calc(100vh-8rem)] flex flex-col gap-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-primary text-white rounded-2xl shadow-lg shadow-primary/20">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tighter">AI Insights</h1>
              <p className="text-muted-foreground font-medium text-sm">Analisi intelligente su anagrafica, scadenze e flussi aziendali.</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {isDataLoading && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-50 text-amber-600 rounded-full border border-amber-100 animate-pulse">
                <Loader2 className="h-3 w-3 animate-spin" />
                <span className="text-[10px] font-black uppercase">Sincronizzazione Dati...</span>
              </div>
            )}
            <Badge variant="outline" className="bg-white border-primary/20 text-primary font-black uppercase text-[10px] px-3 h-8 flex items-center">
              Ambito: {currentUserProfile?.role === 'superadmin' ? 'Globale' : 'Personale/Area'}
            </Badge>
          </div>
        </div>

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-6 min-h-0">
          {/* Chat Container */}
          <Card className="lg:col-span-3 flex flex-col border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white">
            <ScrollArea className="flex-1 p-6" ref={scrollRef}>
              <div className="space-y-6 pb-4">
                {messages.map((m, idx) => (
                  <div key={idx} className={cn(
                    "flex gap-4 max-w-[90%]",
                    m.role === 'user' ? "ml-auto flex-row-reverse" : "mr-auto"
                  )}>
                    <div className={cn(
                      "h-10 w-10 rounded-2xl flex items-center justify-center shrink-0 shadow-md transition-transform hover:scale-110",
                      m.role === 'user' ? "bg-slate-100 text-slate-600" : "bg-primary text-white"
                    )}>
                      {m.role === 'user' ? <User className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
                    </div>
                    <div className="space-y-2 flex-1">
                      <div className={cn(
                        "p-5 rounded-[2rem] text-sm leading-relaxed shadow-sm",
                        m.role === 'user' 
                          ? "bg-slate-50 text-slate-800 rounded-tr-none border border-slate-100" 
                          : "bg-primary/5 text-slate-800 rounded-tl-none border border-primary/10"
                      )}>
                        <p className="whitespace-pre-wrap">{m.content}</p>
                        
                        {m.insights && m.insights.length > 0 && (
                          <div className="mt-4 pt-4 border-t border-primary/10 space-y-2">
                            <p className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-1.5">
                              <Lightbulb className="h-3 w-3" /> Analisi Dati & Suggerimenti
                            </p>
                            <div className="grid gap-2">
                              {m.insights.map((insight, i) => (
                                <div key={i} className="text-xs bg-white/50 p-3 rounded-xl border border-primary/5 font-medium italic">
                                  "{insight}"
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                      <p className={cn(
                        "text-[9px] font-black uppercase text-slate-400 tracking-tighter px-2",
                        m.role === 'user' && "text-right"
                      )}>
                        {m.timestamp}
                      </p>
                    </div>
                  </div>
                ))}
                {isTyping && (
                  <div className="flex gap-4 mr-auto">
                    <div className="h-10 w-10 rounded-2xl bg-primary text-white flex items-center justify-center shadow-md animate-bounce">
                      <Bot className="h-5 w-5" />
                    </div>
                    <div className="bg-primary/5 p-5 rounded-[2rem] rounded-tl-none border border-primary/10">
                      <div className="flex gap-1.5">
                        <div className="h-1.5 w-1.5 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <div className="h-1.5 w-1.5 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <div className="h-1.5 w-1.5 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            <CardFooter className="p-6 border-t bg-slate-50/50">
              <form 
                onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }}
                className="flex w-full gap-3"
              >
                <div className="relative flex-1">
                  <MessageSquare className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                  <Input 
                    placeholder={isDataLoading ? "Sincronizzazione dati in corso..." : "Esegui un'analisi: es. 'Analizza i ritardi in ufficio questo mese'"}
                    className="h-14 pl-12 rounded-[1.5rem] bg-white border-none shadow-inner text-base font-medium focus-visible:ring-primary"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={isTyping || isDataLoading}
                  />
                </div>
                <Button 
                  type="submit" 
                  className="h-14 w-14 rounded-[1.5rem] shadow-lg shadow-primary/20 bg-primary hover:bg-primary/90 shrink-0 transition-transform active:scale-95"
                  disabled={!input.trim() || isTyping || isDataLoading}
                >
                  {isTyping ? <Loader2 className="h-6 w-6 animate-spin" /> : <Send className="h-6 w-6" />}
                </Button>
              </form>
            </CardFooter>
          </Card>

          {/* Sidebar Tools */}
          <div className="hidden lg:flex flex-col gap-6">
            <Card className="border-none shadow-lg rounded-[2rem] bg-white overflow-hidden">
              <CardHeader className="bg-slate-50 border-b pb-4">
                <CardTitle className="text-[10px] font-black uppercase tracking-widest text-slate-500">Analisi Predefinite</CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-2">
                {suggestedQuestions.map((q, i) => (
                  <Button 
                    key={i} 
                    variant="ghost" 
                    className="w-full justify-start text-left text-[11px] font-bold h-auto py-3 px-4 rounded-xl hover:bg-primary/5 hover:text-primary transition-all group"
                    onClick={() => setInput(q)}
                    disabled={isDataLoading}
                  >
                    <ChevronRight className="h-3.5 w-3.5 mr-2 opacity-0 group-hover:opacity-100 transition-opacity" />
                    <span className="line-clamp-2">{q}</span>
                  </Button>
                ))}
              </CardContent>
            </Card>

            <Card className="border-none shadow-lg rounded-[2rem] bg-gradient-to-br from-primary to-[#61B9ED] text-white overflow-hidden">
              <CardContent className="p-6 space-y-4">
                <div className="bg-white/20 p-2.5 rounded-xl w-fit">
                  <Library className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-black uppercase text-sm tracking-tight">Data Snapshot</h4>
                  <p className="text-[10px] text-white/80 leading-relaxed font-medium">
                    L'IA analizza attualmente {accessibleData.jobs.length > 300 ? 'i 300 contratti più recenti' : `${accessibleData.jobs.length} contratti`} e {accessibleData.clients.length} clienti in tempo reale.
                  </p>
                </div>
                <Separator className="bg-white/20" />
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase text-white/60">Anagrafiche</p>
                    <p className="text-lg font-black">{accessibleData.clients.length}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase text-white/60">Utility</p>
                    <p className="text-lg font-black">{accessibleData.utility.length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
