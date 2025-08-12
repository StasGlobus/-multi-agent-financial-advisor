import { jest } from '@jest/globals';
import { MockData } from '../src/mock/index.js';
import type { AgentState } from '../src/graph/stateManager.js';
import type { User, Portfolio, MarketData, Transaction, Alert } from '../src/mock/schemas/index.js';
import { randomUUID } from 'crypto';

/**
 * Test utilities for the multi-agent system
 */
export class TestUtils {
  /**
   * Create a minimal agent state for testing
   */
  static createTestState(overrides: Partial<AgentState> = {}): AgentState {
    return {
      requestId: randomUUID(),
      requestType: 'general_inquiry',
      userQuery: 'Test query',
      userId: 'test-user-id',
      currentAgent: null,
      agentHistory: [],
      nextAgents: [],
      user: null,
      portfolios: [],
      marketData: [],
      transactions: [],
      alerts: [],
      researchResults: {},
      analysisResults: {},
      transactionResults: {},
      alertResults: {},
      isComplete: false,
      requiresHumanApproval: false,
      errors: [],
      warnings: [],
      events: [],
      response: null,
      responseData: {},
      ...overrides,
    };
  }

  /**
   * Create a test user with realistic data
   */
  static createTestUser(overrides: Partial<User> = {}): User {
    return {
      id: 'test-user-123',
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
      dateOfBirth: new Date('1990-01-01'),
      preferences: {
        riskTolerance: 'moderate',
        investmentGoals: ['growth', 'income'],
        preferredAssetClasses: ['stocks', 'bonds'],
        timeHorizon: 'long-term',
        notifications: {
          email: true,
          sms: false,
          push: true,
        },
      },
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    };
  }

  /**
   * Create a test portfolio
   */
  static createTestPortfolio(overrides: Partial<Portfolio> = {}): Portfolio {
    return {
      id: 'test-portfolio-123',
      userId: 'test-user-123',
      name: 'Test Portfolio',
      description: 'A test portfolio for unit testing',
      holdings: [
        {
          symbol: 'AAPL',
          quantity: 10,
          averageCost: 150.00,
          currentPrice: 175.00,
          marketValue: 1750.00,
          percentOfPortfolio: 0.35,
          lastUpdated: new Date(),
        },
        {
          symbol: 'TSLA',
          quantity: 5,
          averageCost: 200.00,
          currentPrice: 250.00,
          marketValue: 1250.00,
          percentOfPortfolio: 0.25,
          lastUpdated: new Date(),
        },
      ],
      totalValue: 5000.00,
      cashBalance: 1000.00,
      performance: {
        dailyReturn: 0.02,
        weeklyReturn: 0.05,
        monthlyReturn: 0.08,
        yearlyReturn: 0.12,
        totalReturn: 0.15,
        totalReturnValue: 652.17,
      },
      allocation: {
        stocks: 0.80,
        bonds: 0.10,
        cash: 0.10,
      },
      sectors: [
        {
          sector: 'Technology',
          percentage: 0.60,
          value: 3000.00,
        },
        {
          sector: 'Automotive',
          percentage: 0.25,
          value: 1250.00,
        },
      ],
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    };
  }

  /**
   * Create test market data
   */
  static createTestMarketData(symbol: string = 'AAPL', overrides: Partial<MarketData> = {}): MarketData {
    return {
      symbol,
      currentPrice: 175.00,
      previousClose: 172.50,
      openPrice: 173.00,
      dayHigh: 176.25,
      dayLow: 171.80,
      volume: 75000000,
      marketCap: 2800000000000,
      peRatio: 28.5,
      dividend: 0.24,
      dividendYield: 0.0055,
      weekHigh: 185.00,
      weekLow: 150.00,
      change: 2.50,
      changePercent: 1.45,
      priceHistory: [
        { date: new Date('2024-01-01'), price: 170.00, volume: 50000000 },
        { date: new Date('2024-01-02'), price: 172.50, volume: 55000000 },
        { date: new Date('2024-01-03'), price: 175.00, volume: 60000000 },
      ],
      trends: {
        shortTerm: 'bullish',
        mediumTerm: 'neutral',
        longTerm: 'bullish',
        technicalIndicators: {
          rsi: 62.5,
          macd: 1.25,
          sma50: 168.75,
          sma200: 162.50,
        },
      },
      timestamp: new Date(),
      ...overrides,
    };
  }

