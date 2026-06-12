import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from './transaction.entity';

export type TransactionRecord = {
  id: string;
  date: string;
  merchant: string;
  amount: number;
  category: string;
  account: string;
  description: string | null;
};

export type CategorySpending = {
  category: string;
  total: number;
  transactionCount: number;
};

export type MonthlySpending = {
  month: string;
  totalSpending: number;
  totalIncome: number;
  net: number;
  transactionCount: number;
};

export type RecurringSubscription = {
  merchant: string;
  amount: number;
  category: string;
  frequency: string;
  occurrences: number;
  months: string[];
};

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
  ) {}

  private toRecord(transaction: Transaction): TransactionRecord {
    return {
      id: transaction.id,
      date: transaction.date,
      merchant: transaction.merchant,
      amount: Number(transaction.amount),
      category: transaction.category,
      account: transaction.account,
      description: transaction.description,
    };
  }

  async getByDateRange(
    startDate: string,
    endDate: string,
  ): Promise<TransactionRecord[]> {
    const transactions = await this.transactionRepository
      .createQueryBuilder('t')
      .where('t.date BETWEEN :startDate AND :endDate', { startDate, endDate })
      .orderBy('t.date', 'DESC')
      .getMany();

    return transactions.map((t) => this.toRecord(t));
  }

  async getSpendingByCategory(
    startDate: string,
    endDate: string,
  ): Promise<CategorySpending[]> {
    const rows = await this.transactionRepository
      .createQueryBuilder('t')
      .select('t.category', 'category')
      .addSelect('SUM(t.amount)', 'total')
      .addSelect('COUNT(*)', 'transactionCount')
      .where('t.date BETWEEN :startDate AND :endDate', { startDate, endDate })
      .andWhere('t.amount < 0')
      .groupBy('t.category')
      .orderBy('total', 'ASC')
      .getRawMany<{ category: string; total: string; transactionCount: string }>();

    return rows.map((row) => ({
      category: row.category,
      total: Math.abs(Number(row.total)),
      transactionCount: Number(row.transactionCount),
    }));
  }

  async getLargestTransactions(
    startDate: string,
    endDate: string,
    limit = 10,
  ): Promise<TransactionRecord[]> {
    const transactions = await this.transactionRepository
      .createQueryBuilder('t')
      .where('t.date BETWEEN :startDate AND :endDate', { startDate, endDate })
      .andWhere('t.amount < 0')
      .orderBy('ABS(t.amount)', 'DESC')
      .limit(limit)
      .getMany();

    return transactions.map((t) => this.toRecord(t));
  }

  async getRecurringSubscriptions(): Promise<RecurringSubscription[]> {
    const rows = await this.transactionRepository
      .createQueryBuilder('t')
      .select('t.merchant', 'merchant')
      .addSelect('t.amount', 'amount')
      .addSelect('t.category', 'category')
      .addSelect("TO_CHAR(t.date, 'YYYY-MM')", 'month')
      .addSelect('COUNT(*)', 'count')
      .where('t.amount < 0')
      .groupBy('t.merchant')
      .addGroupBy('t.amount')
      .addGroupBy('t.category')
      .addGroupBy("TO_CHAR(t.date, 'YYYY-MM')")
      .getRawMany<{
        merchant: string;
        amount: string;
        category: string;
        month: string;
        count: string;
      }>();

    const grouped = new Map<
      string,
      {
        merchant: string;
        amount: number;
        category: string;
        months: Set<string>;
        occurrences: number;
      }
    >();

    for (const row of rows) {
      const key = `${row.merchant}|${row.amount}`;
      const existing = grouped.get(key);

      if (existing) {
        existing.months.add(row.month);
        existing.occurrences += Number(row.count);
      } else {
        grouped.set(key, {
          merchant: row.merchant,
          amount: Number(row.amount),
          category: row.category,
          months: new Set([row.month]),
          occurrences: Number(row.count),
        });
      }
    }

    return [...grouped.values()]
      .filter((item) => item.months.size >= 3)
      .map((item) => ({
        merchant: item.merchant,
        amount: item.amount,
        category: item.category,
        frequency: 'monthly',
        occurrences: item.occurrences,
        months: [...item.months].sort(),
      }))
      .sort((a, b) => a.merchant.localeCompare(b.merchant));
  }

  async getMonthlySpendingSummary(months = 6): Promise<MonthlySpending[]> {
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - (months - 1));
    startDate.setDate(1);
    const startDateStr = startDate.toISOString().slice(0, 10);

    const rows = await this.transactionRepository
      .createQueryBuilder('t')
      .select("TO_CHAR(t.date, 'YYYY-MM')", 'month')
      .addSelect(
        'SUM(CASE WHEN t.amount < 0 THEN t.amount ELSE 0 END)',
        'totalSpending',
      )
      .addSelect(
        'SUM(CASE WHEN t.amount > 0 THEN t.amount ELSE 0 END)',
        'totalIncome',
      )
      .addSelect('SUM(t.amount)', 'net')
      .addSelect('COUNT(*)', 'transactionCount')
      .where('t.date >= :startDate', { startDate: startDateStr })
      .groupBy("TO_CHAR(t.date, 'YYYY-MM')")
      .orderBy('month', 'ASC')
      .getRawMany<{
        month: string;
        totalSpending: string;
        totalIncome: string;
        net: string;
        transactionCount: string;
      }>();

    return rows.map((row) => ({
      month: row.month,
      totalSpending: Math.abs(Number(row.totalSpending)),
      totalIncome: Number(row.totalIncome),
      net: Number(row.net),
      transactionCount: Number(row.transactionCount),
    }));
  }

  async searchTransactions(query: string): Promise<TransactionRecord[]> {
    const pattern = `%${query}%`;
    const transactions = await this.transactionRepository
      .createQueryBuilder('t')
      .where('t.merchant ILIKE :pattern', { pattern })
      .orWhere('t.description ILIKE :pattern', { pattern })
      .orWhere('t.category ILIKE :pattern', { pattern })
      .orderBy('t.date', 'DESC')
      .limit(50)
      .getMany();

    return transactions.map((t) => this.toRecord(t));
  }
}
