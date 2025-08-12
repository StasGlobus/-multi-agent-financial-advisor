// @ts-ignore
import faker from 'faker';
import { 
  Transaction, 
  Order, 
  Trade, 
  Dividend, 
  TransactionSummary 
} from '../schemas/transaction.schema.js';
import { MarketDataGenerator } from './marketDataGenerator.js';

export class TransactionGenerator {
  static generateTransaction(
    portfolioId: string,
    userId: string,
    overrides: Partial<Transaction> = {}
  ): Transaction {
    const type = overrides.type || faker.helpers.weightedArrayElement([
      { weight: 40, value: 'buy' },
      { weight: 30, value: 'sell' },
      { weight: 15, value: 'dividend' },
      { weight: 10, value: 'deposit' },
      { weight: 4, value: 'withdrawal' },
      { weight: 1, value: 'split' }
    ]);

    const isStockTransaction = ['buy', 'sell', 'dividend', 'split'].includes(type);
    const stockInfo = isStockTransaction 
      ? faker.helpers.arrayElement(MarketDataGenerator.getPopularStocks())
      : null;

    const executedAt = faker.date.past({ years: 2 });
    const settlementDate = new Date(executedAt);
    settlementDate.setDate(settlementDate.getDate() + 
      (type === 'buy' || type === 'sell' ? 2 : 0) // T+2 settlement for stock trades
    );

    let transaction: Partial<Transaction> = {
      transactionId: faker.string.uuid(),
      portfolioId,
      userId,
      type,
      executedAt,
      settlementDate,
      orderId: isStockTransaction ? faker.string.uuid() : undefined,
      status: faker.helpers.weightedArrayElement([
        { weight: 90, value: 'executed' },
        { weight: 5, value: 'pending' },
        { weight: 3, value: 'cancelled' },
        { weight: 2, value: 'failed' }
      ]),
      notes: faker.datatype.boolean({ probability: 0.3 })
        ? faker.lorem.sentence()
        : undefined,
      createdAt: executedAt,
      updatedAt: faker.date.between({ from: executedAt, to: new Date() }),
    };

    switch (type) {
      case 'buy':
      case 'sell': {
        const quantity = faker.number.float({ min: 1, max: 500, fractionDigits: 2 });
        const price = faker.number.float({ min: 20, max: 300, fractionDigits: 2 });
        const totalAmount = quantity * price;
        const fees = faker.number.float({ min: 0, max: 25, fractionDigits: 2 });
        
        transaction = {
          ...transaction,
          symbol: stockInfo!.symbol,
          companyName: stockInfo!.name,
          quantity,
          price,
          totalAmount: type === 'sell' ? totalAmount : -totalAmount,
          fees,
          netAmount: type === 'sell' ? totalAmount - fees : -(totalAmount + fees),
        };
        break;
      }

      case 'dividend': {
        const sharesHeld = faker.number.float({ min: 10, max: 1000, fractionDigits: 2 });
        const dividendPerShare = faker.number.float({ min: 0.1, max: 5, fractionDigits: 2 });
        const totalAmount = sharesHeld * dividendPerShare;
        
        transaction = {
          ...transaction,
          symbol: stockInfo!.symbol,
          companyName: stockInfo!.name,
          quantity: sharesHeld,
          price: dividendPerShare,
          totalAmount,
          fees: 0,
          netAmount: totalAmount,
        };
        break;
      }

      case 'split': {
        const sharesHeld = faker.number.float({ min: 10, max: 500, fractionDigits: 2 });
        const splitRatio = faker.helpers.arrayElement([2, 3, 0.5]); // 2:1, 3:1, or 1:2 split
        
        transaction = {
          ...transaction,
          symbol: stockInfo!.symbol,
          companyName: stockInfo!.name,
          quantity: sharesHeld * (splitRatio - 1), // Additional shares from split
          price: 0,
          totalAmount: 0,
          fees: 0,
          netAmount: 0,
          notes: `Stock split ${splitRatio}:1`,
        };
        break;
      }

      case 'deposit':
      case 'withdrawal': {
        const amount = faker.number.float({ min: 100, max: 50000, fractionDigits: 2 });
        
        transaction = {
          ...transaction,
          totalAmount: type === 'deposit' ? amount : -amount,
          fees: type === 'withdrawal' ? faker.number.float({ min: 0, max: 35, fractionDigits: 2 }) : 0,
          netAmount: type === 'deposit' ? amount : -(amount + (transaction.fees || 0)),
        };
        break;
      }
    }

    return {
      ...transaction,
      fees: transaction.fees || 0,
      ...overrides,
    } as Transaction;
  }

