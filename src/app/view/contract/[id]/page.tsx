
"use client";

import { use, useMemo } from "react";
import { useDoc, useFirestore, useMemoFirebase, useCollection } from "@/firebase";
import { doc, collection } from "firebase/firestore";
import { Contract, Client, SystemUser, CompanySettings } from "@/lib/types";
import { Loader2, FileText, CheckCircle, Mail, Phone, Printer } from "lucide-react";
import { format, parseISO } from "date-fns";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function PublicContractView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const firestore = useFirestore();

  const contractRef = useMemoFirebase(() => doc(firestore, 'contracts', id), [firestore, id]);
  const { data: contract, isLoading: isContractLoading } = useDoc<Contract>(contractRef);

  const clientRef = useMemoFirebase(() => contract?.clientId ? doc(firestore, 'clients', contract.clientId) : null, [firestore, contract]);
  const { data: client } = useDoc<Client>(clientRef);

  const usersRef = useMemoFirebase(() => collection(firestore, 'users'), [firestore]);
  const { data: users } = useCollection<SystemUser>(usersRef);

  const companyRef = useMemoFirebase(() => doc(firestore, 'system', 'company_settings'), [firestore]);
  const { data: companySettings } = useDoc<CompanySettings>(companyRef);

  const creator = useMemo(() => users?.find(u => u.id === contract?.createdBy), [users, contract]);

  if (isContractLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!contract) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6 text-center">
        <div className="space-y-4">
          <FileText className="h-12 w-12 text-slate-300 mx-auto" />
          <h1 className="text-xl font-black uppercase text-slate-800">Documento non trovato</h1>
          <p className="text-sm text-muted-foreground">Il link potrebbe essere scaduto o rimosso.</p>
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

      <div id="contract-graphical-view" className="w-full max-w-[210mm] bg-white shadow-2xl p-[15mm] min-h-[297mm] text-slate-800 flex flex-col font-serif mx-auto relative box-border rounded-lg">
        <div className="flex justify-between items-start border-b-2 border-primary pb-8 mb-10">
          <div className="space-y-2">
            {companySettings?.logoUrl && <img src={companySettings.logoUrl} alt="Logo" width="160" className="mb-4 object-contain" />}
            <h2 className="text-2xl font-black text-primary uppercase leading-tight">{companySettings?.name || "Chemichal S.p.A."}</h2>
            <div className="text-[9px] font-medium leading-relaxed text-slate-500 max-w-[300px]">
              Sede Legale: {companySettings?.legalAddress}, {companySettings?.city} ({companySettings?.province})<br />
              P.IVA {companySettings?.vatNumber} - Numero Verde {companySettings?.phone}<br />
              Email: {companySettings?.email} - Web: {companySettings?.website}
            </div>
          </div>
          <div className="text-right space-y-1">
            <h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900 leading-none">Contratto Servizi</h1>
            <p className="text-sm font-black text-primary uppercase">Protocollo: {contract.id}</p>
            <p className="text-[10px] font-bold text-slate-400">Data Sottoscrizione: {contract.startDate ? format(parseISO(contract.startDate), 'dd-MM-yyyy') : 'N/D'}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-12 mb-12">
          <div className="space-y-3">
            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Committente</h3>
            <div className="space-y-1">
              <p className="text-lg font-black text-slate-800 uppercase">{client?.name}</p>
              <p className="text-[10px] font-medium text-slate-600">Sede Operativa: {client?.address}, {client?.city} ({client?.province})</p>
              <p className="text-[10px] font-medium text-slate-600">P.IVA / C.F.: {client?.vatNumber}</p>
              <p className="text-[10px] font-medium text-slate-600">Email: {client?.email}</p>
            </div>
          </div>
          <div className="space-y-3 text-right">
            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Incaricato</h3>
            <p className="text-sm font-black text-slate-800 uppercase">{creator?.name}</p>
            <p className="text-[9px] font-medium text-slate-400 lowercase">{creator?.email}</p>
            <p className="text-[10px] font-medium text-slate-500 mt-1">{companySettings?.name}</p>
          </div>
        </div>

        <div className="space-y-6 mb-12">
          <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Oggetto della Commissione</h3>
          <div className="border rounded-xl overflow-hidden shadow-sm">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead className="font-black text-[9px] uppercase text-slate-700 py-4">Descrizione Servizio / Area</TableHead>
                  <TableHead className="font-black text-[9px] uppercase text-center text-slate-700">Quantità</TableHead>
                  <TableHead className="font-black text-[9px] uppercase text-right text-slate-700">Prezzo Un.</TableHead>
                  <TableHead className="font-black text-[9px] uppercase text-right text-slate-700 pr-6">Totale Riga</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {contract.items?.map((item, idx) => {
                  const billableQty = item.trainees && item.trainees.length > 0 
                    ? item.trainees.filter(t => !t.isFree).length 
                    : item.qty;
                  return (
                    <TableRow key={idx} className="border-b border-slate-100">
                      <TableCell className="py-4">
                        <p className="font-black text-[11px] uppercase text-slate-800 leading-tight mb-1">{item.name}</p>
                      </TableCell>
                      <TableCell className="text-center font-bold text-xs">{item.qty}</TableCell>
                      <TableCell className="text-right font-medium text-xs">€{item.price.toLocaleString('it-IT')}</TableCell>
                      <TableCell className="text-right font-black text-primary text-xs pr-6">€{(item.price * billableQty).toLocaleString('it-IT')}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 mb-16">
          <div className="space-y-4">
            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Modalità di Pagamento</h3>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 shadow-inner">
              <p className="text-[10px] font-black uppercase text-slate-700">{contract.paymentMethod?.replace('_', ' ')}</p>
              {contract.paymentMethod === 'bonifico' && (
                <div className="mt-2 space-y-1">
                  <p className="text-[9px] text-slate-500 font-bold uppercase">Coordinate Bancarie</p>
                  <p className="text-xs font-mono font-bold text-primary">{companySettings?.iban}</p>
                </div>
              )}
            </div>
          </div>
          <div className="space-y-2 bg-slate-50 p-6 rounded-2xl border border-slate-200 shadow-inner h-fit self-end">
            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
              <span>Imponibile Lordo</span>
              <span>€{contract.value?.toLocaleString('it-IT')}</span>
            </div>
            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
              <span>IVA (22%)</span>
              <span>€{(contract.value * 0.22).toLocaleString('it-IT')}</span>
            </div>
            <div className="h-px bg-slate-200 my-2"></div>
            <div className="flex justify-between text-lg font-black text-primary">
              <span>TOTALE CONTRATTO</span>
              <span>€{(contract.value + (contract.value * 0.22)).toLocaleString('it-IT')}</span>
            </div>
          </div>
        </div>

        <div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200">
          <div className="flex-1">
            <p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest text-center">Il Committente (Sottoscrizione Digitale)</p>
            {contract.signature?.data && <img src={contract.signature.data} alt="Firma" className="h-16 mx-auto object-contain" />}
            {contract.signature?.method === 'otp' && (
              <div className="text-[9px] font-black text-green-600 italic p-3 bg-green-50 rounded-xl border border-green-100 flex items-center justify-center gap-2">
                <CheckCircle className="h-3 w-3" /> Validato tramite OTP WhatsApp
              </div>
            )}
            {contract.signature?.method === 'email_otp' && (
              <div className="text-[9px] font-black text-green-600 italic p-3 bg-green-50 rounded-xl border border-green-100 flex items-center justify-center gap-2">
                <CheckCircle className="h-3 w-3" /> Validato tramite OTP Email
              </div>
            )}
          </div>
          <div className="flex-1 text-right">
            <p className="text-[9px] font-black uppercase text-slate-400 mb-12 tracking-widest">Per Accettazione {companySettings?.name}</p>
            <p className="text-sm font-black text-slate-800 uppercase">{creator?.name}</p>
          </div>
        </div>

        {contract.items?.some(i => i.trainees && i.trainees.length > 0) && (
          <div className="mt-20 pt-20 border-t-2 border-slate-100 page-break-before">
            <h2 className="text-xl font-black uppercase text-slate-900 tracking-tight mb-8">Allegato A: Elenco Partecipanti</h2>
            {contract.items.filter(i => i.trainees && i.trainees.length > 0).map((item, sIdx) => (
              <div key={sIdx} className="mb-10 space-y-4">
                <div className="p-3 bg-slate-50 border-l-4 border-primary">
                  <p className="text-[9px] font-black uppercase text-primary">Servizio Formativo</p>
                  <p className="text-sm font-black text-slate-800 uppercase">{item.name}</p>
                </div>
                <Table className="border rounded-xl">
                  <TableHeader className="bg-slate-100">
                    <TableRow>
                      <TableHead className="font-black text-[8px] uppercase">Nominativo</TableHead>
                      <TableHead className="font-black text-[8px] uppercase">Luogo e Data Nascita</TableHead>
                      <TableHead className="font-black text-[8px] uppercase">Mansione</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {item.trainees?.map((t, tIdx) => (
                      <TableRow key={tIdx} className="border-b border-slate-100">
                        <TableCell className="font-black text-[10px] uppercase py-3">{t.name}</TableCell>
                        <TableCell className="text-[9px] font-medium text-slate-600 uppercase">{t.birthPlace}, {t.birthDate || '—'}</TableCell>
                        <TableCell className="text-[9px] font-bold text-slate-700 uppercase">{t.jobRole}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
