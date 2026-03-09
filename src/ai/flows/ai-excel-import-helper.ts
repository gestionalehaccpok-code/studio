'use server';
/**
 * @fileOverview AI agent for processing raw Excel row data and mapping it to a Client entity.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExcelRowInputSchema = z.object({
  rawData: z.any().describe('The raw JSON object representing a row from an Excel file.'),
});
export type ExcelRowInput = z.infer<typeof ExcelRowInputSchema>;

const ProcessedClientOutputSchema = z.object({
  name: z.string().describe('Company name'),
  vatNumber: z.string().describe('VAT Number or Tax Code'),
  legalRepresentative: z.string().optional().describe('Name of the legal representative'),
  address: z.string().optional().describe('Operating address'),
  city: z.string().optional().describe('Operating city'),
  province: z.string().optional().describe('2-letter province code'),
  email: z.string().describe('Primary email address'),
  phone: z.string().optional().describe('Phone number'),
  pec: z.string().optional().describe('PEC email'),
  sdi: z.string().optional().describe('SDI code'),
});
export type ProcessedClientOutput = z.infer<typeof ProcessedClientOutputSchema>;

// Internal schema for prompt input
const PromptInputSchema = z.object({
  rowJson: z.string().describe('JSON string of the row data'),
});

export async function processExcelRow(input: ExcelRowInput): Promise<ProcessedClientOutput> {
  return processExcelRowFlow(input);
}

const prompt = ai.definePrompt({
  name: 'processExcelRowPrompt',
  input: {schema: PromptInputSchema},
  output: {schema: ProcessedClientOutputSchema},
  prompt: `You are an expert data migration specialist. 
Your task is to analyze a raw row of data from an Excel export and extract structured company information.

The input is a JSON object representing one row:
{{{rowJson}}}

Please map the fields correctly:
- "name" should be the Company Name (Ragione Sociale).
- "vatNumber" should be the P.IVA or Codice Fiscale.
- "address", "city", "province" should be the main operating site details.
- "email" must be a valid email.
- "pec" and "sdi" should be extracted if present.

If values are missing but can be inferred, do so. Standardize the province to 2 uppercase letters (e.g., "Milano" -> "MI").
If the row is clearly not a client record (e.g., a header or empty), try to extract what you can or return the best guess.`,
});

const processExcelRowFlow = ai.defineFlow(
  {
    name: 'processExcelRowFlow',
    inputSchema: ExcelRowInputSchema,
    outputSchema: ProcessedClientOutputSchema,
  },
  async input => {
    // Stringify the data here in the logic to ensure a plain string is sent to the prompt
    // We sanitize again just to be safe
    const sanitizedData = JSON.parse(JSON.stringify(input.rawData));
    const rowJson = JSON.stringify(sanitizedData);
    const {output} = await prompt({ rowJson });
    return output!;
  }
);
