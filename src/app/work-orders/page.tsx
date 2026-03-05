"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Calendar, User, Briefcase, Plus, Filter } from "lucide-react";
import { MOCK_WORK_ORDERS, MOCK_USERS, MOCK_CONTRACTS } from "@/lib/mock-data";

export default function WorkOrdersPage() {
  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Contratti Acquisiti</h1>
            <p className="text-muted-foreground">Monitora lo stato di avanzamento delle commesse contrattuali.</p>
          </div>
          <div className="flex gap-2">
             <Button variant="outline" className="gap-2">
              <Filter className="h-4 w-4" /> Filtra
            </Button>
            <Button className="gap-2">
              <Plus className="h-4 w-4" /> Nuovo Contratto
            </Button>
          </div>
        </div>

        <div className="grid gap-6">
          {MOCK_WORK_ORDERS.map((wo) => {
            const contract = MOCK_CONTRACTS.find(c => c.id === wo.contractId);
            const assignee = MOCK_USERS.find(u => u.id === wo.assignedTo);
            const progress = wo.status === 'completed' ? 100 : wo.status === 'in_progress' ? 45 : 0;

            return (
              <Card key={wo.id} className="shadow-sm border-none overflow-hidden">
                <div className="p-6 md:flex items-start justify-between gap-6">
                  <div className="space-y-4 flex-1">
                    <div className="flex items-center gap-3">
                      <div className="bg-primary/10 p-2 rounded-lg text-primary">
                        <Briefcase className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-xl">{wo.title}</h3>
                        <p className="text-sm text-muted-foreground">Legato a: <span className="text-primary font-medium">{contract?.title}</span></p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 gap-6 pt-2">
                      <div className="space-y-1">
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Assegnato a</span>
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <User className="h-4 w-4 text-accent" /> {assignee?.name}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Scadenza</span>
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <Calendar className="h-4 w-4 text-accent" /> {wo.dueDate}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Stato</span>
                        <div>
                          <Badge variant={wo.status === 'completed' ? 'default' : 'secondary'} className="capitalize">
                            {wo.status.replace('_', ' ')}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 md:mt-0 md:w-64 space-y-3">
                    <div className="flex items-center justify-between text-sm font-medium">
                      <span>Avanzamento</span>
                      <span>{progress}%</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                    <Button className="w-full mt-4" variant="outline" size="sm">
                      Dettagli Contratto
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
}
