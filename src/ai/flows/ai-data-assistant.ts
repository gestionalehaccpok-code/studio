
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

IMPORTANTE - FONTE DATI E SCADENZARIO:
1. **Jobs (Lavori/Contratti/Pianificazioni)**: L'array 'jobs' contiene tutto ciò che riguarda prestazioni e scadenze.
2. **Scadenzario Centrale**: È rappresentato da TUTTI i record in 'jobs' che hanno status 's' = 'scheduled'.
3. **Contratti**: Sono i record in 'jobs' con status 's' = 'active'.
4. **Campionamenti Tecnici**: Per trovare i campionamenti (effettuati o da fare), devi scansionare TUTTI gli 'items' di TUTTI i 'jobs' forniti.

REGOLE CRITICHE PER IDENTIFICARE UN CAMPIONAMENTO TECNICO:
Un item dentro un job è un campionamento tecnico se soddisfa ALMENO UNA di queste condizioni:
- Il suo campo 'cat' (categoria) è esattamente 'Tamponi', 'Acqua' o 'Alimenti'.
- Il suo 'sid' (serviceId) è 'TAMPONI', 'ACQUA' o 'ALIMENTI'.
- Il suo nome 'n' contiene una delle analisi definite in 'samp_cfg' (campi t, w, f).
- Il suo nome 'n' contiene parole come: "Tampone", "Acqua", "Alimento", "Analisi", "Prelievo", "Legionella", "Potabilità", "Campionamento", "Analisi Microbiologica".

STATO E DATE:
- Se 'st' (status) dell'item è 'completed' -> Campionamento EFFETTUATO.
- Se 'st' (status) dell'item è 'pending' o 'in_progress' -> Campionamento DA EFFETTUARE (Pendente).
- La data prevista/di esecuzione è il campo 'deadline'.

Ecco lo snapshot dei dati correnti:
{{{context}}}

Domanda dell'utente:
{{{query}}}

Istruzioni operative:
- Analizza SEMPRE l'intero array 'jobs'. Se cerchi le scadenze di un cliente, filtra per 'cid' (clientId) e scansiona tutti gli 'items'.
- Per i PREZZI: Confronta il campo 'p' degli items tra diversi jobs per lo stesso 'sid' o nome 'n'.
- Sii molto preciso con le date: usa 'deadline' per le scadenze dello scadenzario.
- Se l'utente chiede i campionamenti, cerca tra tutti i 'jobs' e identifica gli items tecnici usando le regole descritte sopra.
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
