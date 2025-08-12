import { jest } from '@jest/globals';
import type { AgentState } from '../src/graph/stateManager.js';
import type { User, Portfolio, MarketData, Transaction, Alert } from '../src/mock/schemas/index.js';
/**
 * Test utilities for the multi-agent system
 */
export declare class TestUtils {
    /**
     * Create a minimal agent state for testing
     */
    static createTestState(overrides?: Partial<AgentState>): AgentState;
    /**
     * Create a test user with realistic data
     */
    static createTestUser(overrides?: Partial<User>): User;
    /**
     * Create a test portfolio
     */
    static createTestPortfolio(overrides?: Partial<Portfolio>): Portfolio;
    /**
     * Create test market data
     */
    static createTestMarketData(symbol?: string, overrides?: Partial<MarketData>): MarketData;
    /**
     * Create a test transaction
     */
    static createTestTransaction(overrides?: Partial<Transaction>): Transaction;
    /**
     * Create a test alert
     */
    static createTestAlert(overrides?: Partial<Alert>): Alert;
    /**
     * Mock console methods to capture log output in tests
     */
    static mockConsole(): {
        mockLog: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
        mockError: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
        mockWarn: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
        mockInfo: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
        restore: () => void;
    };
    /**
     * Create a mock timer for testing time-dependent functionality
     */
    static mockTimers(): {
        advanceBy: (ms: number) => void;
        runAll: () => void;
        restore: () => import("@jest/environment").Jest;
    };
    /**
     * Create a delay for async testing
     */
    static delay(ms: number): Promise<void>;
    /**
     * Assert that a promise rejects with a specific error
     */
    static expectToReject(promise: Promise<any>, expectedError?: string | RegExp | Error): Promise<Error>;
    /**
     * Create a partial mock of any object
     */
    static createMock<T extends object>(base?: Partial<T>): jest.Mocked<T>;
    /**
     * Generate random test data
     */
    static random: {
        id: () => `${string}-${string}-${string}-${string}-${string}`;
        email: () => string;
        number: (min?: number, max?: number) => number;
        integer: (min?: number, max?: number) => number;
        string: (length?: number) => string;
        boolean: () => boolean;
        date: (start?: Date, end?: Date) => Date;
        symbol: () => string | undefined;
        price: (min?: number, max?: number) => number;
    };
    /**
     * Clean up mock data store between tests
     */
    static cleanupMockData(): Promise<void>;
    /**
     * Setup mock data for tests
     */
    static setupMockData(): Promise<{
        users: User[];
        portfolios: Portfolio[];
        marketData: MarketData[];
        transactions: Transaction[];
        alerts: Alert[];
    }>;
    /**
     * Validate agent state structure
     */
    static validateAgentState(state: any): state is AgentState;
    /**
     * Create a test environment configuration
     */
    static getTestConfig(): {
        environment: "test";
        enableLogging: boolean;
        enableStreaming: boolean;
        enableMockData: boolean;
        timeout: number;
        retryAttempts: number;
    };
    /**
     * Create test event matchers for Jest
     */
    static eventMatchers: {
        toHaveEmittedEvent: (received: any[], eventType: string) => {
            pass: boolean;
            message: () => string;
        };
        toHaveEmittedEventWithData: (received: any[], eventType: string, expectedData: any) => {
            pass: boolean;
            message: () => string;
        };
    };
}
/**
 * Global test setup helper
 */
export declare const setupTest: () => void;
/**
 * Helper for testing async workflows with timeout
 */
export declare const withTimeout: <T>(promise: Promise<T>, timeoutMs?: number) => Promise<T>;
/**
 * Assertion helpers
 */
export declare const assertions: {
    /**
     * Assert that an object has all required properties
     */
    hasRequiredProperties: <T extends object>(obj: T, requiredProps: (keyof T)[]) => void;
    /**
     * Assert that a value is within a numeric range
     */
    isWithinRange: (value: number, min: number, max: number) => void;
    /**
     * Assert that an array has a specific length range
     */
    hasLengthBetween: <T>(array: T[], min: number, max: number) => void;
    /**
     * Assert that a date is recent (within last N seconds)
     */
    isRecentDate: (date: Date, maxAgeSeconds?: number) => void;
};
export default TestUtils;
//# sourceMappingURL=testUtils.d.ts.map