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

IMPORTANTE - DEFINIZIONE SCADENZARIO:
Lo Scadenzario Centrale è rappresentato da TUTTI i record dentro l'array 'jobs' che hanno stato 's' (status) uguale a 'scheduled'. 
Ogni record in 'jobs' contiene un array di 'items'. Devi scansionare TUTTI gli 'items' di TUTTI i 'jobs' (sia 'active' che 'scheduled' che 'archived') per trovare i campionamenti.

IDENTIFICAZIONE CAMPIONAMENTI TECNICI:
Un item è un campionamento tecnico se soddisfa UNA di queste condizioni:
1. Il suo 'sid' (serviceId) è esattamente 'TAMPONI', 'ACQUA' o 'ALIMENTI'.
2. Il suo nome 'n' contiene parole come "Tampone", "Acqua", "Alimento", "Analisi", "Prelievo", "Campionamento".
3. La sua categoria (cercando il 'sid' nel catalogo 'srv') è legata a matrici tecniche o igiene.

STATO DEI CAMPIONAMENTI:
- Se lo stato 'st' dell'item è 'completed', il campionamento è stato EFFETTUATO.
- Se lo stato 'st' dell'item è 'pending' o 'in_progress', il campionamento è DA EFFETTUARE (pendente).
- La data prevista è il campo 'deadline'.

Ecco lo snapshot dei dati correnti:
{{{context}}}

Domanda dell'utente:
{{{query}}}

Istruzioni operative:
- Se l'utente chiede i campionamenti di un cliente, cerca tra tutti i 'jobs' filtrando per 'cid' (clientId).
- Per i PREZZI: Confronta il campo 'p' degli items tra diversi contratti per lo stesso 'sid'.
- Sii molto preciso con le date: usa 'deadline' per le scadenze e 'd' per la stipula dei contratti.
- Se non trovi dati specifici, rispondi chiaramente che non ci sono record corrispondenti invece di inventare.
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
