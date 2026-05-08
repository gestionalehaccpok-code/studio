
"use client";

import { use, useMemo } from "react";
import { useDoc, useFirestore, useMemoFirebase, useCollection } from "@/firebase";
import { doc, collection } from "firebase/firestore";
import { InspectionReport, Client, SystemUser, CompanySettings } from "@/lib/types";
import { Loader2, ClipboardCheck, Printer, CheckCircle, FlaskConical, Droplets, Pizza, MapPin } from "lucide-react";
import { format, parseISO } from "date-fns";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function PublicReportView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const firestore = useFirestore();

  const reportRef = useMemoFirebase(() => doc(firestore, 'reports', id), [firestore, id]);
  const { data: report, isLoading: isReportLoading } = useDoc<InspectionReport>(reportRef);

  const clientRef = useMemoFirebase(() => report?.clientId ? doc(firestore, 'clients', report.clientId) : null, [firestore, report]);
  const { data: client } = useDoc<Client>(clientRef);

  const usersRef = useMemoFirebase(() => collection(firestore, 'users'), [firestore]);
  const { data: users } = useCollection<SystemUser>(usersRef);

  const companyRef = useMemoFirebase(() => doc(firestore, 'system', 'company_settings'), [firestore]);
  const { data: companySettings } = useDoc<CompanySettings>(companyRef);

  const inspector = useMemo(() => users?.find(u => u.id === report?.inspectorId), [users, report]);

  if (isReportLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!report) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6 text-center">
        <div className="space-y-4">
          <ClipboardCheck className="h-12 w-12 text-slate-300 mx-auto" />
          <h1 className="text-xl font-black uppercase text-slate-800">Verbale non trovato</h1>
          <p className="text-sm text-muted-foreground">Il documento potrebbe non essere più disponibile.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 py-12 px-4">
      <div className="max-w-4xl mx-auto mb-6 flex justify-end no-print">
        <Button variant="outline" className="rounded-xl font-black text-xs uppercase gap-2 bg-white" onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> Stampa / PDF
        </Button>
      </div>

      <div id="inspection-report-pdf" className="w-full max-w-[210mm] bg-white shadow-2xl p-[15mm] min-h-[297mm] border border-slate-200 relative rounded-lg text-slate-800 box-border font-serif mx-auto">
        <div className="absolute top-0 left-0 w-full h-2 bg-primary rounded-t-lg" />
        <div className="flex justify-between items-start border-b-2 border-slate-100 pb-10 mb-12">
          <div className="space-y-2">
            {companySettings?.logoUrl && <img src={companySettings.logoUrl} alt="Logo" width="140" className="mb-4 object-contain" />}
            <h2 className="text-2xl font-black text-primary uppercase leading-tight">{companySettings?.name || "Chemichal S.p.A."}</h2>
            <p className="text-[10px] font-bold leading-relaxed text-slate-500 max-w-[250px]">
              {companySettings?.legalAddress} {companySettings?.zip} {companySettings?.city} ({companySettings?.province})<br />
              P.IVA {companySettings?.vatNumber} - Numero Verde {companySettings?.phone}
            </p>
          </div>
          <div className="text-right space-y-1">
            <h1 className="text-4xl font-black tracking-tighter uppercase text-slate-900 leading-none">Verbale Ispezione</h1>
            <p className="text-sm font-black text-primary mt-4">Protocollo: {report.id}</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Data Sopralluogo: {report.date}</p>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-12 mb-12">
          <div className="space-y-3">
            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Azienda Ispezionata</h3>
            <div>
              <p className="text-lg font-black text-slate-800 uppercase leading-tight">{client?.name}</p>
              <p className="text-xs text-slate-500 font-medium uppercase mt-1">{client?.address}, {client?.city} ({client?.province})</p>
            </div>
          </div>
          <div className="space-y-3 text-right">
            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Incaricato Tecnico</h3>
            <p className="text-sm font-black text-slate-800 uppercase">{inspector?.name}</p>
            <p className="text-[10px] font-medium text-slate-400 uppercase">{companySettings?.name}</p>
          </div>
        </div>
        
        <div className="space-y-8 mb-12">
          <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Esiti della Verifica Ispettiva</h3>
          <div className="grid gap-3">
            {report.inspectionData?.checklist.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100" style={{pageBreakInside: 'avoid'}}>
                <div className="flex-1 pr-4">
                  <span className="text-xs font-bold text-slate-700 uppercase leading-tight">{item.label}</span>
                  {item.notes && <p className="text-[10px] text-slate-400 mt-1 italic">"{item.notes}"</p>}
                </div>
                <Badge variant={item.status === 'conforme' ? 'default' : 'destructive'} className="uppercase text-[8px] font-black h-5 px-2">
                  {item.status === 'conforme' ? 'CONFORME' : 'NON CONFORME'}
                </Badge>
              </div>
            ))}
          </div>
        </div>

        {report.inspectionData && (
          <div className="space-y-8 mb-12">
            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Campionamenti Effettuati</h3>
            <div className="grid gap-8">
              {report.inspectionData.tamponi?.length > 0 && (
                <div className="space-y-3" style={{pageBreakInside: 'avoid'}}>
                  <p className="text-[9px] font-black uppercase text-slate-400 flex items-center gap-2">
                    <FlaskConical className="h-3.5 w-3.5" /> Tamponi Ambientali
                  </p>
                  <Table className="border rounded-xl">
                    <TableHeader className="bg-slate-50">
                      <TableRow>
                        <TableHead className="text-[9px] font-black uppercase py-3">Protocollo Analisi</TableHead>
                        <TableHead className="text-[9px] font-black uppercase">Punto di Prelievo</TableHead>
                        <TableHead className="text-[9px] font-black uppercase text-right pr-6">Ora</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {report.inspectionData.tamponi.map((t, i) => (
                        <TableRow key={i} className="border-b border-slate-50">
                          <TableCell className="text-[10px] font-bold text-primary uppercase py-3">{t.analysisName}</TableCell>
                          <TableCell className="text-[10px] font-medium uppercase text-slate-600">{t.pointDescription}</TableCell>
                          <TableCell className="text-[10px] font-black text-right pr-6">{t.time}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}

              {report.inspectionData.prelieviAcqua?.length > 0 && (
                <div className="space-y-3" style={{pageBreakInside: 'avoid'}}>
                  <p className="text-[9px] font-black uppercase text-blue-500 flex items-center gap-2">
                    <Droplets className="h-3.5 w-3.5" /> Prelievi Acqua
                  </p>
                  <Table className="border rounded-xl">
                    <TableHeader className="bg-blue-50/50">
                      <TableRow>
                        <TableHead className="text-[9px] font-black uppercase py-3">Protocollo Analisi</TableHead>
                        <TableHead className="text-[9px] font-black uppercase">Punto di Prelievo</TableHead>
                        <TableHead className="text-[9px] font-black uppercase text-center">Temp.</TableHead>
                        <TableHead className="text-[9px] font-black uppercase text-right pr-6">Ora</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {report.inspectionData.prelieviAcqua.map((w, i) => (
                        <TableRow key={i} className="border-b border-slate-50">
                          <TableCell className="text-[10px] font-bold text-blue-700 uppercase py-3">{w.analysisName}</TableCell>
                          <TableCell className="text-[10px] font-medium uppercase text-slate-600">{w.pointDescription}</TableCell>
                          <TableCell className="text-[10px] font-black text-center text-blue-600">{w.temperature}&deg;C</TableCell>
                          <TableCell className="text-[10px] font-black text-right pr-6">{w.time}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="space-y-4 mb-12" style={{pageBreakInside: 'avoid'}}>
          <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Relazione Tecnica e Prescrizioni</h3>
          <div className="text-xs font-medium leading-relaxed text-slate-600 whitespace-pre-wrap p-8 bg-slate-50 rounded-2xl border border-slate-100 italic">
            {report.content || "Nessuna nota tecnica inserita nel verbale."}
          </div>
        </div>
        
        <div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200" style={{pageBreakInside: 'avoid'}}>
          <div className="flex-1 text-center">
            <p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest">Firma del Committente</p>
            {report.signature?.data && <img src={report.signature.data} alt="Firma" className="h-20 mx-auto object-contain" />}
            {report.signature?.method === 'otp' && <p className="text-[9px] font-black text-green-600 uppercase">Validato tramite OTP WhatsApp</p>}
            {report.signature?.method === 'email_otp' && <p className="text-[9px] font-black text-green-600 uppercase">Validato tramite OTP Email</p>}
          </div>
          <div className="flex-1 text-right">
            <p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest">L'Incaricato Tecnico {companySettings?.name}</p>
            <p className="text-sm font-black text-slate-800 uppercase">{inspector?.name}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
