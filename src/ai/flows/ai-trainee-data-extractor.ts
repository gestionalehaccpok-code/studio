'use server';
/**
 * @fileOverview AI agent for extracting trainee personal data from images of documents or lists.
 *
 * - extractTraineeData - Handles the extraction process.
 * - ExtractTraineeDataInput - Input containing image data.
 * - ExtractTraineeDataOutput - Extracted trainee info.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExtractTraineeDataInputSchema = z.object({
  imageDataUri: z.string().describe("A photo of an ID document or a list of people as a data URI."),
});
export type ExtractTraineeDataInput = z.infer<typeof ExtractTraineeDataInputSchema>;

const TraineeDataSchema = z.object({
  name: z.string().describe('Full name (First and Last name)'),
  fiscalCode: z.string().optional().describe('Italian Fiscal Code (Codice Fiscale)'),
  birthPlace: z.string().optional().describe('Place of birth'),
  birthDate: z.string().optional().describe('Date of birth in YYYY-MM-DD format'),
  email: z.string().optional().describe('Email address if present'),
  phone: z.string().optional().describe('Phone number if present'),
});

const ExtractTraineeDataOutputSchema = z.object({
  trainees: z.array(TraineeDataSchema).describe('List of extracted trainees'),
});
export type ExtractTraineeDataOutput = z.infer<typeof ExtractTraineeDataOutputSchema>;

export async function extractTraineeData(input: ExtractTraineeDataInput): Promise<ExtractTraineeDataOutput> {
  return extractTraineeDataFlow(input);
}

const prompt = ai.definePrompt({
  name: 'extractTraineeDataPrompt',
  input: {schema: ExtractTraineeDataInputSchema},
  output: {schema: ExtractTraineeDataOutputSchema},
  prompt: `You are an expert data entry assistant. 
Your task is to look at the provided image (which could be an ID card, a driver's license, or a handwritten/printed list) and extract personal information for one or more trainees.

Extracted data should include:
- Full Name
- Fiscal Code (if legible)
- Birth Place
- Birth Date (standardize to YYYY-MM-DD)
- Email and Phone (if present)

Photo: {{media url=imageDataUri}}

If you see multiple people, extract all of them into the list. If some data is missing or illegible, leave it blank.`,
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
