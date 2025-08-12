// @ts-ignore
import faker from 'faker';
import { MarketData, StockQuote, PriceHistory, TrendAnalysis } from '../schemas/stock.schema.js';

export class MarketDataGenerator {
  private static readonly POPULAR_STOCKS = [
    { symbol: 'AAPL', name: 'Apple Inc.', sector: 'Technology', exchange: 'NASDAQ' },
    { symbol: 'MSFT', name: 'Microsoft Corporation', sector: 'Technology', exchange: 'NASDAQ' },
    { symbol: 'GOOGL', name: 'Alphabet Inc.', sector: 'Communication Services', exchange: 'NASDAQ' },
    { symbol: 'AMZN', name: 'Amazon.com Inc.', sector: 'Consumer Discretionary', exchange: 'NASDAQ' },
    { symbol: 'TSLA', name: 'Tesla Inc.', sector: 'Consumer Discretionary', exchange: 'NASDAQ' },
    { symbol: 'META', name: 'Meta Platforms Inc.', sector: 'Communication Services', exchange: 'NASDAQ' },
    { symbol: 'NVDA', name: 'NVIDIA Corporation', sector: 'Technology', exchange: 'NASDAQ' },
    { symbol: 'JPM', name: 'JPMorgan Chase & Co.', sector: 'Financials', exchange: 'NYSE' },
    { symbol: 'JNJ', name: 'Johnson & Johnson', sector: 'Healthcare', exchange: 'NYSE' },
    { symbol: 'V', name: 'Visa Inc.', sector: 'Financials', exchange: 'NYSE' },
    { symbol: 'PG', name: 'Procter & Gamble Co.', sector: 'Consumer Staples', exchange: 'NYSE' },
    { symbol: 'UNH', name: 'UnitedHealth Group Inc.', sector: 'Healthcare', exchange: 'NYSE' },
    { symbol: 'HD', name: 'The Home Depot Inc.', sector: 'Consumer Discretionary', exchange: 'NYSE' },
    { symbol: 'MA', name: 'Mastercard Inc.', sector: 'Financials', exchange: 'NYSE' },
    { symbol: 'DIS', name: 'The Walt Disney Company', sector: 'Communication Services', exchange: 'NYSE' },
    { symbol: 'ADBE', name: 'Adobe Inc.', sector: 'Technology', exchange: 'NASDAQ' },
    { symbol: 'NFLX', name: 'Netflix Inc.', sector: 'Communication Services', exchange: 'NASDAQ' },
    { symbol: 'CRM', name: 'Salesforce Inc.', sector: 'Technology', exchange: 'NYSE' },
    { symbol: 'PYPL', name: 'PayPal Holdings Inc.', sector: 'Financials', exchange: 'NASDAQ' },
    { symbol: 'XOM', name: 'Exxon Mobil Corporation', sector: 'Energy', exchange: 'NYSE' },
  ];

  static generateMarketData(overrides: Partial<MarketData> = {}): MarketData {
    const stockInfo = faker.helpers.arrayElement(this.POPULAR_STOCKS);
    const basePrice = faker.number.float({ min: 20, max: 300, fractionDigits: 2 });
    const change = faker.number.float({ min: -15, max: 15, fractionDigits: 2 });
    const previousClose = basePrice - change;
    const changePercent = (change / previousClose) * 100;
    
    // Generate realistic market cap based on stock type
    const marketCapMultiplier = stockInfo.sector === 'Technology' ? 
      faker.number.float({ min: 500, max: 3000 }) : 
      faker.number.float({ min: 50, max: 800 });
    
    const marketCap = marketCapMultiplier * 1000000000; // Convert to actual market cap

    return {
      symbol: stockInfo.symbol,
      companyName: stockInfo.name,
      exchange: stockInfo.exchange as 'NASDAQ' | 'NYSE' | 'AMEX' | 'OTC',
      sector: stockInfo.sector as any,
      price: basePrice,
      previousClose,
      change,
      changePercent: parseFloat(changePercent.toFixed(2)),
      volume: faker.number.int({ min: 100000, max: 50000000 }),
      averageVolume: faker.number.int({ min: 500000, max: 20000000 }),
      marketCap,
      peRatio: faker.datatype.boolean({ probability: 0.8 }) 
        ? faker.number.float({ min: 5, max: 45, fractionDigits: 2 })
        : undefined,
      dividendYield: faker.datatype.boolean({ probability: 0.6 })
        ? faker.number.float({ min: 0, max: 6, fractionDigits: 2 })
        : undefined,
      high52Week: faker.number.float({ min: basePrice, max: basePrice * 1.8, fractionDigits: 2 }),
      low52Week: faker.number.float({ min: basePrice * 0.3, max: basePrice, fractionDigits: 2 }),
      beta: faker.datatype.boolean({ probability: 0.9 })
        ? faker.number.float({ min: 0.3, max: 2.5, fractionDigits: 2 })
        : undefined,
      eps: faker.datatype.boolean({ probability: 0.8 })
        ? faker.number.float({ min: -2, max: 15, fractionDigits: 2 })
        : undefined,
      timestamp: new Date(),
      isActive: true,
      ...overrides,
    };
  }

