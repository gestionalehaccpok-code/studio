"use client";

import {
  LayoutDashboard,
  FileText,
  Briefcase,
  Users,
  Settings,
  ClipboardCheck,
  ShieldCheck,
  ChevronRight,
  LogOut,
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
import { usePathname } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const navItems = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Clienti", href: "/clients", icon: Users },
  { name: "Lavorazioni", href: "/contracts", icon: FileText },
  { name: "Avanzamento", href: "/work-orders", icon: Briefcase },
  { name: "Verbali", href: "/inspections", icon: ClipboardCheck },
  { name: "Utenti", href: "/users", icon: ShieldCheck, roles: ["superadmin"] },
  { name: "Impostazioni", href: "/settings", icon: Settings },
];

export function AppSidebar() {
  const pathname = usePathname();
  // In a real app, this would come from an Auth Context
  const currentUser = { name: "Marco Rossi", role: "superadmin" };

  return (
    <Sidebar variant="inset">
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-3">
          <div className="bg-primary p-2 rounded-lg">
            <ShieldCheck className="text-primary-foreground h-6 w-6" />
          </div>
          <div className="flex flex-col">
            <span className="font-headline font-bold text-lg leading-tight">ContractFlow</span>
            <span className="text-xs text-muted-foreground uppercase tracking-widest">Pro Edition</span>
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
                if (item.roles && !item.roles.includes(currentUser.role)) return null;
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
        <div className="flex items-center gap-3 p-2 bg-sidebar-accent rounded-xl">
          <Avatar className="h-10 w-10 border border-primary/20">
            <AvatarImage src={`https://picsum.photos/seed/${currentUser.name}/100/100`} />
            <AvatarFallback>{currentUser.name[0]}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-bold truncate">{currentUser.name}</span>
            <span className="text-xs text-muted-foreground capitalize">{currentUser.role}</span>
          </div>
          <button className="ml-auto text-muted-foreground hover:text-destructive transition-colors">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
