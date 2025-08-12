import { z } from 'zod';

export const HoldingSchema = z.object({
  symbol: z.string().min(1).max(10),
  companyName: z.string().min(1),
  shares: z.number().positive(),
  averageCost: z.number().positive(),
  currentPrice: z.number().positive(),
  marketValue: z.number().positive(),
  costBasis: z.number().positive(),
  unrealizedGain: z.number(),
  unrealizedGainPercent: z.number(),
  dayChange: z.number(),
  dayChangePercent: z.number(),
  sector: z.string(),
  purchaseDate: z.date(),
  lastUpdated: z.date(),
});

export const PerformanceMetricsSchema = z.object({
  totalReturn: z.number(),
  totalReturnPercent: z.number(),
  dayReturn: z.number(),
  dayReturnPercent: z.number(),
  weekReturn: z.number(),
  weekReturnPercent: z.number(),
  monthReturn: z.number(),
  monthReturnPercent: z.number(),
  yearReturn: z.number(),
  yearReturnPercent: z.number(),
  annualizedReturn: z.number(),
  volatility: z.number().nonnegative(),
  sharpeRatio: z.number().optional(),
  maxDrawdown: z.number().nonpositive(),
  beta: z.number().optional(),
  alpha: z.number().optional(),
});

export const PortfolioAllocationSchema = z.object({
  cash: z.number().nonnegative(),
  stocks: z.number().nonnegative(),
  bonds: z.number().nonnegative().default(0),
  commodities: z.number().nonnegative().default(0),
  crypto: z.number().nonnegative().default(0),
  other: z.number().nonnegative().default(0),
});

export const SectorAllocationSchema = z.object({
  technology: z.number().nonnegative().default(0),
  healthcare: z.number().nonnegative().default(0),
  financials: z.number().nonnegative().default(0),
  consumerDiscretionary: z.number().nonnegative().default(0),
  communicationServices: z.number().nonnegative().default(0),
  industrials: z.number().nonnegative().default(0),
  consumerStaples: z.number().nonnegative().default(0),
  energy: z.number().nonnegative().default(0),
  utilities: z.number().nonnegative().default(0),
  realEstate: z.number().nonnegative().default(0),
  materials: z.number().nonnegative().default(0),
});

export const PortfolioSchema = z.object({
  portfolioId: z.string().uuid(),
  userId: z.string().uuid(),
  name: z.string().min(1),
  description: z.string().optional(),
  totalValue: z.number().nonnegative(),
  cashBalance: z.number().nonnegative(),
  investedAmount: z.number().nonnegative(),
  holdings: z.array(HoldingSchema),
  performance: PerformanceMetricsSchema,
  allocation: PortfolioAllocationSchema,
  sectorAllocation: SectorAllocationSchema,
  riskLevel: z.enum(['low', 'medium', 'high']),
  objective: z.enum([
    'growth',
    'income',
    'balanced',
    'conservative',
    'aggressive'
  ]),
  createdAt: z.date(),
  updatedAt: z.date(),
  isActive: z.boolean().default(true),
  rebalanceNeeded: z.boolean().default(false),
  lastRebalanceDate: z.date().optional(),
});

export const PortfolioSummarySchema = z.object({
  portfolioId: z.string().uuid(),
  name: z.string(),
  totalValue: z.number().nonnegative(),
  dayChange: z.number(),
  dayChangePercent: z.number(),
  totalReturn: z.number(),
  totalReturnPercent: z.number(),
  holdingsCount: z.number().nonnegative(),
  lastUpdated: z.date(),
});

export type Holding = z.infer<typeof HoldingSchema>;
export type PerformanceMetrics = z.infer<typeof PerformanceMetricsSchema>;
export type PortfolioAllocation = z.infer<typeof PortfolioAllocationSchema>;
export type SectorAllocation = z.infer<typeof SectorAllocationSchema>;
export type Portfolio = z.infer<typeof PortfolioSchema>;
export type PortfolioSummary = z.infer<typeof PortfolioSummarySchema>;