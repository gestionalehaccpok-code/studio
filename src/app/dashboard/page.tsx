import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { FileText, Users, Briefcase, ClipboardCheck, TrendingUp, AlertCircle } from "lucide-react";

export default function DashboardPage() {
  const stats = [
    { name: "Contratti Attivi", value: "24", icon: FileText, color: "text-blue-600", bg: "bg-blue-100" },
    { name: "Clienti Totali", value: "158", icon: Users, color: "text-green-600", bg: "bg-green-100" },
    { name: "Lavorazioni in Corso", value: "12", icon: Briefcase, color: "text-purple-600", bg: "bg-purple-100" },
    { name: "Verbali Pendenti", value: "5", icon: ClipboardCheck, color: "text-orange-600", bg: "bg-orange-100" },
  ];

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
                <div className="text-2xl font-bold">{stat.value}</div>
                <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                  <TrendingUp className="h-3 w-3 text-green-500" /> +2.5% rispetto al mese scorso
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="col-span-4 shadow-sm border-none">
            <CardHeader>
              <CardTitle>Attività Recenti</CardTitle>
              <CardDescription>Ultimi contratti e lavorazioni inseriti nel sistema.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {[
                  { user: "Marco Rossi", action: "ha creato un nuovo contratto per", target: "Tech Solutions SpA", time: "2 ore fa" },
                  { user: "Giuseppe Verdi", action: "ha caricato un verbale per", target: "Frontend Impl.", time: "4 ore fa" },
                  { user: "Laura Bianchi", action: "ha aggiornato lo stato di", target: "Green Energy Ltd", time: "Ieri" },
                ].map((activity, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <div className="h-9 w-9 rounded-full bg-muted flex items-center justify-center font-bold text-xs">
                      {activity.user[0]}
                    </div>
                    <div className="flex-1 space-y-1">
                      <p className="text-sm leading-none">
                        <span className="font-semibold">{activity.user}</span> {activity.action} <span className="font-semibold">{activity.target}</span>
                      </p>
                      <p className="text-xs text-muted-foreground">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="col-span-3 shadow-sm border-none">
            <CardHeader>
              <CardTitle>Avvisi e Scadenze</CardTitle>
              <CardDescription>Contratti o lavorazioni che richiedono attenzione.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { title: "Contratto Scaduto", desc: "Energy Corp - 15 Maggio", severity: "high" },
                  { title: "Manca Verbale", desc: "Lavorazione ID #122", severity: "medium" },
                  { title: "Rinnovo Necessario", desc: "Retail Hub Ltd", severity: "low" },
                ].map((alert, i) => (
                  <div key={i} className={`p-4 rounded-xl border-l-4 flex gap-3 ${
                    alert.severity === 'high' ? 'bg-red-50 border-red-500' :
                    alert.severity === 'medium' ? 'bg-orange-50 border-orange-500' :
                    'bg-blue-50 border-blue-500'
                  }`}>
                    <AlertCircle className={`h-5 w-5 shrink-0 ${
                       alert.severity === 'high' ? 'text-red-600' :
                       alert.severity === 'medium' ? 'text-orange-600' :
                       'text-blue-600'
                    }`} />
                    <div>
                      <h4 className="text-sm font-bold">{alert.title}</h4>
                      <p className="text-xs text-muted-foreground">{alert.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}