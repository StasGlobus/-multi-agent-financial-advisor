import { z } from 'zod';

export const AlertSchema = z.object({
  alertId: z.string().uuid(),
  userId: z.string().uuid(),
  portfolioId: z.string().uuid().optional(),
  type: z.enum([
    'price_alert',
    'volume_alert',
    'portfolio_alert',
    'news_alert',
    'earnings_alert',
    'dividend_alert',
    'rebalance_alert',
    'risk_alert',
    'system_alert'
  ]),
  severity: z.enum(['info', 'warning', 'critical', 'success']),
  title: z.string().min(1),
  message: z.string().min(1),
  symbol: z.string().max(10).optional(),
  companyName: z.string().optional(),
  triggerValue: z.number().optional(),
  currentValue: z.number().optional(),
  threshold: z.number().optional(),
  condition: z.enum(['above', 'below', 'equals', 'change']).optional(),
  isRead: z.boolean().default(false),
  isActive: z.boolean().default(true),
  isPersistent: z.boolean().default(false), // Whether alert stays until manually dismissed
  triggeredAt: z.date(),
  expiresAt: z.date().optional(),
  acknowledgedAt: z.date().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
  metadata: z.record(z.any()).optional(), // Additional context data
});

export const AlertRuleSchema = z.object({
  ruleId: z.string().uuid(),
  userId: z.string().uuid(),
  portfolioId: z.string().uuid().optional(),
  name: z.string().min(1),
  description: z.string().optional(),
  type: z.enum([
    'price_above',
    'price_below',
    'price_change',
    'volume_spike',
    'portfolio_value',
    'portfolio_change',
    'position_size',
    'risk_level'
  ]),
  symbol: z.string().max(10).optional(),
  condition: z.object({
    operator: z.enum(['>', '<', '>=', '<=', '==', '!=', 'change_up', 'change_down']),
    value: z.number(),
    timeframe: z.enum(['1m', '5m', '15m', '1h', '1d']).optional(),
  }),
  isEnabled: z.boolean().default(true),
  notificationMethods: z.array(z.enum(['email', 'push', 'sms'])),
  frequency: z.enum(['once', 'daily', 'every_trigger']).default('once'),
  lastTriggered: z.date().optional(),
  triggerCount: z.number().nonnegative().default(0),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const NotificationSchema = z.object({
  notificationId: z.string().uuid(),
  userId: z.string().uuid(),
  alertId: z.string().uuid().optional(),
  type: z.enum(['email', 'push', 'sms', 'in_app']),
  recipient: z.string(), // email, phone, or user ID for in-app
  subject: z.string().optional(),
  content: z.string(),
  status: z.enum(['pending', 'sent', 'delivered', 'failed', 'bounced']),
  sentAt: z.date().optional(),
  deliveredAt: z.date().optional(),
  failureReason: z.string().optional(),
  retryCount: z.number().nonnegative().default(0),
  maxRetries: z.number().nonnegative().default(3),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const MarketAlertSchema = z.object({
  marketAlertId: z.string().uuid(),
  type: z.enum([
    'market_open',
    'market_close',
    'market_volatility',
    'sector_news',
    'economic_indicator',
    'earnings_calendar',
    'dividend_calendar',
    'stock_split',
    'ipo_announcement'
  ]),
  severity: z.enum(['info', 'warning', 'critical']),
  title: z.string().min(1),
  description: z.string(),
  affectedSymbols: z.array(z.string()).optional(),
  affectedSectors: z.array(z.string()).optional(),
  marketImpact: z.enum(['minimal', 'moderate', 'significant', 'major']).optional(),
  publishedAt: z.date(),
  expiresAt: z.date().optional(),
  source: z.string().optional(),
  url: z.string().url().optional(),
  tags: z.array(z.string()).optional(),
});

export const AlertSummarySchema = z.object({
  userId: z.string().uuid(),
  unreadCount: z.number().nonnegative(),
  criticalCount: z.number().nonnegative(),
  warningCount: z.number().nonnegative(),
  infoCount: z.number().nonnegative(),
  todayCount: z.number().nonnegative(),
  weekCount: z.number().nonnegative(),
  activeRulesCount: z.number().nonnegative(),
  lastAlertAt: z.date().optional(),
});

export type Alert = z.infer<typeof AlertSchema>;
export type AlertRule = z.infer<typeof AlertRuleSchema>;
export type Notification = z.infer<typeof NotificationSchema>;
export type MarketAlert = z.infer<typeof MarketAlertSchema>;
export type AlertSummary = z.infer<typeof AlertSummarySchema>;