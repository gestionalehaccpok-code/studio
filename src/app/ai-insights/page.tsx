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
  Target
} from "lucide-react";
import { useState, useMemo, useRef, useEffect } from "react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useInspections } from "@/lib/contexts/InspectionsContext";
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
  const { jobs } = useJobs();
  const { clients } = useClients();
  const { users } = useUsers();
  const { services, inspectionSettings } = useServices();
  const { toast } = useToast();
  
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: "Buongiorno! Sono l'Assistente Analitico di Vinsystem. Posso analizzare lo Scadenzario Centrale per monitorare l'attività tecnica, i flussi finanziari e ora anche le performance di Consulenti, Capi Area e Ufficio. Come posso aiutarti oggi?",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo(0, scrollRef.current.scrollHeight);
    }
  }, [messages, isTyping]);

  // Crea uno snapshot leggero ma completo dei dati per il contesto AI
  const dataSnapshot = useMemo(() => {
    const compactClients = clients.map(c => ({ id: c.id, n: c.name, prov: c.province, city: c.city }));
    const compactUsers = users.map(u => ({ id: u.id, n: u.name, r: u.role }));
    
    // Includiamo TUTTI i jobs (attivi, pianificati, archiviati) eccetto le bozze
    const compactJobs = jobs.filter(j => j.status !== 'draft').map(j => {
      const client = clients.find(c => c.id === j.clientId);
      return {
        id: j.id,
        cid: j.clientId,
        cn: client?.name || "N/D", // Nome cliente diretto per facilitare l'AI
        s: j.status, // active, scheduled, archived
        v: j.value, // Valore Pratica
        d: j.startDate,
        cb: j.createdBy, // Consulente creatore
        ass: j.globalAssignedToIds, // Personale ufficio assegnato
        pay_s: j.paymentStatus,
        items: (j.items || []).map(i => {
          const srvInfo = services.find(s => s.id === i.serviceId);
          return { 
            sid: i.serviceId, 
            n: i.name, 
            cat: srvInfo?.category || "Altro",
            p: i.price, 
            deadline: i.plannedDeadline, 
            st: i.status,
            t: (i.trainees || []).map(trn => trn.name) // Elenco nomi corsisti
          };
        })
      };
    });

    const compactSamplingSettings = {
      t: inspectionSettings.tamponi.map(a => a.name),
      w: inspectionSettings.acqua.map(a => a.name),
      f: inspectionSettings.alimenti.map(a => a.name)
    };

    return JSON.stringify({
      ts: new Date().toISOString(),
      cli: compactClients,
      usr: compactUsers,
      jobs: compactJobs.slice(0, 1000),
      samp_cfg: compactSamplingSettings
    });
  }, [jobs, clients, services, inspectionSettings, users]);

  const handleSendMessage = async () => {
    if (!input.trim() || isTyping) return;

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
    "Qual è il consulente che ha prodotto più fatturato questo mese?",
    "Quante lavorazioni ha completato l'ufficio nell'ultima settimana?",
    "Mostrami il carico di lavoro attuale del consulente Mario Rossi.",
    "Quali pratiche sono assegnate a me (ufficio) e sono ancora pendenti?",
    "Chi ha effettuato più campionamenti tecnici nel trimestre?",
    "Quali corsi ha fatto il corsista Mario Bianchi?"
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
              <p className="text-muted-foreground font-medium text-sm">Analisi operativa, finanziaria e performance del team basata sullo Scadenzario.</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Badge variant="outline" className="bg-white border-primary/20 text-primary font-black uppercase text-[10px] px-3">
              Modello: Gemini 2.5 Flash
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
                    "flex gap-4 max-w-[85%]",
                    m.role === 'user' ? "ml-auto flex-row-reverse" : "mr-auto"
                  )}>
                    <div className={cn(
                      "h-10 w-10 rounded-2xl flex items-center justify-center shrink-0 shadow-md",
                      m.role === 'user' ? "bg-slate-100 text-slate-600" : "bg-primary text-white"
                    )}>
                      {m.role === 'user' ? <User className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
                    </div>
                    <div className="space-y-2">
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
                              <Lightbulb className="h-3 w-3" /> AI Insights & Suggerimenti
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
                    <div className="h-10 w-10 rounded-2xl bg-primary text-white flex items-center justify-center shadow-md">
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
                    placeholder="Chiedi all'AI: es. 'Qual è il consulente con più fatturato?'"
                    className="h-14 pl-12 rounded-[1.5rem] bg-white border-none shadow-inner text-base font-medium focus-visible:ring-primary"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={isTyping}
                  />
                </div>
                <Button 
                  type="submit" 
                  className="h-14 w-14 rounded-[1.5rem] shadow-lg shadow-primary/20 bg-primary hover:bg-primary/90 shrink-0"
                  disabled={!input.trim() || isTyping}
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
                <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-500">Analisi Rapida Performance</CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-2">
                {suggestedQuestions.map((q, i) => (
                  <Button 
                    key={i} 
                    variant="ghost" 
                    className="w-full justify-start text-left text-[11px] font-bold h-auto py-3 px-4 rounded-xl hover:bg-primary/5 hover:text-primary transition-all group"
                    onClick={() => setInput(q)}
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
                  <Target className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-black uppercase text-sm tracking-tight">Focus: Produttività</h4>
                  <p className="text-[10px] text-white/80 leading-relaxed font-medium">
                    Analisi del lavorato per Consulenti, Capi Area e Ufficio basata sui contratti creati e sui compiti checklist completati.
                  </p>
                </div>
                <Separator className="bg-white/20" />
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase text-white/60">Utenti Team</p>
                    <p className="text-lg font-black">{users.length}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase text-white/60">Righe Totali</p>
                    <p className="text-lg font-black">{jobs.length}</p>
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
