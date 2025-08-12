/**
 * Jest test setup file
 * This file runs before all tests to set up the global test environment
 */
import { jest } from '@jest/globals';
import { TestUtils, setupTest } from './testUtils.js';
// Set longer timeout for integration tests
jest.setTimeout(30000);
// Setup global test hooks
setupTest();
// Mock console methods by default for cleaner test output
const mockConsole = TestUtils.mockConsole();
// Configure global test environment
beforeAll(async () => {
    // Initialize any global test resources
    process.env.NODE_ENV = 'test';
    process.env.LOG_LEVEL = 'error'; // Reduce logging noise in tests
    console.log('🧪 Setting up test environment...');
    // Setup mock data
    await TestUtils.setupMockData();
});
afterAll(async () => {
    // Cleanup global resources
    await TestUtils.cleanupMockData();
    mockConsole.restore();
    console.log('✅ Test environment cleaned up');
});
// Configure Jest matchers
expect.extend({
    toHaveEmittedEvent: TestUtils.eventMatchers.toHaveEmittedEvent,
    toHaveEmittedEventWithData: TestUtils.eventMatchers.toHaveEmittedEventWithData,
});
// Global test utilities
global.TestUtils = TestUtils;
// Error handling for unhandled promises in tests
process.on('unhandledRejection', (reason) => {
    console.error('Unhandled Promise Rejection in test:', reason);
});
process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception in test:', error);
});
//# sourceMappingURL=setup.js.map