  /**
   * Create a test transaction
   */
  static createTestTransaction(overrides: Partial<Transaction> = {}): Transaction {
    return {
      id: 'test-transaction-123',
      portfolioId: 'test-portfolio-123',
      userId: 'test-user-123',
      type: 'buy',
      symbol: 'AAPL',
      quantity: 10,
      price: 175.00,
      totalAmount: 1750.00,
      fees: 1.00,
      netAmount: 1751.00,
      executedAt: new Date(),
      status: 'executed',
      orderId: 'test-order-123',
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    };
  }

  /**
   * Create a test alert
   */
  static createTestAlert(overrides: Partial<Alert> = {}): Alert {
    return {
      id: 'test-alert-123',
      userId: 'test-user-123',
      portfolioId: 'test-portfolio-123',
      type: 'price_threshold',
      symbol: 'AAPL',
      condition: 'above',
      threshold: 180.00,
      currentValue: 175.00,
      isActive: true,
      message: 'AAPL price above $180',
      severity: 'medium',
      channels: ['email', 'push'],
      triggeredAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    };
  }

  /**
   * Mock console methods to capture log output in tests
   */
  static mockConsole() {
    const originalConsole = { ...console };
    const mockLog = jest.fn();
    const mockError = jest.fn();
    const mockWarn = jest.fn();
    const mockInfo = jest.fn();

    console.log = mockLog;
    console.error = mockError;
    console.warn = mockWarn;
    console.info = mockInfo;

    return {
      mockLog,
      mockError,
      mockWarn,
      mockInfo,
      restore: () => {
        Object.assign(console, originalConsole);
      },
    };
  }

  /**
   * Create a mock timer for testing time-dependent functionality
   */
  static mockTimers() {
    jest.useFakeTimers();
    
    return {
      advanceBy: (ms: number) => jest.advanceTimersByTime(ms),
      runAll: () => jest.runAllTimers(),
      restore: () => jest.useRealTimers(),
    };
  }

  /**
   * Create a delay for async testing
   */
  static async delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Assert that a promise rejects with a specific error
   */
  static async expectToReject(
    promise: Promise<any>,
    expectedError?: string | RegExp | Error
  ): Promise<Error> {
    try {
      await promise;
      throw new Error('Expected promise to reject, but it resolved');
    } catch (error) {
      if (expectedError) {
        if (typeof expectedError === 'string') {
          expect((error as Error).message).toContain(expectedError);
        } else if (expectedError instanceof RegExp) {
          expect((error as Error).message).toMatch(expectedError);
        } else if (expectedError instanceof Error) {
          expect((error as Error).message).toBe(expectedError.message);
        }
      }
      return error as Error;
    }
  }

  /**
   * Create a partial mock of any object
   */
  static createMock<T extends object>(
    base: Partial<T> = {}
  ): jest.Mocked<T> {
    return base as jest.Mocked<T>;
  }

  /**
   * Generate random test data
   */
  static random = {
    id: () => randomUUID(),
    email: () => `test-${Date.now()}@example.com`,
    number: (min = 0, max = 100) => Math.random() * (max - min) + min,
    integer: (min = 0, max = 100) => Math.floor(Math.random() * (max - min + 1)) + min,
    string: (length = 10) => Math.random().toString(36).substring(2, length + 2),
    boolean: () => Math.random() > 0.5,
    date: (start = new Date(2020, 0, 1), end = new Date()) => {
      return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
    },
    symbol: () => {
      const symbols = ['AAPL', 'GOOGL', 'MSFT', 'TSLA', 'AMZN', 'META', 'NVDA', 'SPY', 'QQQ'];
      return symbols[Math.floor(Math.random() * symbols.length)];
    },
    price: (min = 1, max = 500) => Math.round((Math.random() * (max - min) + min) * 100) / 100,
  };

  /**
   * Clean up mock data store between tests
   */
  static async cleanupMockData(): Promise<void> {
    MockData.clearAll();
  }

