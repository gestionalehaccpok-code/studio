'use server';
/**
 * @fileOverview This file provides a Genkit flow for intelligently populating inspection report templates.
 *
 * - populateInspectionReport - A function that handles the population of an inspection report.
 * - InspectionReportPopulatorInput - The input type for the populateInspectionReport function.
 * - InspectionReportPopulatorOutput - The return type for the populateInspectionReport function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

// Input schema for the public facing function and flow
const InspectionReportPopulatorInputSchema = z.object({
  reportDetails: z.string().describe('Key details or notes to use for populating the inspection report.'),
});
export type InspectionReportPopulatorInput = z.infer<typeof InspectionReportPopulatorInputSchema>;

// Output schema for the public facing function and flow
const InspectionReportPopulatorOutputSchema = z.object({
  populatedReport: z.string().describe('The intelligently populated inspection report based on the provided details.'),
});
export type InspectionReportPopulatorOutput = z.infer<typeof InspectionReportPopulatorOutputSchema>;

// Internal schema for the prompt's input, including dynamically added fields like current date
const PromptInputSchema = InspectionReportPopulatorInputSchema.extend({
  currentDate: z.string().describe('The current date in a human-readable format.'),
});

// Wrapper function
export async function populateInspectionReport(input: InspectionReportPopulatorInput): Promise<InspectionReportPopulatorOutput> {
  return inspectionReportPopulatorFlow(input);
}

// Prompt definition
const inspectionReportPrompt = ai.definePrompt({
  name: 'inspectionReportPopulatorPrompt',
  input: { schema: PromptInputSchema }, // Use the extended schema for prompt input
  output: { schema: InspectionReportPopulatorOutputSchema },
  prompt: `You are an AI assistant specialized in generating comprehensive inspection reports.
Your task is to take the provided key details and notes and use them to intelligently populate a standardized inspection report template. Ensure all critical information is accurately captured and presented in a professional manner.

Here is the standardized inspection report template to follow:

---
INSPECTION REPORT
-----------------

Date: {{{currentDate}}}
Inspector: AI Assistant
Report ID: [Automatically generated or left blank if not specified]

1.  **Client/Project Information:**
    -   Client Name: [Extract or infer from details, otherwise leave generic]
    -   Project/Contract ID: [Extract or infer from details, otherwise leave generic]
    -   Location of Inspection: [Extract or infer from details, otherwise leave generic]

2.  **Inspection Overview:**
    -   Purpose of Inspection: [Extract or infer from details, e.g., routine check, follow-up, complaint resolution]
    -   Scope of Inspection: [Extract or infer from details, e.g., entire facility, specific equipment, area]
    -   Date of Last Inspection (if applicable): [Extract or infer from details, otherwise N/A]

3.  **Observation Summary:**
    -   Provide a concise summary of the overall condition and key observations made during the inspection. Focus on critical findings based on the details below.

4.  **Detailed Findings:**
    -   Elaborate on each observation. Use bullet points or numbered lists for clarity.
    -   Include specific details, measurements, and evidence where available, extracted from the details below.
    -   Categorize findings (e.g., Compliant, Non-Compliant, Observation, Recommendation).

5.  **Recommendations & Corrective Actions:**
    -   Based on the findings, suggest clear, actionable recommendations for improvement or corrective actions required.
    -   Include a proposed timeline for completion if possible.

6.  **Conclusion:**
    -   Summarize the main outcomes of the inspection and next steps.
    -   Provide an overall assessment of compliance or condition.

---

Use the following details and notes to populate the report. Be thorough and professional.
Details: "{{{reportDetails}}}"

Generate the complete populated inspection report, ensuring it adheres to the structure provided above.
`
});

// Flow definition
const inspectionReportPopulatorFlow = ai.defineFlow(
  {
    name: 'inspectionReportPopulatorFlow',
    inputSchema: InspectionReportPopulatorInputSchema,
    outputSchema: InspectionReportPopulatorOutputSchema,
  },
  async (input) => {
    // Inject current date into the prompt input
    const currentDate = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const promptInput = {
      reportDetails: input.reportDetails,
      currentDate: currentDate,
    };

    const { output } = await inspectionReportPrompt(promptInput);

    if (!output) {
      throw new Error('Failed to generate inspection report.');
    }

    // The prompt output is already parsed into the InspectionReportPopulatorOutputSchema
    return output;
  }
);
