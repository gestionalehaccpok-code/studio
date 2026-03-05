'use server';
/**
 * @fileOverview An AI assistant for suggesting standardized contract clauses.
 *
 * - suggestContractClauses - A function that handles the suggestion of contract clauses.
 * - SuggestContractClausesInput - The input type for the suggestContractClauses function.
 * - SuggestContractClausesOutput - The return type for the suggestContractClauses function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestContractClausesInputSchema = z.object({
  contractType: z
    .string()
    .describe('The type of contract (e.g., "Service Agreement", "NDA", "Lease Agreement").'),
  context: z
    .string()
    .describe(
      "A detailed description of the contract's specific terms, parties, and purpose."
    ),
});
export type SuggestContractClausesInput = z.infer<
  typeof SuggestContractClausesInputSchema
>;

const SuggestContractClausesOutputSchema = z.object({
  suggestedClauses: z
    .array(z.string())
    .describe(
      'An array of standardized contract clauses relevant to the contract type and context.'
    ),
});
export type SuggestContractClausesOutput = z.infer<
  typeof SuggestContractClausesOutputSchema
>;

export async function suggestContractClauses(
  input: SuggestContractClausesInput
): Promise<SuggestContractClausesOutput> {
  return suggestContractClausesFlow(input);
}

const suggestContractClausesPrompt = ai.definePrompt({
  name: 'suggestContractClausesPrompt',
  input: {schema: SuggestContractClausesInputSchema},
  output: {schema: SuggestContractClausesOutputSchema},
  prompt: `You are an AI assistant specialized in contract law and drafting. Your task is to suggest standardized contract clauses based on the provided contract type and context. The goal is to ensure consistency and compliance in drafting new contracts.

Consider the following information:

Contract Type: {{{contractType}}}
Context: {{{context}}}

Based on this information, provide an array of suggested standardized contract clauses. Each clause should be a complete and legally sound statement.`,
});

const suggestContractClausesFlow = ai.defineFlow(
  {
    name: 'suggestContractClausesFlow',
    inputSchema: SuggestContractClausesInputSchema,
    outputSchema: SuggestContractClausesOutputSchema,
  },
  async input => {
    const {output} = await suggestContractClausesPrompt(input);
    return output!;
  }
);
