"use client";

import {
  LayoutDashboard,
  FileText,
  Users,
  Settings,
  LogOut,
  FlaskConical,
  ClipboardCheck,
  CalendarDays,
  ClipboardList,
  Beaker,
  Library,
  Target,
  Bell,
  FileBadge
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth, useUser } from "@/firebase";
import { signOut } from "firebase/auth";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useNotifications } from "@/lib/contexts/NotificationsContext";
import { useMemo } from "react";
import { cn } from "@/lib/utils";

export function AppSidebar() {
  const pathname = usePathname();
  const { user } = useUser();
  const { users } = useUsers();
  const { notifications } = useNotifications();
  const auth = useAuth();
  const router = useRouter();

  const currentUserProfile = useMemo(() => {
    if (!user) return null;
    return users.find(u => u.id === user.uid) || users.find(u => u.email.toLowerCase() === user.email?.toLowerCase());
  }, [user, users]);

  const role = currentUserProfile?.role || 'consulente';

  // Calcola il badge delle notifiche filtrato per pertinenza dell'utente corrente
  const filteredUnreadCount = useMemo(() => {
    if (!currentUserProfile) return 0;
    const isAdminOrOffice = currentUserProfile.role === 'superadmin' || currentUserProfile.role === 'ufficio';
    
    if (isAdminOrOffice) {
      return notifications.filter(n => !n.read && n.status === 'pending').length;
    }
    
    const myId = currentUserProfile.id;
    const myManagedIds = currentUserProfile.managedConsultantIds || [];
    const myTeamIds = [myId, ...myManagedIds];

    return notifications.filter(n => {
      if (n.read || n.status !== 'pending') return false;
      // Vedo le notifiche che ho inviato (rettifiche)
      if (n.type === 'rectification' && n.metadata?.authorId === myId) return true;
      // Vedo le notifiche indirizzate a me (sospensioni)
      if (n.type === 'suspension' && n.metadata?.consultantId && myTeamIds.includes(n.metadata.consultantId)) return true;
      return false;
    }).length;
  }, [notifications, currentUserProfile]);

  const navItems = useMemo(() => {
    const items = [
      { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard, roles: ['superadmin', 'ufficio', 'capo area', 'consulente'] },
      { 
        name: "Notifiche", 
        href: "/notifications", 
        icon: Bell, 
        roles: ['superadmin', 'ufficio', 'capo area', 'consulente'], 
        badge: filteredUnreadCount 
      },
      { name: "Analisi Team", href: "/team-analysis", icon: Target, roles: ['superadmin'] },
      { name: "Le mie Lavorazioni", href: "/office-tasks", icon: ClipboardList, roles: ['superadmin', 'ufficio'] },
      { name: "Clienti", href: "/clients", icon: Users, roles: ['superadmin', 'ufficio', 'capo area', 'consulente'] },
      { name: "Preventivi", href: "/quotes", icon: FileBadge, roles: ['superadmin', 'ufficio', 'capo area', 'consulente'] },
      { name: "Contratti", href: "/contracts", icon: FileText, roles: ['superadmin', 'ufficio', 'capo area', 'consulente'] },
      { 
        name: "Scadenzario", 
        href: "/schedule", 
        icon: CalendarDays, 
        roles: ['superadmin', 'ufficio', 'capo area', 'consulente'],
        condition: (u: any) => u?.role !== 'consulente' || !!u?.canViewSchedule
      },
      { name: "Verbali Ispezione", href: "/inspections", icon: ClipboardCheck, roles: ['superadmin', 'ufficio', 'capo area', 'consulente'] },
      { name: "Laboratorio", href: "/laboratory", icon: Beaker, roles: ['superadmin', 'ufficio'] },
      { name: "Utility", href: "/utility", icon: Library, roles: ['superadmin', 'ufficio', 'capo area', 'consulente'] },
      { name: "Impostazioni", href: "/settings", icon: Settings, roles: ['superadmin'] },
    ];
    
    return items.filter(item => {
      const hasRole = item.roles.includes(role);
      const meetsCondition = item.condition ? item.condition(currentUserProfile) : true;
      return hasRole && meetsCondition;
    });
  }, [role, currentUserProfile, filteredUnreadCount]);

  const handleLogout = async () => {
    await signOut(auth);
    router.push("/login");
  };

  return (
    <Sidebar variant="inset">
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-3">
          <div className="bg-primary p-2 rounded-xl shadow-md">
            <FlaskConical className="text-primary-foreground h-6 w-6" />
          </div>
          <div className="flex flex-col">
            <span className="font-headline font-black text-lg leading-tight tracking-tight text-sidebar-foreground">Vinsystem 2.0 AI</span>
            <span className="text-[11px] text-muted-foreground uppercase tracking-wider font-black">Chemichal SpA</span>
          </div>
        </div>
      </SidebarHeader>
      <SidebarSeparator />
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="px-2 font-black text-[10px] uppercase tracking-widest text-muted-foreground/80">Menu Principale</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const isActive = pathname.startsWith(item.href);
                return (
                  <SidebarMenuItem key={item.name}>
                    <SidebarMenuButton asChild isActive={isActive} tooltip={item.name} className="h-10 px-3">
                      <Link href={item.href} className="flex items-center gap-3">
                        <item.icon className={cn("h-5 w-5 transition-colors", isActive ? "text-primary" : "text-slate-50")} />
                        <span className={cn("font-bold text-sm", isActive ? "text-primary" : "text-slate-700")}>{item.name}</span>
                        {item.badge && item.badge > 0 ? (
                          <div className="ml-auto bg-red-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full min-w-[18px] text-center shadow-md animate-bounce">
                            {item.badge}
                          </div>
                        ) : isActive && (
                          <div className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />
                        )}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-4">
        <div className="flex items-center justify-between p-3 bg-slate-50 border rounded-2xl shadow-sm">
          <div className="flex flex-col min-w-0">
            <span className="text-[11px] font-black text-slate-800 truncate leading-tight uppercase">{currentUserProfile?.name || "Utente"}</span>
            <span className="text-[10px] text-primary font-black uppercase tracking-tight">{role}</span>
          </div>
          <button 
            className="p-1.5 text-slate-400 hover:text-destructive hover:bg-red-50 rounded-lg transition-all"
            onClick={handleLogout}
            title="Esci"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
