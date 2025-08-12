// @ts-ignore
import faker from 'faker';
import { 
  Alert, 
  AlertRule, 
  Notification, 
  MarketAlert, 
  AlertSummary 
} from '../schemas/alert.schema.js';
import { MarketDataGenerator } from './marketDataGenerator.js';

export class AlertGenerator {
  static generateAlert(
    userId: string,
    portfolioId?: string,
    overrides: Partial<Alert> = {}
  ): Alert {
    const type = overrides.type || faker.helpers.weightedArrayElement([
      { weight: 25, value: 'price_alert' },
      { weight: 20, value: 'portfolio_alert' },
      { weight: 15, value: 'volume_alert' },
      { weight: 12, value: 'news_alert' },
      { weight: 10, value: 'risk_alert' },
      { weight: 8, value: 'rebalance_alert' },
      { weight: 5, value: 'earnings_alert' },
      { weight: 3, value: 'dividend_alert' },
      { weight: 2, value: 'system_alert' }
    ]);

    const severity = faker.helpers.weightedArrayElement([
      { weight: 50, value: 'info' },
      { weight: 30, value: 'warning' },
      { weight: 15, value: 'success' },
      { weight: 5, value: 'critical' }
    ]);

    const triggeredAt = faker.date.recent({ days: 30 });
    const stockInfo = faker.helpers.arrayElement(MarketDataGenerator.getPopularStocks());

    let alert: Partial<Alert> = {
      alertId: faker.string.uuid(),
      userId,
      portfolioId: portfolioId || (faker.datatype.boolean({ probability: 0.8 }) ? faker.string.uuid() : undefined),
      type,
      severity,
      isRead: faker.datatype.boolean({ probability: 0.6 }),
      isActive: faker.datatype.boolean({ probability: 0.9 }),
      isPersistent: faker.datatype.boolean({ probability: 0.2 }),
      triggeredAt,
      expiresAt: faker.datatype.boolean({ probability: 0.3 }) 
        ? faker.date.future({ days: 30 }) 
        : undefined,
      acknowledgedAt: faker.datatype.boolean({ probability: 0.4 })
        ? faker.date.between({ from: triggeredAt, to: new Date() })
        : undefined,
      createdAt: triggeredAt,
      updatedAt: faker.date.between({ from: triggeredAt, to: new Date() }),
    };

    // Generate type-specific content
    switch (type) {
      case 'price_alert': {
        const currentPrice = faker.number.float({ min: 50, max: 300, fractionDigits: 2 });
        const threshold = faker.number.float({ min: 40, max: 320, fractionDigits: 2 });
        const condition = currentPrice > threshold ? 'above' : 'below';
        
        alert = {
          ...alert,
          title: `Price Alert: ${stockInfo.symbol}`,
          message: `${stockInfo.name} has ${condition === 'above' ? 'risen above' : 'fallen below'} your target price of $${threshold}. Current price: $${currentPrice}`,
          symbol: stockInfo.symbol,
          companyName: stockInfo.name,
          triggerValue: threshold,
          currentValue: currentPrice,
          threshold,
          condition,
        };
        break;
      }

      case 'volume_alert': {
        const currentVolume = faker.number.int({ min: 1000000, max: 50000000 });
        const avgVolume = faker.number.int({ min: 500000, max: 20000000 });
        const volumeSpike = ((currentVolume - avgVolume) / avgVolume * 100).toFixed(1);
        
        alert = {
          ...alert,
          title: `Volume Spike: ${stockInfo.symbol}`,
          message: `${stockInfo.name} is experiencing unusual volume. Current volume: ${currentVolume.toLocaleString()}, ${volumeSpike}% above average.`,
          symbol: stockInfo.symbol,
          companyName: stockInfo.name,
          currentValue: currentVolume,
          threshold: avgVolume * 1.5,
          condition: 'above',
        };
        break;
      }

      case 'portfolio_alert': {
        const changePercent = faker.number.float({ min: -10, max: 15, fractionDigits: 2 });
        const portfolioValue = faker.number.float({ min: 10000, max: 500000, fractionDigits: 2 });
        
        alert = {
          ...alert,
          title: `Portfolio ${changePercent > 0 ? 'Gain' : 'Loss'} Alert`,
          message: `Your portfolio has ${changePercent > 0 ? 'gained' : 'lost'} ${Math.abs(changePercent)}% today. Current value: $${portfolioValue.toLocaleString()}`,
          currentValue: changePercent,
          threshold: changePercent > 0 ? 5 : -5,
          condition: changePercent > 0 ? 'above' : 'below',
        };
        break;
      }

      case 'earnings_alert': {
        const earningsDate = faker.date.future({ days: 14 });
        
        alert = {
          ...alert,
          title: `Upcoming Earnings: ${stockInfo.symbol}`,
          message: `${stockInfo.name} will report earnings on ${earningsDate.toLocaleDateString()}. Consider reviewing your position.`,
          symbol: stockInfo.symbol,
          companyName: stockInfo.name,
          metadata: {
            earningsDate: earningsDate.toISOString(),
            estimatedEPS: faker.number.float({ min: 0.5, max: 5, fractionDigits: 2 }),
          },
        };
        break;
      }

      case 'dividend_alert': {
        const dividendAmount = faker.number.float({ min: 0.1, max: 2, fractionDigits: 2 });
        const exDividendDate = faker.date.future({ days: 7 });
        
        alert = {
          ...alert,
          title: `Dividend Alert: ${stockInfo.symbol}`,
          message: `${stockInfo.name} goes ex-dividend on ${exDividendDate.toLocaleDateString()} for $${dividendAmount} per share.`,
          symbol: stockInfo.symbol,
          companyName: stockInfo.name,
          currentValue: dividendAmount,
          metadata: {
            exDividendDate: exDividendDate.toISOString(),
            dividendAmount,
          },
        };
        break;
      }

      case 'rebalance_alert': {
        alert = {
          ...alert,
          title: 'Portfolio Rebalancing Recommended',
          message: 'Your portfolio allocation has drifted from your target. Consider rebalancing to maintain your desired risk profile.',
          metadata: {
            driftPercentage: faker.number.float({ min: 5, max: 25, fractionDigits: 1 }),
            lastRebalanceDate: faker.date.past({ years: 1 }).toISOString(),
          },
        };
        break;
      }

      case 'risk_alert': {
        const riskLevel = faker.helpers.arrayElement(['Medium', 'High', 'Very High']);
        
        alert = {
          ...alert,
          title: `Risk Level Alert: ${riskLevel}`,
          message: `Your portfolio risk level has increased to ${riskLevel}. Review your positions and consider adjusting exposure.`,
          severity: riskLevel === 'Very High' ? 'critical' : severity,
          metadata: {
            previousRiskLevel: 'Medium',
            currentRiskLevel: riskLevel,
            volatility: faker.number.float({ min: 0.15, max: 0.45, fractionDigits: 3 }),
          },
        };
        break;
      }

      case 'news_alert': {
        alert = {
          ...alert,
          title: `Market News: ${stockInfo.symbol}`,
          message: faker.helpers.arrayElement([
            `Breaking news may impact ${stockInfo.name}. Review recent developments.`,
            `Analyst upgrade for ${stockInfo.name}. Price target raised.`,
            `${stockInfo.name} announces new product launch.`,
            `Regulatory update affecting ${stockInfo.name} sector.`,
          ]),
          symbol: stockInfo.symbol,
          companyName: stockInfo.name,
        };
        break;
      }

      case 'system_alert': {
        alert = {
          ...alert,
          title: faker.helpers.arrayElement([
            'System Maintenance Scheduled',
            'New Feature Available',
            'Security Update Required',
            'Account Verification Required',
          ]),
          message: faker.helpers.arrayElement([
            'Scheduled maintenance will occur tonight from 2-4 AM EST.',
            'New portfolio analysis tools are now available in your dashboard.',
            'Please update your password for enhanced security.',
            'Please verify your contact information to continue using alerts.',
          ]),
          isPersistent: true,
        };
        break;
      }
    }

    return {
      ...alert,
      ...overrides,
    } as Alert;
  }

