"use client";

import {
  LayoutDashboard,
  FileText,
  Briefcase,
  Users,
  Settings,
  ShieldCheck,
  ChevronRight,
  LogOut,
  FlaskConical,
  Beaker,
  ClipboardCheck,
  CalendarDays,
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

const navItems = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Clienti", href: "/clients", icon: Users },
  { name: "Contratti", href: "/contracts", icon: FileText },
  { name: "Verbali Ispezione", href: "/inspections", icon: ClipboardCheck },
  { name: "Scadenzario", href: "/schedule", icon: CalendarDays },
  { name: "Laboratorio", href: "/laboratory", icon: Beaker },
  { name: "Impostazioni", href: "/settings", icon: Settings },
];

export function AppSidebar() {
  const pathname = usePathname();
  const { user } = useUser();
  const { auth } = useAuth();
  const router = useRouter();

  // Mocking role for UI demo purpose, should come from firestore User doc in real app
  const currentUser = { 
    name: user?.displayName || user?.email?.split('@')[0] || "Utente", 
    role: "superadmin" 
  };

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
            <span className="text-[10px] text-muted-foreground uppercase tracking-[0.2em] font-bold">Chemical SpA</span>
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
            <AvatarImage src={`https://picsum.photos/seed/${currentUser.name}/100/100`} />
            <AvatarFallback>{currentUser.name[0]}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-bold truncate">{currentUser.name}</span>
            <span className="text-[10px] text-muted-foreground uppercase font-bold">{currentUser.role}</span>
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
