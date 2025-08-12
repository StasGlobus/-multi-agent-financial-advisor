/**
 * Test fixtures - pre-defined test data for consistent testing
 */
import { randomUUID } from 'crypto';
// Standard test user
export const TEST_USER = {
    id: 'test-user-001',
    email: 'john.doe@example.com',
    firstName: 'John',
    lastName: 'Doe',
    dateOfBirth: new Date('1985-05-15'),
    preferences: {
        riskTolerance: 'moderate',
        investmentGoals: ['growth', 'income'],
        preferredAssetClasses: ['stocks', 'bonds', 'etf'],
        timeHorizon: 'long-term',
        notifications: {
            email: true,
            sms: false,
            push: true,
        },
    },
    createdAt: new Date('2023-01-15T10:00:00Z'),
    updatedAt: new Date('2024-01-15T10:00:00Z'),
};
// Conservative test user
export const CONSERVATIVE_USER = {
    id: 'test-user-002',
    email: 'jane.smith@example.com',
    firstName: 'Jane',
    lastName: 'Smith',
    dateOfBirth: new Date('1965-03-10'),
    preferences: {
        riskTolerance: 'low',
        investmentGoals: ['income', 'preservation'],
        preferredAssetClasses: ['bonds', 'cash', 'dividend_stocks'],
        timeHorizon: 'short-term',
        notifications: {
            email: true,
            sms: true,
            push: false,
        },
    },
    createdAt: new Date('2022-06-01T09:00:00Z'),
    updatedAt: new Date('2024-01-10T09:00:00Z'),
};
// Aggressive test user
export const AGGRESSIVE_USER = {
    id: 'test-user-003',
    email: 'mike.investor@example.com',
    firstName: 'Mike',
    lastName: 'Investor',
    dateOfBirth: new Date('1990-11-22'),
    preferences: {
        riskTolerance: 'high',
        investmentGoals: ['growth', 'speculation'],
        preferredAssetClasses: ['stocks', 'crypto', 'options'],
        timeHorizon: 'long-term',
        notifications: {
            email: true,
            sms: true,
            push: true,
        },
    },
    createdAt: new Date('2023-08-15T14:30:00Z'),
    updatedAt: new Date('2024-01-12T11:45:00Z'),
};
// Test portfolios
export const BALANCED_PORTFOLIO = {
    id: 'portfolio-balanced-001',
    userId: TEST_USER.id,
    name: 'Balanced Growth Portfolio',
    description: 'A diversified portfolio balancing growth and income',
    holdings: [
        {
            symbol: 'AAPL',
            quantity: 50,
            averageCost: 150.00,
            currentPrice: 175.25,
            marketValue: 8762.50,
            percentOfPortfolio: 0.1752,
            lastUpdated: new Date('2024-01-15T15:30:00Z'),
        },
        {
            symbol: 'MSFT',
            quantity: 30,
            averageCost: 280.00,
            currentPrice: 320.50,
            marketValue: 9615.00,
            percentOfPortfolio: 0.1923,
            lastUpdated: new Date('2024-01-15T15:30:00Z'),
        },
        {
            symbol: 'GOOGL',
            quantity: 20,
            averageCost: 130.00,
            currentPrice: 142.75,
            marketValue: 2855.00,
            percentOfPortfolio: 0.0571,
            lastUpdated: new Date('2024-01-15T15:30:00Z'),
        },
        {
            symbol: 'SPY',
            quantity: 100,
            averageCost: 400.00,
            currentPrice: 435.80,
            marketValue: 43580.00,
            percentOfPortfolio: 0.8716,
            lastUpdated: new Date('2024-01-15T15:30:00Z'),
        },
    ],
    totalValue: 50000.00,
    cashBalance: 2500.00,
    performance: {
        dailyReturn: 0.015,
        weeklyReturn: 0.032,
        monthlyReturn: 0.047,
        yearlyReturn: 0.124,
        totalReturn: 0.089,
        totalReturnValue: 4450.00,
    },
    allocation: {
        stocks: 0.75,
        bonds: 0.15,
        cash: 0.05,
        other: 0.05,
    },
    sectors: [
        {
            sector: 'Technology',
            percentage: 0.45,
            value: 22500.00,
        },
        {
            sector: 'Healthcare',
            percentage: 0.15,
            value: 7500.00,
        },
        {
            sector: 'Financial Services',
            percentage: 0.20,
            value: 10000.00,
        },
        {
            sector: 'Consumer Goods',
            percentage: 0.10,
            value: 5000.00,
        },
        {
            sector: 'Energy',
            percentage: 0.05,
            value: 2500.00,
        },
        {
            sector: 'Cash',
            percentage: 0.05,
            value: 2500.00,
        },
    ],
    createdAt: new Date('2023-01-15T10:00:00Z'),
    updatedAt: new Date('2024-01-15T15:30:00Z'),
};
export const CONSERVATIVE_PORTFOLIO = {
    id: 'portfolio-conservative-001',
    userId: CONSERVATIVE_USER.id,
    name: 'Conservative Income Portfolio',
    description: 'Low-risk portfolio focused on income generation',
    holdings: [
        {
            symbol: 'BND',
            quantity: 500,
            averageCost: 80.00,
            currentPrice: 82.15,
            marketValue: 41075.00,
            percentOfPortfolio: 0.5476,
            lastUpdated: new Date('2024-01-15T15:30:00Z'),
        },
        {
            symbol: 'VTI',
            quantity: 100,
            averageCost: 220.00,
            currentPrice: 235.80,
            marketValue: 23580.00,
            percentOfPortfolio: 0.3144,
            lastUpdated: new Date('2024-01-15T15:30:00Z'),
        },
        {
            symbol: 'VXUS',
            quantity: 50,
            averageCost: 55.00,
            currentPrice: 58.25,
            marketValue: 2912.50,
            percentOfPortfolio: 0.0388,
            lastUpdated: new Date('2024-01-15T15:30:00Z'),
        },
    ],
    totalValue: 75000.00,
    cashBalance: 7500.00,
    performance: {
        dailyReturn: 0.002,
        weeklyReturn: 0.008,
        monthlyReturn: 0.015,
        yearlyReturn: 0.042,
        totalReturn: 0.025,
        totalReturnValue: 1875.00,
    },
    allocation: {
        stocks: 0.35,
        bonds: 0.55,
        cash: 0.10,
    },
    sectors: [
        {
            sector: 'Government Bonds',
            percentage: 0.40,
            value: 30000.00,
        },
        {
            sector: 'Corporate Bonds',
            percentage: 0.15,
            value: 11250.00,
        },
        {
            sector: 'Broad Market ETF',
            percentage: 0.35,
            value: 26250.00,
        },
        {
            sector: 'Cash',
            percentage: 0.10,
            value: 7500.00,
        },
    ],
    createdAt: new Date('2022-06-01T09:00:00Z'),
    updatedAt: new Date('2024-01-15T15:30:00Z'),
};
// Test market data
export const AAPL_MARKET_DATA = {
    symbol: 'AAPL',
    currentPrice: 175.25,
    previousClose: 173.50,
    openPrice: 174.00,
    dayHigh: 176.50,
    dayLow: 172.80,
    volume: 85000000,
    marketCap: 2750000000000,
    peRatio: 28.5,
    dividend: 0.24,
    dividendYield: 0.0055,
    weekHigh: 198.23,
    weekLow: 124.17,
    change: 1.75,
    changePercent: 1.01,
    priceHistory: [
        { date: new Date('2024-01-10'), price: 170.50, volume: 78000000 },
        { date: new Date('2024-01-11'), price: 172.25, volume: 82000000 },
        { date: new Date('2024-01-12'), price: 171.80, volume: 75000000 },
        { date: new Date('2024-01-13'), price: 173.50, volume: 80000000 },
        { date: new Date('2024-01-14'), price: 175.25, volume: 85000000 },
    ],
    trends: {
        shortTerm: 'bullish',
        mediumTerm: 'bullish',
        longTerm: 'bullish',
        technicalIndicators: {
            rsi: 65.5,
            macd: 2.15,
            sma50: 172.80,
            sma200: 165.20,
        },
    },
    timestamp: new Date('2024-01-15T15:30:00Z'),
};
export const SPY_MARKET_DATA = {
    symbol: 'SPY',
    currentPrice: 435.80,
    previousClose: 432.10,
    openPrice: 433.25,
    dayHigh: 437.50,
    dayLow: 431.90,
    volume: 45000000,
    marketCap: 0, // ETF doesn't have market cap in traditional sense
    peRatio: 24.2,
    dividend: 1.85,
    dividendYield: 0.0042,
    weekHigh: 445.67,
    weekLow: 362.25,
    change: 3.70,
    changePercent: 0.86,
    priceHistory: [
        { date: new Date('2024-01-10'), price: 428.50, volume: 42000000 },
        { date: new Date('2024-01-11'), price: 430.75, volume: 46000000 },
        { date: new Date('2024-01-12'), price: 429.90, volume: 38000000 },
        { date: new Date('2024-01-13'), price: 432.10, volume: 41000000 },
        { date: new Date('2024-01-14'), price: 435.80, volume: 45000000 },
    ],
    trends: {
        shortTerm: 'bullish',
        mediumTerm: 'neutral',
        longTerm: 'bullish',
        technicalIndicators: {
            rsi: 58.2,
            macd: 1.85,
            sma50: 430.15,
            sma200: 415.90,
        },
    },
    timestamp: new Date('2024-01-15T15:30:00Z'),
};
// Test transactions
export const BUY_TRANSACTION = {
    id: 'txn-buy-001',
    portfolioId: BALANCED_PORTFOLIO.id,
    userId: TEST_USER.id,
    type: 'buy',
    symbol: 'AAPL',
    quantity: 10,
    price: 175.25,
    totalAmount: 1752.50,
    fees: 0.65,
    netAmount: 1753.15,
    executedAt: new Date('2024-01-15T14:30:00Z'),
    status: 'executed',
    orderId: 'order-001',
    createdAt: new Date('2024-01-15T14:25:00Z'),
    updatedAt: new Date('2024-01-15T14:30:00Z'),
};
export const SELL_TRANSACTION = {
    id: 'txn-sell-001',
    portfolioId: BALANCED_PORTFOLIO.id,
    userId: TEST_USER.id,
    type: 'sell',
    symbol: 'MSFT',
    quantity: 5,
    price: 320.50,
    totalAmount: 1602.50,
    fees: 0.65,
    netAmount: 1601.85,
    executedAt: new Date('2024-01-14T11:15:00Z'),
    status: 'executed',
    orderId: 'order-002',
    createdAt: new Date('2024-01-14T11:10:00Z'),
    updatedAt: new Date('2024-01-14T11:15:00Z'),
};
export const PENDING_TRANSACTION = {
    id: 'txn-pending-001',
    portfolioId: BALANCED_PORTFOLIO.id,
    userId: TEST_USER.id,
    type: 'buy',
    symbol: 'GOOGL',
    quantity: 15,
    price: 142.75,
    totalAmount: 2141.25,
    fees: 0.65,
    netAmount: 2141.90,
    executedAt: null,
    status: 'pending',
    orderId: 'order-003',
    createdAt: new Date('2024-01-15T16:00:00Z'),
    updatedAt: new Date('2024-01-15T16:00:00Z'),
};
// Test alerts
export const PRICE_ALERT = {
    id: 'alert-price-001',
    userId: TEST_USER.id,
    portfolioId: BALANCED_PORTFOLIO.id,
    type: 'price_threshold',
    symbol: 'AAPL',
    condition: 'above',
    threshold: 180.00,
    currentValue: 175.25,
    isActive: true,
    message: 'AAPL price has crossed above $180.00',
    severity: 'medium',
    channels: ['email', 'push'],
    triggeredAt: null,
    createdAt: new Date('2024-01-10T09:00:00Z'),
    updatedAt: new Date('2024-01-15T15:30:00Z'),
};
export const TRIGGERED_ALERT = {
    id: 'alert-triggered-001',
    userId: TEST_USER.id,
    portfolioId: BALANCED_PORTFOLIO.id,
    type: 'portfolio_value',
    symbol: null,
    condition: 'below',
    threshold: 48000.00,
    currentValue: 50000.00,
    isActive: false,
    message: 'Portfolio value has dropped below $48,000',
    severity: 'high',
    channels: ['email', 'sms', 'push'],
    triggeredAt: new Date('2023-12-15T10:30:00Z'),
    createdAt: new Date('2023-12-01T12:00:00Z'),
    updatedAt: new Date('2023-12-15T10:30:00Z'),
};
// Test agent states
export const createTestAgentState = (overrides = {}) => {
    return {
        requestId: randomUUID(),
        requestType: 'portfolio_analysis',
        userQuery: 'Analyze my portfolio performance',
        userId: TEST_USER.id,
        user: TEST_USER,
        portfolios: [BALANCED_PORTFOLIO],
        marketData: [AAPL_MARKET_DATA, SPY_MARKET_DATA],
        transactions: [BUY_TRANSACTION, SELL_TRANSACTION],
        alerts: [PRICE_ALERT],
        currentAgent: null,
        agentHistory: [],
        nextAgents: [],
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
};
// Common test scenarios
export const TEST_SCENARIOS = {
    // Portfolio analysis scenarios
    PORTFOLIO_ANALYSIS: {
        requestType: 'portfolio_analysis',
        userQuery: 'How is my portfolio performing compared to the market?',
        expectedAgents: ['research', 'analysis'],
    },
    // Market research scenarios
    MARKET_RESEARCH: {
        requestType: 'market_research',
        userQuery: 'What are the trends for Apple stock?',
        expectedAgents: ['research'],
    },
    // Trade execution scenarios
    TRADE_EXECUTION: {
        requestType: 'execute_trade',
        userQuery: 'Buy 50 shares of Apple',
        expectedAgents: ['transaction'],
        requiresApproval: true,
    },
    // Alert monitoring scenarios
    ALERT_MONITORING: {
        requestType: 'monitor_alerts',
        userQuery: 'Check my price alerts',
        expectedAgents: ['alert'],
    },
    // Complex workflow scenarios
    COMPLEX_ANALYSIS: {
        requestType: 'portfolio_analysis',
        userQuery: 'Analyze my portfolio, research top holdings, and suggest rebalancing',
        expectedAgents: ['research', 'analysis', 'transaction'],
        requiresApproval: true,
    },
};
// Export collections for easy import
export const TEST_USERS = [TEST_USER, CONSERVATIVE_USER, AGGRESSIVE_USER];
export const TEST_PORTFOLIOS = [BALANCED_PORTFOLIO, CONSERVATIVE_PORTFOLIO];
export const TEST_MARKET_DATA = [AAPL_MARKET_DATA, SPY_MARKET_DATA];
export const TEST_TRANSACTIONS = [BUY_TRANSACTION, SELL_TRANSACTION, PENDING_TRANSACTION];
export const TEST_ALERTS = [PRICE_ALERT, TRIGGERED_ALERT];
export default {
    users: TEST_USERS,
    portfolios: TEST_PORTFOLIOS,
    marketData: TEST_MARKET_DATA,
    transactions: TEST_TRANSACTIONS,
    alerts: TEST_ALERTS,
    scenarios: TEST_SCENARIOS,
    createTestAgentState,
};
//# sourceMappingURL=index.js.map