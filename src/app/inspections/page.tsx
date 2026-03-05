"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ClipboardCheck, Plus, Wand2, Loader2, FileText, Download } from "lucide-react";
import { useState } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { populateInspectionReport } from "@/ai/flows/ai-inspection-report-populator";
import { useToast } from "@/hooks/use-toast";
import { MOCK_REPORTS } from "@/lib/mock-data";
import { Badge } from "@/components/ui/badge";

export default function InspectionsPage() {
  const [isPopulating, setIsPopulating] = useState(false);
  const [rawNotes, setRawNotes] = useState("");
  const [generatedReport, setGeneratedReport] = useState("");
  const { toast } = useToast();

  const handlePopulate = async () => {
    if (!rawNotes) return;
    setIsPopulating(true);
    try {
      const result = await populateInspectionReport({
        reportDetails: rawNotes,
      });
      setGeneratedReport(result.populatedReport);
      toast({ title: "Verbale Generato", description: "L'AI ha strutturato il verbale di visita." });
    } catch (err) {
      toast({ title: "Errore", description: "Impossibile generare il verbale.", variant: "destructive" });
    } finally {
      setIsPopulating(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Verbali di Visita</h1>
            <p className="text-muted-foreground">Carica e gestisci i verbali ispettivi con l'aiuto dell'AI.</p>
          </div>
          <div className="flex items-center gap-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2 bg-accent/10 border-accent/20 text-primary">
                  <Wand2 className="h-4 w-4" /> AI Report Populator
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[700px] max-h-[90vh] flex flex-col">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <ClipboardCheck className="h-5 w-5 text-accent" /> Compilazione Assistita Verbale
                  </DialogTitle>
                </DialogHeader>
                <div className="flex-1 overflow-y-auto py-4 space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Note e Osservazioni di Campo</label>
                    <Textarea 
                      placeholder="Inserisci qui i punti chiave raccolti durante l'ispezione (es: Cliente Tech SpA, ispezione server room, rilevato surriscaldamento rack 3...)"
                      value={rawNotes}
                      onChange={(e) => setRawNotes(e.target.value)}
                      className="min-h-[150px]"
                    />
                  </div>
                  {generatedReport && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Anteprima Report Generato</label>
                      <pre className="p-4 bg-muted rounded-md text-xs whitespace-pre-wrap font-sans border shadow-inner">
                        {generatedReport}
                      </pre>
                    </div>
                  )}
                </div>
                <DialogFooter className="pt-2 border-t mt-4">
                  <Button 
                    variant="outline"
                    onClick={() => {
                      setGeneratedReport("");
                      setRawNotes("");
                    }}
                  >
                    Resetta
                  </Button>
                  <Button 
                    onClick={handlePopulate} 
                    disabled={isPopulating || !rawNotes}
                  >
                    {isPopulating ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Elaborazione...</> : "Genera Report Professionale"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Button className="gap-2">
              <Plus className="h-4 w-4" /> Nuovo Verbale Manuale
            </Button>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {MOCK_REPORTS.map((report) => (
            <Card key={report.id} className="shadow-sm border-none overflow-hidden">
              <CardHeader className="bg-muted/30 pb-4">
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <CardTitle className="text-lg">Verbale Ispezione #{report.id}</CardTitle>
                    <CardDescription>Data: {report.date}</CardDescription>
                  </div>
                  <Badge variant={report.status === 'finalized' ? 'default' : 'outline'}>
                    {report.status === 'finalized' ? 'Finalizzato' : 'Bozza'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                <p className="text-sm text-muted-foreground line-clamp-3 italic">
                  "{report.content}"
                </p>
                <div className="flex items-center gap-4 pt-2 border-t">
                  <Button variant="outline" size="sm" className="w-full gap-2">
                    <FileText className="h-4 w-4" /> Vedi Dettagli
                  </Button>
                  <Button variant="outline" size="sm" className="w-full gap-2">
                    <Download className="h-4 w-4" /> Scarica PDF
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
