"use client";

import {
  LayoutDashboard,
  FileText,
  Users,
  Settings,
  ChevronRight,
  LogOut,
  FlaskConical,
  Beaker,
  ClipboardCheck,
  CalendarDays,
  ClipboardList,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth, useUser } from "@/firebase";
import { signOut } from "firebase/auth";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useMemo } from "react";

export function AppSidebar() {
  const pathname = usePathname();
  const { user } = useUser();
  const { users } = useUsers();
  const auth = useAuth();
  const router = useRouter();

  const currentUserProfile = useMemo(() => {
    if (!user) return null;
    return users.find(u => u.id === user.uid) || users.find(u => u.email.toLowerCase() === user.email?.toLowerCase());
  }, [user, users]);

  const role = currentUserProfile?.role || 'consulente';

  const navItems = useMemo(() => {
    const items = [
      { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard, roles: ['superadmin', 'ufficio', 'capo area', 'consulente'] },
      { name: "Le mie Lavorazioni", href: "/office-tasks", icon: ClipboardList, roles: ['superadmin', 'ufficio'] },
      { name: "Clienti", href: "/clients", icon: Users, roles: ['superadmin', 'ufficio', 'capo area', 'consulente'] },
      { name: "Contratti", href: "/contracts", icon: FileText, roles: ['superadmin', 'ufficio', 'capo area', 'consulente'] },
      { name: "Verbali Ispezione", href: "/inspections", icon: ClipboardCheck, roles: ['superadmin', 'ufficio', 'capo area', 'consulente'] },
      { name: "Scadenzario", href: "/schedule", icon: CalendarDays, roles: ['superadmin', 'ufficio', 'capo area', 'consulente'] },
      { name: "Laboratorio", href: "/laboratory", icon: Beaker, roles: ['superadmin', 'ufficio'] },
      { name: "Impostazioni", href: "/settings", icon: Settings, roles: ['superadmin', 'ufficio'] },
    ];
    return items.filter(item => item.roles.includes(role));
  }, [role]);

  const handleLogout = async () => {
    await signOut(auth);
    router.push("/login");
  };

  return (
    <Sidebar variant="inset">
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-3">
          <div className="bg-primary p-2 rounded-lg shadow-sm">
            <FlaskConical className="text-primary-foreground h-6 w-6" />
          </div>
          <div className="flex flex-col">
            <span className="font-headline font-black text-lg leading-tight tracking-tight">Vinsystem 2.0 AI</span>
            <span className="text-[10px] text-muted-foreground uppercase tracking-[0.2em] font-bold">Chemichal SpA</span>
          </div>
        </div>
      </SidebarHeader>
      <SidebarSeparator />
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Menu Principale</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const isActive = pathname.startsWith(item.href);
                return (
                  <SidebarMenuItem key={item.name}>
                    <SidebarMenuButton asChild isActive={isActive} tooltip={item.name}>
                      <Link href={item.href} className="flex items-center gap-3">
                        <item.icon className={`h-5 w-5 ${isActive ? "text-primary" : "text-muted-foreground"}`} />
                        <span>{item.name}</span>
                        {isActive && <ChevronRight className="ml-auto h-4 w-4" />}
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
        <div className="flex items-center gap-3 p-2 bg-sidebar-accent rounded-xl border">
          <Avatar className="h-10 w-10 border border-primary/20">
            <AvatarImage src={`https://picsum.photos/seed/${currentUserProfile?.name || 'user'}/100/100`} />
            <AvatarFallback>{currentUserProfile?.name?.[0] || 'U'}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-bold truncate">{currentUserProfile?.name || "Utente"}</span>
            <span className="text-[10px] text-muted-foreground uppercase font-bold">{role}</span>
          </div>
          <button 
            className="ml-auto text-muted-foreground hover:text-destructive transition-colors"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
