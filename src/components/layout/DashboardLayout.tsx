
"use client";

import { useEffect, useRef, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useUser, useAuth } from "@/firebase";
import { signOut } from "firebase/auth";
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { Separator } from "@/components/ui/separator";
import { Bell, Check, Trash2, Info, AlertTriangle, Loader2, ShieldCheck, FlaskConical } from "lucide-react";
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

const INACTIVITY_TIMEOUT = 30 * 60 * 1000; // 30 minuti

export default function DashboardLayout({ children, fullWidth = false }: { children: React.ReactNode, fullWidth?: boolean }) {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const { users, isLoading: isUsersLoading } = useUsers();
  const { notifications, unreadCount, markAsRead, markAllAsRead, clearAll } = useNotifications();
  const router = useRouter();
  const { toast } = useToast();
  
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const currentUserProfile = useMemo(() => {
    if (!user || !users) return null;
    return users.find(u => u.id === user.uid) || users.find(u => u.email.toLowerCase() === user.email?.toLowerCase());
  }, [user, users]);

  const handleAutoLogout = useCallback(async () => {
    if (auth.currentUser) {
      await signOut(auth);
      toast({
        title: "Sessione Scaduta",
        description: "Sei stato disconnesso per inattività (30 minuti).",
        variant: "destructive"
      });
      router.push("/login");
    }
  }, [auth, router, toast]);

  const resetInactivityTimer = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(handleAutoLogout, INACTIVITY_TIMEOUT);
  }, [handleAutoLogout]);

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

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push("/login");
    }
  }, [user, isUserLoading, router]);

  const shouldShowLoading = useMemo(() => {
    if (isUserLoading) return true;
    if (user && isUsersLoading && !currentUserProfile) return true;
    return false;
  }, [isUserLoading, user, isUsersLoading, currentUserProfile]);

  if (shouldShowLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#ECF0F8]">
        <div className="flex flex-col items-center gap-8 p-12 bg-white rounded-[4rem] shadow-[0_32px_64px_-12px_rgba(0,0,0,0.14)] animate-in fade-in zoom-in-95 duration-700 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1.5 bg-slate-100">
            <div className="h-full bg-primary animate-[loading_2s_infinite_ease-in-out]" style={{ width: '30%' }} />
          </div>
          
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-primary/20 animate-ping duration-[3000ms]" />
            <div className="absolute inset-0 rounded-full bg-primary/10 animate-pulse duration-[2000ms] scale-150" />
            
            <div className="relative h-24 w-24 rounded-[2rem] bg-gradient-to-br from-primary to-[#61B9ED] flex items-center justify-center shadow-2xl shadow-primary/30 transform rotate-12 animate-in slide-in-from-bottom-4">
              <FlaskConical className="h-12 w-12 text-white animate-[wiggle_3s_infinite_ease-in-out]" />
            </div>
            
            <div className="absolute -bottom-2 -right-2 bg-white p-1.5 rounded-full shadow-lg border border-slate-50">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          </div>

          <div className="text-center space-y-3 relative z-10">
            <div className="space-y-1">
              <h2 className="text-2xl font-black uppercase tracking-tighter text-slate-900">Vinsystem 2.0 AI</h2>
              <div className="flex items-center justify-center gap-2">
                <ShieldCheck className="h-3 w-3 text-green-500" />
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em]">Secure Authentication</span>
              </div>
            </div>
            
            <div className="h-px w-12 bg-slate-200 mx-auto" />
            
            <p className="text-[11px] font-bold text-primary uppercase tracking-widest animate-pulse">
              Sincronizzazione profilo in corso...
            </p>
          </div>

          <style jsx global>{`
            @keyframes loading {
              0% { transform: translateX(-100%); }
              50% { transform: translateX(100%); }
              100% { transform: translateX(-100%); }
            }
            @keyframes wiggle {
              0%, 100% { transform: rotate(-5deg); }
              50% { transform: rotate(5deg); }
            }
          `}</style>
        </div>
      </div>
    );
  }

  if (!user || !currentUserProfile) return null;

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="bg-background">
        <header className="flex h-16 shrink-0 items-center gap-2 px-4 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12 border-b bg-card shadow-sm">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <div className="flex flex-1 items-center justify-between">
            <div className="text-sm text-muted-foreground font-medium italic hidden md:block">
              Benvenuto, <span className="font-black text-primary uppercase not-italic">{currentUserProfile.name}</span>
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
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </header>
        <main className={cn("flex-1 p-6 md:p-8 overflow-y-auto w-full mx-auto", fullWidth ? "max-w-none px-4 md:px-6" : "max-w-7xl")}>
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