  static generateOrder(
    portfolioId: string,
    userId: string,
    overrides: Partial<Order> = {}
  ): Order {
    const type = faker.helpers.weightedArrayElement([
      { weight: 60, value: 'market' },
      { weight: 30, value: 'limit' },
      { weight: 8, value: 'stop' },
      { weight: 2, value: 'stop_limit' }
    ]);

    const side = faker.helpers.arrayElement(['buy', 'sell']);
    const stockInfo = faker.helpers.arrayElement(MarketDataGenerator.getPopularStocks());
    const quantity = faker.number.float({ min: 1, max: 1000, fractionDigits: 2 });
    const marketPrice = faker.number.float({ min: 20, max: 300, fractionDigits: 2 });
    
    const createdAt = faker.date.recent({ days: 30 });
    const status = faker.helpers.weightedArrayElement([
      { weight: 60, value: 'filled' },
      { weight: 20, value: 'pending' },
      { weight: 10, value: 'partial' },
      { weight: 7, value: 'cancelled' },
      { weight: 3, value: 'rejected' }
    ]);

    const filledQuantity = status === 'filled' ? quantity :
      status === 'partial' ? faker.number.float({ min: 0, max: quantity, fractionDigits: 2 }) : 0;

    return {
      orderId: faker.string.uuid(),
      portfolioId,
      userId,
      type,
      side,
      symbol: stockInfo.symbol,
      quantity,
      price: ['limit', 'stop_limit'].includes(type) 
        ? faker.number.float({ min: marketPrice * 0.95, max: marketPrice * 1.05, fractionDigits: 2 })
        : undefined,
      stopPrice: ['stop', 'stop_limit'].includes(type)
        ? faker.number.float({ min: marketPrice * 0.85, max: marketPrice * 1.15, fractionDigits: 2 })
        : undefined,
      timeInForce: faker.helpers.weightedArrayElement([
        { weight: 70, value: 'day' },
        { weight: 25, value: 'gtc' },
        { weight: 3, value: 'ioc' },
        { weight: 2, value: 'fok' }
      ]),
      status,
      filledQuantity,
      averageFillPrice: filledQuantity > 0 
        ? faker.number.float({ min: marketPrice * 0.98, max: marketPrice * 1.02, fractionDigits: 2 })
        : undefined,
      remainingQuantity: quantity - filledQuantity,
      createdAt,
      updatedAt: faker.date.between({ from: createdAt, to: new Date() }),
      expiresAt: type === 'gtc' ? faker.date.future({ days: 90 }) : undefined,
      cancelledAt: status === 'cancelled' 
        ? faker.date.between({ from: createdAt, to: new Date() })
        : undefined,
      rejectionReason: status === 'rejected' 
        ? faker.helpers.arrayElement([
            'Insufficient funds',
            'Invalid order size',
            'Market closed',
            'Symbol not found',
            'Price out of range'
          ])
        : undefined,
      ...overrides,
    };
  }

  static generateTrade(
    orderId: string,
    portfolioId: string,
    symbol: string,
    overrides: Partial<Trade> = {}
  ): Trade {
    const side = faker.helpers.arrayElement(['buy', 'sell']);
    const quantity = faker.number.float({ min: 1, max: 500, fractionDigits: 2 });
    const price = faker.number.float({ min: 20, max: 300, fractionDigits: 2 });
    const amount = quantity * price;

    return {
      tradeId: faker.string.uuid(),
      orderId,
      portfolioId,
      symbol,
      side,
      quantity,
      price,
      amount,
      executedAt: faker.date.recent({ days: 30 }),
      commission: faker.number.float({ min: 0, max: 10, fractionDigits: 2 }),
      venue: faker.helpers.arrayElement(['NASDAQ', 'NYSE', 'ARCA', 'BATS']),
      ...overrides,
    };
  }

  static generateDividend(
    portfolioId: string,
    overrides: Partial<Dividend> = {}
  ): Dividend {
    const stockInfo = faker.helpers.arrayElement(MarketDataGenerator.getPopularStocks());
    const sharesHeld = faker.number.float({ min: 10, max: 1000, fractionDigits: 2 });
    const dividendPerShare = faker.number.float({ min: 0.1, max: 5, fractionDigits: 2 });
    const totalDividend = sharesHeld * dividendPerShare;
    const taxWithholding = totalDividend * faker.number.float({ min: 0, max: 0.15, fractionDigits: 3 });
    
    const exDividendDate = faker.date.recent({ days: 60 });
    const recordDate = new Date(exDividendDate);
    recordDate.setDate(recordDate.getDate() + 1);
    const paymentDate = new Date(recordDate);
    paymentDate.setDate(paymentDate.getDate() + faker.number.int({ min: 14, max: 45 }));
    const declarationDate = new Date(exDividendDate);
    declarationDate.setDate(declarationDate.getDate() - faker.number.int({ min: 30, max: 90 }));

    return {
      dividendId: faker.string.uuid(),
      portfolioId,
      symbol: stockInfo.symbol,
      companyName: stockInfo.name,
      sharesHeld,
      dividendPerShare,
      totalDividend,
      paymentDate,
      exDividendDate,
      recordDate,
      declarationDate,
      dividendType: faker.helpers.weightedArrayElement([
        { weight: 80, value: 'regular' },
        { weight: 15, value: 'qualified' },
        { weight: 4, value: 'special' },
        { weight: 1, value: 'non_qualified' }
      ]),
      taxWithholding,
      netDividend: totalDividend - taxWithholding,
      createdAt: paymentDate,
      ...overrides,
    };
  }

