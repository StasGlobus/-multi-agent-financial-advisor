#!/usr/bin/env node

/**
 * Simple LLM Demo - No complex imports
 * Enter your OpenAI API key and see real LLM agents in action
 */

import chalk from 'chalk';
import { createInterface } from 'readline';
import OpenAI from 'openai';

const rl = createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

// Mock financial data for the demo
const mockPortfolio = {
  name: "Main Portfolio",
  totalValue: 150000,
  holdings: [
    { symbol: "AAPL", shares: 100, currentPrice: 185.50, change: 2.3, changePercent: 1.25 },
    { symbol: "GOOGL", shares: 50, currentPrice: 142.30, change: -1.2, changePercent: -0.84 },
    { symbol: "MSFT", shares: 75, currentPrice: 415.20, change: 5.7, changePercent: 1.39 }
  ]
};

const mockMarketData = [
  { symbol: "AAPL", price: 185.50, change: 2.3, trend: "bullish", volume: 45234123 },
  { symbol: "GOOGL", price: 142.30, change: -1.2, trend: "bearish", volume: 32158974 },
  { symbol: "MSFT", price: 415.20, change: 5.7, trend: "bullish", volume: 28947651 }
];

async function main() {
  console.log(chalk.blue.bold('🤖 Real LLM Agent Demo - Financial Analysis\n'));

  try {
    // Get API key
    console.log(chalk.yellow('Please enter your OpenAI API key:'));
    console.log(chalk.gray('(Get one from: https://platform.openai.com/api-keys)\n'));
    
    const apiKey = await question('API Key: ');
    
    if (!apiKey || !apiKey.startsWith('sk-')) {
      console.log(chalk.red('❌ Invalid API key format'));
      rl.close();
      return;
    }

    // Initialize OpenAI
    const openai = new OpenAI({ apiKey });
    
    console.log(chalk.cyan('\n🧪 Testing OpenAI connection...'));
    
    // Test connection
    try {
      await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: 'Say "OK"' }],
        max_tokens: 5
      });
      console.log(chalk.green('✅ OpenAI connection successful!\n'));
    } catch (error) {
      console.log(chalk.red('❌ OpenAI connection failed:'), error.message);
      rl.close();
      return;
    }

    // Show mock data
    console.log(chalk.blue.bold('📊 Mock Financial Data:'));
    console.log(chalk.white(`Portfolio: ${mockPortfolio.name} - $${mockPortfolio.totalValue.toLocaleString()}`));
    mockPortfolio.holdings.forEach(holding => {
      const changeColor = holding.change >= 0 ? chalk.green : chalk.red;
      console.log(chalk.white(`  ${holding.symbol}: ${holding.shares} shares @ $${holding.currentPrice} ${changeColor('(' + (holding.change >= 0 ? '+' : '') + holding.change + ')')}`));
    });
    console.log();

    // Demo scenarios
    const scenarios = [
      {
        name: "Portfolio Risk Analysis",
        query: "Analyze the risk profile of this portfolio and suggest risk management strategies"
      },
      {
        name: "Market Trend Analysis", 
        query: "Analyze current market trends for these stocks and provide investment insights"
      },
      {
        name: "Rebalancing Recommendations",
        query: "Should I rebalance this portfolio? What specific changes do you recommend?"
      }
    ];

    for (const [index, scenario] of scenarios.entries()) {
      console.log(chalk.blue.bold(`\n${'='.repeat(60)}`));
      console.log(chalk.blue.bold(`🤖 LLM Agent Demo ${index + 1}: ${scenario.name}`));
      console.log(chalk.blue.bold(`${'='.repeat(60)}\n`));

      console.log(chalk.cyan('🔄 Real LLM Agent Processing...'));
      console.log(chalk.gray(`Query: "${scenario.query}"\n`));

      await runLLMAnalysis(openai, scenario.query);
      
      if (index < scenarios.length - 1) {
        console.log(chalk.yellow('\n⏸️  Press Enter to continue...'));
        await question('');
      }
    }

    console.log(chalk.green.bold('\n🎉 LLM Agent Demo Complete!\n'));
    console.log(chalk.cyan('🎯 What you just saw:'));
    console.log(chalk.green('  ✅ Real AI reasoning about financial data'));
    console.log(chalk.green('  ✅ Dynamic analysis based on your queries'));
    console.log(chalk.green('  ✅ Actionable investment recommendations'));
    console.log(chalk.green('  ✅ Risk assessment with explanations'));
    console.log(chalk.green('  ✅ Market trend analysis\n'));

    rl.close();

  } catch (error) {
    console.error(chalk.red('❌ Demo failed:'), error.message);
    rl.close();
  }
}

async function runLLMAnalysis(openai, userQuery) {
  try {
    const portfolioData = mockPortfolio.holdings.map(h => 
      `${h.symbol}: ${h.shares} shares @ $${h.currentPrice} (${h.change >= 0 ? '+' : ''}${h.change})`
    ).join(', ');

    const marketData = mockMarketData.map(m =>
      `${m.symbol}: $${m.price} (${m.trend}, volume: ${m.volume.toLocaleString()})`
    ).join(', ');

    const systemPrompt = `You are an expert financial advisor and portfolio analyst. You provide actionable investment insights based on portfolio and market data.

Key expertise areas:
- Portfolio risk assessment and optimization
- Market trend analysis and technical indicators  
- Asset allocation and diversification strategies
- Risk management and hedging techniques

Always provide specific, actionable recommendations with clear reasoning.`;

    const userPrompt = `Please analyze this investment situation:

USER QUESTION: "${userQuery}"

PORTFOLIO DATA:
Total Value: $${mockPortfolio.totalValue.toLocaleString()}
Holdings: ${portfolioData}

CURRENT MARKET DATA:
${marketData}

Please provide:
1. Brief analysis (2-3 sentences)
2. Top 2-3 specific recommendations
3. Key risk factors to monitor
4. Confidence level in your assessment

Keep response under 200 words and be specific with actionable advice.`;

    console.log(chalk.cyan('🧠 LLM Agent thinking...'));

    const startTime = Date.now();
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.3,
      max_tokens: 300
    });

    const executionTime = Date.now() - startTime;
    const response = completion.choices[0]?.message?.content;

    if (!response) {
      throw new Error('No response from LLM');
    }

    console.log(chalk.green.bold('\n🤖 Real LLM Agent Analysis:'));
    console.log(chalk.white(response));
    
    console.log(chalk.blue(`\n⚡ Execution: ${executionTime}ms | Model: gpt-4o-mini | Tokens: ~${completion.usage?.total_tokens || 'N/A'}`));

  } catch (error) {
    console.error(chalk.red('❌ LLM analysis failed:'), error.message);
  }
}

main().catch(console.error);