# Mock Data System

This document provides comprehensive information about the mock data system in the Multi-Agent Financial System, including data schemas, generators, storage, and usage patterns.

## Table of Contents

- [Overview](#overview)
- [Data Schemas](#data-schemas)
- [Data Generation](#data-generation)
- [Data Storage](#data-storage)
- [Sample Data Services](#sample-data-services)
- [Usage Examples](#usage-examples)
- [Testing and Development](#testing-and-development)
- [Performance Considerations](#performance-considerations)
- [Customization and Extensions](#customization-and-extensions)

## Overview

The mock data system provides realistic financial data for development, testing, and demonstration purposes. It generates comprehensive datasets including users, portfolios, market data, transactions, and alerts with proper relationships and realistic constraints.

### Key Features

- **Type-Safe**: All data structures use Zod schemas for validation
- **Realistic Data**: Uses Faker.js with domain-specific logic
- **Relationship Management**: Maintains referential integrity between entities
- **Performance Optimized**: Efficient generation and storage
- **Comprehensive Coverage**: Covers all aspects of financial data
- **Test-Friendly**: Special test data generators for consistent testing

### Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│     Schemas     │    │   Generators    │    │   Data Store    │
│                 │    │                 │    │                 │
│ • User          │───▶│ • UserGenerator │───▶│ • MockDataStore │
│ • Stock         │    │ • MarketGen     │    │ • CRUD Ops      │
│ • Portfolio     │    │ • PortfolioGen  │    │ • Queries       │
│ • Transaction   │    │ • TransactionGen│    │ • Pagination    │
│ • Alert         │    │ • AlertGenerator│    │ • Relationships │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                ▲
                                │
                    ┌─────────────────┐
                    │ Sample Services │
                    │                 │
                    │ • Demo Data     │
                    │ • Test Data     │
                    │ • Large Datasets│
                    │ • Validation    │
                    └─────────────────┘
```

## Data Schemas

### User Schema

Represents system users with preferences and account information.

```typescript
interface User {
  userId: string;              // UUID identifier
  email: string;               // Email address (validated)
  firstName: string;           // First name
  lastName: string;            // Last name
  dateOfBirth?: Date;          // Optional birth date
  phone?: string;              // Optional phone number
  address?: {                  // Optional address
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;           // Default: 'US'
  };
  preferences: UserPreferences;
  accountType: 'basic' | 'premium' | 'professional';
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
  isActive: boolean;           // Default: true
  verificationStatus: 'pending' | 'verified' | 'suspended';
}

interface UserPreferences {
  theme: 'light' | 'dark' | 'auto';
  currency: 'USD' | 'EUR' | 'GBP' | 'JPY' | 'CAD' | 'AUD';
  notifications: {
    email: boolean;
    push: boolean;
    priceAlerts: boolean;
    portfolioUpdates: boolean;
  };
  riskTolerance: 'conservative' | 'moderate' | 'aggressive';
  investmentGoals: Array<'retirement' | 'wealth_building' | 'income_generation' | 'capital_preservation' | 'speculation'>;
}
```

### Market Data Schema

Comprehensive stock and market information.

```typescript
interface MarketData {
  symbol: string;              // Stock symbol (e.g., 'AAPL')
  companyName: string;         // Full company name
  sector: string;              // Business sector
  industry: string;            // Industry classification
  marketCap: number;           // Market capitalization
  currentPrice: number;        // Current stock price
  previousClose: number;       // Previous close price
  dayChange: number;           // Price change (absolute)
  dayChangePercent: number;    // Price change (percentage)
  volume: number;              // Trading volume
  averageVolume: number;       // Average trading volume
  high52Week: number;          // 52-week high
  low52Week: number;           // 52-week low
  dividendYield?: number;      // Dividend yield percentage
  peRatio?: number;            // Price-to-earnings ratio
  beta?: number;               // Beta coefficient
  eps?: number;                // Earnings per share
  timestamp: Date;             // Data timestamp
  priceHistory?: PriceHistory[]; // Historical price data
  trendAnalysis?: TrendAnalysis; // Technical analysis
}

interface PriceHistory {
  symbol: string;
  date: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  adjustedClose: number;
}

interface TrendAnalysis {
  symbol: string;
  direction: 'up' | 'down' | 'sideways';
  strength: number;            // 0-1 scale
  support: number;             // Support level
  resistance: number;          // Resistance level
  indicators: {
    rsi: number;               // Relative Strength Index
    macd: number;              // MACD indicator
    movingAverage50: number;   // 50-day moving average
    movingAverage200: number;  // 200-day moving average
  };
}
```

### Portfolio Schema

User portfolios with holdings and performance metrics.

```typescript
interface Portfolio {
  portfolioId: string;         // UUID identifier
  userId: string;              // Owner user ID
  name: string;                // Portfolio name
  description?: string;        // Optional description
  type: 'individual' | 'joint' | 'ira' | 'roth_ira' | '401k';
  isActive: boolean;
  holdings: Holding[];         // Portfolio holdings
  totalValue: number;          // Current total value
  totalCost: number;           // Total cost basis
  totalReturn: number;         // Total return (absolute)
  totalReturnPercent: number;  // Total return (percentage)
  dayChange: number;           // Daily change (absolute)
  dayChangePercent: number;    // Daily change (percentage)
  allocation: PortfolioAllocation; // Asset allocation
  createdAt: Date;
  updatedAt: Date;
}

interface Holding {
  symbol: string;              // Stock symbol
  quantity: number;            // Number of shares
  averageCost: number;         // Average cost per share
  currentPrice: number;        // Current price per share
  marketValue: number;         // Current market value
  costBasis: number;           // Total cost basis
  unrealizedGain: number;      // Unrealized gain/loss
  unrealizedGainPercent: number; // Unrealized gain/loss %
  weight: number;              // Portfolio weight %
  lastUpdated: Date;
}

interface PortfolioAllocation {
  cash: number;                // Cash percentage
  stocks: number;              // Stock percentage
  bonds: number;               // Bond percentage
  other: number;               // Other investments percentage
  sectors: SectorAllocation[];
}

interface SectorAllocation {
  sector: string;              // Sector name
  percentage: number;          // Allocation percentage
  value: number;               // Allocation value
}
```

### Transaction Schema

Trading transactions and orders.

```typescript
interface Transaction {
  transactionId: string;       // UUID identifier
  userId: string;              // User ID
  portfolioId: string;         // Portfolio ID
  symbol: string;              // Stock symbol
  type: 'buy' | 'sell' | 'dividend' | 'deposit' | 'withdrawal';
  quantity: number;            // Number of shares
  price: number;               // Price per share
  amount: number;              // Total transaction amount
  fees: number;                // Transaction fees
  netAmount: number;           // Net amount (after fees)
  executedAt: Date;            // Execution timestamp
  settledAt?: Date;            // Settlement timestamp
  status: 'pending' | 'executed' | 'settled' | 'cancelled' | 'failed';
  orderId?: string;            // Related order ID
  notes?: string;              // Optional notes
  createdAt: Date;
  updatedAt: Date;
}

interface Order {
  orderId: string;             // UUID identifier
  userId: string;              // User ID
  portfolioId: string;         // Portfolio ID
  symbol: string;              // Stock symbol
  action: 'buy' | 'sell';      // Order action
  type: 'market' | 'limit' | 'stop' | 'stop_limit';
  quantity: number;            // Number of shares
  limitPrice?: number;         // Limit price (for limit orders)
  stopPrice?: number;          // Stop price (for stop orders)
  timeInForce: 'day' | 'gtc' | 'ioc' | 'fok';
  status: 'pending' | 'partial' | 'filled' | 'cancelled' | 'expired';
  filledQuantity: number;      // Filled quantity
  averageFillPrice: number;    // Average fill price
  createdAt: Date;
  updatedAt: Date;
  expiresAt?: Date;            // Expiration date
}
```

### Alert Schema

Price and portfolio monitoring alerts.

```typescript
interface Alert {
  alertId: string;             // UUID identifier
  userId: string;              // User ID
  type: 'price' | 'portfolio_value' | 'percentage_change' | 'volume' | 'news';
  title: string;               // Alert title
  message: string;             // Alert message
  severity: 'info' | 'warning' | 'critical';
  symbol?: string;             // Related symbol (optional)
  portfolioId?: string;        // Related portfolio (optional)
  triggeredValue?: number;     // Value that triggered alert
  threshold?: number;          // Alert threshold
  isRead: boolean;             // Read status
  isActive: boolean;           // Active status
  triggeredAt: Date;           // When alert was triggered
  acknowledgedAt?: Date;       // When alert was acknowledged
  createdAt: Date;
  updatedAt: Date;
}

interface AlertRule {
  ruleId: string;              // UUID identifier
  userId: string;              // User ID
  name: string;                // Rule name
  description?: string;        // Optional description
  type: 'price' | 'portfolio_value' | 'percentage_change' | 'volume';
  symbol?: string;             // Target symbol (optional)
  portfolioId?: string;        // Target portfolio (optional)
  condition: 'above' | 'below' | 'equals';
  threshold: number;           // Threshold value
  isEnabled: boolean;          // Rule enabled status
  notificationMethods: Array<'email' | 'push' | 'sms'>;
  createdAt: Date;
  updatedAt: Date;
  lastTriggered?: Date;        // Last trigger timestamp
  triggerCount: number;        // Number of times triggered
}
```

## Data Generation

### User Generator

Generates realistic user profiles with proper demographics and preferences.

```typescript
class UserGenerator {
  // Generate single user
  static generateUser(overrides?: Partial<User>): User;
  
  // Generate multiple users
  static generateUsers(count: number): User[];
  
  // Generate test user with known data
  static generateTestUser(): User;
  
  // Generate user preferences
  static generateUserPreferences(): UserPreferences;
}

// Example usage
const user = UserGenerator.generateUser({
  email: 'john.doe@example.com',
  accountType: 'premium',
});
```

**Features**:
- Realistic demographic distributions
- Weighted account type selection (60% basic, 30% premium, 10% professional)
- Consistent preference patterns based on user characteristics
- Optional fields with realistic probability distributions
- Test user generation for consistent testing

### Market Data Generator

Creates comprehensive stock market data with realistic price movements and technical indicators.

```typescript
class MarketDataGenerator {
  // Generate market data for symbol
  static generateMarketData(symbol?: string): MarketData;
  
  // Generate multiple stocks
  static generateStockDataset(count: number): MarketData[];
  
  // Generate popular stocks (FAANG, etc.)
  static generatePopularStocks(): MarketData[];
  
  // Generate price history
  static generatePriceHistory(symbol: string, days: number): PriceHistory[];
  
  // Generate trend analysis
  static generateTrendAnalysis(symbol: string, priceHistory: PriceHistory[]): TrendAnalysis;
}
```

**Features**:
- Realistic price movements with volatility
- Proper technical indicators (RSI, MACD, moving averages)
- Historical price data generation
- Sector and industry classifications
- Market cap distributions based on real market data
- Support and resistance level calculations

### Portfolio Generator

Generates diversified portfolios with realistic holdings and performance metrics.

```typescript
class PortfolioGenerator {
  // Generate portfolio for user
  static generatePortfolio(userId: string, options?: PortfolioOptions): Portfolio;
  
  // Generate multiple portfolios
  static generatePortfolios(userId: string, count: number): Portfolio[];
  
  // Generate holdings based on allocation strategy
  static generateHoldings(totalValue: number, stocks: MarketData[], strategy: AllocationStrategy): Holding[];
  
  // Calculate portfolio metrics
  static calculatePortfolioMetrics(holdings: Holding[]): PerformanceMetrics;
}

interface PortfolioOptions {
  type?: 'individual' | 'joint' | 'ira' | 'roth_ira' | '401k';
  initialValue?: number;
  allocationStrategy?: 'conservative' | 'balanced' | 'aggressive';
  sectorFocus?: string[];
}
```

**Features**:
- Realistic asset allocation based on portfolio type
- Diversified holdings across sectors
- Performance metrics calculation
- Risk-appropriate allocations based on user preferences
- Proper cost basis and return calculations

### Transaction Generator

Creates realistic trading history and order flows.

```typescript
class TransactionGenerator {
  // Generate transaction
  static generateTransaction(userId: string, portfolioId: string, symbol: string): Transaction;
  
  // Generate transaction history
  static generateTransactionHistory(portfolioId: string, count: number): Transaction[];
  
  // Generate order
  static generateOrder(userId: string, portfolioId: string, symbol: string): Order;
  
  // Generate trading activity
  static generateTradingActivity(portfolio: Portfolio, months: number): Transaction[];
}
```

**Features**:
- Realistic trading patterns (buy/sell distributions)
- Proper fee calculations
- Status progression (pending → executed → settled)
- Order type distributions
- Time-based trading patterns

### Alert Generator

Generates monitoring alerts and notification rules.

```typescript
class AlertGenerator {
  // Generate alert
  static generateAlert(userId: string, type: AlertType): Alert;
  
  // Generate alert rule
  static generateAlertRule(userId: string, symbol?: string): AlertRule;
  
  // Generate market alerts
  static generateMarketAlert(type: MarketAlertType): MarketAlert;
  
  // Generate user alerts based on portfolio
  static generateUserAlerts(userId: string, portfolio: Portfolio): Alert[];
}
```

**Features**:
- Various alert types (price, volume, news, portfolio)
- Realistic trigger conditions
- Notification preference integration
- Market-wide alert generation

## Data Storage

### MockDataStore

In-memory data store with full CRUD operations and relationship management.

```typescript
class MockDataStore {
  // User operations
  createUser(user: User): User;
  getUser(userId: string): User | undefined;
  updateUser(userId: string, updates: Partial<User>): User | undefined;
  deleteUser(userId: string): boolean;
  getAllUsers(options?: QueryOptions): PaginatedResult<User>;
  
  // Portfolio operations
  createPortfolio(portfolio: Portfolio): Portfolio;
  getPortfolio(portfolioId: string): Portfolio | undefined;
  getUserPortfolios(userId: string): Portfolio[];
  updatePortfolio(portfolioId: string, updates: Partial<Portfolio>): Portfolio | undefined;
  
  // Market data operations
  createMarketData(data: MarketData): MarketData;
  getMarketData(symbol: string): MarketData | undefined;
  getAllMarketData(options?: QueryOptions): PaginatedResult<MarketData>;
  getMarketDataBySector(sector: string): MarketData[];
  
  // Transaction operations
  createTransaction(transaction: Transaction): Transaction;
  getTransaction(transactionId: string): Transaction | undefined;
  getPortfolioTransactions(portfolioId: string): PaginatedResult<Transaction>;
  getUserTransactions(userId: string): PaginatedResult<Transaction>;
  
  // Alert operations
  createAlert(alert: Alert): Alert;
  getUserAlerts(userId: string): PaginatedResult<Alert>;
  getUnreadAlerts(userId: string): Alert[];
  markAlertAsRead(alertId: string): Alert | undefined;
  
  // Utility operations
  clearAllData(): void;
  getDataSummary(): DataSummary;
  exportData(): ExportedData;
  importData(data: ExportedData): void;
  
  // Search operations
  searchStocks(query: string): MarketData[];
  searchPortfolios(userId: string, query: string): Portfolio[];
}
```

**Features**:
- Full CRUD operations for all entities
- Pagination support with configurable limits
- Relationship integrity maintenance
- Bulk operations for performance
- Search and filtering capabilities
- Data import/export functionality

### Query Options

Flexible querying with pagination, sorting, and filtering:

```typescript
interface QueryOptions {
  limit?: number;              // Results per page (default: 50)
  offset?: number;             // Results offset (default: 0)
  sortBy?: string;             // Sort field
  sortOrder?: 'asc' | 'desc';  // Sort direction (default: 'desc')
  filter?: Record<string, any>; // Filter criteria
}

interface PaginatedResult<T> {
  data: T[];                   // Result data
  total: number;               // Total matching records
  page: number;                // Current page
  pageSize: number;            // Page size
  totalPages: number;          // Total pages
}
```

## Sample Data Services

### SampleDataService

High-level service for generating complete datasets with proper relationships.

```typescript
class SampleDataService {
  // Generate complete sample dataset
  static generateSampleData(config: SampleDataConfig): GenerationResult;
  
  // Generate demo data for presentations
  static generateDemoData(): GenerationResult;
  
  // Generate test data for automated testing
  static generateTestData(): GenerationResult;
  
  // Generate large dataset for performance testing
  static generateLargeDataset(scale: 'small' | 'medium' | 'large'): GenerationResult;
  
  // Get test user and portfolios
  static getTestUser(): Promise<User>;
  static getTestUserPortfolios(): Promise<Portfolio[]>;
  
  // Get popular stock data
  static getPopularStockData(): Promise<MarketData[]>;
  
  // Validate generated data
  static validateSampleData(data: GenerationResult): ValidationResult;
}

interface SampleDataConfig {
  userCount: number;           // Number of users to generate
  stockCount: number;          // Number of stocks to generate
  portfoliosPerUser: number;   // Portfolios per user
  transactionsPerPortfolio: number; // Transactions per portfolio
  alertsPerUser: number;       // Alerts per user
  historicalDays: number;      // Days of historical data
  includeMarketAlerts: boolean; // Include market-wide alerts
}

interface GenerationResult {
  users: number;               // Users created
  stocks: number;              // Stocks created
  portfolios: number;          // Portfolios created
  transactions: number;        // Transactions created
  alerts: number;              // Alerts created
  duration: number;            // Generation time (ms)
  summary: DataSummary;        // Data summary
}
```

### Predefined Datasets

```typescript
// Demo dataset - realistic sample for demonstrations
const demoConfig: SampleDataConfig = {
  userCount: 5,
  stockCount: 50,
  portfoliosPerUser: 2,
  transactionsPerPortfolio: 20,
  alertsPerUser: 5,
  historicalDays: 90,
  includeMarketAlerts: true,
};

// Test dataset - consistent data for testing
const testConfig: SampleDataConfig = {
  userCount: 3,
  stockCount: 20,
  portfoliosPerUser: 1,
  transactionsPerPortfolio: 10,
  alertsPerUser: 3,
  historicalDays: 30,
  includeMarketAlerts: false,
};

// Large dataset - performance testing
const largeConfig: SampleDataConfig = {
  userCount: 100,
  stockCount: 500,
  portfoliosPerUser: 3,
  transactionsPerPortfolio: 50,
  alertsPerUser: 10,
  historicalDays: 365,
  includeMarketAlerts: true,
};
```

## Usage Examples

### Basic Usage

```typescript
import { MockData } from '../mock/index.js';

// Generate demo data
await MockData.generateDemoData();

// Get test user
const testUser = await MockData.getTestUser();
console.log('Test user:', testUser.email);

// Get user's portfolios
const portfolios = await MockData.getTestUserPortfolios();
console.log(`User has ${portfolios.length} portfolios`);

// Get market data
const aapl = MockData.store.getMarketData('AAPL');
console.log('AAPL price:', aapl?.currentPrice);
```

### Advanced Queries

```typescript
// Get all premium users
const premiumUsers = MockData.store.getAllUsers({
  filter: { accountType: 'premium' },
  limit: 10,
  sortBy: 'createdAt',
  sortOrder: 'desc'
});

// Get tech sector stocks
const techStocks = MockData.store.getMarketDataBySector('Technology');

// Get recent transactions for a portfolio
const recentTransactions = MockData.store.getPortfolioTransactions('portfolio-123', {
  limit: 20,
  sortBy: 'executedAt',
  sortOrder: 'desc'
});

// Search stocks by name or symbol
const searchResults = MockData.store.searchStocks('apple');
```

### Custom Data Generation

```typescript
import { UserGenerator, PortfolioGenerator, MarketDataGenerator } from '../mock/index.js';

// Generate specific user
const customUser = UserGenerator.generateUser({
  email: 'custom@example.com',
  accountType: 'professional',
  preferences: {
    riskTolerance: 'aggressive',
    currency: 'EUR',
    investmentGoals: ['wealth_building', 'speculation']
  }
});

// Generate custom portfolio
const customPortfolio = PortfolioGenerator.generatePortfolio(customUser.userId, {
  type: 'individual',
  initialValue: 100000,
  allocationStrategy: 'aggressive'
});

// Generate custom market data
const customStock = MarketDataGenerator.generateMarketData('CUSTOM');
```

## Testing and Development

### Test Data Generation

```typescript
// Generate consistent test data
beforeAll(async () => {
  await MockData.generateTestData();
});

// Clean up after tests
afterAll(() => {
  MockData.clearAll();
});

// Get test user for tests
const testUser = await MockData.getTestUser();
const testPortfolios = await MockData.getTestUserPortfolios();
```

### Data Validation

```typescript
// Validate generated data
const result = await MockData.generateSampleData({
  userCount: 10,
  stockCount: 50,
  // ... other config
});

const validation = SampleDataService.validateSampleData(result);

if (!validation.isValid) {
  console.error('Data validation failed:', validation.errors);
}
```

### Performance Testing

```typescript
// Generate large dataset for performance testing
const startTime = Date.now();

const largeDataset = await MockData.generateLargeDataset('large');

const endTime = Date.now();
console.log(`Generated ${largeDataset.summary.total} records in ${endTime - startTime}ms`);

// Test query performance
const queryStart = Date.now();
const results = MockData.store.getAllUsers({ limit: 1000 });
const queryEnd = Date.now();

console.log(`Query completed in ${queryEnd - queryStart}ms`);
```

## Performance Considerations

### Generation Performance

- **Small datasets** (<10 users): <1 second
- **Medium datasets** (10-100 users): 1-5 seconds  
- **Large datasets** (100+ users): 5-30 seconds

### Memory Usage

- **Small datasets**: <10MB
- **Medium datasets**: 10-50MB
- **Large datasets**: 50-200MB

### Optimization Strategies

1. **Lazy Loading**: Generate data on-demand
2. **Caching**: Cache generated data in memory
3. **Batch Generation**: Generate in batches for large datasets
4. **Selective Generation**: Only generate needed data types
5. **Cleanup**: Regularly clean up unused data

### Query Performance

```typescript
// Efficient queries
const recentUsers = MockData.store.getAllUsers({
  limit: 50,
  sortBy: 'lastLoginAt',
  sortOrder: 'desc'
});

// Avoid full table scans for large datasets
const activeUsers = MockData.store.getAllUsers({
  filter: { isActive: true },
  limit: 100
});
```

## Customization and Extensions

### Adding New Data Types

1. **Define Schema**:
```typescript
export const CustomEntitySchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  value: z.number(),
  createdAt: z.date(),
});

export type CustomEntity = z.infer<typeof CustomEntitySchema>;
```

2. **Create Generator**:
```typescript
export class CustomEntityGenerator {
  static generateCustomEntity(): CustomEntity {
    return {
      id: faker.string.uuid(),
      name: faker.company.name(),
      value: faker.number.float({ min: 0, max: 1000 }),
      createdAt: faker.date.recent(),
    };
  }
}
```

3. **Extend Data Store**:
```typescript
class ExtendedMockDataStore extends MockDataStore {
  private customEntities = new Map<string, CustomEntity>();
  
  createCustomEntity(entity: CustomEntity): CustomEntity {
    this.customEntities.set(entity.id, { ...entity });
    return entity;
  }
  
  // ... other CRUD operations
}
```

### Custom Validation Rules

```typescript
// Add custom validation
const customValidator = (data: GenerationResult): ValidationResult => {
  const errors: string[] = [];
  
  // Custom validation logic
  if (data.users < 1) {
    errors.push('Must have at least one user');
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings: [],
  };
};
```

### Integration with External Data

```typescript
// Fetch real market data and integrate with mock system
const integrationService = {
  async fetchRealMarketData(symbols: string[]): Promise<MarketData[]> {
    // Fetch from external API
    const realData = await externalAPI.getQuotes(symbols);
    
    // Convert to mock data format
    return realData.map(data => ({
      ...MockDataGenerator.generateMarketData(data.symbol),
      currentPrice: data.price,
      volume: data.volume,
      // ... other real data fields
    }));
  }
};
```

The mock data system provides a comprehensive, realistic, and performant foundation for development and testing of financial applications, with extensive customization capabilities and proper data relationships.