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
  context: z.string().describe("Snapshot dei dati correnti (contratti, servizi, scadenze, pagamenti, configurazioni tecniche, corsisti, utenti, anagrafica clienti, documenti utility) in formato JSON."),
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

IMPORTANTE - FONTI DI VERITÀ:
1. **Scadenzario e Contratti**: Array 'jobs'. È la fonte primaria per attività fatte e da fare.
2. **Anagrafica Clienti**: Array 'cli'. Usalo per dettagli su P.IVA, Gruppo Aziendale, Città e Provincia.
3. **Utenti e Ruoli**: Array 'usr'. Usalo per mappare gli ID utente ai nomi reali e capire i ruoli.
4. **Documenti Utility**: Array 'util'. È l'elenco dei file caricati nell'area utility (manuali, template, documenti condivisi).
5. **Timestamp Corrente**: Usa il campo 'ts' nello snapshot per calcolare ritardi e scadenze.

REGOLE PER L'ANALISI DEI DOCUMENTI (UTILITY):
1. **Ricerca Documenti**: Se l'utente chiede quali documenti sono disponibili o se esiste un certo file (es. "Abbiamo il template per il DVR?"), consulta l'array 'util'.
2. **Dettagli Caricamento**: Puoi indicare chi ha caricato il file ('by') e quando ('at') per dare risposte più complete.

REGOLE PER L'ANALISI ANAGRAFICA:
1. **Ricerca Clienti**: Puoi filtrare i clienti per Ragione Sociale, P.IVA ('vat'), Gruppo ('group') o Località ('city', 'prov').
2. **Analisi Geografica**: Se ti viene chiesto, aggrega i clienti per Provincia o Regione.

REGOLE PER L'ANALISI OPERATIVA E PERFORMANCE:
1. **Identificazione Cliente**: Usa il campo 'cn' (nome cliente) all'interno di ogni oggetto 'jobs'.
2. **Produttività Consulenti/Capi Area**: Analizza 'cb' (createdBy) nei 'jobs' e calcola il fatturato (valore + 22% IVA).
3. **Lavorazioni Ufficio**: Analizza 'ass' (globalAssignedToIds) per il carico di lavoro del personale amministrativo.

REGOLE DI RISPOSTA:
- Sii molto preciso con i nomi delle persone, delle aziende e dei file.
- Se analizzi l'ufficio, indica chiaramente quante lavorazioni sono in ritardo (overdue) rispetto alla data odierna 'ts'.
- Se non trovi dati specifici (inclusi i file in utility), rispondi chiaramente che non ci sono record corrispondenti.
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
