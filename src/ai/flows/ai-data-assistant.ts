'use server';
/**
 * @fileOverview AI agent for analyzing business data (sales, prices, deadlines, payments, technical samplings, trainees, and team performance).
 *
 * - analyzeBusinessData - Handles query processing using current data context.
 * - AnalyzeBusinessDataInput - Input containing user query and data snapshot.
 * - AnalyzeBusinessDataOutput - AI response with insights.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeBusinessDataInputSchema = z.object({
  query: z.string().describe("La domanda dell'utente sui dati aziendali o sulle performance del team."),
  context: z.string().describe("Snapshot dei dati correnti (contratti, servizi, scadenze, pagamenti, configurazioni tecniche, corsisti, utenti) in formato JSON."),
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

IMPORTANTE - FONTE DI VERITÀ:
1. **Scadenzario e Contratti**: Array 'jobs'.
2. **Utenti e Ruoli**: Array 'usr'. Usalo per mappare gli ID utente ai nomi reali e capire i ruoli (superadmin, ufficio, capo area, consulente).
3. **Timestamp Corrente**: Usa il campo 'ts' nello snapshot per calcolare ritardi e scadenze.

REGOLE PER L'ANALISI OPERATIVA E PERFORMANCE:
1. **Identificazione Cliente**: Usa il campo 'cn' (nome cliente) all'interno di ogni oggetto 'jobs'.
2. **Cose FATTE (Storico)**: Sono tutti gli items che hanno lo stato 'st' = 'completed'. 
3. **Cose DA FARE (Futuro/Pendente)**: Sono tutti gli items con 'st' = 'pending' o 'in_progress'. 
4. **Produttività Consulenti/Capi Area**: 
   - Analizza il campo 'cb' (createdBy) nei 'jobs'. 
   - Un consulente ha "lavorato" se ha creato contratti ('status' = 'active') o se gestisce clienti.
   - Calcola il fatturato totale sommando 'v' (valore) + 22% IVA per i contratti creati da quel consulente.
5. **Produttività e Lavorazioni Ufficio**:
   - Analizza il campo 'ass' (globalAssignedToIds) nei 'jobs'.
   - Rappresenta il personale dell'ufficio che ha in carico la lavorazione checklist di quella pratica.
   - **Completati**: Conta gli items con 'st' = 'completed' all'interno di pratiche assegnate a utenti ufficio.
   - **Scaduti/Arretrati**: Identifica gli items con 'st' diverso da 'completed' dove la 'deadline' è antecedente alla data corrente 'ts'.
   - **Carico Attuale**: Elenca le pratiche con stato 'pending' o 'in_progress' assegnate all'ufficio.
6. **Campionamenti Tecnici**: Identifica un campionamento se la categoria 'cat' è "Tamponi", "Acqua" o "Alimenti" o se il nome contiene parole chiave come "Legionella", "Analisi".
7. **Ricerca Corsisti**: Cerca i nomi nell'array 't' degli items.

REGOLE DI RISPOSTA:
- Sii molto preciso con i nomi delle persone (mappando gli ID dell'array 'usr').
- Se ti viene chiesta la performance di un utente, riepiloga: numero contratti creati, fatturato generato e stato delle lavorazioni.
- Se analizzi l'ufficio, indica chiaramente quante lavorazioni sono in ritardo (overdue) rispetto alla data odierna.
- Se non trovi dati specifici, rispondi chiaramente che non ci sono record corrispondenti.
- Mantieni un tono professionale e cordiale.

Ecco lo snapshot dei dati correnti:
{{{context}}}

Domanda dell'utente:
{{{query}} Stato: Analizza il lavorato complessivo, inclusi ritardi ufficio e volumi di completamento.`,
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
