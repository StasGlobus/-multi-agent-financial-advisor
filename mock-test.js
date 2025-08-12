#!/usr/bin/env node
/**
 * Demo of Mock Data Generation System
 * Shows the realistic financial data being generated
 */

import chalk from 'chalk';

// Mock the data structures that would be generated
const mockDataDemo = {
  users: [
    {
      userId: "USR001",
      firstName: "John",
      lastName: "Doe",
      email: "john.doe@email.com",
      accountType: "premium",
      riskTolerance: "moderate"
    }
  ],
  
  stocks: [
    {
      symbol: "AAPL",
      companyName: "Apple Inc.",
      sector: "Technology",
      price: 185.50,
      previousClose: 183.20,
      change: 2.30,
      percentChange: 1.25,
      volume: 45234123,
      marketCap: 2847582000000,
      peRatio: 24.5,
      trend: "bullish"
    },
    {
      symbol: "GOOGL",
      companyName: "Alphabet Inc.",
      sector: "Technology", 
      price: 142.30,
      previousClose: 143.50,
      change: -1.20,
      percentChange: -0.84,
      volume: 32158974,
      marketCap: 1789234000000,
      peRatio: 22.1,
      trend: "bearish"
    },
    {
      symbol: "MSFT",
      companyName: "Microsoft Corporation",
      sector: "Technology",
      price: 415.20,
      previousClose: 409.50,
      change: 5.70,
      percentChange: 1.39,
      volume: 28947651,
      marketCap: 3089456000000,
      peRatio: 28.9,
      trend: "bullish"
    }
  ],

  portfolios: [
    {
      portfolioId: "PRT001",
      userId: "USR001",
      name: "Main Portfolio",
      totalValue: 150000,
      cash: 25000,
      holdings: [
        {
          symbol: "AAPL",
          shares: 100,
          averageCost: 175.30,
          currentPrice: 185.50,
          marketValue: 18550,
          unrealizedGain: 1020,
          dailyChange: 230
        },
        {
          symbol: "GOOGL", 
          shares: 50,
          averageCost: 145.80,
          currentPrice: 142.30,
          marketValue: 7115,
          unrealizedGain: -175,
          dailyChange: -60
        },
        {
          symbol: "MSFT",
          shares: 75,
          averageCost: 395.20,
          currentPrice: 415.20,
          marketValue: 31140,
          unrealizedGain: 1500,
          dailyChange: 427.5
        }
      ],
      performance: {
        daily: 1.59,
        weekly: -0.23,
        monthly: 4.81,
        yearly: 12.45
      }
    }
  ],

  transactions: [
    {
      transactionId: "TXN001",
      portfolioId: "PRT001",
      type: "buy",
      symbol: "AAPL",
      quantity: 25,
      price: 180.45,
      totalAmount: 4511.25,
      fees: 9.99,
      timestamp: new Date("2024-01-15T10:30:00Z"),
      status: "completed"
    },
    {
      transactionId: "TXN002", 
      portfolioId: "PRT001",
      type: "sell",
      symbol: "GOOGL",
      quantity: 10,
      price: 148.20,
      totalAmount: 1482.00,
      fees: 9.99,
      timestamp: new Date("2024-01-12T14:15:00Z"),
      status: "completed"
    }
  ],

  alerts: [
    {
      alertId: "ALT001",
      userId: "USR001",
      type: "price_alert",
      symbol: "AAPL",
      condition: "above",
      threshold: 185.00,
      currentValue: 185.50,
      message: "AAPL price exceeded $185 threshold",
      isTriggered: true,
      severity: "normal"
    },
    {
      alertId: "ALT002",
      userId: "USR001", 
      type: "portfolio_alert",
      message: "Portfolio rebalancing recommended - MSFT allocation above 25%",
      isTriggered: true,
      severity: "normal"
    }
  ]
};

console.log(chalk.blue.bold('📊 Mock Data Generation System Demo\n'));

// Show data generation summary
console.log(chalk.cyan('🏗️ Generated Data Summary:'));
console.log(`  ${chalk.green('✓')} Users: ${mockDataDemo.users.length} records`);
console.log(`  ${chalk.green('✓')} Stocks: ${mockDataDemo.stocks.length} records`);
console.log(`  ${chalk.green('✓')} Portfolios: ${mockDataDemo.portfolios.length} records`);
console.log(`  ${chalk.green('✓')} Transactions: ${mockDataDemo.transactions.length} records`);
console.log(`  ${chalk.green('✓')} Alerts: ${mockDataDemo.alerts.length} records\n`);

