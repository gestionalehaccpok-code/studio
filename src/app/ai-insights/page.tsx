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
  FlaskConical
} from "lucide-react";
import { useState, useMemo, useRef, useEffect } from "react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useServices } from "@/lib/contexts/ServicesContext";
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
  const { services, inspectionSettings } = useServices();
  const { reports } = useInspections();
  const { toast } = useToast();
  
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: "Buongiorno! Sono l'Assistente Analitico di Vinsystem. Posso aiutarti ad analizzare l'andamento delle vendite, controllare gli insoluti, monitorare lo scadenzario o analizzare i campionamenti tecnici (effettuati e da fare). Cosa desideri approfondire oggi?",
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
    const compactServices = services.map(s => ({ id: s.id, n: s.name, p: s.price, c: s.category }));
    const compactClients = clients.map(c => ({ id: c.id, n: c.name, prov: c.province, city: c.city }));
    
    // Includiamo dati finanziari e scadenze per l'analisi. 
    const compactJobs = jobs.filter(j => j.status !== 'draft').map(j => ({
      id: j.id,
      cid: j.clientId,
      s: j.status,
      v: j.value, // Imponibile
      d: j.startDate,
      pay_s: j.paymentStatus,
      init_p: j.initialPayment || 0,
      pays: (j.payments || []).map(p => ({ a: p.amount, d: p.date })),
      inst: (j.installments || []).map(inst => ({ a: inst.amount, d: inst.date, p: inst.paid })),
      items: (j.items || []).map(i => ({ 
        sid: i.serviceId, 
        n: i.name, 
        p: i.price, 
        q: i.qty, 
        deadline: i.plannedDeadline, 
        st: i.status 
      }))
    }));

    // Includiamo i verbali per i campionamenti effettuati come conferma storica
    const compactReports = reports.filter(r => r.status !== 'draft').map(r => ({
      id: r.id,
      cid: r.clientId,
      d: r.date,
      has_t: (r.inspectionData?.tamponi?.length || 0) > 0,
      has_w: (r.inspectionData?.prelieviAcqua?.length || 0) > 0,
      has_f: (r.inspectionData?.prelieviAlimenti?.length || 0) > 0,
    }));

    // Includiamo le definizioni dei campionamenti dalle impostazioni
    const compactSamplingSettings = {
      t: inspectionSettings.tamponi.map(a => a.name),
      w: inspectionSettings.acqua.map(a => a.name),
      f: inspectionSettings.alimenti.map(a => a.name)
    };

    return JSON.stringify({
      ts: new Date().toISOString(),
      srv: compactServices,
      cli: compactClients,
      jobs: compactJobs.slice(0, 200),
      rep: compactReports.slice(0, 100),
      samp_cfg: compactSamplingSettings
    });
  }, [jobs, clients, services, reports, inspectionSettings]);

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
    "Quali campionamenti tecnici abbiamo effettuato per Rossi Srl?",
    "Elenca i tamponi ambientali da fare in provincia di Milano.",
    "Quali analisi dell'acqua sono configurate nel sistema?",
    "Mostrami gli insoluti totali raggruppati per città.",
    "Qual è il residuo totale da incassare per i contratti di Bari?",
    "Quali scadenze tecniche sono in ritardo questo mese?"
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
              <p className="text-muted-foreground font-medium text-sm">Analisi intelligente di vendite, prezzi, scadenze e campionamenti.</p>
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
                    placeholder="Chiedi all'AI: es. 'Quali campionamenti sono stati fatti per Rossi Srl?'"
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
                <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-500">Analisi Rapida</CardTitle>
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
                  <FlaskConical className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-black uppercase text-sm tracking-tight">Configurazioni Tecniche</h4>
                  <p className="text-[10px] text-white/80 leading-relaxed font-medium">
                    L'assistente ora riconosce tutte le tipologie di analisi (Tamponi, Acqua, Alimenti) configurate nelle impostazioni di sistema.
                  </p>
                </div>
                <Separator className="bg-white/20" />
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase text-white/60">Tamponi</p>
                    <p className="text-lg font-black">{inspectionSettings.tamponi.length}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase text-white/60">Acqua</p>
                    <p className="text-lg font-black">{inspectionSettings.acqua.length}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase text-white/60">Alimenti</p>
                    <p className="text-lg font-black">{inspectionSettings.alimenti.length}</p>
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
