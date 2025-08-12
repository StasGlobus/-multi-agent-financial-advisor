import { z } from 'zod';

export const TransactionSchema = z.object({
  transactionId: z.string().uuid(),
  portfolioId: z.string().uuid(),
  userId: z.string().uuid(),
  type: z.enum(['buy', 'sell', 'dividend', 'split', 'deposit', 'withdrawal']),
  symbol: z.string().min(1).max(10).optional(), // Optional for deposits/withdrawals
  companyName: z.string().optional(),
  quantity: z.number().optional(), // Not applicable for deposits/withdrawals
  price: z.number().positive().optional(), // Price per share for buy/sell
  totalAmount: z.number(), // Can be negative for sells/withdrawals
  fees: z.number().nonnegative().default(0),
  netAmount: z.number(), // Total amount after fees
  executedAt: z.date(),
  settlementDate: z.date(),
  orderId: z.string().optional(),
  status: z.enum(['pending', 'executed', 'cancelled', 'failed']).default('executed'),
  notes: z.string().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const OrderSchema = z.object({
  orderId: z.string().uuid(),
  portfolioId: z.string().uuid(),
  userId: z.string().uuid(),
  type: z.enum(['market', 'limit', 'stop', 'stop_limit']),
  side: z.enum(['buy', 'sell']),
  symbol: z.string().min(1).max(10),
  quantity: z.number().positive(),
  price: z.number().positive().optional(), // For limit orders
  stopPrice: z.number().positive().optional(), // For stop orders
  timeInForce: z.enum(['day', 'gtc', 'ioc', 'fok']).default('day'), // Good Till Cancelled, etc.
  status: z.enum(['pending', 'partial', 'filled', 'cancelled', 'rejected']),
  filledQuantity: z.number().nonnegative().default(0),
  averageFillPrice: z.number().positive().optional(),
  remainingQuantity: z.number().nonnegative(),
  createdAt: z.date(),
  updatedAt: z.date(),
  expiresAt: z.date().optional(),
  cancelledAt: z.date().optional(),
  rejectionReason: z.string().optional(),
});

export const TradeSchema = z.object({
  tradeId: z.string().uuid(),
  orderId: z.string().uuid(),
  portfolioId: z.string().uuid(),
  symbol: z.string().min(1).max(10),
  side: z.enum(['buy', 'sell']),
  quantity: z.number().positive(),
  price: z.number().positive(),
  amount: z.number().positive(),
  executedAt: z.date(),
  commission: z.number().nonnegative().default(0),
  venue: z.string().optional(),
});

export const DividendSchema = z.object({
  dividendId: z.string().uuid(),
  portfolioId: z.string().uuid(),
  symbol: z.string().min(1).max(10),
  companyName: z.string(),
  sharesHeld: z.number().positive(),
  dividendPerShare: z.number().positive(),
  totalDividend: z.number().positive(),
  paymentDate: z.date(),
  exDividendDate: z.date(),
  recordDate: z.date(),
  declarationDate: z.date(),
  dividendType: z.enum(['regular', 'special', 'qualified', 'non_qualified']),
  taxWithholding: z.number().nonnegative().default(0),
  netDividend: z.number().positive(),
  createdAt: z.date(),
});

export const TransactionSummarySchema = z.object({
  period: z.enum(['day', 'week', 'month', 'quarter', 'year']),
  startDate: z.date(),
  endDate: z.date(),
  totalBuys: z.number().nonnegative(),
  totalSells: z.number().nonnegative(),
  buyVolume: z.number().nonnegative(),
  sellVolume: z.number().nonnegative(),
  netVolume: z.number(),
  totalFees: z.number().nonnegative(),
  totalDividends: z.number().nonnegative(),
  netCashFlow: z.number(),
  transactionCount: z.number().nonnegative(),
});

export type Transaction = z.infer<typeof TransactionSchema>;
export type Order = z.infer<typeof OrderSchema>;
export type Trade = z.infer<typeof TradeSchema>;
export type Dividend = z.infer<typeof DividendSchema>;
export type TransactionSummary = z.infer<typeof TransactionSummarySchema>;