  static generateTransactionSummary(
    transactions: Transaction[],
    period: 'day' | 'week' | 'month' | 'quarter' | 'year' = 'month'
  ): TransactionSummary {
    const now = new Date();
    let startDate: Date;
    
    switch (period) {
      case 'day':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'quarter':
        startDate = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
    }

    const periodTransactions = transactions.filter(t => 
      t.executedAt >= startDate && t.executedAt <= now
    );

    const buys = periodTransactions.filter(t => t.type === 'buy');
    const sells = periodTransactions.filter(t => t.type === 'sell');
    const deposits = periodTransactions.filter(t => t.type === 'deposit');
    const withdrawals = periodTransactions.filter(t => t.type === 'withdrawal');
    const dividends = periodTransactions.filter(t => t.type === 'dividend');

    const totalBuys = buys.length;
    const totalSells = sells.length;
    const buyVolume = Math.abs(buys.reduce((sum, t) => sum + (t.totalAmount || 0), 0));
    const sellVolume = sells.reduce((sum, t) => sum + (t.totalAmount || 0), 0);
    const netVolume = sellVolume - buyVolume;
    const totalFees = periodTransactions.reduce((sum, t) => sum + (t.fees || 0), 0);
    const totalDividends = dividends.reduce((sum, t) => sum + (t.totalAmount || 0), 0);
    const depositsAmount = deposits.reduce((sum, t) => sum + (t.totalAmount || 0), 0);
    const withdrawalsAmount = Math.abs(withdrawals.reduce((sum, t) => sum + (t.totalAmount || 0), 0));
    const netCashFlow = depositsAmount - withdrawalsAmount + totalDividends + netVolume;

    return {
      period,
      startDate,
      endDate: now,
      totalBuys,
      totalSells,
      buyVolume: parseFloat(buyVolume.toFixed(2)),
      sellVolume: parseFloat(sellVolume.toFixed(2)),
      netVolume: parseFloat(netVolume.toFixed(2)),
      totalFees: parseFloat(totalFees.toFixed(2)),
      totalDividends: parseFloat(totalDividends.toFixed(2)),
      netCashFlow: parseFloat(netCashFlow.toFixed(2)),
      transactionCount: periodTransactions.length,
    };
  }

  static generateTransactionHistory(
    portfolioId: string,
    userId: string,
    count: number
  ): Transaction[] {
    return Array.from({ length: count }, () => 
      this.generateTransaction(portfolioId, userId)
    ).sort((a, b) => b.executedAt.getTime() - a.executedAt.getTime());
  }

  static generateOrderHistory(
    portfolioId: string,
    userId: string,
    count: number
  ): Order[] {
    return Array.from({ length: count }, () => 
      this.generateOrder(portfolioId, userId)
    ).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  static generateRealisticTransactionSequence(
    portfolioId: string,
    userId: string,
    symbol: string,
    durationDays: number = 365
  ): Transaction[] {
    const transactions: Transaction[] = [];
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - durationDays);
    
    let currentDate = new Date(startDate);
    let position = 0; // Current number of shares held
    
    while (currentDate < new Date()) {
      // Random chance of transaction occurring
      if (faker.datatype.boolean({ probability: 0.05 })) { // 5% chance per day
        const canSell = position > 0;
        const action = canSell && faker.datatype.boolean({ probability: 0.4 }) ? 'sell' : 'buy';
        
        const quantity = faker.number.float({ min: 1, max: 100, fractionDigits: 2 });
        const price = faker.number.float({ min: 50, max: 200, fractionDigits: 2 });
        
        if (action === 'sell' && quantity > position) {
          // Don't sell more than we have
          continue;
        }
        
        const transaction = this.generateTransaction(portfolioId, userId, {
          type: action,
          symbol,
          quantity: action === 'sell' ? Math.min(quantity, position) : quantity,
          price,
          executedAt: new Date(currentDate),
        });
        
        transactions.push(transaction);
        
        if (action === 'buy') {
          position += transaction.quantity || 0;
        } else {
          position -= transaction.quantity || 0;
        }
      }
      
      // Move to next day
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return transactions.sort((a, b) => b.executedAt.getTime() - a.executedAt.getTime());
  }
}