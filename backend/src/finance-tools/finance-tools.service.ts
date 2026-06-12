import { Injectable, Logger } from '@nestjs/common';
import { tool } from '@langchain/core/tools';
import type { StructuredToolInterface } from '@langchain/core/tools';
import { z } from 'zod';
import { TransactionsService } from '../transactions/transactions.service';

@Injectable()
export class FinanceToolsService {
  private readonly logger = new Logger(FinanceToolsService.name);

  constructor(private readonly transactionsService: TransactionsService) {}

  private async runTool<T>(
    name: string,
    args: Record<string, unknown>,
    fn: () => Promise<T>,
  ): Promise<string> {
    this.logger.log(`Tool call: ${name}(${JSON.stringify(args)})`);

    const result = await fn();
    const output = JSON.stringify(result);

    this.logger.log(`Tool result: ${name} → ${output}`);

    return output;
  }

  getTools(): StructuredToolInterface[] {
    return [
      tool(
        async ({ startDate, endDate }) =>
          this.runTool('get_transactions_by_date_range', { startDate, endDate }, () =>
            this.transactionsService.getByDateRange(startDate, endDate),
          ),
        {
          name: 'get_transactions_by_date_range',
          description:
            'Get all transactions between two dates (inclusive). Dates must be ISO format YYYY-MM-DD.',
          schema: z.object({
            startDate: z.string().describe('Start date in YYYY-MM-DD format'),
            endDate: z.string().describe('End date in YYYY-MM-DD format'),
          }),
        },
      ),
      tool(
        async ({ startDate, endDate }) =>
          this.runTool('get_spending_by_category', { startDate, endDate }, () =>
            this.transactionsService.getSpendingByCategory(startDate, endDate),
          ),
        {
          name: 'get_spending_by_category',
          description:
            'Get total spending grouped by category for a date range. Returns positive spending amounts.',
          schema: z.object({
            startDate: z.string().describe('Start date in YYYY-MM-DD format'),
            endDate: z.string().describe('End date in YYYY-MM-DD format'),
          }),
        },
      ),
      tool(
        async ({ startDate, endDate, limit }) =>
          this.runTool(
            'get_largest_transactions',
            { startDate, endDate, limit: limit ?? 10 },
            () =>
              this.transactionsService.getLargestTransactions(
                startDate,
                endDate,
                limit ?? 10,
              ),
          ),
        {
          name: 'get_largest_transactions',
          description:
            'Get the largest expense transactions in a date range, ordered by amount descending.',
          schema: z.object({
            startDate: z.string().describe('Start date in YYYY-MM-DD format'),
            endDate: z.string().describe('End date in YYYY-MM-DD format'),
            limit: z
              .number()
              .optional()
              .describe('Maximum number of transactions to return (default 10)'),
          }),
        },
      ),
      tool(
        async () =>
          this.runTool('get_recurring_subscriptions', {}, () =>
            this.transactionsService.getRecurringSubscriptions(),
          ),
        {
          name: 'get_recurring_subscriptions',
          description:
            'Detect recurring monthly charges (same merchant and amount appearing in 3+ months).',
          schema: z.object({}),
        },
      ),
      tool(
        async ({ months }) =>
          this.runTool('get_monthly_spending_summary', { months: months ?? 6 }, () =>
            this.transactionsService.getMonthlySpendingSummary(months ?? 6),
          ),
        {
          name: 'get_monthly_spending_summary',
          description:
            'Get per-month spending, income, and net totals for the last N months.',
          schema: z.object({
            months: z
              .number()
              .optional()
              .describe('Number of months to include (default 6)'),
          }),
        },
      ),
      tool(
        async ({ query }) =>
          this.runTool('search_transactions', { query }, () =>
            this.transactionsService.searchTransactions(query),
          ),
        {
          name: 'search_transactions',
          description:
            'Search transactions by merchant name, description, or category (case-insensitive).',
          schema: z.object({
            query: z.string().describe('Search text'),
          }),
        },
      ),
    ];
  }
}