  static generateAlertRule(
    userId: string,
    portfolioId?: string,
    overrides: Partial<AlertRule> = {}
  ): AlertRule {
    const type = faker.helpers.weightedArrayElement([
      { weight: 30, value: 'price_above' },
      { weight: 25, value: 'price_below' },
      { weight: 20, value: 'price_change' },
      { weight: 10, value: 'volume_spike' },
      { weight: 8, value: 'portfolio_value' },
      { weight: 4, value: 'portfolio_change' },
      { weight: 2, value: 'position_size' },
      { weight: 1, value: 'risk_level' }
    ]);

    const stockInfo = faker.helpers.arrayElement(MarketDataGenerator.getPopularStocks());
    const needsSymbol = ['price_above', 'price_below', 'price_change', 'volume_spike'].includes(type);

    return {
      ruleId: faker.string.uuid(),
      userId,
      portfolioId: portfolioId || (faker.datatype.boolean({ probability: 0.7 }) ? faker.string.uuid() : undefined),
      name: `${type.replace('_', ' ')} rule for ${needsSymbol ? stockInfo.symbol : 'portfolio'}`,
      description: this.generateRuleDescription(type, needsSymbol ? stockInfo.symbol : undefined),
      type,
      symbol: needsSymbol ? stockInfo.symbol : undefined,
      condition: this.generateCondition(type),
      isEnabled: faker.datatype.boolean({ probability: 0.85 }),
      notificationMethods: faker.helpers.arrayElements(['email', 'push', 'sms'], { min: 1, max: 3 }),
      frequency: faker.helpers.weightedArrayElement([
        { weight: 60, value: 'once' },
        { weight: 30, value: 'every_trigger' },
        { weight: 10, value: 'daily' }
      ]),
      lastTriggered: faker.datatype.boolean({ probability: 0.4 })
        ? faker.date.recent({ days: 30 })
        : undefined,
      triggerCount: faker.number.int({ min: 0, max: 25 }),
      createdAt: faker.date.past({ years: 1 }),
      updatedAt: faker.date.recent({ days: 90 }),
      ...overrides,
    };
  }

