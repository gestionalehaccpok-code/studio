'use server';
/**
 * @fileOverview AI agent for reconciling contract services with the central schedule.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ScheduleReconcilerInputSchema = z.object({
  contractItems: z.array(z.any()).describe('List of items currently in active contracts for the client.'),
  existingSchedules: z.array(z.any()).describe('List of items already present in the schedule for the client.'),
});
export type ScheduleReconcilerInput = z.infer<typeof ScheduleReconcilerInputSchema>;

const ReconcileRecommendationSchema = z.object({
  serviceId: z.string(),
  name: z.string(),
  reason: z.string().describe('Reasoning why this should be reconciled (e.g., similar names, missing movement).'),
  suggestedAction: z.enum(['add', 'ignore']),
});

const ScheduleReconcilerOutputSchema = z.object({
  recommendations: z.array(ReconcileRecommendationSchema),
  summary: z.string().describe('A brief explanation of the reconciliation analysis.'),
});
export type ScheduleReconcilerOutput = z.infer<typeof ScheduleReconcilerOutputSchema>;

export async function reconcileSchedule(input: ScheduleReconcilerInput): Promise<ScheduleReconcilerOutput> {
  return reconcileScheduleFlow(input);
}

const prompt = ai.definePrompt({
  name: 'reconcileSchedulePrompt',
  input: {schema: ScheduleReconcilerInputSchema},
  output: {schema: ScheduleReconcilerOutputSchema},
  prompt: `Sei un assistente esperto di gestione scadenze e pianificazione tecnica per Chemichal S.p.A.
Il tuo compito è confrontare i servizi presenti nei contratti attivi con i movimenti già pianificati nello scadenzario.

REGOLE DI ANALISI:
1. Identifica i servizi contrattualizzati che NON hanno una pianificazione corrispondente.
2. Se trovi nomi simili (es. "HACCP" e "Analisi HACCP"), suggerisci che potrebbero essere la stessa cosa e proponi di riconciliarli se la pianificazione manca.
3. Spiega chiaramente perché proponi di aggiungere una scadenza.

Dati Contratti Attivi:
{{{JSON.stringify contractItems}}}

Dati Scadenzario Esistente:
{{{JSON.stringify existingSchedules}}}

Genera una lista di raccomandazioni precise per armonizzare i dati.`,
});

const reconcileScheduleFlow = ai.defineFlow(
  {
    name: 'reconcileScheduleFlow',
    inputSchema: ScheduleReconcilerInputSchema,
    outputSchema: ScheduleReconcilerOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