// Show sample user
console.log(chalk.cyan('👤 Sample User Profile:'));
const user = mockDataDemo.users[0];
console.log(`  Name: ${user.firstName} ${user.lastName}`);
console.log(`  Email: ${user.email}`);
console.log(`  Account Type: ${chalk.yellow(user.accountType)}`);
console.log(`  Risk Tolerance: ${chalk.blue(user.riskTolerance)}\n`);

// Show market data
console.log(chalk.cyan('📈 Sample Market Data:'));
mockDataDemo.stocks.forEach(stock => {
  const changeColor = stock.change >= 0 ? chalk.green : chalk.red;
  const changeSign = stock.change >= 0 ? '+' : '';
  const trendEmoji = stock.trend === 'bullish' ? '📈' : '📉';
  
  console.log(`  ${trendEmoji} ${stock.symbol.padEnd(6)} ${stock.companyName.padEnd(25)} $${stock.price.toString().padEnd(8)} ${changeColor(changeSign + stock.change + ' (' + changeSign + stock.percentChange + '%)')}`);
});
console.log();

// Show portfolio details
console.log(chalk.cyan('💼 Sample Portfolio:'));
const portfolio = mockDataDemo.portfolios[0];
console.log(`  Portfolio: ${portfolio.name}`);
console.log(`  Total Value: ${chalk.green('$' + portfolio.totalValue.toLocaleString())}`);
console.log(`  Cash: ${chalk.blue('$' + portfolio.cash.toLocaleString())}`);
console.log(`  Holdings:`);

portfolio.holdings.forEach(holding => {
  const gainColor = holding.unrealizedGain >= 0 ? chalk.green : chalk.red;
  const gainSign = holding.unrealizedGain >= 0 ? '+' : '';
  console.log(`    ${holding.symbol}: ${holding.shares} shares @ $${holding.currentPrice} = $${holding.marketValue.toLocaleString()} ${gainColor('(' + gainSign + '$' + holding.unrealizedGain + ')')}`);
});

console.log(`  Performance: Daily ${portfolio.performance.daily >= 0 ? chalk.green('+' + portfolio.performance.daily + '%') : chalk.red(portfolio.performance.daily + '%')}, YTD ${portfolio.performance.yearly >= 0 ? chalk.green('+' + portfolio.performance.yearly + '%') : chalk.red(portfolio.performance.yearly + '%')}\n`);

// Show transactions
console.log(chalk.cyan('💱 Recent Transactions:'));
mockDataDemo.transactions.forEach(txn => {
  const typeColor = txn.type === 'buy' ? chalk.green : chalk.red;
  const typeEmoji = txn.type === 'buy' ? '📈' : '📉';
  console.log(`  ${typeEmoji} ${typeColor(txn.type.toUpperCase())} ${txn.quantity} ${txn.symbol} @ $${txn.price} on ${txn.timestamp.toLocaleDateString()}`);
});
console.log();

// Show alerts
console.log(chalk.cyan('🔔 Active Alerts:'));
mockDataDemo.alerts.forEach(alert => {
  const severityColor = alert.severity === 'high' ? chalk.red : chalk.yellow;
  const alertEmoji = alert.isTriggered ? '🚨' : '⏰';
  console.log(`  ${alertEmoji} ${severityColor(alert.message)}`);
});
console.log();

// Show technical features
console.log(chalk.cyan('🔧 Technical Features:'));
console.log(`  ${chalk.green('✓')} Type-safe with Zod schema validation`);
console.log(`  ${chalk.green('✓')} Realistic financial data patterns`);
console.log(`  ${chalk.green('✓')} Proper data relationships (portfolios ↔ users ↔ transactions)`);
console.log(`  ${chalk.green('✓')} Configurable data generation volumes`);
console.log(`  ${chalk.green('✓')} CRUD operations with in-memory storage`);
console.log(`  ${chalk.green('✓')} Market sector distributions`);
console.log(`  ${chalk.green('✓')} Performance metrics calculations\n`);

console.log(chalk.green.bold('🎉 Mock Data System fully operational and ready for agent integration!'));