  private static generateCondition(type: string) {
    switch (type) {
      case 'price_above':
      case 'volume_spike':
      case 'portfolio_value':
        return {
          operator: '>=' as any,
          value: faker.number.float({ min: 50, max: 300, fractionDigits: 2 }),
        };
      case 'price_below':
        return {
          operator: '<=' as any,
          value: faker.number.float({ min: 20, max: 200, fractionDigits: 2 }),
        };
      case 'price_change':
      case 'portfolio_change':
        return {
          operator: faker.helpers.arrayElement(['change_up', 'change_down']) as any,
          value: faker.number.float({ min: 5, max: 20, fractionDigits: 1 }),
          timeframe: faker.helpers.arrayElement(['1d', '1h']) as any,
        };
      default:
        return {
          operator: '>=' as any,
          value: faker.number.float({ min: 1, max: 100, fractionDigits: 2 }),
        };
    }
  }

  private static generateRuleDescription(type: string, symbol?: string): string {
    const descriptions = {
      price_above: `Alert when ${symbol} price goes above target`,
      price_below: `Alert when ${symbol} price falls below target`,
      price_change: `Alert when ${symbol} price changes significantly`,
      volume_spike: `Alert when ${symbol} volume spikes above normal`,
      portfolio_value: 'Alert when portfolio value crosses threshold',
      portfolio_change: 'Alert when portfolio changes significantly',
      position_size: 'Alert when position size exceeds limit',
      risk_level: 'Alert when portfolio risk level changes',
    };
    return descriptions[type as keyof typeof descriptions] || 'Custom alert rule';
  }

