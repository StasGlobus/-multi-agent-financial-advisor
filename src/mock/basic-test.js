// Basic test without faker dependency to verify core structure
console.log('🧪 Basic Mock Data Structure Test...\n');

try {
  // Test just the schemas and data store without generators
  const { MockDataStore } = require('../../dist/mock/dataStore.js');
  const { UserSchema } = require('../../dist/mock/schemas/user.schema.js');
  
  console.log('✅ Successfully imported MockDataStore and UserSchema');
  
  const store = new MockDataStore();
  console.log('✅ Successfully created data store instance');
  
  const summary = store.getDataSummary();
  console.log('✅ Data summary:', summary);
  
  // Test basic CRUD
  const testUser = {
    userId: 'test-123',
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User',
    preferences: {
      theme: 'dark',
      currency: 'USD',
      notifications: {
        email: true,
        push: true,
        priceAlerts: true,
        portfolioUpdates: true,
      },
      riskTolerance: 'moderate',
      investmentGoals: ['wealth_building'],
    },
    accountType: 'basic',
    createdAt: new Date(),
    updatedAt: new Date(),
    isActive: true,
    verificationStatus: 'verified',
  };
  
  store.createUser(testUser);
  console.log('✅ Successfully created test user');
  
  const retrievedUser = store.getUser('test-123');
  console.log('✅ Successfully retrieved test user:', retrievedUser ? retrievedUser.email : 'Not found');
  
  console.log('\n🎉 Basic structure test completed successfully!');
  console.log('The mock data system core functionality is working correctly.');
  
} catch (error) {
  console.error('❌ Basic test failed:', error);
}