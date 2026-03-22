'use server';

/**
 * @fileOverview Detects suspicious transactions between two accounts using generative AI.
 *
 * - detectSuspiciousTransactions - A function that analyzes transactions for suspicious activity.
 * - DetectSuspiciousTransactionsInput - The input type for the detectSuspiciousTransactions function.
 * - DetectSuspiciousTransactionsOutput - The return type for the detectSuspiciousTransactions function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DetectSuspiciousTransactionsInputSchema = z.object({
  senderAccountId: z.string().describe('The ID of the sender account.'),
  receiverAccountId: z.string().describe('The ID of the receiver account.'),
  amount: z.number().describe('The amount being transferred.'),
  transactionHistory: z.string().describe('The transaction history between the two accounts.'),
});
export type DetectSuspiciousTransactionsInput = z.infer<typeof DetectSuspiciousTransactionsInputSchema>;

const DetectSuspiciousTransactionsOutputSchema = z.object({
  isSuspicious: z.boolean().describe('Whether the transaction is considered suspicious.'),
  reason: z.string().describe('The reason why the transaction is suspicious, if applicable.'),
});
export type DetectSuspiciousTransactionsOutput = z.infer<typeof DetectSuspiciousTransactionsOutputSchema>;

export async function detectSuspiciousTransactions(input: DetectSuspiciousTransactionsInput): Promise<DetectSuspiciousTransactionsOutput> {
  return detectSuspiciousTransactionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'detectSuspiciousTransactionsPrompt',
  input: {schema: DetectSuspiciousTransactionsInputSchema},
  output: {schema: DetectSuspiciousTransactionsOutputSchema},
  prompt: `You are an expert in fraud detection for financial transactions.

You are provided with information about a transaction between two accounts, including the sender account ID, receiver account ID, the amount being transferred, and the transaction history between the two accounts.

Based on this information, determine if the transaction is suspicious. If it is, explain why. Provide your response as a JSON object with the following format:
\n{"isSuspicious": true/false, "reason": "reason for suspicion"}
\nHere is the transaction information:
\nSender Account ID: {{{senderAccountId}}}
Receiver Account ID: {{{receiverAccountId}}}
Amount: {{{amount}}}
Transaction History: {{{transactionHistory}}}`,
});

const detectSuspiciousTransactionsFlow = ai.defineFlow(
  {
    name: 'detectSuspiciousTransactionsFlow',
    inputSchema: DetectSuspiciousTransactionsInputSchema,
    outputSchema: DetectSuspiciousTransactionsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
