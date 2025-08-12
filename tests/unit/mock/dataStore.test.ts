import { describe, test, expect, beforeEach, afterEach } from '@jest/globals';
import { MockDataStore } from '../../../src/mock/dataStore.js';
import { TestUtils } from '../../testUtils.js';
import { TEST_USER, TEST_PORTFOLIOS, AAPL_MARKET_DATA } from '../../fixtures/index.js';

describe('MockDataStore', () => {
  let dataStore: MockDataStore;

  beforeEach(() => {
    dataStore = new MockDataStore();
  });

  afterEach(() => {
    dataStore.clearAllData();
  });

  describe('User Operations', () => {
    test('should create and retrieve user', () => {
      const createdUser = dataStore.createUser(TEST_USER);
      
      expect(createdUser).toEqual(TEST_USER);
      
      const retrievedUser = dataStore.getUser(TEST_USER.id);
      expect(retrievedUser).toEqual(TEST_USER);
    });

    test('should update user', () => {
      dataStore.createUser(TEST_USER);
      
      const updates = {
        firstName: 'Johnny',
        email: 'johnny.doe@example.com',
      };
      
      const updatedUser = dataStore.updateUser(TEST_USER.id, updates);
      
      expect(updatedUser).toBeDefined();
      expect(updatedUser!.firstName).toBe('Johnny');
      expect(updatedUser!.email).toBe('johnny.doe@example.com');
      expect(updatedUser!.lastName).toBe(TEST_USER.lastName); // unchanged
    });

    test('should delete user', () => {
      dataStore.createUser(TEST_USER);
      
      const deleted = dataStore.deleteUser(TEST_USER.id);
      expect(deleted).toBe(true);
      
      const retrievedUser = dataStore.getUser(TEST_USER.id);
      expect(retrievedUser).toBeUndefined();
    });

    test('should return false when deleting non-existent user', () => {
      const deleted = dataStore.deleteUser('non-existent-id');
      expect(deleted).toBe(false);
    });

    test('should list all users', () => {
      const users = [TEST_USER, TestUtils.createTestUser({ id: 'user-2' })];
      users.forEach(user => dataStore.createUser(user));
      
      const allUsers = dataStore.getAllUsers();
      expect(allUsers).toHaveLength(2);
      expect(allUsers.map(u => u.id)).toContain(TEST_USER.id);
    });

    test('should find users with query options', () => {
      const users = [
        TEST_USER,
        TestUtils.createTestUser({ 
          id: 'user-2', 
          firstName: 'Alice',
          preferences: { ...TEST_USER.preferences, riskTolerance: 'low' }
        }),
        TestUtils.createTestUser({ 
          id: 'user-3', 
          firstName: 'Bob',
          preferences: { ...TEST_USER.preferences, riskTolerance: 'high' }
        }),
      ];
      users.forEach(user => dataStore.createUser(user));

      // Test filtering
      const conservativeUsers = dataStore.findUsers({
        filter: { 'preferences.riskTolerance': 'low' }
      });
      expect(conservativeUsers.data).toHaveLength(1);
      expect(conservativeUsers.data[0].firstName).toBe('Alice');

      // Test limiting
      const limitedUsers = dataStore.findUsers({ limit: 2 });
      expect(limitedUsers.data).toHaveLength(2);
      expect(limitedUsers.total).toBe(3);

      // Test sorting
      const sortedUsers = dataStore.findUsers({
        sortBy: 'firstName',
        sortOrder: 'asc'
      });
      expect(sortedUsers.data[0].firstName).toBe('Alice');
      expect(sortedUsers.data[1].firstName).toBe('Bob');
    });
  });

  describe('Portfolio Operations', () => {
    beforeEach(() => {
      dataStore.createUser(TEST_USER);
    });

    test('should create and retrieve portfolio', () => {
      const portfolio = TEST_PORTFOLIOS[0];
      const created = dataStore.createPortfolio(portfolio);
      
      expect(created).toEqual(portfolio);
      
      const retrieved = dataStore.getPortfolio(portfolio.id);
      expect(retrieved).toEqual(portfolio);
    });

    test('should get portfolios by user', () => {
      const portfolios = TEST_PORTFOLIOS.map(p => ({ ...p, userId: TEST_USER.id }));
      portfolios.forEach(p => dataStore.createPortfolio(p));
      
      const userPortfolios = dataStore.getPortfoliosByUser(TEST_USER.id);
      expect(userPortfolios).toHaveLength(2);
      expect(userPortfolios.every(p => p.userId === TEST_USER.id)).toBe(true);
    });

    test('should update portfolio', () => {
      const portfolio = TEST_PORTFOLIOS[0];
      dataStore.createPortfolio(portfolio);
      
      const updates = { name: 'Updated Portfolio Name' };
      const updated = dataStore.updatePortfolio(portfolio.id, updates);
      
      expect(updated).toBeDefined();
      expect(updated!.name).toBe('Updated Portfolio Name');
    });

    test('should calculate portfolio summary', () => {
      const portfolio = TEST_PORTFOLIOS[0];
      dataStore.createPortfolio(portfolio);
      
      const summary = dataStore.getPortfolioSummary(portfolio.id);
      
      expect(summary).toBeDefined();
      expect(summary!.totalValue).toBe(portfolio.totalValue);
      expect(summary!.holdingCount).toBe(portfolio.holdings.length);
      expect(summary!.performance).toBeDefined();
    });
  });

  describe('Market Data Operations', () => {
    test('should create and retrieve market data', () => {
      const created = dataStore.createMarketData(AAPL_MARKET_DATA);
      expect(created).toEqual(AAPL_MARKET_DATA);
      
      const retrieved = dataStore.getMarketData(AAPL_MARKET_DATA.symbol);
      expect(retrieved).toEqual(AAPL_MARKET_DATA);
    });

    test('should get multiple market data entries', () => {
      const symbols = ['AAPL', 'MSFT', 'GOOGL'];
      symbols.forEach(symbol => {
        dataStore.createMarketData({
          ...AAPL_MARKET_DATA,
          symbol,
        });
      });
      
      const marketData = dataStore.getMarketDataBatch(symbols);
      expect(marketData).toHaveLength(3);
      expect(marketData.map(md => md.symbol)).toEqual(symbols);
    });

    test('should add price history', () => {
      dataStore.createMarketData(AAPL_MARKET_DATA);
      
      const newPricePoint = {
        date: new Date(),
        price: 180.00,
        volume: 90000000
      };
      
      dataStore.addPriceHistory('AAPL', [newPricePoint]);
      
      const history = dataStore.getPriceHistory('AAPL');
      expect(history).toContain(newPricePoint);
    });
  });

  describe('Transaction Operations', () => {
    beforeEach(() => {
      dataStore.createUser(TEST_USER);
      dataStore.createPortfolio(TEST_PORTFOLIOS[0]);
    });

    test('should create and retrieve transaction', () => {
      const transaction = TestUtils.createTestTransaction();
      const created = dataStore.createTransaction(transaction);
      
      expect(created).toEqual(transaction);
      
      const retrieved = dataStore.getTransaction(transaction.id);
      expect(retrieved).toEqual(transaction);
    });

    test('should get transactions by user', () => {
      const transactions = [
        TestUtils.createTestTransaction({ id: 'txn-1' }),
        TestUtils.createTestTransaction({ id: 'txn-2' }),
      ];
      transactions.forEach(t => dataStore.createTransaction(t));
      
      const userTransactions = dataStore.getTransactionsByUser(TEST_USER.id);
      expect(userTransactions).toHaveLength(2);
    });

    test('should get transactions by portfolio', () => {
      const portfolioId = TEST_PORTFOLIOS[0].id;
      const transactions = [
        TestUtils.createTestTransaction({ id: 'txn-1', portfolioId }),
        TestUtils.createTestTransaction({ id: 'txn-2', portfolioId }),
      ];
      transactions.forEach(t => dataStore.createTransaction(t));
      
      const portfolioTransactions = dataStore.getTransactionsByPortfolio(portfolioId);
      expect(portfolioTransactions).toHaveLength(2);
    });

    test('should get transaction summary', () => {
      const transactions = [
        TestUtils.createTestTransaction({ type: 'buy', totalAmount: 1000 }),
        TestUtils.createTestTransaction({ type: 'sell', totalAmount: 500 }),
      ];
      transactions.forEach(t => dataStore.createTransaction(t));
      
      const summary = dataStore.getTransactionSummary(TEST_USER.id);
      
      expect(summary).toBeDefined();
      expect(summary.totalBuyAmount).toBe(1000);
      expect(summary.totalSellAmount).toBe(500);
      expect(summary.netAmount).toBe(500);
    });
  });

  describe('Alert Operations', () => {
    beforeEach(() => {
      dataStore.createUser(TEST_USER);
      dataStore.createPortfolio(TEST_PORTFOLIOS[0]);
    });

    test('should create and retrieve alert', () => {
      const alert = TestUtils.createTestAlert();
      const created = dataStore.createAlert(alert);
      
      expect(created).toEqual(alert);
      
      const retrieved = dataStore.getAlert(alert.id);
      expect(retrieved).toEqual(alert);
    });

    test('should get active alerts', () => {
      const alerts = [
        TestUtils.createTestAlert({ id: 'alert-1', isActive: true }),
        TestUtils.createTestAlert({ id: 'alert-2', isActive: false }),
        TestUtils.createTestAlert({ id: 'alert-3', isActive: true }),
      ];
      alerts.forEach(a => dataStore.createAlert(a));
      
      const activeAlerts = dataStore.getActiveAlerts(TEST_USER.id);
      expect(activeAlerts).toHaveLength(2);
      expect(activeAlerts.every(a => a.isActive)).toBe(true);
    });

    test('should trigger alert', () => {
      const alert = TestUtils.createTestAlert({ isActive: true, triggeredAt: null });
      dataStore.createAlert(alert);
      
      const triggered = dataStore.triggerAlert(alert.id);
      
      expect(triggered).toBeDefined();
      expect(triggered!.triggeredAt).toBeDefined();
      expect(triggered!.isActive).toBe(false);
    });
  });

  describe('Data Management', () => {
    test('should clear all data', () => {
      // Add some test data
      dataStore.createUser(TEST_USER);
      dataStore.createPortfolio(TEST_PORTFOLIOS[0]);
      dataStore.createMarketData(AAPL_MARKET_DATA);
      
      // Verify data exists
      expect(dataStore.getUser(TEST_USER.id)).toBeDefined();
      expect(dataStore.getPortfolio(TEST_PORTFOLIOS[0].id)).toBeDefined();
      expect(dataStore.getMarketData(AAPL_MARKET_DATA.symbol)).toBeDefined();
      
      // Clear all data
      dataStore.clearAllData();
      
      // Verify data is cleared
      expect(dataStore.getUser(TEST_USER.id)).toBeUndefined();
      expect(dataStore.getPortfolio(TEST_PORTFOLIOS[0].id)).toBeUndefined();
      expect(dataStore.getMarketData(AAPL_MARKET_DATA.symbol)).toBeUndefined();
    });

    test('should export and import data', () => {
      // Add test data
      dataStore.createUser(TEST_USER);
      dataStore.createMarketData(AAPL_MARKET_DATA);
      
      // Export data
      const exportedData = dataStore.exportData();
      
      expect(exportedData.users).toHaveLength(1);
      expect(exportedData.marketData).toHaveLength(1);
      
      // Clear and import
      dataStore.clearAllData();
      expect(dataStore.getUser(TEST_USER.id)).toBeUndefined();
      
      dataStore.importData(exportedData);
      
      // Verify imported data
      expect(dataStore.getUser(TEST_USER.id)).toBeDefined();
      expect(dataStore.getMarketData(AAPL_MARKET_DATA.symbol)).toBeDefined();
    });

    test('should get data summary', () => {
      // Add various types of data
      dataStore.createUser(TEST_USER);
      dataStore.createPortfolio(TEST_PORTFOLIOS[0]);
      dataStore.createMarketData(AAPL_MARKET_DATA);
      dataStore.createTransaction(TestUtils.createTestTransaction());
      dataStore.createAlert(TestUtils.createTestAlert());
      
      const summary = dataStore.getDataSummary();
      
      expect(summary.userCount).toBe(1);
      expect(summary.portfolioCount).toBe(1);
      expect(summary.marketDataCount).toBe(1);
      expect(summary.transactionCount).toBe(1);
      expect(summary.alertCount).toBe(1);
      expect(summary.totalDataPoints).toBe(5);
    });
  });

  describe('Error Handling', () => {
    test('should handle updates to non-existent records', () => {
      const updatedUser = dataStore.updateUser('non-existent', { firstName: 'Test' });
      expect(updatedUser).toBeUndefined();
      
      const updatedPortfolio = dataStore.updatePortfolio('non-existent', { name: 'Test' });
      expect(updatedPortfolio).toBeUndefined();
    });

    test('should handle getting non-existent records gracefully', () => {
      expect(dataStore.getUser('non-existent')).toBeUndefined();
      expect(dataStore.getPortfolio('non-existent')).toBeUndefined();
      expect(dataStore.getMarketData('NON')).toBeUndefined();
    });

    test('should handle empty batch queries', () => {
      const marketData = dataStore.getMarketDataBatch([]);
      expect(marketData).toEqual([]);
      
      const portfolios = dataStore.getPortfoliosByUser('non-existent-user');
      expect(portfolios).toEqual([]);
    });
  });
});