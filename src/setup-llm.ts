#!/usr/bin/env tsx

/**
 * LLM Setup Script
 * Configures OpenAI API integration and tests the connection
 */

import { createInterface } from 'readline';
import { LLMClient, getApiKeyFromEnv, validateApiKey } from './config/llm.config.js';
import chalk from 'chalk';
import { MockData } from './mock/index.js';

const rl = createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

async function setupLLM() {
  console.log(chalk.blue.bold('🤖 Multi-Agent Financial System - LLM Setup\n'));

  try {
    // Check for existing API key
    let apiKey = getApiKeyFromEnv();
    
    if (apiKey && validateApiKey(apiKey)) {
      console.log(chalk.green('✅ Found valid OpenAI API key in environment variables'));
    } else {
      console.log(chalk.yellow('🔑 OpenAI API key required for LLM-powered agents\n'));
      console.log('You can get your API key from: https://platform.openai.com/api-keys\n');
      
      apiKey = await question('Please enter your OpenAI API key: ');
      
      if (!validateApiKey(apiKey)) {
        console.log(chalk.red('❌ Invalid API key format. Please check and try again.'));
        rl.close();
        return;
      }
    }

    // Initialize LLM client
    console.log(chalk.cyan('\n🔄 Initializing LLM client...'));
    const llmClient = LLMClient.initialize({
      provider: 'openai',
      model: 'gpt-4o-mini', // Cost-efficient model
      apiKey: apiKey,
      maxTokens: 1000,
      temperature: 0.7,
    });

    // Test connection
    console.log(chalk.cyan('🧪 Testing OpenAI API connection...'));
    const isHealthy = await llmClient.healthCheck();
    
    if (!isHealthy) {
      console.log(chalk.red('❌ Failed to connect to OpenAI API. Please check your API key and try again.'));
      rl.close();
      return;
    }

    console.log(chalk.green('✅ OpenAI API connection successful!'));
    console.log(`   Model: ${llmClient.getConfig().model}`);
    console.log(`   Max Tokens: ${llmClient.getConfig().maxTokens}`);
    console.log(`   Temperature: ${llmClient.getConfig().temperature}\n`);

    // Initialize mock data
    console.log(chalk.cyan('📊 Initializing mock financial data...'));
    await MockData.generateDemoData();
    const summary = MockData.getSummary();
    console.log(chalk.green(`✅ Mock data initialized: ${summary.users} users, ${summary.portfolios} portfolios, ${summary.marketData} stocks\n`));

    // Demo LLM agent
    console.log(chalk.blue.bold('🎬 LLM Agent Demo\n'));
    
    const demoChoice = await question('Would you like to see a quick LLM agent demo? (y/N): ');
    
    if (demoChoice.toLowerCase() === 'y' || demoChoice.toLowerCase() === 'yes') {
      await runLLMDemo(llmClient);
    }

    console.log(chalk.green.bold('\n🎉 LLM setup complete!'));
    console.log('\nYour system is now ready with:');
    console.log(chalk.green('  ✅ Real LLM-powered agents'));
    console.log(chalk.green('  ✅ Mock financial data'));
    console.log(chalk.green('  ✅ Streaming capabilities'));
    console.log(chalk.green('  ✅ Multi-agent orchestration\n'));

    console.log(chalk.cyan('🚀 Next steps:'));
    console.log('  1. Run demo: npm run demo');
    console.log('  2. Start CLI: npm start');
    console.log('  3. Run tests: npm test\n');

    rl.close();

  } catch (error) {
    console.error(chalk.red('❌ Setup failed:'), error);
    rl.close();
  }
}

async function runLLMDemo(llmClient: LLMClient) {
  console.log(chalk.cyan('🤖 Testing LLM Analysis Agent...\n'));

  try {
    // Get sample portfolio data
    const testUser = MockData.getTestUser();
    const portfolios = MockData.getTestUserPortfolios();
    const marketData = MockData.getPopularStockData().slice(0, 3);

    if (portfolios.length === 0) {
      console.log(chalk.yellow('⚠️ No portfolio data available for demo'));
      return;
    }

    const portfolio = portfolios[0];
    const portfolioSummary = `Portfolio: ${portfolio.name || 'Main'}, Value: $${portfolio.totalValue?.toLocaleString()}, Holdings: ${portfolio.holdings?.length || 0}`;
    const marketSummary = marketData.map(stock => `${stock.symbol}: $${stock.price} (${stock.change >= 0 ? '+' : ''}${stock.change})`).join(', ');

    console.log(chalk.gray('Portfolio Data:'), portfolioSummary);
    console.log(chalk.gray('Market Data:'), marketSummary);
    console.log();

    // Test LLM analysis
    console.log(chalk.cyan('🔄 Asking LLM to analyze the portfolio...\n'));

    const analysisPrompt = `Analyze this investment portfolio and provide brief insights:

Portfolio: ${portfolioSummary}
Current Market Data: ${marketSummary}

Please provide:
1. Quick assessment of portfolio performance
2. Top 2 recommendations
3. Main risk factor to monitor

Keep response under 150 words.`;

    const systemPrompt = `You are an expert financial advisor. Provide concise, actionable investment insights based on the data provided. Be specific and practical.`;

    const response = await llmClient.generateCompletion(systemPrompt, analysisPrompt, {
      maxTokens: 200,
      temperature: 0.3
    });

    console.log(chalk.green('🤖 LLM Analysis Result:'));
    console.log(chalk.white(response));
    console.log();

    console.log(chalk.green('✅ LLM demo completed successfully!'));

  } catch (error) {
    console.error(chalk.red('❌ LLM demo failed:'), error);
  }
}

// Save API key to environment (optional)
async function saveApiKeyToEnv(apiKey: string) {
  const save = await question('Would you like to save this API key to a .env file? (y/N): ');
  
  if (save.toLowerCase() === 'y' || save.toLowerCase() === 'yes') {
    const fs = await import('fs');
    const envContent = `# OpenAI API Configuration
OPENAI_API_KEY=${apiKey}
`;
    
    fs.writeFileSync('.env', envContent);
    console.log(chalk.green('✅ API key saved to .env file'));
    console.log(chalk.yellow('⚠️ Make sure .env is in your .gitignore to keep your API key secure'));
  }
}

// Run setup
setupLLM().catch(console.error);