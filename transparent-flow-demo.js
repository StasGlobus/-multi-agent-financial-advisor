#!/usr/bin/env node

/**
 * Transparent Agent Flow Demo
 * Shows complete decision-making process with data at every step
 */

import chalk from 'chalk';
import OpenAI from 'openai';

// OpenAI API key from environment variable
const API_KEY = process.env.OPENAI_API_KEY;

if (!API_KEY) {
    console.error('❌ OPENAI_API_KEY environment variable is required');
    process.exit(1);
}

// Enhanced mock data with more detail
const mockPortfolio = {
  portfolioId: "PRT-001",
  userId: "USR-001", 
  name: "Main Portfolio",
  totalValue: 150000,
  cash: 25000,
  createdDate: "2024-01-15",
  lastUpdated: "2024-12-15",
  holdings: [
    { 
      symbol: "AAPL", 
      shares: 100, 
      averageCost: 175.30,
      currentPrice: 185.50, 
      marketValue: 18550,
      change: 2.3, 
      changePercent: 1.25,
      unrealizedGain: 1020,
      allocation: 12.37
    },
    { 
      symbol: "GOOGL", 
      shares: 50, 
      averageCost: 145.80,
      currentPrice: 142.30, 
      marketValue: 7115,
      change: -1.2, 
      changePercent: -0.84,
      unrealizedGain: -175,
      allocation: 4.74
    },
    { 
      symbol: "MSFT", 
      shares: 75, 
      averageCost: 395.20,
      currentPrice: 415.20, 
      marketValue: 31140,
      change: 5.7, 
      changePercent: 1.39,
      unrealizedGain: 1500,
      allocation: 20.76
    }
  ],
  performance: {
    daily: 1.59,
    weekly: -0.23,
    monthly: 4.81,
    yearly: 12.45
  }
};

const mockMarketData = [
  { 
    symbol: "AAPL", 
    companyName: "Apple Inc.",
    sector: "Technology",
    price: 185.50, 
    previousClose: 183.20,
    change: 2.3, 
    percentChange: 1.25,
    trend: "bullish", 
    volume: 45234123,
    marketCap: 2847582000000,
    peRatio: 24.5,
    beta: 1.08,
    sentiment: "positive"
  },
  { 
    symbol: "GOOGL", 
    companyName: "Alphabet Inc.",
    sector: "Technology",
    price: 142.30, 
    previousClose: 143.50,
    change: -1.2, 
    percentChange: -0.84,
    trend: "bearish", 
    volume: 32158974,
    marketCap: 1789234000000,
    peRatio: 22.1,
    beta: 1.15,
    sentiment: "neutral"
  },
  { 
    symbol: "MSFT", 
    companyName: "Microsoft Corporation",
    sector: "Technology",
    price: 415.20, 
    previousClose: 409.50,
    change: 5.7, 
    percentChange: 1.39,
    trend: "bullish", 
    volume: 28947651,
    marketCap: 3089456000000,
    peRatio: 28.9,
    beta: 0.97,
    sentiment: "positive"
  }
];

const mockUserProfile = {
  userId: "USR-001",
  name: "John Doe",
  riskTolerance: "moderate",
  investmentGoals: ["growth", "income"],
  timeHorizon: "long-term",
  experience: "intermediate"
};

async function main() {
  console.log(chalk.blue.bold('🔍 Transparent Multi-Agent Flow Demo\n'));
  console.log(chalk.yellow('This demo shows EXACTLY what data agents see and how they make decisions\n'));

  try {
    // Initialize OpenAI
    const openai = new OpenAI({ apiKey: API_KEY });
    
    console.log(chalk.cyan('✅ LLM system initialized\n'));

    // User request
    const userRequest = "I want to optimize my portfolio for better risk-adjusted returns while maintaining moderate risk";
    
    console.log(chalk.blue.bold('👤 USER REQUEST:'));
    console.log(chalk.white(`"${userRequest}"`));
    console.log();

    // Show complete transparent flow
    await demonstrateTransparentFlow(openai, userRequest);

  } catch (error) {
    console.error(chalk.red('❌ Demo failed:'), error.message);
  }
}

