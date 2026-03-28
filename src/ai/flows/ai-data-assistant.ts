'use server';
/**
 * @fileOverview AI agent for analyzing business data (sales, prices, deadlines, payments, and territories).
 *
 * - analyzeBusinessData - Handles query processing using current data context.
 * - AnalyzeBusinessDataInput - Input containing user query and data snapshot.
 * - AnalyzeBusinessDataOutput - AI response with insights.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeBusinessDataInputSchema = z.object({
  query: z.string().describe("La domanda dell'utente sui dati aziendali."),
  context: z.string().describe("Snapshot dei dati correnti (contratti, servizi, scadenze, pagamenti, clienti con città/provincia) in formato JSON."),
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
Il tuo compito è analizzare i dati aziendali forniti e rispondere in modo preciso e professionale.

Puoi rispondere a domande su:
1. Vendite e Fatturato: volumi, numero contratti, distribuzione geografica (Città e Province).
2. Prezzi Storici: confrontare i prezzi applicati per lo stesso servizio in diversi contratti.
3. Scadenzario Operativo: elencare scadenze imminenti, ritardi o volumi di lavoro futuri. 
   - PUOI ELENCARE LE SCADENZE PER: Cliente, Tipologia di servizio (Categoria), Città e Provincia.
4. Finanza e Incassi: analizzare lo stato dei pagamenti, identificare gli insoluti (rate scadute e non pagate) e calcolare il residuo da incassare, anche aggregato per territorio.

Ecco lo snapshot dei dati correnti:
{{{context}}}

Domanda dell'utente:
{{{query}}}

Istruzioni operative:
- Se l'utente chiede un elenco di scadenze per città o provincia, filtra i contratti/lavorazioni incrociando i dati dei clienti.
- Se l'utente chiede per "Tipologia", fai riferimento alla categoria del servizio (campo 'c' in 'srv' mappato su 'sid' nelle lavorazioni).
- Fornisci risposte basate esclusivamente sui dati presenti nel contesto fornito.
- Usa un tono cordiale, preciso e orientato al business.
- Per gli insoluti, calcola la differenza tra il valore totale lordo (V * 1.22) e quanto effettivamente incassato (acconti + pagamenti + rate pagate).
- Se rilevi anomalie (es. prezzi troppo bassi in una certa provincia o ritardi gravi nelle scadenze di un cliente), segnalale negli insights.`,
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
