/**
 * Test fixtures - pre-defined test data for consistent testing
 */
import type { User, Portfolio, MarketData, Transaction, Alert } from '../../src/mock/index.js';
export declare const TEST_USER: User;
export declare const CONSERVATIVE_USER: User;
export declare const AGGRESSIVE_USER: User;
export declare const BALANCED_PORTFOLIO: Portfolio;
export declare const CONSERVATIVE_PORTFOLIO: Portfolio;
export declare const AAPL_MARKET_DATA: MarketData;
export declare const SPY_MARKET_DATA: MarketData;
export declare const BUY_TRANSACTION: Transaction;
export declare const SELL_TRANSACTION: Transaction;
export declare const PENDING_TRANSACTION: Transaction;
export declare const PRICE_ALERT: Alert;
export declare const TRIGGERED_ALERT: Alert;
export declare const createTestAgentState: (overrides?: Partial<any>) => any;
export declare const TEST_SCENARIOS: {
    PORTFOLIO_ANALYSIS: {
        requestType: string;
        userQuery: string;
        expectedAgents: string[];
    };
    MARKET_RESEARCH: {
        requestType: string;
        userQuery: string;
        expectedAgents: string[];
    };
    TRADE_EXECUTION: {
        requestType: string;
        userQuery: string;
        expectedAgents: string[];
        requiresApproval: boolean;
    };
    ALERT_MONITORING: {
        requestType: string;
        userQuery: string;
        expectedAgents: string[];
    };
    COMPLEX_ANALYSIS: {
        requestType: string;
        userQuery: string;
        expectedAgents: string[];
        requiresApproval: boolean;
    };
};
export declare const TEST_USERS: {
    userId: string;
    email: string;
    firstName: string;
    lastName: string;
    preferences: {
        theme: "auto" | "light" | "dark";
        currency: "USD" | "EUR" | "GBP" | "JPY" | "CAD" | "AUD";
        notifications: {
            push: boolean;
            email: boolean;
            priceAlerts: boolean;
            portfolioUpdates: boolean;
        };
        riskTolerance: "moderate" | "conservative" | "aggressive";
        investmentGoals: ("retirement" | "wealth_building" | "income_generation" | "capital_preservation" | "speculation")[];
    };
    accountType: "basic" | "premium" | "professional";
    createdAt: Date;
    updatedAt: Date;
    isActive: boolean;
    verificationStatus: "pending" | "verified" | "suspended";
    dateOfBirth?: Date | undefined;
    phone?: string | undefined;
    address?: {
        street: string;
        city: string;
        state: string;
        zipCode: string;
        country: string;
    } | undefined;
    lastLoginAt?: Date | undefined;
}[];
export declare const TEST_PORTFOLIOS: {
    userId: string;
    portfolioId: string;
    holdings: {
        symbol: string;
        sector: string;
        shares: number;
        currentPrice: number;
        companyName: string;
        lastUpdated: Date;
        averageCost: number;
        marketValue: number;
        costBasis: number;
        unrealizedGain: number;
        unrealizedGainPercent: number;
        dayChange: number;
        dayChangePercent: number;
        purchaseDate: Date;
    }[];
    performance: {
        totalReturn: number;
        totalReturnPercent: number;
        dayReturn: number;
        dayReturnPercent: number;
        weekReturn: number;
        weekReturnPercent: number;
        monthReturn: number;
        monthReturnPercent: number;
        yearReturn: number;
        yearReturnPercent: number;
        annualizedReturn: number;
        volatility: number;
        maxDrawdown: number;
        beta?: number | undefined;
        sharpeRatio?: number | undefined;
        alpha?: number | undefined;
    };
    allocation: {
        other: number;
        cash: number;
        stocks: number;
        bonds: number;
        commodities: number;
        crypto: number;
    };
    name: string;
    totalValue: number;
    createdAt: Date;
    updatedAt: Date;
    isActive: boolean;
    cashBalance: number;
    investedAmount: number;
    sectorAllocation: {
        energy: number;
        technology: number;
        healthcare: number;
        financials: number;
        consumerDiscretionary: number;
        communicationServices: number;
        industrials: number;
        consumerStaples: number;
        utilities: number;
        realEstate: number;
        materials: number;
    };
    riskLevel: "low" | "medium" | "high";
    objective: "conservative" | "aggressive" | "growth" | "income" | "balanced";
    rebalanceNeeded: boolean;
    description?: string | undefined;
    lastRebalanceDate?: Date | undefined;
}[];
export declare const TEST_MARKET_DATA: {
    symbol: string;
    change: number;
    sector: "Technology" | "Healthcare" | "Energy" | "Materials" | "Utilities" | "Real Estate" | "Financials" | "Consumer Discretionary" | "Communication Services" | "Industrials" | "Consumer Staples";
    changePercent: number;
    price: number;
    isActive: boolean;
    companyName: string;
    exchange: "NASDAQ" | "NYSE" | "AMEX" | "OTC";
    previousClose: number;
    volume: number;
    averageVolume: number;
    marketCap: number;
    high52Week: number;
    low52Week: number;
    timestamp: Date;
    beta?: number | undefined;
    peRatio?: number | undefined;
    dividendYield?: number | undefined;
    eps?: number | undefined;
}[];
export declare const TEST_TRANSACTIONS: {
    userId: string;
    portfolioId: string;
    type: "split" | "buy" | "sell" | "dividend" | "deposit" | "withdrawal";
    status: "pending" | "cancelled" | "executed" | "failed";
    createdAt: Date;
    updatedAt: Date;
    transactionId: string;
    totalAmount: number;
    fees: number;
    netAmount: number;
    executedAt: Date;
    settlementDate: Date;
    symbol?: string | undefined;
    quantity?: number | undefined;
    price?: number | undefined;
    companyName?: string | undefined;
    orderId?: string | undefined;
    notes?: string | undefined;
}[];
export declare const TEST_ALERTS: {
    userId: string;
    message: string;
    type: "price_alert" | "volume_alert" | "portfolio_alert" | "news_alert" | "earnings_alert" | "dividend_alert" | "rebalance_alert" | "risk_alert" | "system_alert";
    title: string;
    createdAt: Date;
    updatedAt: Date;
    isActive: boolean;
    alertId: string;
    severity: "info" | "success" | "warning" | "critical";
    isRead: boolean;
    isPersistent: boolean;
    triggeredAt: Date;
    symbol?: string | undefined;
    portfolioId?: string | undefined;
    companyName?: string | undefined;
    expiresAt?: Date | undefined;
    triggerValue?: number | undefined;
    currentValue?: number | undefined;
    threshold?: number | undefined;
    condition?: "change" | "above" | "below" | "equals" | undefined;
    acknowledgedAt?: Date | undefined;
    metadata?: Record<string, any> | undefined;
}[];
declare const _default: {
    users: {
        userId: string;
        email: string;
        firstName: string;
        lastName: string;
        preferences: {
            theme: "auto" | "light" | "dark";
            currency: "USD" | "EUR" | "GBP" | "JPY" | "CAD" | "AUD";
            notifications: {
                push: boolean;
                email: boolean;
                priceAlerts: boolean;
                portfolioUpdates: boolean;
            };
            riskTolerance: "moderate" | "conservative" | "aggressive";
            investmentGoals: ("retirement" | "wealth_building" | "income_generation" | "capital_preservation" | "speculation")[];
        };
        accountType: "basic" | "premium" | "professional";
        createdAt: Date;
        updatedAt: Date;
        isActive: boolean;
        verificationStatus: "pending" | "verified" | "suspended";
        dateOfBirth?: Date | undefined;
        phone?: string | undefined;
        address?: {
            street: string;
            city: string;
            state: string;
            zipCode: string;
            country: string;
        } | undefined;
        lastLoginAt?: Date | undefined;
    }[];
    portfolios: {
        userId: string;
        portfolioId: string;
        holdings: {
            symbol: string;
            sector: string;
            shares: number;
            currentPrice: number;
            companyName: string;
            lastUpdated: Date;
            averageCost: number;
            marketValue: number;
            costBasis: number;
            unrealizedGain: number;
            unrealizedGainPercent: number;
            dayChange: number;
            dayChangePercent: number;
            purchaseDate: Date;
        }[];
        performance: {
            totalReturn: number;
            totalReturnPercent: number;
            dayReturn: number;
            dayReturnPercent: number;
            weekReturn: number;
            weekReturnPercent: number;
            monthReturn: number;
            monthReturnPercent: number;
            yearReturn: number;
            yearReturnPercent: number;
            annualizedReturn: number;
            volatility: number;
            maxDrawdown: number;
            beta?: number | undefined;
            sharpeRatio?: number | undefined;
            alpha?: number | undefined;
        };
        allocation: {
            other: number;
            cash: number;
            stocks: number;
            bonds: number;
            commodities: number;
            crypto: number;
        };
        name: string;
        totalValue: number;
        createdAt: Date;
        updatedAt: Date;
        isActive: boolean;
        cashBalance: number;
        investedAmount: number;
        sectorAllocation: {
            energy: number;
            technology: number;
            healthcare: number;
            financials: number;
            consumerDiscretionary: number;
            communicationServices: number;
            industrials: number;
            consumerStaples: number;
            utilities: number;
            realEstate: number;
            materials: number;
        };
        riskLevel: "low" | "medium" | "high";
        objective: "conservative" | "aggressive" | "growth" | "income" | "balanced";
        rebalanceNeeded: boolean;
        description?: string | undefined;
        lastRebalanceDate?: Date | undefined;
    }[];
    marketData: {
        symbol: string;
        change: number;
        sector: "Technology" | "Healthcare" | "Energy" | "Materials" | "Utilities" | "Real Estate" | "Financials" | "Consumer Discretionary" | "Communication Services" | "Industrials" | "Consumer Staples";
        changePercent: number;
        price: number;
        isActive: boolean;
        companyName: string;
        exchange: "NASDAQ" | "NYSE" | "AMEX" | "OTC";
        previousClose: number;
        volume: number;
        averageVolume: number;
        marketCap: number;
        high52Week: number;
        low52Week: number;
        timestamp: Date;
        beta?: number | undefined;
        peRatio?: number | undefined;
        dividendYield?: number | undefined;
        eps?: number | undefined;
    }[];
    transactions: {
        userId: string;
        portfolioId: string;
        type: "split" | "buy" | "sell" | "dividend" | "deposit" | "withdrawal";
        status: "pending" | "cancelled" | "executed" | "failed";
        createdAt: Date;
        updatedAt: Date;
        transactionId: string;
        totalAmount: number;
        fees: number;
        netAmount: number;
        executedAt: Date;
        settlementDate: Date;
        symbol?: string | undefined;
        quantity?: number | undefined;
        price?: number | undefined;
        companyName?: string | undefined;
        orderId?: string | undefined;
        notes?: string | undefined;
    }[];
    alerts: {
        userId: string;
        message: string;
        type: "price_alert" | "volume_alert" | "portfolio_alert" | "news_alert" | "earnings_alert" | "dividend_alert" | "rebalance_alert" | "risk_alert" | "system_alert";
        title: string;
        createdAt: Date;
        updatedAt: Date;
        isActive: boolean;
        alertId: string;
        severity: "info" | "success" | "warning" | "critical";
        isRead: boolean;
        isPersistent: boolean;
        triggeredAt: Date;
        symbol?: string | undefined;
        portfolioId?: string | undefined;
        companyName?: string | undefined;
        expiresAt?: Date | undefined;
        triggerValue?: number | undefined;
        currentValue?: number | undefined;
        threshold?: number | undefined;
        condition?: "change" | "above" | "below" | "equals" | undefined;
        acknowledgedAt?: Date | undefined;
        metadata?: Record<string, any> | undefined;
    }[];
    scenarios: {
        PORTFOLIO_ANALYSIS: {
            requestType: string;
            userQuery: string;
            expectedAgents: string[];
        };
        MARKET_RESEARCH: {
            requestType: string;
            userQuery: string;
            expectedAgents: string[];
        };
        TRADE_EXECUTION: {
            requestType: string;
            userQuery: string;
            expectedAgents: string[];
            requiresApproval: boolean;
        };
        ALERT_MONITORING: {
            requestType: string;
            userQuery: string;
            expectedAgents: string[];
        };
        COMPLEX_ANALYSIS: {
            requestType: string;
            userQuery: string;
            expectedAgents: string[];
            requiresApproval: boolean;
        };
    };
    createTestAgentState: (overrides?: Partial<any>) => any;
};
export default _default;
//# sourceMappingURL=index.d.ts.map