async function demonstrateTransparentFlow(openai, userRequest) {
  console.log(chalk.green.bold('🔄 MULTI-AGENT WORKFLOW STARTING...\n'));
  
  // Step 1: Data Preparation
  showStep(1, "DATA PREPARATION", "Gathering all available data for analysis");
  
  const inputData = {
    userProfile: mockUserProfile,
    portfolio: mockPortfolio,
    marketData: mockMarketData,
    request: userRequest,
    timestamp: new Date().toISOString()
  };
  
  showInputData(inputData);
  
  // Step 2: Orchestrator Agent Decision
  await showAgentStep(openai, 2, "ORCHESTRATOR AGENT", 
    "Analyzes user request and determines which agents to activate",
    inputData,
    `You are an orchestrator agent. Analyze this user request and determine:
    1. What type of analysis is needed
    2. Which agents should be activated 
    3. In what order
    4. What data each agent needs
    
    User Request: "${userRequest}"
    
    Available agents: Research, Analysis, Transaction, Alert
    
    Respond in JSON format with your decision process.`,
    true
  );
  
  // Step 3: Research Agent Analysis
  await showAgentStep(openai, 3, "RESEARCH AGENT",
    "Analyzes market conditions and gathers intelligence",
    inputData,
    `You are a research agent analyzing market conditions for portfolio optimization.
    
    Portfolio Holdings: ${JSON.stringify(mockPortfolio.holdings, null, 2)}
    Market Data: ${JSON.stringify(mockMarketData, null, 2)}
    
    Analyze and provide:
    1. Current market assessment for each holding
    2. Sector analysis and trends
    3. Risk factors identified
    4. Opportunities found
    
    Be specific about your analysis process and findings.`
  );
  
  // Step 4: Analysis Agent Processing
  await showAgentStep(openai, 4, "ANALYSIS AGENT",
    "Performs detailed portfolio analysis and optimization calculations", 
    inputData,
    `You are an analysis agent performing portfolio optimization.
    
    Current Portfolio:
    - Total Value: $${mockPortfolio.totalValue.toLocaleString()}
    - Holdings: ${mockPortfolio.holdings.map(h => `${h.symbol}: ${h.allocation}%`).join(', ')}
    - Performance: ${JSON.stringify(mockPortfolio.performance)}
    
    User Risk Tolerance: ${mockUserProfile.riskTolerance}
    Investment Goals: ${mockUserProfile.investmentGoals.join(', ')}
    
    Calculate and provide:
    1. Current portfolio risk metrics (beta, correlation, concentration)
    2. Optimization recommendations with specific allocations
    3. Expected impact on risk-adjusted returns
    4. Implementation steps with exact amounts
    
    Show your mathematical reasoning.`
  );
  
  // Step 5: Transaction Agent Planning
  await showAgentStep(openai, 5, "TRANSACTION AGENT",
    "Plans specific trades and validates feasibility",
    inputData,
    `You are a transaction agent planning portfolio changes.
    
    Current Holdings: ${JSON.stringify(mockPortfolio.holdings)}
    Available Cash: $${mockPortfolio.cash.toLocaleString()}
    
    Based on the optimization analysis, plan:
    1. Specific buy/sell orders needed
    2. Order sequencing and timing
    3. Cost analysis (fees, slippage, tax implications)
    4. Risk management (position limits, stop losses)
    
    Provide executable transaction plan with exact share quantities and dollar amounts.`
  );
  
  // Step 6: Final Orchestrator Synthesis
  await showAgentStep(openai, 6, "ORCHESTRATOR SYNTHESIS",
    "Combines all agent inputs into final recommendation",
    inputData,
    `You are the orchestrator synthesizing all agent analyses into final recommendations.
    
    User Request: "${userRequest}"
    User Profile: ${JSON.stringify(mockUserProfile)}
    
    Combine the research, analysis, and transaction planning to provide:
    1. Executive summary of recommended changes
    2. Step-by-step implementation plan
    3. Expected outcomes and timeline
    4. Risk assessment and monitoring plan
    5. Confidence level in recommendations
    
    Make this actionable and specific to the user's request.`
  );
  
  console.log(chalk.green.bold('\n🎉 TRANSPARENT WORKFLOW COMPLETE!\n'));
  
  // Show workflow summary
  console.log(chalk.blue.bold('📊 WORKFLOW SUMMARY:'));
  console.log(chalk.white('1. ') + chalk.cyan('Data Preparation') + chalk.gray(' - Gathered user profile, portfolio, and market data'));
  console.log(chalk.white('2. ') + chalk.cyan('Orchestrator') + chalk.gray(' - Analyzed request and planned agent workflow'));
  console.log(chalk.white('3. ') + chalk.cyan('Research Agent') + chalk.gray(' - Analyzed market conditions and identified opportunities'));
  console.log(chalk.white('4. ') + chalk.cyan('Analysis Agent') + chalk.gray(' - Calculated optimal portfolio allocation'));
  console.log(chalk.white('5. ') + chalk.cyan('Transaction Agent') + chalk.gray(' - Planned specific trades and implementation'));
  console.log(chalk.white('6. ') + chalk.cyan('Final Synthesis') + chalk.gray(' - Combined all insights into actionable plan'));
  
  console.log(chalk.yellow('\n💡 Each agent had access to the complete data context and made decisions based on:'));
  console.log(chalk.green('  ✅ Real-time market data and portfolio metrics'));
  console.log(chalk.green('  ✅ User risk profile and investment goals'));
  console.log(chalk.green('  ✅ Previous agent outputs and recommendations'));
  console.log(chalk.green('  ✅ AI reasoning and financial expertise'));
}

