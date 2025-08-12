import { describe, test, expect } from '@jest/globals';
import { 
  UserSchema, 
  UserPreferencesSchema,
  MarketDataSchema,
  StockQuoteSchema,
  PortfolioSchema,
  HoldingSchema,
  TransactionSchema,
  AlertSchema,
  AlertRuleSchema
} from '../../../src/mock/schemas/index.js';
import { TEST_USER, AAPL_MARKET_DATA, BALANCED_PORTFOLIO, BUY_TRANSACTION, PRICE_ALERT } from '../../fixtures/index.js';
import type { User, MarketData, Portfolio, Transaction, Alert } from '../../../src/mock/schemas/index.js';

describe('Mock Data Schemas', () => {
  describe('UserSchema', () => {
    test('should validate valid user data', () => {
      const result = UserSchema.safeParse(TEST_USER);
      
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(TEST_USER);
      }
    });

    test('should reject invalid user data', () => {
      const invalidUser = {
        ...TEST_USER,
        email: 'invalid-email', // Invalid email format
        dateOfBirth: 'not-a-date', // Invalid date
      };
      
      const result = UserSchema.safeParse(invalidUser);
      expect(result.success).toBe(false);
    });

    test('should handle optional fields', () => {
      const minimalUser = {
        id: 'test-id',
        email: 'test@example.com',
        firstName: 'Test',
        lastName: 'User',
        dateOfBirth: new Date(),
        preferences: {
          riskTolerance: 'moderate',
          investmentGoals: ['growth'],
          preferredAssetClasses: ['stocks'],
          timeHorizon: 'long-term',
          notifications: {
            email: true,
            sms: false,
            push: true,
          },
        },
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      const result = UserSchema.safeParse(minimalUser);
      expect(result.success).toBe(true);
    });

    test('should validate user preferences', () => {
      const validPreferences = {
        riskTolerance: 'high',
        investmentGoals: ['growth', 'speculation'],
        preferredAssetClasses: ['stocks', 'crypto'],
        timeHorizon: 'long-term',
        notifications: {
          email: true,
          sms: true,
          push: false,
        },
      };
      
      const result = UserPreferencesSchema.safeParse(validPreferences);
      expect(result.success).toBe(true);
    });

    test('should reject invalid risk tolerance', () => {
      const invalidPreferences = {
        riskTolerance: 'invalid', // Should be 'low', 'moderate', or 'high'
        investmentGoals: ['growth'],
        preferredAssetClasses: ['stocks'],
        timeHorizon: 'long-term',
        notifications: {
          email: true,
          sms: false,
          push: true,
        },
      };
      
      const result = UserPreferencesSchema.safeParse(invalidPreferences);
      expect(result.success).toBe(false);
    });
  });

  describe('MarketDataSchema', () => {
    test('should validate valid market data', () => {
      const result = MarketDataSchema.safeParse(AAPL_MARKET_DATA);
      
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.symbol).toBe(AAPL_MARKET_DATA.symbol);
        expect(result.data.currentPrice).toBe(AAPL_MARKET_DATA.currentPrice);
      }
    });

    test('should reject negative prices', () => {
      const invalidMarketData = {
        ...AAPL_MARKET_DATA,
        currentPrice: -100, // Negative price
        volume: -50000, // Negative volume
      };
      
      const result = MarketDataSchema.safeParse(invalidMarketData);
      expect(result.success).toBe(false);
    });

    test('should validate stock quote data', () => {
      const stockQuote = {
        symbol: 'AAPL',
        price: 175.25,
        change: 1.75,
        changePercent: 1.01,
        volume: 85000000,
        timestamp: new Date(),
      };
      
      const result = StockQuoteSchema.safeParse(stockQuote);
      expect(result.success).toBe(true);
    });

    test('should validate price history data', () => {
      const priceHistory = AAPL_MARKET_DATA.priceHistory;
      
      priceHistory.forEach(entry => {
        expect(entry.date).toBeInstanceOf(Date);
        expect(typeof entry.price).toBe('number');
        expect(typeof entry.volume).toBe('number');
        expect(entry.price).toBeGreaterThan(0);
        expect(entry.volume).toBeGreaterThan(0);
      });
    });
  });

  describe('PortfolioSchema', () => {
    test('should validate valid portfolio data', () => {
      const result = PortfolioSchema.safeParse(BALANCED_PORTFOLIO);
      
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.id).toBe(BALANCED_PORTFOLIO.id);
        expect(result.data.holdings.length).toBe(BALANCED_PORTFOLIO.holdings.length);
      }
    });

    test('should validate holding data', () => {
      const holding = BALANCED_PORTFOLIO.holdings[0];
      
      const result = HoldingSchema.safeParse(holding);
      expect(result.success).toBe(true);
    });

    test('should reject invalid portfolio allocations', () => {
      const invalidPortfolio = {
        ...BALANCED_PORTFOLIO,
        allocation: {
          stocks: 1.5, // > 100%
          bonds: -0.1, // Negative
          cash: 0.1,
        },
      };
      
      const result = PortfolioSchema.safeParse(invalidPortfolio);
      expect(result.success).toBe(false);
    });

    test('should validate performance metrics', () => {
      const performance = BALANCED_PORTFOLIO.performance;
      
      // Performance returns can be negative, but not extremely so
      expect(performance.dailyReturn).toBeGreaterThan(-1); // -100% max loss per day
      expect(performance.weeklyReturn).toBeGreaterThan(-1);
      expect(performance.monthlyReturn).toBeGreaterThan(-1);
      expect(performance.yearlyReturn).toBeGreaterThan(-1);
    });

    test('should validate sector allocations', () => {
      const sectors = BALANCED_PORTFOLIO.sectors;
      
      sectors.forEach(sector => {
        expect(typeof sector.sector).toBe('string');
        expect(sector.sector.length).toBeGreaterThan(0);
        expect(sector.percentage).toBeGreaterThanOrEqual(0);
        expect(sector.percentage).toBeLessThanOrEqual(1);
        expect(sector.value).toBeGreaterThanOrEqual(0);
      });
      
      // Total sector percentages should sum to approximately 1
      const totalPercentage = sectors.reduce((sum, s) => sum + s.percentage, 0);
      expect(totalPercentage).toBeCloseTo(1, 1);
    });
  });

  describe('TransactionSchema', () => {
    test('should validate valid transaction data', () => {
      const result = TransactionSchema.safeParse(BUY_TRANSACTION);
      
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.type).toBe(BUY_TRANSACTION.type);
        expect(result.data.symbol).toBe(BUY_TRANSACTION.symbol);
      }
    });

    test('should reject invalid transaction types', () => {
      const invalidTransaction = {
        ...BUY_TRANSACTION,
        type: 'invalid_type', // Should be 'buy' or 'sell'
      };
      
      const result = TransactionSchema.safeParse(invalidTransaction);
      expect(result.success).toBe(false);
    });

    test('should reject negative quantities and prices', () => {
      const invalidTransaction = {
        ...BUY_TRANSACTION,
        quantity: -10, // Negative quantity
        price: -100, // Negative price
      };
      
      const result = TransactionSchema.safeParse(invalidTransaction);
      expect(result.success).toBe(false);
    });

    test('should validate transaction calculations', () => {
      const transaction = BUY_TRANSACTION;
      
      // Total amount should equal quantity * price
      expect(transaction.totalAmount).toBeCloseTo(transaction.quantity * transaction.price, 2);
      
      // Net amount should include fees
      expect(Math.abs(transaction.netAmount - (transaction.totalAmount + transaction.fees))).toBeLessThan(0.01);
    });
  });

  describe('AlertSchema', () => {
    test('should validate valid alert data', () => {
      const result = AlertSchema.safeParse(PRICE_ALERT);
      
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.type).toBe(PRICE_ALERT.type);
        expect(result.data.condition).toBe(PRICE_ALERT.condition);
      }
    });

    test('should validate alert types', () => {
      const validTypes = ['price_threshold', 'percentage_change', 'volume_spike', 'portfolio_value'];
      
      validTypes.forEach(type => {
        const alert = {
          ...PRICE_ALERT,
          type,
        };
        
        const result = AlertSchema.safeParse(alert);
        expect(result.success).toBe(true);
      });
    });

    test('should validate alert conditions', () => {
      const validConditions = ['above', 'below', 'equals'];
      
      validConditions.forEach(condition => {
        const alert = {
          ...PRICE_ALERT,
          condition,
        };
        
        const result = AlertSchema.safeParse(alert);
        expect(result.success).toBe(true);
      });
    });

    test('should validate alert severity levels', () => {
      const validSeverities = ['low', 'medium', 'high', 'critical'];
      
      validSeverities.forEach(severity => {
        const alert = {
          ...PRICE_ALERT,
          severity,
        };
        
        const result = AlertSchema.safeParse(alert);
        expect(result.success).toBe(true);
      });
    });

    test('should validate notification channels', () => {
      const validChannels = [
        ['email'],
        ['sms'],
        ['push'],
        ['webhook'],
        ['email', 'sms'],
        ['email', 'push', 'sms'],
      ];
      
      validChannels.forEach(channels => {
        const alert = {
          ...PRICE_ALERT,
          channels,
        };
        
        const result = AlertSchema.safeParse(alert);
        expect(result.success).toBe(true);
      });
    });

    test('should reject invalid notification channels', () => {
      const alert = {
        ...PRICE_ALERT,
        channels: ['invalid_channel'],
      };
      
      const result = AlertSchema.safeParse(alert);
      expect(result.success).toBe(false);
    });
  });

  describe('AlertRuleSchema', () => {
    test('should validate alert rule data', () => {
      const alertRule = {
        id: 'rule-001',
        name: 'Apple Price Alert',
        description: 'Alert when AAPL crosses $180',
        conditions: [{
          type: 'price' as const,
          operator: 'gt' as const,
          value: 180,
        }],
        isActive: true,
        priority: 'medium' as const,
        notificationChannels: ['email' as const],
      };
      
      const result = AlertRuleSchema.safeParse(alertRule);
      expect(result.success).toBe(true);
    });

    test('should validate complex alert conditions', () => {
      const alertRule = {
        id: 'rule-002',
        name: 'Complex Rule',
        description: 'Multiple conditions',
        conditions: [
          {
            type: 'price' as const,
            operator: 'gt' as const,
            value: 180,
          },
          {
            type: 'volume' as const,
            operator: 'gte' as const,
            value: 50000000,
            threshold: 10000000,
          },
          {
            type: 'percentage' as const,
            operator: 'lt' as const,
            value: -5,
          },
        ],
        isActive: true,
        priority: 'high' as const,
        notificationChannels: ['email' as const, 'sms' as const],
      };
      
      const result = AlertRuleSchema.safeParse(alertRule);
      expect(result.success).toBe(true);
    });
  });

  describe('Schema Integration', () => {
    test('should validate complete data model relationships', () => {
      // Test that all schemas work together for a complete dataset
      const user: User = TEST_USER;
      const portfolio: Portfolio = { ...BALANCED_PORTFOLIO, userId: user.id };
      const transaction: Transaction = { ...BUY_TRANSACTION, userId: user.id, portfolioId: portfolio.id };
      const alert: Alert = { ...PRICE_ALERT, userId: user.id, portfolioId: portfolio.id };
      
      expect(UserSchema.safeParse(user).success).toBe(true);
      expect(PortfolioSchema.safeParse(portfolio).success).toBe(true);
      expect(TransactionSchema.safeParse(transaction).success).toBe(true);
      expect(AlertSchema.safeParse(alert).success).toBe(true);
      
      // Verify relationships
      expect(portfolio.userId).toBe(user.id);
      expect(transaction.userId).toBe(user.id);
      expect(transaction.portfolioId).toBe(portfolio.id);
      expect(alert.userId).toBe(user.id);
      expect(alert.portfolioId).toBe(portfolio.id);
    });

    test('should handle schema transformations', () => {
      // Test that schemas properly transform/coerce data types
      const userWithStringDate = {
        ...TEST_USER,
        dateOfBirth: TEST_USER.dateOfBirth.toISOString(),
        createdAt: TEST_USER.createdAt.toISOString(),
        updatedAt: TEST_USER.updatedAt.toISOString(),
      };
      
      const result = UserSchema.safeParse(userWithStringDate);
      expect(result.success).toBe(true);
      
      if (result.success) {
        expect(result.data.dateOfBirth).toBeInstanceOf(Date);
        expect(result.data.createdAt).toBeInstanceOf(Date);
        expect(result.data.updatedAt).toBeInstanceOf(Date);
      }
    });

    test('should validate data consistency across schemas', () => {
      // Test that data generated by one schema can be consumed by others
      const portfolio = BALANCED_PORTFOLIO;
      
      // Holdings should reference valid market data symbols
      portfolio.holdings.forEach(holding => {
        expect(typeof holding.symbol).toBe('string');
        expect(holding.symbol.length).toBeGreaterThan(0);
        expect(holding.symbol).toMatch(/^[A-Z]{1,5}$/); // Basic stock symbol format
      });
      
      // Portfolio calculations should be consistent
      const holdingsValue = portfolio.holdings.reduce((sum, h) => sum + h.marketValue, 0);
      expect(holdingsValue + portfolio.cashBalance).toBeCloseTo(portfolio.totalValue, 0);
    });
  });
});