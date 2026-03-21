
"use client";

import { useEffect, useRef, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useUser, useAuth } from "@/firebase";
import { signOut } from "firebase/auth";
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { Separator } from "@/components/ui/separator";
import { Bell, Check, Trash2, Info, AlertTriangle, Loader2 } from "lucide-react";
import { 
  Popover, 
  PopoverContent, 
  PopoverTrigger 
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const INACTIVITY_TIMEOUT = 5 * 60 * 1000; // 5 minuti in millisecondi

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const { users, isLoading: isUsersLoading } = useUsers();
  const { notifications, unreadCount, markAsRead, markAllAsRead, clearAll } = useNotifications();
  const router = useRouter();
  const { toast } = useToast();
  
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Calcola il profilo corrente per verificare se è stato caricato
  const currentUserProfile = useMemo(() => {
    if (!user || !users) return null;
    return users.find(u => u.id === user.uid) || users.find(u => u.email.toLowerCase() === user.email?.toLowerCase());
  }, [user, users]);

  // Funzione per eseguire il logout
  const handleAutoLogout = useCallback(async () => {
    if (auth.currentUser) {
      await signOut(auth);
      toast({
        title: "Sessione Scaduta",
        description: "Sei stato disconnesso per inattività (5 minuti).",
        variant: "destructive"
      });
      router.push("/login");
    }
  }, [auth, router, toast]);

  // Reset del timer di inattività
  const resetInactivityTimer = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(handleAutoLogout, INACTIVITY_TIMEOUT);
  }, [handleAutoLogout]);

  // Listener per l'attività dell'utente
  useEffect(() => {
    if (!user) return;

    resetInactivityTimer();

    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    const handleUserActivity = () => resetInactivityTimer();

    events.forEach(event => {
      window.addEventListener(event, handleUserActivity);
    });

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      events.forEach(event => {
        window.removeEventListener(event, handleUserActivity);
      });
    };
  }, [user, resetInactivityTimer]);

  // Protezione rotte: se non loggato, vai al login
  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push("/login");
    }
  }, [user, isUserLoading, router]);

  // Schermata di caricamento durante il check dell'auth E del caricamento del profilo Firestore
  // Se l'utente è loggato (Auth), dobbiamo assicurarci che sia caricato anche il suo profilo (Role, Name, etc)
  const isProfileWaiting = user && isUsersLoading && !currentUserProfile;

  if (isUserLoading || isProfileWaiting || (!isUserLoading && user && !currentUserProfile && isUsersLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="h-2 w-2 bg-primary rounded-full animate-pulse" />
            </div>
          </div>
          <div className="text-center space-y-1">
            <p className="text-xs font-black uppercase tracking-widest text-primary animate-pulse">
              {isUserLoading ? "Verifica Identità..." : "Sincronizzazione Profilo..."}
            </p>
            <p className="text-[10px] font-bold text-muted-foreground uppercase">Accesso Sicuro Vinsystem 2.0</p>
          </div>
        </div>
      </div>
    );
  }

  // Se l'auth è finito e non c'è user, il redirect in useEffect gestirà la cosa
  if (!user) return null;

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="bg-background">
        <header className="flex h-16 shrink-0 items-center gap-2 px-4 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12 border-b bg-card shadow-sm">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <div className="flex flex-1 items-center justify-between">
            <div className="text-sm text-muted-foreground font-medium italic hidden md:block">
              Benvenuto nel portale di gestione Vinsystem 2.0 AI - Chemichal SpA
            </div>
            
            <div className="flex items-center gap-4 ml-auto">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative h-10 w-10 rounded-full hover:bg-slate-100">
                    <Bell className="h-5 w-5 text-slate-600" />
                    {unreadCount > 0 && (
                      <span className="absolute top-2 right-2 h-4 w-4 bg-red-600 text-white text-[10px] font-black flex items-center justify-center rounded-full ring-2 ring-white animate-in zoom-in">
                        {unreadCount}
                      </span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[380px] p-0 mr-4 mt-2 shadow-2xl border-none" align="end">
                  <div className="p-4 border-b bg-slate-50/50 flex items-center justify-between">
                    <div>
                      <h3 className="font-black text-sm uppercase tracking-tight">Centro Notifiche</h3>
                      <p className="text-[10px] text-muted-foreground font-bold">{unreadCount} messaggi non letti</p>
                    </div>
                    {notifications.length > 0 && (
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" className="h-7 text-[9px] uppercase font-black" onClick={markAllAsRead}>
                          <Check className="h-3 w-3 mr-1" /> Leggi tutto
                        </Button>
                        <Button variant="ghost" size="sm" className="h-7 text-[9px] uppercase font-black text-destructive hover:text-destructive" onClick={clearAll}>
                          <Trash2 className="h-3 w-3 mr-1" /> Pulisci
                        </Button>
                      </div>
                    )}
                  </div>
                  <ScrollArea className="h-[400px]">
                    {notifications.length > 0 ? (
                      <div className="divide-y">
                        {notifications.map((n) => (
                          <div 
                            key={n.id} 
                            className={cn(
                              "p-4 hover:bg-slate-50 transition-colors cursor-pointer group relative",
                              !n.read && "bg-blue-50/30"
                            )}
                            onClick={() => markAsRead(n.id)}
                          >
                            {!n.read && <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />}
                            <div className="flex gap-3">
                              <div className={cn(
                                "mt-1 p-2 rounded-lg shrink-0",
                                n.type === 'deadline' ? "bg-orange-100 text-orange-600" :
                                n.type === 'suspension' ? "bg-red-100 text-red-600" :
                                n.type === 'status_change' ? "bg-green-100 text-green-600" :
                                "bg-blue-100 text-blue-600"
                              )}>
                                {n.type === 'deadline' ? <AlertTriangle className="h-4 w-4" /> :
                                 n.type === 'suspension' ? <AlertTriangle className="h-4 w-4" /> :
                                 n.type === 'status_change' ? <Check className="h-4 w-4" /> :
                                 <Info className="h-4 w-4" />}
                              </div>
                              <div className="flex-1 space-y-1">
                                <p className="text-xs font-bold leading-tight">{n.title}</p>
                                <p className="text-[11px] text-muted-foreground leading-relaxed">{n.message}</p>
                                <div className="flex items-center justify-between pt-1">
                                  <span className="text-[9px] text-slate-400 font-bold uppercase">{n.createdAt}</span>
                                  {!n.read && <Badge className="text-[8px] h-4 bg-primary/10 text-primary hover:bg-primary/10 border-none">NUOVA</Badge>}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="h-[300px] flex flex-col items-center justify-center text-center p-8 text-muted-foreground">
                        <div className="p-4 bg-slate-50 rounded-full mb-4">
                          <Bell className="h-8 w-8 opacity-20" />
                        </div>
                        <p className="text-sm font-bold">Nessuna notifica</p>
                        <p className="text-xs italic">Sei in pari con tutte le attività!</p>
                      </div>
                    )}
                  </ScrollArea>
                  {notifications.length > 5 && (
                    <div className="p-2 border-t bg-slate-50/50 text-center">
                      <Button variant="link" className="text-[10px] uppercase font-black h-6">Vedi tutto lo storico</Button>
                    </div>
                  )}
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </header>
        <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
