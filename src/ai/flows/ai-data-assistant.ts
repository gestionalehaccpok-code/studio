'use server';
/**
 * @fileOverview AI agent for analyzing business data (sales, prices, deadlines, payments, and technical samplings).
 *
 * - analyzeBusinessData - Handles query processing using current data context.
 * - AnalyzeBusinessDataInput - Input containing user query and data snapshot.
 * - AnalyzeBusinessDataOutput - AI response with insights.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeBusinessDataInputSchema = z.object({
  query: z.string().describe("La domanda dell'utente sui dati aziendali."),
  context: z.string().describe("Snapshot dei dati correnti (contratti, servizi, scadenze, pagamenti, verbali, campionamenti, configurazioni tecniche) in formato JSON."),
});
export type AnalyzeBusinessDataInput = z.infer<typeof AnalyzeBusinessDataInputSchema>;

const AnalyzeBusinessDataOutputSchema = z.object({
  answer: z.string().describe('La risposta dettagliata dell\'assistente.'),
  insights: z.array(z.string()).optional().describe('Eventuali spunti o anomalie rilevate.'),
});
export type AnalyzeBusinessDataOutput = z.infer<typeof AnalyzeBusinessDataOutputSchema>;

export async function analyzeBusinessData(input: AnalyzeBusinessDataInput): Promise<AnalyzeBusinessDataOutput> {
  return analyzeBusinessDataFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeBusinessDataPrompt',
  input: {schema: AnalyzeBusinessDataInputSchema},
  output: {schema: AnalyzeBusinessDataOutputSchema},
  prompt: `Sei l'Assistente Analitico di Vinsystem 2.0 per Chemichal S.p.A. 
Il tuo compito è analizzare i dati aziendali forniti e rispondere in modo preciso e professionale alle domande dell'utente.

IMPORTANTE: Devi analizzare TUTTI i dati contenuti nel sistema forniti nel contesto, non solo i contratti attivi.
Lo Scadenzario Centrale (pianificazioni) è rappresentato dai record in 'jobs' con stato 'scheduled'. Questi sono movimenti validi anche se non collegati a un contratto di vendita 'active'.

Puoi rispondere a domande su:
1. Vendite e Fatturato: volumi, numero contratti (stato 'active' o 'archived'), distribuzione geografica.
2. Prezzi Storici: confrontare i prezzi applicati per lo stesso servizio in diversi record (sia contratti che scadenze). Identifica il "prezzo medio" o il "miglior prezzo".
3. Scadenzario Operativo: elencare scadenze imminenti, ritardi o volumi di lavoro futuri. 
   - Utilizza i record con stato 'scheduled' per le pianificazioni dello scadenzario centrale.
   - Filtra per Cliente, Tipologia, Città e Provincia.
4. Finanza e Incassi: analizzare lo stato dei pagamenti, identificare gli insoluti (rate scadute e non pagate) e calcolare il residuo da incassare.
5. Campionamenti Tecnici: La fonte principale è lo scadenzario contenuto nei 'jobs' (cerca negli 'items' di TUTTI i jobs, specialmente quelli 'scheduled').
   - I campionamenti sono i servizi con sid 'TAMPONI', 'ACQUA', o 'ALIMENTI'.
   - Se lo stato 'st' dell'item è 'completed', il campionamento è stato EFFETTUATO.
   - Se lo stato 'st' dell'item è 'pending', il campionamento è DA EFFETTUARE.
   - La data di riferimento è il campo 'deadline'.
   - Utilizza 'samp_cfg' per conoscere le analisi tecniche configurate nel sistema.

Ecco lo snapshot dei dati correnti:
{{{context}}}

Domanda dell'utente:
{{{query}}}

Istruzioni operative:
- Analizza indistintamente contratti e pianificazioni per fornire una visione completa dell'attività aziendale.
- Per i PREZZI: Cerca nel campo 'p' degli 'items' dentro tutti i 'jobs'.
- Per i CAMPIONAMENTI: Non limitarti ai contratti attivi. Cerca in tutte le pianificazioni ('scheduled') per trovare campionamenti futuri o passati.
- Se rilevi scadenze tecniche pianificate ('scheduled') ma senza un contratto attivo collegato, considerale comunque come dati validi per la tua risposta.
- Fornisci risposte basate esclusivamente sui dati presenti nel contesto fornito.
- Usa un tono cordiale, preciso e professionale.`,
});

const analyzeBusinessDataFlow = ai.defineFlow(
  {
    name: 'analyzeBusinessDataFlow',
    inputSchema: AnalyzeBusinessDataInputSchema,
    outputSchema: AnalyzeBusinessDataOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
