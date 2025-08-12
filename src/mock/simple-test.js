// Simple JavaScript test to verify the mock data system
const { MockData } = require('../../dist/mock/index.js');

async function runSimpleTest() {
  console.log('🧪 Running Simple Mock Data Test...\n');

  try {
    // Generate test data
    console.log('1️⃣ Generating test data...');
    await MockData.generateTestData();
    
    const summary = MockData.getSummary();
    console.log('   Data Summary:', summary);
    console.log('   ✅ Data generation successful\n');

    // Validate data
    console.log('2️⃣ Validating data...');
    const validation = MockData.validateData();
    console.log('   Validation result:', validation.isValid ? '✅ PASSED' : '❌ FAILED');
    if (!validation.isValid) {
      validation.errors.forEach(error => console.log(`      - ${error}`));
    }
    console.log();

    // Test user access
    console.log('3️⃣ Testing user access...');
    const testUser = MockData.getTestUser();
    if (testUser) {
      console.log(`   Test user found: ${testUser.firstName} ${testUser.lastName}`);
      
      const portfolios = MockData.getTestUserPortfolios();
      console.log(`   Portfolios: ${portfolios.length}`);
      
      if (portfolios.length > 0) {
        const portfolio = portfolios[0];
        console.log(`   First portfolio: ${portfolio.name} - $${portfolio.totalValue.toLocaleString()}`);
      }
    }
    console.log();

    // Test market data
    console.log('4️⃣ Testing market data...');
    const stockData = MockData.getPopularStockData();
    console.log(`   Popular stocks: ${stockData.length}`);
    if (stockData.length > 0) {
      console.log(`   Sample: ${stockData[0].symbol} - $${stockData[0].price}`);
    }
    console.log();

    console.log('🎉 Simple test completed successfully!');
    return true;

  } catch (error) {
    console.error('❌ Test failed:', error);
    return false;
  }
}

runSimpleTest().then(success => {
  process.exit(success ? 0 : 1);
});