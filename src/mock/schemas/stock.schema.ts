import { z } from 'zod';

export const MarketDataSchema = z.object({
  symbol: z.string().min(1).max(10),
  companyName: z.string().min(1),
  exchange: z.enum(['NASDAQ', 'NYSE', 'AMEX', 'OTC']),
  sector: z.enum([
    'Technology',
    'Healthcare',
    'Financials',
    'Consumer Discretionary',
    'Communication Services',
    'Industrials',
    'Consumer Staples',
    'Energy',
    'Utilities',
    'Real Estate',
    'Materials'
  ]),
  price: z.number().positive(),
  previousClose: z.number().positive(),
  change: z.number(),
  changePercent: z.number(),
  volume: z.number().nonnegative(),
  averageVolume: z.number().positive(),
  marketCap: z.number().positive(),
  peRatio: z.number().positive().optional(),
  dividendYield: z.number().nonnegative().optional(),
  high52Week: z.number().positive(),
  low52Week: z.number().positive(),
  beta: z.number().optional(),
  eps: z.number().optional(),
  timestamp: z.date(),
  isActive: z.boolean().default(true),
});

export const StockQuoteSchema = z.object({
  symbol: z.string().min(1).max(10),
  price: z.number().positive(),
  bid: z.number().positive(),
  ask: z.number().positive(),
  bidSize: z.number().nonnegative(),
  askSize: z.number().nonnegative(),
  volume: z.number().nonnegative(),
  timestamp: z.date(),
});

export const PriceHistorySchema = z.object({
  symbol: z.string().min(1).max(10),
  date: z.date(),
  open: z.number().positive(),
  high: z.number().positive(),
  low: z.number().positive(),
  close: z.number().positive(),
  volume: z.number().nonnegative(),
  adjustedClose: z.number().positive(),
});

export const TrendAnalysisSchema = z.object({
  symbol: z.string().min(1).max(10),
  trend: z.enum(['bullish', 'bearish', 'neutral']),
  strength: z.enum(['weak', 'moderate', 'strong']),
  timeframe: z.enum(['1d', '1w', '1m', '3m', '6m', '1y']),
  indicators: z.object({
    sma20: z.number().positive().optional(),
    sma50: z.number().positive().optional(),
    sma200: z.number().positive().optional(),
    rsi: z.number().min(0).max(100).optional(),
    macd: z.number().optional(),
  }),
  analysis: z.string().optional(),
  confidence: z.number().min(0).max(1),
  lastUpdated: z.date(),
});

export type MarketData = z.infer<typeof MarketDataSchema>;
export type StockQuote = z.infer<typeof StockQuoteSchema>;
export type PriceHistory = z.infer<typeof PriceHistorySchema>;
export type TrendAnalysis = z.infer<typeof TrendAnalysisSchema>;