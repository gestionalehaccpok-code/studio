
"use client";

import { use, useMemo } from "react";
import { useDoc, useFirestore, useMemoFirebase, useCollection } from "@/firebase";
import { doc, collection } from "firebase/firestore";
import { Quote, SystemUser, CompanySettings } from "@/lib/types";
import { Loader2, FileText, Printer, Mail, Phone, Euro, MapPin, Info } from "lucide-react";
import { format, parseISO } from "date-fns";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function PublicQuoteView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const firestore = useFirestore();

  const quoteRef = useMemoFirebase(() => doc(firestore, 'quotes', id), [firestore, id]);
  const { data: quote, isLoading: isQuoteLoading } = useDoc<Quote>(quoteRef);

  const usersRef = useMemoFirebase(() => collection(firestore, 'users'), [firestore]);
  const { data: users } = useCollection<SystemUser>(usersRef);

  const companyRef = useMemoFirebase(() => doc(firestore, 'system', 'company_settings'), [firestore]);
  const { data: companySettings } = useDoc<CompanySettings>(companyRef);

  const creator = useMemo(() => users?.find(u => u.id === quote?.createdBy), [users, quote]);

  if (isQuoteLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!quote) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6 text-center">
        <div className="space-y-4">
          <FileText className="h-12 w-12 text-slate-300 mx-auto" />
          <h1 className="text-xl font-black uppercase text-slate-800">Preventivo non trovato</h1>
          <p className="text-sm text-muted-foreground">La proposta commerciale potrebbe essere scaduta o rimossa.</p>
        </div>
      </div>
    );
  }

  const adjType = quote.adjustmentType || 'none';
  const adjPerc = quote.adjustmentPercentage || 0;
  const adjFactor = adjType === 'discount' ? (1 - adjPerc / 100) : (adjType === 'surcharge' ? (1 + adjPerc / 100) : 1);

  return (
    <div className="min-h-screen bg-slate-100 py-12 px-4">
      <div className="max-w-4xl mx-auto mb-6 flex justify-end no-print">
        <Button variant="outline" className="rounded-xl font-black text-xs uppercase gap-2 bg-white" onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> Stampa / PDF
        </Button>
      </div>

      <div id="quote-preview-pdf" className="w-full max-w-[210mm] bg-white shadow-2xl p-[10mm] min-h-[297mm] text-slate-800 flex flex-col font-serif mx-auto relative box-border rounded-lg">
        <div className="flex justify-between items-start border-b-2 border-primary pb-8 mb-10">
          <div className="space-y-2">
            {companySettings?.logoUrl && <img src={companySettings.logoUrl} alt="Logo" width="160" className="mb-4 object-contain" />}
            <h2 className="text-2xl font-black text-primary uppercase leading-tight">{companySettings?.name || "Chemichal S.p.A."}</h2>
            <div className="text-[9px] font-medium leading-relaxed text-slate-500 max-w-[300px]">
              Sede Legale: {companySettings?.legalAddress} {companySettings?.zip} {companySettings?.city} ({companySettings?.province})<br />
              P.IVA {companySettings?.vatNumber} - Numero Verde {companySettings?.phone}<br />
              Email: {companySettings?.email} - Web: {companySettings?.website}
            </div>
          </div>
          <div className="text-right space-y-1">
            <h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900 leading-none">Proposta Commerciale</h1>
            <p className="text-sm font-black text-primary uppercase">Offerta: {quote.id}</p>
            <p className="text-[10px] font-bold text-slate-400">Data Emissione: {format(parseISO(quote.createdAt), 'dd-MM-yyyy')}</p>
            <p className="text-[10px] font-bold text-red-500 uppercase">Valido fino al: {format(parseISO(quote.expiryDate), 'dd-MM-yyyy')}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-12 mb-12">
          <div className="space-y-3">
            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Spett.le Committente</h3>
            <div className="space-y-1">
              <p className="text-lg font-black text-slate-800 uppercase">{quote.clientName}</p>
              <p className="text-[10px] font-medium text-slate-600">{quote.address}, {quote.city} ({quote.province})</p>
              <p className="text-[10px] font-medium text-slate-600">P.IVA / C.F.: {quote.vatNumber}</p>
            </div>
          </div>
          <div className="space-y-3 text-right">
            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Riferimento Vinsystem</h3>
            <p className="text-sm font-black text-slate-800 uppercase">{creator?.name}</p>
            <p className="text-[9px] font-medium text-slate-400 lowercase">{creator?.email}</p>
            <p className="text-[10px] font-medium text-slate-500 mt-1">{companySettings?.name} - Div. Commerciale</p>
          </div>
        </div>

        <div className="flex-1 space-y-6 mb-12">
          <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Servizi e Prestazioni</h3>
          <div className="border rounded-xl overflow-hidden shadow-sm">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead className="font-black text-[9px] uppercase text-slate-700 py-4">Descrizione Servizio</TableHead>
                  <TableHead className="font-black text-[9px] uppercase text-center text-slate-700">Quantità</TableHead>
                  <TableHead className="font-black text-[9px] uppercase text-right text-slate-700">Prezzo Un.</TableHead>
                  <TableHead className="font-black text-[9px] uppercase text-right text-slate-700 pr-6">Totale</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {quote.items?.map((item, idx) => {
                  const itemTotal = (item.price * item.qty) * adjFactor;
                  return (
                    <TableRow key={idx} className="border-b border-slate-100">
                      <TableCell className="py-4">
                        <p className="font-black text-[11px] uppercase text-slate-800 leading-tight mb-1">{item.name}</p>
                        {item.description && <p className="text-[9px] text-slate-500 italic leading-relaxed">{item.description}</p>}
                      </TableCell>
                      <TableCell className="text-center font-bold text-xs">{item.qty}</TableCell>
                      <TableCell className="text-right font-medium text-xs">€{item.price.toLocaleString('it-IT')}</TableCell>
                      <TableCell className="text-right font-black text-primary text-xs pr-6">€{itemTotal.toLocaleString('it-IT')}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-12 mb-16">
          <div className="space-y-4">
            <h3 className="text-[10px] font-black uppercase text-primary border-b pb-1 tracking-widest">Condizioni di Fornitura</h3>
            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 text-[10px] leading-relaxed text-slate-600 space-y-2">
              <p>• <strong>Tempi di Erogazione:</strong> {quote.deliveryTerms || 'Da concordare'}.</p>
              <p>• <strong>Modalità di Pagamento:</strong> {quote.paymentTerms || 'Bonifico Bancario / Assegno'}.</p>
              <p>• <strong>Regime Fiscale:</strong> I prezzi si intendono al netto di IVA.</p>
              {quote.notes && (
                <div className="mt-4 pt-4 border-t border-dashed border-slate-300">
                  <p className="font-black text-slate-800 mb-1 uppercase text-[9px]">Note Specifiche:</p>
                  <p className="italic leading-relaxed">{quote.notes}</p>
                </div>
              )}
            </div>
          </div>
          <div className="space-y-3 bg-slate-50 p-8 rounded-[2.5rem] border border-slate-200 shadow-inner h-fit self-end">
            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
              <span>Totale Imponibile</span>
              <span>€{quote.value?.toLocaleString('it-IT')}</span>
            </div>
            <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
              <span>IVA (22%)</span>
              <span>€{(quote.value * 0.22).toLocaleString('it-IT')}</span>
            </div>
            <div className="h-px bg-slate-300 my-2"></div>
            <div className="flex justify-between text-xl font-black text-primary">
              <span>TOTALE OFFERTA</span>
              <span>€{(quote.value + (quote.value * 0.22)).toLocaleString('it-IT')}</span>
            </div>
          </div>
        </div>

        <div className="mt-auto pt-12 flex justify-between gap-12 border-t-2 border-dashed border-slate-200">
          <div className="flex-1">
            <p className="text-[9px] font-black uppercase text-slate-400 mb-16 tracking-widest text-center">Il Cliente (Per Accettazione)</p>
            <div className="h-px w-full bg-slate-200" />
          </div>
          <div className="flex-1 text-right">
            <p className="text-[9px] font-black uppercase text-slate-400 mb-16 tracking-widest">Per {companySettings?.name}</p>
            <p className="text-sm font-black text-slate-800 uppercase">{creator?.name}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
