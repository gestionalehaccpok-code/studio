'use server';
/**
 * @fileOverview AI agent for extracting company/client data from images of business cards or documents (including PDFs).
 *
 * - extractClientData - Handles the extraction process.
 * - ExtractClientDataInput - Input containing image or PDF data.
 * - ExtractClientDataOutput - Extracted client info.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExtractClientDataInputSchema = z.object({
  imageDataUri: z.string().describe("A photo or a PDF of a business card, invoice, or company document as a data URI. Expected format: 'data:<mimetype>;base64,<encoded_data>'."),
});
export type ExtractClientDataInput = z.infer<typeof ExtractClientDataInputSchema>;

const ExtractClientDataOutputSchema = z.object({
  name: z.string().optional().describe('Company name (Ragione Sociale)'),
  vatNumber: z.string().optional().describe('VAT Number (Partita IVA)'),
  legalRepresentative: z.string().optional().describe('Name of the legal representative'),
  address: z.string().optional().describe('Street address'),
  city: z.string().optional().describe('City'),
  province: z.string().optional().describe('Province initials (2 letters, e.g., MI)'),
  email: z.string().optional().describe('Main contact email'),
  phone: z.string().optional().describe('Phone number'),
  pec: z.string().optional().describe('PEC email address'),
  sdi: z.string().optional().describe('SDI electronic invoicing code (7 characters)'),
});
export type ExtractClientDataOutput = z.infer<typeof ExtractClientDataOutputSchema>;

export async function extractClientData(input: ExtractClientDataInput): Promise<ExtractClientDataOutput> {
  return extractClientDataFlow(input);
}

const prompt = ai.definePrompt({
  name: 'extractClientDataPrompt',
  input: {schema: ExtractClientDataInputSchema},
  output: {schema: ExtractClientDataOutputSchema},
  prompt: `You are an expert administrative assistant. 
Your task is to analyze the provided image or PDF document (business card, invoice header, or company document) and extract all relevant business information.

Please focus on:
- Company Name (Ragione Sociale)
- VAT Number (Partita IVA)
- Address details (Street, City, Province)
- Contact details (Email, Phone, PEC)
- SDI code for electronic invoicing

Photo/Document: {{media url=imageDataUri}}

Format the output correctly. For the province, use only the 2-letter abbreviation. If a field is not clearly visible or missing, leave it empty.`,
});

const extractClientDataFlow = ai.defineFlow(
  {
    name: 'extractClientDataFlow',
    inputSchema: ExtractClientDataInputSchema,
    outputSchema: ExtractClientDataOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