  static generateStockQuote(symbol: string, basePrice?: number): StockQuote {
    const price = basePrice || faker.number.float({ min: 20, max: 300, fractionDigits: 2 });
    const spread = price * 0.001; // 0.1% spread
    const bid = price - spread / 2;
    const ask = price + spread / 2;

    return {
      symbol,
      price: parseFloat(price.toFixed(2)),
      bid: parseFloat(bid.toFixed(2)),
      ask: parseFloat(ask.toFixed(2)),
      bidSize: faker.number.int({ min: 100, max: 10000 }),
      askSize: faker.number.int({ min: 100, max: 10000 }),
      volume: faker.number.int({ min: 1000, max: 1000000 }),
      timestamp: new Date(),
    };
  }

  static generatePriceHistory(symbol: string, days: number = 365): PriceHistory[] {
    const history: PriceHistory[] = [];
    let currentPrice = faker.number.float({ min: 50, max: 200, fractionDigits: 2 });
    
    for (let i = days; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      
      // Add some realistic price movement
      const volatility = faker.number.float({ min: -0.05, max: 0.05 });
      const drift = faker.number.float({ min: -0.001, max: 0.002 }); // Slight upward bias
      currentPrice = Math.max(1, currentPrice * (1 + drift + volatility));
      
      const dayVolatility = faker.number.float({ min: 0.01, max: 0.03 });
      const open = currentPrice * (1 + faker.number.float({ min: -dayVolatility, max: dayVolatility }));
      const high = Math.max(open, currentPrice) * (1 + faker.number.float({ min: 0, max: dayVolatility }));
      const low = Math.min(open, currentPrice) * (1 - faker.number.float({ min: 0, max: dayVolatility }));
      const close = currentPrice;
      
      history.push({
        symbol,
        date,
        open: parseFloat(open.toFixed(2)),
        high: parseFloat(high.toFixed(2)),
        low: parseFloat(low.toFixed(2)),
        close: parseFloat(close.toFixed(2)),
        adjustedClose: parseFloat(close.toFixed(2)),
        volume: faker.number.int({ min: 100000, max: 5000000 }),
      });
    }
    
    return history;
  }

  static generateTrendAnalysis(symbol: string, currentPrice: number): TrendAnalysis {
    const trend = faker.helpers.arrayElement(['bullish', 'bearish', 'neutral']);
    const strength = faker.helpers.arrayElement(['weak', 'moderate', 'strong']);
    const timeframe = faker.helpers.arrayElement(['1d', '1w', '1m', '3m', '6m', '1y']);
    
    const sma20 = currentPrice * faker.number.float({ min: 0.95, max: 1.05 });
    const sma50 = currentPrice * faker.number.float({ min: 0.90, max: 1.10 });
    const sma200 = currentPrice * faker.number.float({ min: 0.80, max: 1.20 });
    
    return {
      symbol,
      trend,
      strength,
      timeframe,
      indicators: {
        sma20: parseFloat(sma20.toFixed(2)),
        sma50: parseFloat(sma50.toFixed(2)),
        sma200: parseFloat(sma200.toFixed(2)),
        rsi: faker.number.float({ min: 20, max: 80, fractionDigits: 1 }),
        macd: faker.number.float({ min: -5, max: 5, fractionDigits: 3 }),
      },
      analysis: this.generateTechnicalAnalysis(trend, strength),
      confidence: faker.number.float({ min: 0.6, max: 0.95, fractionDigits: 2 }),
      lastUpdated: new Date(),
    };
  }

  private static generateTechnicalAnalysis(trend: string, strength: string): string {
    const trendMessages = {
      bullish: [
        'Price is trending upward with strong momentum',
        'Bullish signals indicate continued upward movement',
        'Technical indicators support a positive outlook'
      ],
      bearish: [
        'Downward pressure continues to weigh on price',
        'Bearish momentum suggests further declines possible',
        'Technical indicators point to continued weakness'
      ],
      neutral: [
        'Price is consolidating within a trading range',
        'Mixed signals suggest sideways movement',
        'Technical indicators show no clear directional bias'
      ]
    };

    const strengthModifiers = {
      weak: 'with limited conviction',
      moderate: 'with decent follow-through expected',
      strong: 'with high conviction and momentum'
    };

    const baseMessage = faker.helpers.arrayElement(trendMessages[trend as keyof typeof trendMessages]) || 'No trend analysis available';
    return `${baseMessage} ${strengthModifiers[strength as keyof typeof strengthModifiers]}.`;
  }

  static generateMultipleStocks(count: number): MarketData[] {
    const stocks = faker.helpers.arrayElements(this.POPULAR_STOCKS, count);
    return stocks.map((stock: any) => this.generateMarketData({
      symbol: stock.symbol,
      companyName: stock.name,
      sector: stock.sector as any,
      exchange: stock.exchange as any,
    }));
  }

  static getPopularStocks(): typeof MarketDataGenerator.POPULAR_STOCKS {
    return this.POPULAR_STOCKS;
  }
}