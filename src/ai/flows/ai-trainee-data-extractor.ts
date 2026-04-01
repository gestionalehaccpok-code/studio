'use server';
/**
 * @fileOverview AI agent for extracting trainee personal data from images of documents (IDs), lists, or PDFs.
 *
 * - extractTraineeData - Handles the extraction process.
 * - ExtractTraineeDataInput - Input containing image or PDF data.
 * - ExtractTraineeDataOutput - Extracted trainee info.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExtractTraineeDataInputSchema = z.object({
  imageDataUri: z.string().describe("A photo or a PDF of an ID document or a list of people as a data URI. Expected format: 'data:<mimetype>;base64,<encoded_data>'."),
});
export type ExtractTraineeDataInput = z.infer<typeof ExtractTraineeDataInputSchema>;

const TraineeDataSchema = z.object({
  name: z.string().describe('Nome e Cognome della persona (Nominativo)'),
  birthPlace: z.string().optional().describe('Luogo di nascita'),
  birthDate: z.string().optional().describe('Data di nascita in formato YYYY-MM-DD'),
  email: z.string().optional().describe('Indirizzo email se presente'),
  phone: z.string().optional().describe('Numero di telefono se presente'),
});

const ExtractTraineeDataOutputSchema = z.object({
  trainees: z.array(TraineeDataSchema).describe('Lista dei corsisti estratti dal documento'),
});
export type ExtractTraineeDataOutput = z.infer<typeof ExtractTraineeDataOutputSchema>;

export async function extractTraineeData(input: ExtractTraineeDataInput): Promise<ExtractTraineeDataOutput> {
  return extractTraineeDataFlow(input);
}

const prompt = ai.definePrompt({
  name: 'extractTraineeDataPrompt',
  input: {schema: ExtractTraineeDataInputSchema},
  output: {schema: ExtractTraineeDataOutputSchema},
  prompt: `Sei un esperto assistente amministrativo italiano specializzato nell'analisi di documenti d'identità, liste di personale e documenti PDF. 
Il tuo compito è analizzare l'immagine o il documento PDF fornito (Carta d'Identità italiana, Patente o lista corsisti) ed estrarre i dati anagrafici necessari.

Focalizzati sull'estrazione dei seguenti campi per ogni persona trovata:
- Nominativo: Estrai Cognome e Nome e combinali nel campo 'name'.
- Luogo di Nascita: Mappalo su 'birthPlace'.
- Data di Nascita: Convertila rigorosamente nel formato YYYY-MM-DD e mappala su 'birthDate'.
- Contatti: Se presenti, estrai 'email' e 'phone'.

Documento fornito: {{media url=imageDataUri}}

Istruzioni per l'estrazione:
1. Se il documento è una Carta d'Identità o Patente, estrai chiaramente le generalità della persona.
2. Assicurati che la data di nascita sia nel formato ISO (YYYY-MM-DD).
3. Se il documento contiene un elenco di più persone, estraile singolarmente nella lista dei corsisti.
4. Se un dato non è chiaramente leggibile o è mancante, lascia il relativo campo vuoto.`,
});

const extractTraineeDataFlow = ai.defineFlow(
  {
    name: 'extractTraineeDataFlow',
    inputSchema: ExtractTraineeDataInputSchema,
    outputSchema: ExtractTraineeDataOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
