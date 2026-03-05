"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Plus, Mail, Phone, ExternalLink } from "lucide-react";
import { Input } from "@/components/ui/input";
import { MOCK_CLIENTS } from "@/lib/mock-data";

export default function ClientsPage() {
  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Anagrafica Clienti</h1>
            <p className="text-muted-foreground">Gestisci il database centralizzato dei tuoi clienti.</p>
          </div>
          <Button className="gap-2">
            <Plus className="h-4 w-4" /> Nuovo Cliente
          </Button>
        </div>

        <Card className="shadow-sm border-none">
          <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <CardTitle>Clienti Registrati</CardTitle>
              <CardDescription>Elenco completo delle aziende e contatti.</CardDescription>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-10" placeholder="Cerca cliente..." />
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome Azienda</TableHead>
                  <TableHead>P. IVA</TableHead>
                  <TableHead>Contatti</TableHead>
                  <TableHead>Indirizzo</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {MOCK_CLIENTS.map((client) => (
                  <TableRow key={client.id}>
                    <TableCell className="font-semibold">{client.name}</TableCell>
                    <TableCell className="font-mono text-xs">{client.vatNumber}</TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Mail className="h-3 w-3" /> {client.email}
                        </span>
                        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Phone className="h-3 w-3" /> {client.phone}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{client.address}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon">
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}