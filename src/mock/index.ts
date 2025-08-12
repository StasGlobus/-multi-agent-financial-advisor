// Schemas
export * from './schemas/user.schema.js';
export * from './schemas/stock.schema.js';
export * from './schemas/portfolio.schema.js';
export * from './schemas/transaction.schema.js';
export * from './schemas/alert.schema.js';

// Generators
export { UserGenerator } from './generators/userGenerator.js';
export { MarketDataGenerator } from './generators/marketDataGenerator.js';
export { PortfolioGenerator } from './generators/portfolioGenerator.js';
export { TransactionGenerator } from './generators/transactionGenerator.js';
export { AlertGenerator } from './generators/alertGenerator.js';

// Data Store
export { 
  MockDataStore, 
  mockDataStore, 
  type QueryOptions, 
  type PaginatedResult 
} from './dataStore.js';

// Sample Data Service
export { 
  SampleDataService, 
  type SampleDataConfig 
} from './sampleData.js';

// Import everything we need first
import { mockDataStore } from './dataStore.js';
import { SampleDataService } from './sampleData.js';
import { UserGenerator } from './generators/userGenerator.js';
import { MarketDataGenerator } from './generators/marketDataGenerator.js';
import { PortfolioGenerator } from './generators/portfolioGenerator.js';
import { TransactionGenerator } from './generators/transactionGenerator.js';
import { AlertGenerator } from './generators/alertGenerator.js';

// Convenience exports for common operations
export const MockData = {
  // Data Store
  store: mockDataStore,
  
  // Sample Data Generation
  generateSampleData: SampleDataService.generateSampleData.bind(SampleDataService),
  generateDemoData: SampleDataService.generateDemoData.bind(SampleDataService),
  generateTestData: SampleDataService.generateTestData.bind(SampleDataService),
  generateLargeDataset: SampleDataService.generateLargeDataset.bind(SampleDataService),
  
  // Data Validation
  validateData: SampleDataService.validateSampleData.bind(SampleDataService),
  
  // Quick Access Methods
  getTestUser: SampleDataService.getTestUser.bind(SampleDataService),
  getTestUserPortfolios: SampleDataService.getTestUserPortfolios.bind(SampleDataService),
  getPopularStockData: SampleDataService.getPopularStockData.bind(SampleDataService),
  
  // Generators (for custom data generation)
  generators: {
    user: UserGenerator,
    market: MarketDataGenerator,
    portfolio: PortfolioGenerator,
    transaction: TransactionGenerator,
    alert: AlertGenerator,
  },
  
  // Data Summary
  getSummary: () => mockDataStore.getDataSummary(),
  
  // Data Management
  clearAll: () => mockDataStore.clearAllData(),
  export: () => mockDataStore.exportData(),
  import: (data: ReturnType<typeof mockDataStore.exportData>) => mockDataStore.importData(data),
};

// Type re-exports for convenience
export type {
  User,
  UserPreferences,
  MarketData,
  StockQuote,
  PriceHistory,
  TrendAnalysis,
  Portfolio,
  Holding,
  PerformanceMetrics,
  PortfolioAllocation,
  SectorAllocation,
  PortfolioSummary,
  Transaction,
  Order,
  Trade,
  Dividend,
  TransactionSummary,
  Alert,
  AlertRule,
  Notification,
  MarketAlert,
  AlertSummary,
} from './schemas/index.js';

// Create a barrel export for schemas
export * as Schemas from './schemas/index.js';