  static generateNotification(
    userId: string,
    alertId?: string,
    overrides: Partial<Notification> = {}
  ): Notification {
    const type = faker.helpers.weightedArrayElement([
      { weight: 60, value: 'email' },
      { weight: 25, value: 'push' },
      { weight: 10, value: 'in_app' },
      { weight: 5, value: 'sms' }
    ]);

    const status = faker.helpers.weightedArrayElement([
      { weight: 70, value: 'delivered' },
      { weight: 15, value: 'sent' },
      { weight: 10, value: 'pending' },
      { weight: 4, value: 'failed' },
      { weight: 1, value: 'bounced' }
    ]);

    const createdAt = faker.date.recent({ days: 7 });
    const sentAt = ['sent', 'delivered', 'failed', 'bounced'].includes(status)
      ? faker.date.between({ from: createdAt, to: new Date() })
      : undefined;
    const deliveredAt = status === 'delivered' 
      ? faker.date.between({ from: sentAt || createdAt, to: new Date() })
      : undefined;

    let recipient = '';
    switch (type) {
      case 'email':
        recipient = faker.internet.email();
        break;
      case 'sms':
        recipient = faker.phone.number();
        break;
      case 'push':
      case 'in_app':
        recipient = userId;
        break;
    }

    return {
      notificationId: faker.string.uuid(),
      userId,
      alertId,
      type,
      recipient,
      subject: type === 'email' 
        ? faker.helpers.arrayElement([
            'Price Alert Triggered',
            'Portfolio Update',
            'Market Alert',
            'Investment Opportunity'
          ])
        : undefined,
      content: faker.lorem.sentences(faker.number.int({ min: 1, max: 3 })),
      status,
      sentAt,
      deliveredAt,
      failureReason: status === 'failed' 
        ? faker.helpers.arrayElement([
            'Invalid email address',
            'Network timeout',
            'Service unavailable',
            'Rate limit exceeded'
          ])
        : undefined,
      retryCount: status === 'failed' ? faker.number.int({ min: 0, max: 3 }) : 0,
      maxRetries: 3,
      createdAt,
      updatedAt: faker.date.between({ from: createdAt, to: new Date() }),
      ...overrides,
    };
  }

  static generateMarketAlert(overrides: Partial<MarketAlert> = {}): MarketAlert {
    const type = faker.helpers.weightedArrayElement([
      { weight: 15, value: 'market_volatility' },
      { weight: 15, value: 'sector_news' },
      { weight: 12, value: 'economic_indicator' },
      { weight: 12, value: 'earnings_calendar' },
      { weight: 10, value: 'market_open' },
      { weight: 10, value: 'market_close' },
      { weight: 8, value: 'dividend_calendar' },
      { weight: 8, value: 'stock_split' },
      { weight: 6, value: 'ipo_announcement' },
    ]);

    const severity = faker.helpers.weightedArrayElement([
      { weight: 50, value: 'info' },
      { weight: 35, value: 'warning' },
      { weight: 15, value: 'critical' }
    ]);

    const stockSymbols = faker.helpers.arrayElements(
      MarketDataGenerator.getPopularStocks().map(s => s.symbol),
      faker.number.int({ min: 0, max: 5 })
    );

    const sectors = faker.helpers.arrayElements([
      'Technology', 'Healthcare', 'Financials', 'Energy', 'Consumer Discretionary'
    ], faker.number.int({ min: 0, max: 3 }));

    let marketAlert: Partial<MarketAlert> = {
      marketAlertId: faker.string.uuid(),
      type,
      severity,
      publishedAt: faker.date.recent({ days: 1 }),
      expiresAt: faker.datatype.boolean({ probability: 0.6 })
        ? faker.date.future({ days: 7 })
        : undefined,
      source: faker.helpers.arrayElement(['Reuters', 'Bloomberg', 'CNBC', 'MarketWatch', 'Financial Times']),
      url: faker.internet.url(),
      tags: faker.helpers.arrayElements(['earnings', 'volatility', 'sector-rotation', 'economic-data', 'fed-policy'], 
        faker.number.int({ min: 1, max: 3 })
      ),
    };

    // Generate type-specific content
    switch (type) {
      case 'market_open':
        marketAlert = {
          ...marketAlert,
          title: 'Market Opening Alert',
          description: `Markets are opening ${faker.helpers.arrayElement(['higher', 'lower', 'mixed'])} following overnight developments.`,
          marketImpact: 'moderate',
        };
        break;

      case 'market_close':
        marketAlert = {
          ...marketAlert,
          title: 'Market Close Summary',
          description: `Markets closed ${faker.helpers.arrayElement(['up', 'down', 'mixed'])} after a volatile trading session.`,
          marketImpact: 'minimal',
        };
        break;

      case 'market_volatility':
        marketAlert = {
          ...marketAlert,
          title: 'High Market Volatility Warning',
          description: 'Markets are experiencing heightened volatility due to economic uncertainty and geopolitical tensions.',
          affectedSectors: sectors,
          marketImpact: severity === 'critical' ? 'major' : 'significant',
        };
        break;

      case 'sector_news':
        const sector = faker.helpers.arrayElement(sectors);
        marketAlert = {
          ...marketAlert,
          title: `${sector} Sector Alert`,
          description: `Significant developments in the ${sector} sector are affecting stock prices and investor sentiment.`,
          affectedSectors: [sector],
          affectedSymbols: stockSymbols,
          marketImpact: 'moderate',
        };
        break;

      case 'economic_indicator':
        marketAlert = {
          ...marketAlert,
          title: 'Economic Data Release',
          description: faker.helpers.arrayElement([
            'GDP growth figures exceeded expectations',
            'Inflation data came in higher than forecast',
            'Employment numbers showed strong job growth',
            'Consumer confidence index declined'
          ]),
          marketImpact: severity === 'critical' ? 'major' : 'significant',
        };
        break;

      case 'earnings_calendar':
        marketAlert = {
          ...marketAlert,
          title: 'Earnings Calendar Alert',
          description: `Major companies including ${stockSymbols.slice(0, 3).join(', ')} are reporting earnings this week.`,
          affectedSymbols: stockSymbols,
          marketImpact: 'moderate',
        };
        break;

      case 'dividend_calendar':
        marketAlert = {
          ...marketAlert,
          title: 'Dividend Calendar Update',
          description: `Several dividend-paying stocks go ex-dividend this week, including ${stockSymbols.slice(0, 2).join(' and ')}.`,
          affectedSymbols: stockSymbols,
          marketImpact: 'minimal',
        };
        break;

      case 'stock_split':
        const splitStock = stockSymbols[0];
        marketAlert = {
          ...marketAlert,
          title: `Stock Split Announcement: ${splitStock}`,
          description: `${splitStock} announced a stock split effective next week.`,
          affectedSymbols: [splitStock],
          marketImpact: 'minimal',
        };
        break;

      case 'ipo_announcement':
        marketAlert = {
          ...marketAlert,
          title: 'Major IPO Announcement',
          description: 'A significant technology company announced plans for a public offering.',
          affectedSectors: ['Technology'],
          marketImpact: 'moderate',
        };
        break;
    }

    return {
      ...marketAlert,
      ...overrides,
    } as MarketAlert;
  }

