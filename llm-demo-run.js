#!/usr/bin/env node

/**
 * LLM Demo with API Key - Ready to Run
 * Shows real LLM agents analyzing financial data
 */

import chalk from 'chalk';
import OpenAI from 'openai';

// OpenAI API key from environment variable
const API_KEY = process.env.OPENAI_API_KEY;

if (!API_KEY) {
    console.error('❌ OPENAI_API_KEY environment variable is required');
    process.exit(1);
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
    // Initialize OpenAI
    const openai = new OpenAI({ apiKey: API_KEY });
    
    console.log(chalk.cyan('🧪 Testing OpenAI connection...'));
    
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
      return;
    }

    // Show mock data
    console.log(chalk.blue.bold('📊 Mock Financial Data Being Analyzed by AI:'));
    console.log(chalk.white(`Portfolio: ${mockPortfolio.name} - $${mockPortfolio.totalValue.toLocaleString()}`));
    mockPortfolio.holdings.forEach(holding => {
      const changeColor = holding.change >= 0 ? chalk.green : chalk.red;
      console.log(chalk.white(`  ${holding.symbol}: ${holding.shares} shares @ $${holding.currentPrice} ${changeColor('(' + (holding.change >= 0 ? '+' : '') + holding.change + ')')}`));
    });
    console.log();

    // Demo scenarios - Real AI analysis
    const scenarios = [
      {
        name: "Portfolio Risk Analysis",
        query: "Analyze the risk profile of this portfolio and suggest specific risk management strategies"
      },
      {
        name: "Market Trend Analysis", 
        query: "Analyze current market trends for these stocks and provide investment insights with technical analysis"
      },
      {
        name: "Rebalancing Recommendations",
        query: "Should I rebalance this portfolio? What specific percentage changes do you recommend and why?"
      }
    ];

    for (const [index, scenario] of scenarios.entries()) {
      console.log(chalk.blue.bold(`\n${'='.repeat(70)}`));
      console.log(chalk.blue.bold(`🤖 Real LLM Agent Demo ${index + 1}: ${scenario.name}`));
      console.log(chalk.blue.bold(`${'='.repeat(70)}\n`));

      console.log(chalk.cyan('🔄 Real AI Agent Processing...'));
      console.log(chalk.gray(`Query: "${scenario.query}"\n`));

      await runLLMAnalysis(openai, scenario.query, index + 1);
      
      // Add a pause between scenarios
      if (index < scenarios.length - 1) {
        console.log(chalk.yellow('\n⏸️  Waiting 2 seconds before next analysis...'));
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }

    console.log(chalk.green.bold('\n🎉 Real LLM Agent Demo Complete!\n'));
    console.log(chalk.cyan('🎯 What you just witnessed:'));
    console.log(chalk.green('  ✅ Real AI reasoning about financial data (not hardcoded)'));
    console.log(chalk.green('  ✅ Dynamic analysis based on different queries'));
    console.log(chalk.green('  ✅ Actionable investment recommendations with reasoning'));
    console.log(chalk.green('  ✅ Risk assessment with specific explanations'));
    console.log(chalk.green('  ✅ Market trend analysis with confidence levels'));
    console.log(chalk.green('  ✅ Each response is unique and AI-generated\n'));

    console.log(chalk.blue('🚀 Your multi-agent system now has real LLM intelligence!'));

  } catch (error) {
    console.error(chalk.red('❌ Demo failed:'), error.message);
  }
}

async function runLLMAnalysis(openai, userQuery, scenarioNum) {
  try {
    const portfolioData = mockPortfolio.holdings.map(h => 
      `${h.symbol}: ${h.shares} shares @ $${h.currentPrice} (${h.change >= 0 ? '+' : ''}${h.change})`
    ).join(', ');

    const marketData = mockMarketData.map(m =>
      `${m.symbol}: $${m.price} (${m.trend}, volume: ${m.volume.toLocaleString()})`
    ).join(', ');

    const systemPrompt = `You are an expert financial advisor and portfolio analyst with deep expertise in:

- Modern Portfolio Theory and risk-adjusted returns
- Technical analysis and market trend identification  
- Asset allocation and diversification strategies
- Risk management and hedging techniques
- Behavioral finance and market psychology

You provide specific, actionable investment insights based on real market data analysis. Your recommendations are always data-driven with clear reasoning and confidence levels.`;

    const userPrompt = `Please analyze this investment situation with your expertise:

USER QUESTION: "${userQuery}"

PORTFOLIO DETAILS:
Total Value: $${mockPortfolio.totalValue.toLocaleString()}
Holdings: ${portfolioData}

CURRENT MARKET DATA:
${marketData}

Please provide a comprehensive analysis including:
1. Executive Summary (2-3 key insights)
2. Specific Recommendations (with target percentages/amounts where applicable)
3. Risk Factors (prioritized by severity)
4. Market Outlook (based on current trends)
5. Your confidence level in this assessment (%)

Be specific, actionable, and explain your reasoning for each recommendation.`;

    console.log(chalk.cyan(`🧠 LLM Agent ${scenarioNum} thinking and analyzing...`));

    const startTime = Date.now();
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.3, // Lower temperature for more consistent financial analysis
      max_tokens: 500
    });

    const executionTime = Date.now() - startTime;
    const response = completion.choices[0]?.message?.content;

    if (!response) {
      throw new Error('No response from LLM');
    }

    console.log(chalk.green.bold(`\n🤖 Real LLM Agent ${scenarioNum} Analysis:`));
    console.log(chalk.blue('─'.repeat(50)));
    console.log(chalk.white(response));
    console.log(chalk.blue('─'.repeat(50)));
    
    console.log(chalk.gray(`\n⚡ Execution: ${executionTime}ms | Model: gpt-4o-mini | Tokens: ${completion.usage?.total_tokens || 'N/A'}`));

  } catch (error) {
    console.error(chalk.red(`❌ LLM Agent ${scenarioNum} analysis failed:`), error.message);
  }
}

main().catch(console.error);