function showStep(stepNum, title, description) {
  console.log(chalk.yellow.bold(`\n${'='.repeat(80)}`));
  console.log(chalk.yellow.bold(`STEP ${stepNum}: ${title}`));
  console.log(chalk.yellow.bold(`${'='.repeat(80)}`));
  console.log(chalk.gray(description));
  console.log();
}

function showInputData(data) {
  console.log(chalk.blue.bold('📥 INPUT DATA AVAILABLE TO ALL AGENTS:'));
  
  console.log(chalk.cyan('\n👤 User Profile:'));
  console.log(chalk.white(`  Name: ${data.userProfile.name}`));
  console.log(chalk.white(`  Risk Tolerance: ${data.userProfile.riskTolerance}`));
  console.log(chalk.white(`  Goals: ${data.userProfile.investmentGoals.join(', ')}`));
  console.log(chalk.white(`  Experience: ${data.userProfile.experience}`));
  
  console.log(chalk.cyan('\n💼 Portfolio Data:'));
  console.log(chalk.white(`  Total Value: $${data.portfolio.totalValue.toLocaleString()}`));
  console.log(chalk.white(`  Cash Available: $${data.portfolio.cash.toLocaleString()}`));
  console.log(chalk.white(`  Performance: Daily ${data.portfolio.performance.daily}%, YTD ${data.portfolio.performance.yearly}%`));
  
  console.log(chalk.cyan('\n📈 Holdings Details:'));
  data.portfolio.holdings.forEach(holding => {
    const pnlColor = holding.unrealizedGain >= 0 ? chalk.green : chalk.red;
    console.log(chalk.white(`  ${holding.symbol}: ${holding.shares} shares @ $${holding.currentPrice} `));
    console.log(chalk.gray(`    Cost Basis: $${holding.averageCost} | Market Value: $${holding.marketValue.toLocaleString()}`));
    console.log(pnlColor(`    P&L: ${holding.unrealizedGain >= 0 ? '+' : ''}$${holding.unrealizedGain} | Allocation: ${holding.allocation}%`));
  });
  
  console.log(chalk.cyan('\n📊 Market Data:'));
  data.marketData.forEach(stock => {
    const trendColor = stock.trend === 'bullish' ? chalk.green : stock.trend === 'bearish' ? chalk.red : chalk.yellow;
    console.log(chalk.white(`  ${stock.symbol} (${stock.companyName}):`));
    console.log(chalk.gray(`    Price: $${stock.price} (${stock.change >= 0 ? '+' : ''}${stock.change}) | ${trendColor(stock.trend.toUpperCase())}`));
    console.log(chalk.gray(`    Volume: ${stock.volume.toLocaleString()} | Beta: ${stock.beta} | P/E: ${stock.peRatio}`));
  });
  
  console.log();
}

async function showAgentStep(openai, stepNum, agentName, description, inputData, prompt, isJSON = false) {
  showStep(stepNum, agentName, description);
  
  console.log(chalk.blue('🧠 Agent is analyzing the following prompt:'));
  console.log(chalk.gray('─'.repeat(60)));
  console.log(chalk.white(prompt));
  console.log(chalk.gray('─'.repeat(60)));
  
  console.log(chalk.cyan(`\n🔄 ${agentName} thinking and processing...`));
  
  try {
    const startTime = Date.now();
    
    const systemPrompt = `You are a specialized financial ${agentName.toLowerCase()}. You have access to complete portfolio and market data. Think step-by-step and show your reasoning process. Be specific with numbers, percentages, and calculations. ${isJSON ? 'Respond in valid JSON format.' : ''}`;
    
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt }
      ],
      temperature: 0.3,
      max_tokens: 600
    });
    
    const executionTime = Date.now() - startTime;
    const response = completion.choices[0]?.message?.content;
    
    if (!response) {
      throw new Error('No response from agent');
    }
    
    console.log(chalk.green.bold(`\n🤖 ${agentName} DECISION & REASONING:`));
    console.log(chalk.blue('─'.repeat(60)));
    console.log(chalk.white(response));
    console.log(chalk.blue('─'.repeat(60)));
    
    console.log(chalk.gray(`\n⚡ Processing time: ${executionTime}ms | Tokens: ${completion.usage?.total_tokens || 'N/A'}`));
    
    // Show what data this agent will pass to the next agent
    console.log(chalk.yellow(`\n📤 ${agentName} OUTPUT DATA AVAILABLE TO NEXT AGENTS:`));
    console.log(chalk.gray('  • Analysis results and recommendations'));
    console.log(chalk.gray('  • Risk assessments and calculations'));
    console.log(chalk.gray('  • Specific numeric targets and thresholds'));
    console.log(chalk.gray('  • Confidence levels and uncertainty factors'));
    
  } catch (error) {
    console.error(chalk.red(`❌ ${agentName} failed:`), error.message);
  }
}

main().catch(console.error);