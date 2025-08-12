// ES modules test for the mock data system
import { MockData } from '../../dist/mock/index.js';

async function runTest() {
  console.log('🧪 Running ES Modules Mock Data Test...\n');

  try {
    // Generate test data
    console.log('1️⃣ Generating test data...');
    await MockData.generateTestData();
    
    const summary = MockData.getSummary();
    console.log('   Data Summary:', summary);
    console.log('   ✅ Data generation successful\n');

    // Test user access
    console.log('2️⃣ Testing user access...');
    const testUser = MockData.getTestUser();
    if (testUser) {
      console.log(`   Test user found: ${testUser.firstName} ${testUser.lastName}`);
      
      const portfolios = MockData.getTestUserPortfolios();
      console.log(`   Portfolios: ${portfolios.length}`);
      
      if (portfolios.length > 0) {
        const portfolio = portfolios[0];
        console.log(`   First portfolio: ${portfolio.name} - $${portfolio.totalValue.toLocaleString()}`);
        console.log(`   Holdings: ${portfolio.holdings.length} positions`);
        
        // Show sample holding
        if (portfolio.holdings.length > 0) {
          const holding = portfolio.holdings[0];
          console.log(`   Sample holding: ${holding.symbol} - ${holding.shares} shares at $${holding.currentPrice}`);
        }
      }
    }
    console.log();

    // Test market data
    console.log('3️⃣ Testing market data...');
    const stockData = MockData.getPopularStockData();
    console.log(`   Popular stocks: ${stockData.length}`);
    if (stockData.length > 0) {
      console.log(`   Sample: ${stockData[0].symbol} - $${stockData[0].price} (${stockData[0].changePercent.toFixed(2)}%)`);
    }
    console.log();

    // Test alerts
    console.log('4️⃣ Testing alerts...');
    if (testUser) {
      const alerts = MockData.store.getUserAlerts(testUser.userId, { limit: 3 });
      console.log(`   User alerts: ${alerts.data.length}/${alerts.total}`);
      
      if (alerts.data.length > 0) {
        const alert = alerts.data[0];
        console.log(`   Sample alert: ${alert.title} (${alert.severity})`);
      }
    }
    console.log();

    // Test transactions
    console.log('5️⃣ Testing transactions...');
    if (testUser) {
      const portfolios = MockData.getTestUserPortfolios();
      if (portfolios.length > 0) {
        const transactions = MockData.store.getPortfolioTransactions(portfolios[0].portfolioId, { limit: 5 });
        console.log(`   Recent transactions: ${transactions.data.length}/${transactions.total}`);
        
        if (transactions.data.length > 0) {
          const transaction = transactions.data[0];
          console.log(`   Sample transaction: ${transaction.type} ${transaction.symbol || 'N/A'} - $${Math.abs(transaction.totalAmount || 0).toLocaleString()}`);
        }
      }
    }
    console.log();

    console.log('🎉 ES Modules test completed successfully!');
    console.log(`Total data objects: ${JSON.stringify(MockData.getSummary())}`);
    return true;

  } catch (error) {
    console.error('❌ Test failed:', error);
    return false;
  }
}

runTest().then(success => {
  process.exit(success ? 0 : 1);
});