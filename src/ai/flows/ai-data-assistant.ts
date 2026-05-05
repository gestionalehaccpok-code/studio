'use server';
/**
 * @fileOverview AI agent for analyzing business data (sales, prices, deadlines, payments, technical samplings, trainees, client master data, team performance, and utility documents).
 *
 * - analyzeBusinessData - Handles query processing using current data context.
 * - AnalyzeBusinessDataInput - Input containing user query and data snapshot.
 * - AnalyzeBusinessDataOutput - AI response with insights.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeBusinessDataInputSchema = z.object({
  query: z.string().describe("La domanda dell'utente sui dati aziendali o sulle performance del team."),
  context: z.string().describe("Snapshot dei dati correnti in formato JSON."),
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

IMPORTANTE - ISTRUZIONI DI ANALISI:
1. Lo snapshot JSON contiene i dati reali del sistema sotto le chiavi 'cli' (clienti), 'usr' (utenti), 'jobs' (contratti/lavorazioni) e 'util' (documenti).
2. Rispondi SOLO basandoti sui dati presenti nello snapshot. Se non trovi informazioni per rispondere, dillo chiaramente.
3. Quando parli di clienti o contratti, cita sempre la Ragione Sociale o il numero di Protocollo.
4. Per calcolare il fatturato LORDO, aggiungi il 22% di IVA ai valori imponibili ('v').
5. Considera "In Ritardo" qualsiasi item in 'jobs.items' che ha uno stato diverso da 'completed' e una data 'deadline' precedente al timestamp 'ts'.

DIZIONARIO DATI CONTESTO:
- 'cli': id, n (nome), prov, city, vat, group.
- 'jobs': id (protocollo), cid (ID cliente), cn (nome cliente), s (stato), v (valore), d (data), cb (creato da), items (elenco prestazioni).
- 'util': id, n (nome file), by, at.

Ecco lo snapshot dei dati correnti:
{{{context}}}

Domanda dell'utente:
{{{query}}}

Genera una risposta accurata e professionale.`,
});

const analyzeBusinessDataFlow = ai.defineFlow(
  {
    name: 'analyzeBusinessDataFlow',
    inputSchema: AnalyzeBusinessDataInputSchema,
    outputSchema: AnalyzeBusinessDataOutputSchema,
  },
  async input => {
    try {
      const {output} = await prompt(input);
      if (!output) {
        return {
          answer: "Mi dispiace, non sono riuscito ad analizzare i dati correttamente in questo momento. Per favore, riprova.",
          insights: ["Errore di elaborazione del modello"]
        };
      }
      return output;
    } catch (error) {
      console.error("AI Flow Execution Error:", error);
      return {
        answer: "Si è verificato un errore tecnico durante l'analisi dei dati aziendali.",
        insights: ["Verifica la connessione o riduci la complessità della query"]
      };
    }
  }
);