  static generateAlertSummary(userId: string, alerts: Alert[]): AlertSummary {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const unreadAlerts = alerts.filter(a => !a.isRead);
    const todayAlerts = alerts.filter(a => a.triggeredAt >= today);
    const weekAlerts = alerts.filter(a => a.triggeredAt >= weekAgo);
    const activeRules = faker.number.int({ min: 5, max: 25 }); // This would come from alert rules

    return {
      userId,
      unreadCount: unreadAlerts.length,
      criticalCount: alerts.filter(a => a.severity === 'critical').length,
      warningCount: alerts.filter(a => a.severity === 'warning').length,
      infoCount: alerts.filter(a => a.severity === 'info').length,
      todayCount: todayAlerts.length,
      weekCount: weekAlerts.length,
      activeRulesCount: activeRules,
      lastAlertAt: alerts.length > 0 
        ? alerts.reduce((latest, alert) => 
            alert.triggeredAt > latest ? alert.triggeredAt : latest, 
            alerts[0]!.triggeredAt
          )
        : undefined,
    };
  }

  static generateMultipleAlerts(userId: string, count: number, portfolioId?: string): Alert[] {
    return Array.from({ length: count }, () => 
      this.generateAlert(userId, portfolioId)
    ).sort((a, b) => b.triggeredAt.getTime() - a.triggeredAt.getTime());
  }

  static generateAlertRules(userId: string, count: number): AlertRule[] {
    return Array.from({ length: count }, () => 
      this.generateAlertRule(userId)
    );
  }

  static generateMarketAlerts(count: number): MarketAlert[] {
    return Array.from({ length: count }, () => 
      this.generateMarketAlert()
    ).sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
  }
}