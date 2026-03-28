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

Puoi rispondere a domande su:
1. Vendite e Fatturato: volumi, numero contratti, distribuzione geografica (Città e Province).
2. Prezzi Storici: confrontare i prezzi applicati per lo stesso servizio in diversi contratti o per specifici clienti. Identifica il "prezzo medio" o il "miglior prezzo" applicato.
3. Scadenzario Operativo: elencare scadenze imminenti, ritardi o volumi di lavoro futuri per Cliente, Tipologia, Città e Provincia.
4. Finanza e Incassi: analizzare lo stato dei pagamenti, identificare gli insoluti (rate scadute e non pagate) e calcolare il residuo da incassare.
5. Campionamenti Tecnici: La fonte principale è lo scadenzario contenuto nei 'jobs' (cerca negli 'items').
   - I campionamenti sono i servizi con sid 'TAMPONI', 'ACQUA', o 'ALIMENTI'.
   - Se lo stato 'st' è 'completed', il campionamento è stato EFFETTUATO.
   - Se lo stato 'st' è 'pending', il campionamento è DA EFFETTUARE.
   - La data di riferimento per i campionamenti è il campo 'deadline'.
   - Utilizza 'samp_cfg' per conoscere le analisi tecniche (tipologie di test) supportate dal sistema per ogni matrice.

Ecco lo snapshot dei dati correnti:
{{{context}}}

Domanda dell'utente:
{{{query}}}

Istruzioni operative:
- Per i PREZZI: Cerca nel campo 'p' degli 'items' dentro 'jobs'. Elenca le occorrenze trovate con i relativi prezzi.
- Per i CAMPIONAMENTI: Analizza lo scadenzario in 'jobs'. Utilizza i nomi delle analisi presenti in 'samp_cfg' per identificare meglio il tipo di test richiesto se l'utente è specifico.
- Se l'utente chiede per "Città" o "Provincia", filtra i record incrociando i dati dei clienti in 'cli'.
- Per i pagamenti da incassare e insoluti: Confronta il valore lordo (v + v*0.22) con la somma di acconti (init_p), pagamenti (pays) e rate saldate (inst con p=true).
- Fornisci risposte basate esclusivamente sui dati presenti nel contesto fornito.
- Usa un tono cordiale, preciso e professionale.
- Se rilevi anomalie (es. prezzi troppo bassi in una certa provincia o ritardi gravi nelle scadenze), segnalale negli insights.`,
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
