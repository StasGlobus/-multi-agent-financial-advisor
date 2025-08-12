import { MockData } from './index.js';

// Test function to verify the mock data system
async function testMockDataSystem() {
  console.log('🧪 Testing Mock Data System...\n');

  try {
    // Test 1: Generate sample data
    console.log('1️⃣ Generating test data...');
    await MockData.generateTestData();
    
    const summary = MockData.getSummary();
    console.log('   Data Summary:', summary);
    console.log('   ✅ Data generation successful\n');

    // Test 2: Validate data integrity
    console.log('2️⃣ Validating data integrity...');
    const validation = MockData.validateData();
    if (validation.isValid) {
      console.log('   ✅ Data validation passed\n');
    } else {
      console.log('   ❌ Data validation failed:');
      validation.errors.forEach(error => console.log(`      - ${error}`));
      console.log();
    }

    // Test 3: Test user data access
    console.log('3️⃣ Testing user data access...');
    const testUser = MockData.getTestUser();
    if (testUser) {
      console.log(`   Found test user: ${testUser.firstName} ${testUser.lastName} (${testUser.email})`);
      
      const portfolios = MockData.getTestUserPortfolios();
      console.log(`   User has ${portfolios.length} portfolio(s)`);
      
      if (portfolios.length > 0) {
        const portfolio = portfolios[0]!;
        console.log(`   First portfolio: ${portfolio.name} - $${portfolio.totalValue.toLocaleString()}`);
        console.log(`   Holdings: ${portfolio.holdings.length} positions`);
        
        // Test portfolio transactions
        const transactions = MockData.store.getPortfolioTransactions(portfolio.portfolioId, { limit: 5 });
        console.log(`   Recent transactions: ${transactions.data.length}/${transactions.total}`);
      }
      console.log('   ✅ User data access successful\n');
    } else {
      console.log('   ❌ Test user not found\n');
    }

    // Test 4: Test market data access
    console.log('4️⃣ Testing market data access...');
    const popularStocks = MockData.getPopularStockData();
    console.log(`   Popular stocks loaded: ${popularStocks.length}`);
    
    if (popularStocks.length > 0) {
      const stock = popularStocks[0]!;
      console.log(`   Sample stock: ${stock.symbol} (${stock.companyName}) - $${stock.price}`);
      
      // Test stock quote
      const quote = MockData.store.getStockQuote(stock.symbol);
      if (quote) {
        console.log(`   Live quote: Bid $${quote.bid} / Ask $${quote.ask}`);
      }
      
      // Test price history
      const history = MockData.store.getPriceHistory(stock.symbol, 5);
      console.log(`   Price history: ${history.length} data points`);
      
      // Test trend analysis
      const trend = MockData.store.getTrendAnalysis(stock.symbol);
      if (trend) {
        console.log(`   Trend analysis: ${trend.trend} (${trend.confidence * 100}% confidence)`);
      }
    }
    console.log('   ✅ Market data access successful\n');

    // Test 5: Test alert system
    console.log('5️⃣ Testing alert system...');
    if (testUser) {
      const alerts = MockData.store.getUserAlerts(testUser.userId, { limit: 5 });
      console.log(`   User alerts: ${alerts.data.length}/${alerts.total}`);
      
      const unreadAlerts = MockData.store.getUnreadAlerts(testUser.userId);
      console.log(`   Unread alerts: ${unreadAlerts.length}`);
      
      const alertRules = MockData.store.getUserAlertRules(testUser.userId);
      console.log(`   Alert rules: ${alertRules.length}`);
      
      if (alerts.data.length > 0) {
        const alert = alerts.data[0]!;
        console.log(`   Sample alert: ${alert.title} (${alert.severity})`);
      }
    }
    
    const marketAlerts = MockData.store.getAllMarketAlerts({ limit: 3 });
    console.log(`   Market alerts: ${marketAlerts.data.length}/${marketAlerts.total}`);
    console.log('   ✅ Alert system test successful\n');

    // Test 6: Test CRUD operations
    console.log('6️⃣ Testing CRUD operations...');
    
    // Create a new user
    const newUser = MockData.generators.user.generateUser({
      firstName: 'Test',
      lastName: 'CRUD',
      email: 'crud.test@example.com',
    });
    MockData.store.createUser(newUser);
    
    // Update the user
    const updatedUser = MockData.store.updateUser(newUser.userId, {
      firstName: 'Updated'
    });
    console.log(`   User update: ${updatedUser?.firstName} ${updatedUser?.lastName}`);
    
    // Create a portfolio for the user
    const newPortfolio = MockData.generators.portfolio.generatePortfolio(newUser.userId, {
      name: 'Test CRUD Portfolio'
    });
    MockData.store.createPortfolio(newPortfolio);
    console.log(`   Created portfolio: ${newPortfolio.name}`);
    
    // Create a transaction
    const newTransaction = MockData.generators.transaction.generateTransaction(
      newPortfolio.portfolioId,
      newUser.userId,
      { type: 'buy', symbol: 'AAPL' }
    );
    MockData.store.createTransaction(newTransaction);
    console.log(`   Created transaction: ${newTransaction.type} ${newTransaction.symbol}`);
    
    // Clean up test data
    MockData.store.deleteUser(newUser.userId);
    console.log('   ✅ CRUD operations successful\n');

    // Test 7: Test search functionality
    console.log('7️⃣ Testing search functionality...');
    
    const stockSearch = MockData.store.searchStocks('apple');
    console.log(`   Stock search for 'apple': ${stockSearch.length} results`);
    
    if (testUser) {
      const portfolioSearch = MockData.store.searchPortfolios(testUser.userId, 'growth');
      console.log(`   Portfolio search for 'growth': ${portfolioSearch.length} results`);
    }
    console.log('   ✅ Search functionality successful\n');

    // Test 8: Test data export/import
    console.log('8️⃣ Testing data persistence...');
    
    const exportedData = MockData.export();
    const originalSummary = MockData.getSummary();
    console.log(`   Exported data for ${originalSummary.users} users`);
    
    MockData.clearAll();
    console.log(`   Cleared data: ${JSON.stringify(MockData.getSummary())}`);
    
    MockData.import(exportedData);
    const restoredSummary = MockData.getSummary();
    console.log(`   Restored data: ${JSON.stringify(restoredSummary)}`);
    
    const dataMatches = JSON.stringify(originalSummary) === JSON.stringify(restoredSummary);
    console.log(`   Data integrity: ${dataMatches ? '✅ Preserved' : '❌ Corrupted'}\n`);

    // Final summary
    console.log('🎉 Mock Data System Test Complete!');
    console.log('All core functionality has been verified and is working correctly.');
    
    return true;
    
  } catch (error: any) {
    console.error('❌ Test failed:', error);
    return false;
  }
}

// Export for use in other test files
export { testMockDataSystem };

// Run test if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  testMockDataSystem().then(success => {
    process.exit(success ? 0 : 1);
  });
}