  /**
   * Setup mock data for tests
   */
  static async setupMockData(): Promise<{
    users: User[];
    portfolios: Portfolio[];
    marketData: MarketData[];
    transactions: Transaction[];
    alerts: Alert[];
  }> {
    // Clear existing data
    await this.cleanupMockData();
    
    // Generate test data
    const testData = await MockData.generateTestData({
      userCount: 3,
      portfolioCount: 5,
      stockCount: 10,
      transactionCount: 20,
      alertCount: 15,
    });

    return {
      users: testData.users,
      portfolios: testData.portfolios,
      marketData: testData.marketData,
      transactions: testData.transactions,
      alerts: testData.alerts,
    };
  }

  /**
   * Validate agent state structure
   */
  static validateAgentState(state: any): state is AgentState {
    const requiredFields = [
      'requestId', 'requestType', 'userQuery', 'userId',
      'currentAgent', 'agentHistory', 'nextAgents',
      'portfolios', 'marketData', 'transactions', 'alerts',
      'researchResults', 'analysisResults', 'transactionResults', 'alertResults',
      'isComplete', 'requiresHumanApproval', 'errors', 'warnings', 'events',
      'response', 'responseData'
    ];

    for (const field of requiredFields) {
      if (!(field in state)) {
        return false;
      }
    }

    return true;
  }

  /**
   * Create a test environment configuration
   */
  static getTestConfig() {
    return {
      environment: 'test' as const,
      enableLogging: false,
      enableStreaming: false,
      enableMockData: true,
      timeout: 5000,
      retryAttempts: 1,
    };
  }

  /**
   * Create test event matchers for Jest
   */
  static eventMatchers = {
    toHaveEmittedEvent: (received: any[], eventType: string) => {
      const hasEvent = received.some(event => event.type === eventType);
      return {
        pass: hasEvent,
        message: () => hasEvent 
          ? `Expected not to have emitted event ${eventType}`
          : `Expected to have emitted event ${eventType}`,
      };
    },
    
    toHaveEmittedEventWithData: (received: any[], eventType: string, expectedData: any) => {
      const event = received.find(event => event.type === eventType);
      const hasCorrectData = event && 
        JSON.stringify(event.data) === JSON.stringify(expectedData);
      
      return {
        pass: Boolean(hasCorrectData),
        message: () => hasCorrectData 
          ? `Expected not to have emitted event ${eventType} with data ${JSON.stringify(expectedData)}`
          : `Expected to have emitted event ${eventType} with data ${JSON.stringify(expectedData)}`,
      };
    },
  };
}

/**
 * Global test setup helper
 */
export const setupTest = () => {
  beforeEach(async () => {
    await TestUtils.cleanupMockData();
  });

  afterEach(async () => {
    await TestUtils.cleanupMockData();
  });
};

/**
 * Helper for testing async workflows with timeout
 */
export const withTimeout = async <T>(
  promise: Promise<T>, 
  timeoutMs: number = 10000
): Promise<T> => {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => 
      setTimeout(() => reject(new Error(`Operation timed out after ${timeoutMs}ms`)), timeoutMs)
    ),
  ]);
};

/**
 * Assertion helpers
 */
export const assertions = {
  /**
   * Assert that an object has all required properties
   */
  hasRequiredProperties: <T extends object>(
    obj: T,
    requiredProps: (keyof T)[]
  ): void => {
    for (const prop of requiredProps) {
      expect(obj).toHaveProperty(prop.toString());
      expect(obj[prop]).toBeDefined();
    }
  },

  /**
   * Assert that a value is within a numeric range
   */
  isWithinRange: (value: number, min: number, max: number): void => {
    expect(value).toBeGreaterThanOrEqual(min);
    expect(value).toBeLessThanOrEqual(max);
  },

  /**
   * Assert that an array has a specific length range
   */
  hasLengthBetween: <T>(array: T[], min: number, max: number): void => {
    expect(array.length).toBeGreaterThanOrEqual(min);
    expect(array.length).toBeLessThanOrEqual(max);
  },

  /**
   * Assert that a date is recent (within last N seconds)
   */
  isRecentDate: (date: Date, maxAgeSeconds: number = 10): void => {
    const now = new Date();
    const ageMs = now.getTime() - date.getTime();
    expect(ageMs).toBeLessThanOrEqual(maxAgeSeconds * 1000);
  },
};

// Export test configuration for Jest setup
export default TestUtils;