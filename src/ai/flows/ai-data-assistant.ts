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

IMPORTANTE - SCADENZARIO CENTRALE COME FONTE DI VERITÀ:
Tutti i tuoi ragionamenti su "cose fatte", "cose da fare", "ritardi" o "carico di lavoro" devono basarsi sullo Scadenzario Centrale.
Lo Scadenzario Centrale è rappresentato da TUTTI gli 'items' contenuti nell'array 'jobs' (sia quelli con status 's' = 'scheduled' che quelli con status 's' = 'active').

REGOLE PER L'ANALISI OPERATIVA:
1. **Cose FATTE (Storico)**: Sono tutti gli items che hanno lo stato 'st' = 'completed'. La data di riferimento è 'deadline'.
2. **Cose DA FARE (Futuro/Pendente)**: Sono tutti gli items che hanno lo stato 'st' = 'pending' o 'in_progress'. 
3. **Campionamenti Tecnici**: Identifica un campionamento se la categoria 'cat' è 'Tamponi', 'Acqua' o 'Alimenti', o se il nome 'n' contiene termini tecnici (Legionella, Potabilità, ecc.).
4. **Analisi Territoriale**: Usa i campi 'city' e 'prov' dei clienti ('cli') per raggruppare le scadenze geograficamente.

REGOLE PER PREZZI E VENDITE:
- Per i PREZZI: Confronta il campo 'p' degli items. Puoi dire qual è il prezzo medio o l'ultimo prezzo applicato a un cliente specifico per un servizio ('sid').
- Per le VENDITE: Analizza i 'jobs' con status 'active' per vedere i contratti stipulati e il loro valore 'v'.

Ecco lo snapshot dei dati correnti:
{{{context}}}

Domanda dell'utente:
{{{query}}}

Istruzioni operative:
- Se l'utente chiede cosa c'è da fare, scansiona tutti gli items con 'st' diverso da 'completed' e 'not_renewed'.
- Se l'utente chiede cosa è stato fatto, elenca gli items con 'st' = 'completed' ordinati per data decrescente.
- Sii molto preciso con le date: usa 'deadline' per le scadenze.
- Se non trovi dati specifici nello scadenzario, rispondi chiaramente che non ci sono record corrispondenti invece di inventare.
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
