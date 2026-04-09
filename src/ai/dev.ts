import { config } from 'dotenv';
config();

import '@/ai/flows/ai-contract-clause-suggester.ts';
import '@/ai/flows/ai-inspection-report-populator.ts';
import '@/ai/flows/ai-trainee-data-extractor.ts';
import '@/ai/flows/ai-client-data-extractor.ts';
import '@/ai/flows/ai-excel-import-helper.ts';
import '@/ai/flows/ai-data-assistant.ts';
import '@/ai/flows/ai-schedule-reconciler.ts';
