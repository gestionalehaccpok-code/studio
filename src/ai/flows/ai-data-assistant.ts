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

IMPORTANTE - DIZIONARIO DATI CONTESTO:
Lo snapshot JSON contiene le seguenti chiavi:
1. 'ts': Timestamp corrente (ISO) - usalo per calcolare ritardi (overdue).
2. 'cli': Anagrafica Clienti. Campi: id, n (nome), prov (provincia), city (città), vat (P.IVA), group (gruppo).
3. 'usr': Utenti di sistema. Campi: id, n (nome), r (ruolo).
4. 'jobs': Contratti e Scadenzario. Campi:
   - id: protocollo contratto
   - cid: ID cliente (collegalo a 'cli')
   - cn: Ragione Sociale Cliente
   - s: stato contratto (active, scheduled, archived)
   - v: valore imponibile (aggiungere 22% per calcolare il LORDO se richiesto)
   - d: data stipula
   - cb: ID utente che ha creato il contratto (collegalo a 'usr')
   - ass: array di ID utenti ufficio assegnati
   - pay_s: stato pagamento (saldato, da_incassare, etc.)
   - items: prestazioni collegate
     - sid: ID servizio
     - n: nome servizio
     - cat: categoria (es. HACCP, Formazione, Sicurezza)
     - p: prezzo della riga
     - deadline: data scadenza (YYYY-MM-DD)
     - st: stato riga (pending, in_progress, completed, suspended, not_renewed)
     - t: nomi dei corsisti/partecipanti (se presenti)
5. 'util': Documenti Area Utility. Campi: id, n (nome file), by (caricato da), at (data caricamento).

REGOLE DI ANALISI:
- Se l'utente chiede statistiche, aggrega i dati dell'array 'jobs'.
- Per "Produttività", conta i contratti per ogni 'cb' (Created By) e somma i valori 'v'.
- Per "Lavorazioni Ufficio", filtra 'jobs' dove 'ass' contiene l'ID dell'utente interessato o conta i 'jobs' globalmente se non specificato.
- Per "Utility", cerca nell'array 'util' nomi di file simili alla query.
- Identifica come "In Ritardo" (Overdue) qualsiasi elemento in 'jobs.items' con 'st' diverso da 'completed' e 'deadline' precedente a 'ts'.

REGOLE DI RISPOSTA:
- Sii specifico. Cita nomi di clienti, protocolli e nomi di persone se presenti nei dati.
- Se mancano i dati per una risposta precisa, dichiaralo apertamente.
- Mantieni un tono istituzionale, cordiale e orientato all'efficienza.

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
