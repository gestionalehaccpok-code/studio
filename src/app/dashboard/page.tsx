"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { FileText, Users, Briefcase, ClipboardCheck, TrendingUp, AlertCircle } from "lucide-react";
import { useJobs } from "@/lib/contexts/JobsContext";
import { useClients } from "@/lib/contexts/ClientsContext";
import { useMemo, useState, useEffect } from "react";

export default function DashboardPage() {
  const { jobs } = useJobs();
  const { clients } = useClients();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const stats = useMemo(() => {
    const activeJobs = jobs.filter(j => j.status === 'active').length;
    const totalClients = clients.length;
    
    return [
      { name: "Contratti Attivi", value: activeJobs.toString(), icon: FileText, color: "text-blue-600", bg: "bg-blue-100" },
      { name: "Clienti Totali", value: totalClients.toString(), icon: Users, color: "text-green-600", bg: "bg-green-100" },
      { name: "Contratti in Corso", value: activeJobs.toString(), icon: Briefcase, color: "text-purple-600", bg: "bg-purple-100" },
      { name: "Verbali Pendenti", value: "0", icon: ClipboardCheck, color: "text-orange-600", bg: "bg-orange-100" },
    ];
  }, [jobs, clients]);

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Panoramica</h1>
          <p className="text-muted-foreground">Ecco un riepilogo delle attività correnti nel sistema.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <Card key={stat.name} className="shadow-sm border-none bg-card">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{stat.name}</CardTitle>
                <div className={`${stat.bg} ${stat.color} p-2 rounded-lg`}>
                  <stat.icon className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{isMounted ? stat.value : "..."}</div>
                <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                  <TrendingUp className="h-3 w-3 text-green-500" /> Aggiornato in tempo reale
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="col-span-4 shadow-sm border-none">
            <CardHeader>
              <CardTitle>Attività Recenti</CardTitle>
              <CardDescription>Ultimi contratti e commesse inseriti nel sistema.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[200px] flex items-center justify-center text-muted-foreground italic text-sm">
                Nessuna attività recente da mostrare.
              </div>
            </CardContent>
          </Card>

          <Card className="col-span-3 shadow-sm border-none">
            <CardHeader>
              <CardTitle>Avvisi e Scadenze</CardTitle>
              <CardDescription>Contratti che richiedono attenzione.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[200px] flex items-center justify-center text-muted-foreground italic text-sm">
                Nessun avviso o scadenza imminente.
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
