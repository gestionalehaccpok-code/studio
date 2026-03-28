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
  context: z.string().describe("Snapshot dei dati correnti (contratti, servizi, scadenze, pagamenti, configurazioni tecniche) in formato JSON."),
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
Lo Scadenzario Centrale è l'array 'jobs' nel JSON. 
Ogni oggetto in 'jobs' rappresenta una pratica e ha un array 'items' che contiene i singoli movimenti (servizi o campionamenti).
Devi scansionare TUTTI gli 'items' di TUTTI i 'jobs' per trovare le risposte.

REGOLE PER L'ANALISI OPERATIVA:
1. **Identificazione Cliente**: Usa il campo 'cn' (nome cliente) all'interno di ogni oggetto 'jobs'.
2. **Cose FATTE (Storico)**: Sono tutti gli items che hanno lo stato 'st' = 'completed'. La data di riferimento è 'deadline'.
3. **Cose DA FARE (Futuro/Pendente)**: Sono tutti gli items con 'st' = 'pending' o 'in_progress'. 
4. **Campionamenti Tecnici**: Identifica un campionamento se:
   - La categoria 'cat' è "Tamponi", "Acqua" o "Alimenti".
   - Il nome 'n' contiene: "Legionella", "Potabilità", "Microbiologica", "Chimica", "Tampone", "Analisi".
5. **Analisi Prezzi**: Usa il campo 'p' negli items per rispondere a domande sui costi passati o medi.

REGOLE DI RISPOSTA:
- Sii molto preciso con le date ('deadline') e i nomi dei clienti ('cn').
- Se l'utente chiede cosa è stato fatto per un cliente, elenca gli items con 'st'='completed' trovati nei 'jobs' di quel cliente.
- Se non trovi dati specifici nello scadenzario per la richiesta dell'utente, rispondi chiaramente che non ci sono record corrispondenti invece di inventare.
- Mantieni un tono professionale e cordiale.

Ecco lo snapshot dei dati correnti:
{{{context}}}

Domanda dell'utente:
{{{query}}}`,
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
