import { describe, test, expect, beforeEach } from '@jest/globals';
import { UserGenerator } from '../../../src/mock/generators/userGenerator.js';
import { MarketDataGenerator } from '../../../src/mock/generators/marketDataGenerator.js';
import { PortfolioGenerator } from '../../../src/mock/generators/portfolioGenerator.js';
import { TransactionGenerator } from '../../../src/mock/generators/transactionGenerator.js';
import { AlertGenerator } from '../../../src/mock/generators/alertGenerator.js';
import { assertions } from '../../testUtils.js';

describe('Mock Data Generators', () => {
  describe('UserGenerator', () => {
    test('should generate a valid user', () => {
      const user = UserGenerator.generateUser();
      
      // Test required properties
      assertions.hasRequiredProperties(user, [
        'id', 'email', 'firstName', 'lastName', 'dateOfBirth', 
        'preferences', 'createdAt', 'updatedAt'
      ]);
      
      // Test data types
      expect(typeof user.id).toBe('string');
      expect(typeof user.email).toBe('string');
      expect(typeof user.firstName).toBe('string');
      expect(typeof user.lastName).toBe('string');
      expect(user.dateOfBirth).toBeInstanceOf(Date);
      expect(user.createdAt).toBeInstanceOf(Date);
      expect(user.updatedAt).toBeInstanceOf(Date);
      
      // Test email format
      expect(user.email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
      
      // Test preferences structure
      expect(user.preferences).toHaveProperty('riskTolerance');
      expect(user.preferences).toHaveProperty('investmentGoals');
      expect(user.preferences).toHaveProperty('preferredAssetClasses');
      expect(user.preferences).toHaveProperty('timeHorizon');
      expect(user.preferences).toHaveProperty('notifications');
    });

    test('should generate user with custom overrides', () => {
      const customData = {
        firstName: 'CustomName',
        email: 'custom@example.com',
        preferences: {
          riskTolerance: 'high' as const,
          investmentGoals: ['growth'],
          preferredAssetClasses: ['stocks'],
          timeHorizon: 'long-term' as const,
          notifications: {
            email: false,
            sms: true,
            push: false,
          },
        },
      };
      
      const user = UserGenerator.generateUser(customData);
      
      expect(user.firstName).toBe('CustomName');
      expect(user.email).toBe('custom@example.com');
      expect(user.preferences.riskTolerance).toBe('high');
      expect(user.preferences.notifications.email).toBe(false);
      expect(user.preferences.notifications.sms).toBe(true);
    });

    test('should generate multiple unique users', () => {
      const users = UserGenerator.generateUsers(5);
      
      expect(users).toHaveLength(5);
      
      // Check uniqueness
      const ids = users.map(u => u.id);
      const emails = users.map(u => u.email);
      expect(new Set(ids).size).toBe(5);
      expect(new Set(emails).size).toBe(5);
      
      // Each user should be valid
      users.forEach(user => {
        expect(user.id).toBeDefined();
        expect(user.email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
      });
    });

    test('should generate realistic user data', () => {
      const user = UserGenerator.generateUser();
      
      // Age should be reasonable (18-80 years old)
      const age = new Date().getFullYear() - user.dateOfBirth.getFullYear();
      assertions.isWithinRange(age, 18, 80);
      
      // Risk tolerance should be valid
      expect(['low', 'moderate', 'high']).toContain(user.preferences.riskTolerance);
      
      // Time horizon should be valid
      expect(['short-term', 'medium-term', 'long-term']).toContain(user.preferences.timeHorizon);
      
      // Investment goals should be non-empty
      expect(user.preferences.investmentGoals.length).toBeGreaterThan(0);
    });
  });

  describe('MarketDataGenerator', () => {
    test('should generate valid market data', () => {
      const marketData = MarketDataGenerator.generateMarketData('AAPL');
      
      assertions.hasRequiredProperties(marketData, [
        'symbol', 'currentPrice', 'previousClose', 'openPrice', 
        'dayHigh', 'dayLow', 'volume', 'timestamp'
      ]);
      
      expect(marketData.symbol).toBe('AAPL');
      expect(typeof marketData.currentPrice).toBe('number');
      expect(typeof marketData.volume).toBe('number');
      expect(marketData.timestamp).toBeInstanceOf(Date);
    });

    test('should generate realistic price relationships', () => {
      const marketData = MarketDataGenerator.generateMarketData('AAPL');
      
      // Day high should be >= current price >= day low
      expect(marketData.dayHigh).toBeGreaterThanOrEqual(marketData.currentPrice);
      expect(marketData.currentPrice).toBeGreaterThanOrEqual(marketData.dayLow);
      
      // Prices should be positive
      expect(marketData.currentPrice).toBeGreaterThan(0);
      expect(marketData.previousClose).toBeGreaterThan(0);
      expect(marketData.openPrice).toBeGreaterThan(0);
      
      // Volume should be positive
      expect(marketData.volume).toBeGreaterThan(0);
    });

    test('should generate price history', () => {
      const history = MarketDataGenerator.generatePriceHistory('AAPL', 10);
      
      expect(history).toHaveLength(10);
      
      // Should be sorted by date (oldest first)
      for (let i = 1; i < history.length; i++) {
        expect(history[i].date.getTime()).toBeGreaterThan(history[i-1].date.getTime());
      }
      
      // Each entry should have required fields
      history.forEach(entry => {
        expect(entry.date).toBeInstanceOf(Date);
        expect(typeof entry.price).toBe('number');
        expect(typeof entry.volume).toBe('number');
        expect(entry.price).toBeGreaterThan(0);
        expect(entry.volume).toBeGreaterThan(0);
      });
    });

    test('should generate market data for multiple symbols', () => {
      const symbols = ['AAPL', 'MSFT', 'GOOGL'];
      const marketDataList = MarketDataGenerator.generateMarketDataBatch(symbols);
      
      expect(marketDataList).toHaveLength(3);
      
      symbols.forEach((symbol, index) => {
        expect(marketDataList[index].symbol).toBe(symbol);
      });
    });
  });

  describe('PortfolioGenerator', () => {
    const testUserId = 'test-user-123';

    test('should generate valid portfolio', () => {
      const portfolio = PortfolioGenerator.generatePortfolio(testUserId);
      
      assertions.hasRequiredProperties(portfolio, [
        'id', 'userId', 'name', 'holdings', 'totalValue',
        'cashBalance', 'performance', 'allocation', 'sectors'
      ]);
      
      expect(portfolio.userId).toBe(testUserId);
      expect(portfolio.holdings.length).toBeGreaterThan(0);
      expect(portfolio.totalValue).toBeGreaterThan(0);
      expect(portfolio.cashBalance).toBeGreaterThanOrEqual(0);
    });

    test('should generate portfolio with valid holdings', () => {
      const portfolio = PortfolioGenerator.generatePortfolio(testUserId);
      
      portfolio.holdings.forEach(holding => {
        assertions.hasRequiredProperties(holding, [
          'symbol', 'quantity', 'averageCost', 'currentPrice',
          'marketValue', 'percentOfPortfolio', 'lastUpdated'
        ]);
        
        expect(holding.quantity).toBeGreaterThan(0);
        expect(holding.averageCost).toBeGreaterThan(0);
        expect(holding.currentPrice).toBeGreaterThan(0);
        expect(holding.marketValue).toBeCloseTo(holding.quantity * holding.currentPrice, 2);
        expect(holding.percentOfPortfolio).toBeGreaterThan(0);
        expect(holding.percentOfPortfolio).toBeLessThanOrEqual(1);
      });
    });

    test('should generate consistent portfolio allocation', () => {
      const portfolio = PortfolioGenerator.generatePortfolio(testUserId);
      
      // Allocation percentages should sum to 1 (or close to it due to rounding)
      const totalAllocation = Object.values(portfolio.allocation)
        .reduce((sum, pct) => sum + pct, 0);
      
      expect(totalAllocation).toBeCloseTo(1, 1);
      
      // Sector percentages should also be reasonable
      const totalSectorPercentage = portfolio.sectors
        .reduce((sum, sector) => sum + sector.percentage, 0);
      
      expect(totalSectorPercentage).toBeCloseTo(1, 1);
    });

    test('should generate portfolio with performance metrics', () => {
      const portfolio = PortfolioGenerator.generatePortfolio(testUserId);
      
      assertions.hasRequiredProperties(portfolio.performance, [
        'dailyReturn', 'weeklyReturn', 'monthlyReturn', 'yearlyReturn',
        'totalReturn', 'totalReturnValue'
      ]);
      
      // Performance metrics should be reasonable (-50% to +50% daily)
      assertions.isWithinRange(portfolio.performance.dailyReturn, -0.5, 0.5);
      
      // Total return value should be consistent
      const expectedReturnValue = portfolio.totalValue * portfolio.performance.totalReturn;
      expect(portfolio.performance.totalReturnValue).toBeCloseTo(expectedReturnValue, 0);
    });
  });

  describe('TransactionGenerator', () => {
    const testUserId = 'test-user-123';
    const testPortfolioId = 'test-portfolio-123';

    test('should generate valid transaction', () => {
      const transaction = TransactionGenerator.generateTransaction(testUserId, testPortfolioId);
      
      assertions.hasRequiredProperties(transaction, [
        'id', 'portfolioId', 'userId', 'type', 'symbol', 'quantity',
        'price', 'totalAmount', 'fees', 'netAmount', 'status', 'createdAt', 'updatedAt'
      ]);
      
      expect(transaction.userId).toBe(testUserId);
      expect(transaction.portfolioId).toBe(testPortfolioId);
      expect(['buy', 'sell']).toContain(transaction.type);
    });

    test('should generate transaction with correct calculations', () => {
      const transaction = TransactionGenerator.generateTransaction(testUserId, testPortfolioId);
      
      expect(transaction.quantity).toBeGreaterThan(0);
      expect(transaction.price).toBeGreaterThan(0);
      expect(transaction.fees).toBeGreaterThanOrEqual(0);
      
      // Total amount should equal quantity * price
      expect(transaction.totalAmount).toBeCloseTo(transaction.quantity * transaction.price, 2);
      
      // Net amount should include fees
      if (transaction.type === 'buy') {
        expect(transaction.netAmount).toBeCloseTo(transaction.totalAmount + transaction.fees, 2);
      } else {
        expect(transaction.netAmount).toBeCloseTo(transaction.totalAmount - transaction.fees, 2);
      }
    });

    test('should generate multiple transactions', () => {
      const count = 10;
      const transactions = TransactionGenerator.generateTransactions(testUserId, testPortfolioId, count);
      
      expect(transactions).toHaveLength(count);
      
      // All should belong to the same user and portfolio
      transactions.forEach(transaction => {
        expect(transaction.userId).toBe(testUserId);
        expect(transaction.portfolioId).toBe(testPortfolioId);
      });
      
      // Should have unique IDs
      const ids = transactions.map(t => t.id);
      expect(new Set(ids).size).toBe(count);
    });

    test('should generate realistic transaction timing', () => {
      const transaction = TransactionGenerator.generateTransaction(testUserId, testPortfolioId);
      
      // Created and updated times should be recent
      assertions.isRecentDate(transaction.createdAt, 86400); // within 24 hours
      assertions.isRecentDate(transaction.updatedAt, 86400);
      
      // Updated should be >= created
      expect(transaction.updatedAt.getTime()).toBeGreaterThanOrEqual(transaction.createdAt.getTime());
      
      // If executed, execution time should be after creation
      if (transaction.executedAt) {
        expect(transaction.executedAt.getTime()).toBeGreaterThanOrEqual(transaction.createdAt.getTime());
      }
    });
  });

  describe('AlertGenerator', () => {
    const testUserId = 'test-user-123';
    const testPortfolioId = 'test-portfolio-123';

    test('should generate valid alert', () => {
      const alert = AlertGenerator.generateAlert(testUserId, testPortfolioId);
      
      assertions.hasRequiredProperties(alert, [
        'id', 'userId', 'type', 'condition', 'threshold', 
        'isActive', 'severity', 'channels', 'createdAt', 'updatedAt'
      ]);
      
      expect(alert.userId).toBe(testUserId);
    });

    test('should generate alert with valid types and conditions', () => {
      const alert = AlertGenerator.generateAlert(testUserId, testPortfolioId);
      
      // Type should be one of expected values
      expect(['price_threshold', 'percentage_change', 'volume_spike', 'portfolio_value']).toContain(alert.type);
      
      // Condition should be valid
      expect(['above', 'below', 'equals']).toContain(alert.condition);
      
      // Severity should be valid
      expect(['low', 'medium', 'high', 'critical']).toContain(alert.severity);
      
      // Should have at least one notification channel
      expect(alert.channels.length).toBeGreaterThan(0);
      
      // All channels should be valid
      const validChannels = ['email', 'sms', 'push', 'webhook'];
      alert.channels.forEach(channel => {
        expect(validChannels).toContain(channel);
      });
    });

    test('should generate appropriate threshold values', () => {
      const alert = AlertGenerator.generateAlert(testUserId, testPortfolioId);
      
      expect(alert.threshold).toBeGreaterThan(0);
      
      // Current value should be set and be a number
      if (alert.currentValue !== null) {
        expect(typeof alert.currentValue).toBe('number');
        expect(alert.currentValue).toBeGreaterThan(0);
      }
    });

    test('should generate multiple alerts', () => {
      const count = 5;
      const alerts = AlertGenerator.generateAlerts(testUserId, testPortfolioId, count);
      
      expect(alerts).toHaveLength(count);
      
      // All should belong to the same user
      alerts.forEach(alert => {
        expect(alert.userId).toBe(testUserId);
      });
      
      // Should have unique IDs
      const ids = alerts.map(a => a.id);
      expect(new Set(ids).size).toBe(count);
    });

    test('should generate realistic alert messages', () => {
      const alert = AlertGenerator.generateAlert(testUserId, testPortfolioId);
      
      expect(typeof alert.message).toBe('string');
      expect(alert.message.length).toBeGreaterThan(0);
      
      // Message should contain relevant information
      if (alert.symbol) {
        expect(alert.message).toContain(alert.symbol);
      }
      
      expect(alert.message).toContain(alert.threshold.toString());
    });
  });

  describe('Generator Integration', () => {
    test('should generate consistent data across generators', () => {
      const user = UserGenerator.generateUser();
      const portfolio = PortfolioGenerator.generatePortfolio(user.id);
      const transaction = TransactionGenerator.generateTransaction(user.id, portfolio.id);
      const alert = AlertGenerator.generateAlert(user.id, portfolio.id);
      
      // All should reference the same user
      expect(portfolio.userId).toBe(user.id);
      expect(transaction.userId).toBe(user.id);
      expect(alert.userId).toBe(user.id);
      
      // Transaction and alert should reference the portfolio
      expect(transaction.portfolioId).toBe(portfolio.id);
      expect(alert.portfolioId).toBe(portfolio.id);
    });

    test('should generate data with realistic relationships', () => {
      const user = UserGenerator.generateUser({ 
        preferences: { 
          riskTolerance: 'low',
          investmentGoals: ['income', 'preservation'],
          preferredAssetClasses: ['bonds', 'dividend_stocks'],
          timeHorizon: 'short-term',
          notifications: { email: true, sms: false, push: false }
        } 
      });
      
      const portfolio = PortfolioGenerator.generatePortfolio(user.id);
      
      // Conservative user should have more conservative allocations
      // This is a heuristic test - generators might not always follow this exactly
      expect(portfolio.allocation.stocks).toBeLessThanOrEqual(0.7); // Conservative portfolios typically < 70% stocks
    });
  });
});