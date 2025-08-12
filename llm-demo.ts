#!/usr/bin/env tsx

/**
 * LLM-Powered Multi-Agent Demo
 * Demonstrates real AI agents analyzing mock financial data
 */

import chalk from 'chalk';
import { LLMClient, getApiKeyFromEnv, validateApiKey } from './src/config/llm.config.js';
import { LLMAnalysisAgent } from './src/agents/analysis/LLMAnalysisAgent.js';
import { LLMResearchAgent } from './src/agents/research/LLMResearchAgent.js';
import { MockData } from './src/mock/index.js';
import { StateManager } from './src/graph/stateManager.js';
import { initializeStreaming, streamingUtils } from './src/streaming/streamingInitializer.js';

async function main() {
  console.log(chalk.blue.bold('🤖 LLM-Powered Multi-Agent Financial Analysis Demo\n'));

  try {
    // Check for API key
    const apiKey = getApiKeyFromEnv();
    if (!apiKey || !validateApiKey(apiKey)) {
      console.log(chalk.red('❌ OpenAI API key not found or invalid.'));
      console.log(chalk.yellow('Please run: tsx src/setup-llm.ts'));
      return;
    }

    // Initialize LLM client
    console.log(chalk.cyan('🔄 Initializing LLM system...'));
    LLMClient.initialize({
      provider: 'openai',
      model: 'gpt-4o-mini',
      apiKey: apiKey,
      maxTokens: 1500,
      temperature: 0.3,
    });

    // Initialize streaming
    await initializeStreaming({ 
      enableSocketServer: false, 
      enableResponseStreamer: true 
    });

    // Setup console streaming
    const unsubscribe = streamingUtils.createConsoleStreamer();

    // Initialize mock data
    console.log(chalk.cyan('📊 Generating financial data...'));
    await MockData.generateDemoData();
    const summary = MockData.getSummary();
    console.log(chalk.green(`✅ Generated: ${summary.users} users, ${summary.portfolios} portfolios, ${summary.marketData} stocks\n`));

    // Demo scenarios
    const scenarios = [
      {
        name: 'Portfolio Performance Analysis',
        query: 'Analyze my portfolio performance and suggest optimizations for better risk-adjusted returns',
        agentType: 'analysis'
      },
      {
        name: 'Market Research & Trends',
        query: 'Research current market trends for AAPL, MSFT, and GOOGL with technical analysis',
        agentType: 'research'
      },
      {
        name: 'Risk Assessment',
        query: 'Evaluate the risk profile of my current holdings and recommend risk management strategies',
        agentType: 'analysis'
      }
    ];

    // Run demo scenarios
    for (const [index, scenario] of scenarios.entries()) {
      console.log(chalk.blue.bold(`\n${'='.repeat(80)}`));
      console.log(chalk.blue.bold(`📋 Demo ${index + 1}: ${scenario.name}`));
      console.log(chalk.blue.bold(`${'='.repeat(80)}`));
      console.log(chalk.gray(`Query: "${scenario.query}"`));
      console.log(chalk.gray(`Agent: ${scenario.agentType === 'analysis' ? 'LLM Analysis Agent' : 'LLM Research Agent'}\n`));

      await runScenario(scenario, index + 1);
      
      if (index < scenarios.length - 1) {
        console.log(chalk.yellow('\n⏸️ Press Enter to continue to next demo...'));
        await new Promise(resolve => process.stdin.once('data', resolve));
      }
    }

    console.log(chalk.green.bold('\n🎉 LLM Multi-Agent Demo Complete!\n'));
    
    // Show system capabilities
    console.log(chalk.cyan('🎯 System Capabilities Demonstrated:'));
    console.log(chalk.green('  ✅ Real LLM reasoning and decision-making'));
    console.log(chalk.green('  ✅ Intelligent financial analysis with explanations'));
    console.log(chalk.green('  ✅ Dynamic market research and trend identification'));
    console.log(chalk.green('  ✅ Risk assessment with actionable recommendations'));
    console.log(chalk.green('  ✅ Real-time streaming of agent thoughts and progress'));
    console.log(chalk.green('  ✅ Structured output with confidence levels\n'));

    // Cleanup
    unsubscribe();

  } catch (error) {
    console.error(chalk.red('❌ Demo failed:'), error);
  }
}

async function runScenario(scenario: any, scenarioNumber: number) {
  try {
    // Create agent state
    const requestId = `llm_demo_${scenarioNumber}_${Date.now()}`;
    const userId = MockData.getTestUser()?.userId || 'demo-user';
    
    const initialState = StateManager.createInitialState(
      requestId,
      scenario.agentType === 'analysis' ? 'portfolio_analysis' : 'market_research',
      scenario.query,
      userId
    );

    // Add sample data to state
    const testUser = MockData.getTestUser();
    const portfolios = MockData.getTestUserPortfolios();
    const marketData = MockData.getPopularStockData();

    const enhancedState = {
      ...initialState,
      user: testUser,
      portfolios: portfolios,
      marketData: marketData
    };

    // Create and run appropriate agent
    let agent;
    if (scenario.agentType === 'analysis') {
      agent = new LLMAnalysisAgent();
    } else {
      agent = new LLMResearchAgent();
    }

    console.log(chalk.cyan(`🤖 Starting ${agent.constructor.name}...\n`));

    // Execute agent
    const startTime = Date.now();
    const result = await agent.execute(enhancedState);
    const executionTime = Date.now() - startTime;

    // Display results
    console.log(chalk.green.bold('\n📊 Agent Results Summary:'));
    
    if (scenario.agentType === 'analysis' && result.analysisResults) {
      displayAnalysisResults(result.analysisResults);
    } else if (scenario.agentType === 'research' && result.researchResults) {
      displayResearchResults(result.researchResults);
    }

    // Show execution metrics
    console.log(chalk.blue('\n⚡ Execution Metrics:'));
    console.log(chalk.gray(`  Duration: ${executionTime}ms`));
    console.log(chalk.gray(`  LLM Calls: ${(agent as any).getLLMMetrics?.()?.apiCalls || 'N/A'}`));
    console.log(chalk.gray(`  Model: ${(agent as any).getLLMMetrics?.()?.model || 'gpt-4o-mini'}`));
    
    if (result.errors && result.errors.length > 0) {
      console.log(chalk.red(`  Errors: ${result.errors.length}`));
      result.errors.forEach(error => console.log(chalk.red(`    - ${error}`)));
    }

  } catch (error) {
    console.error(chalk.red(`❌ Scenario ${scenarioNumber} failed:`), error);
  }
}

function displayAnalysisResults(results: any) {
  const { llmAnalysis, metadata } = results;
  
  if (llmAnalysis) {
    console.log(chalk.yellow('📈 Analysis Summary:'));
    console.log(chalk.white(`  ${llmAnalysis.summary}\n`));
    
    if (llmAnalysis.keyFindings && llmAnalysis.keyFindings.length > 0) {
      console.log(chalk.yellow('🔍 Key Findings:'));
      llmAnalysis.keyFindings.forEach((finding: string) => {
        console.log(chalk.white(`  • ${finding}`));
      });
      console.log();
    }
    
    if (llmAnalysis.recommendations && llmAnalysis.recommendations.length > 0) {
      console.log(chalk.yellow('💡 AI Recommendations:'));
      llmAnalysis.recommendations.forEach((rec: any) => {
        const priorityColor = rec.priority === 'high' ? chalk.red : rec.priority === 'medium' ? chalk.yellow : chalk.green;
        console.log(chalk.white(`  ${priorityColor(rec.priority.toUpperCase())}: ${rec.action}`));
        console.log(chalk.gray(`    Reasoning: ${rec.reasoning}\n`));
      });
    }
    
    if (llmAnalysis.riskFactors && llmAnalysis.riskFactors.length > 0) {
      console.log(chalk.yellow('⚠️ Risk Factors:'));
      llmAnalysis.riskFactors.forEach((risk: string) => {
        console.log(chalk.white(`  • ${risk}`));
      });
      console.log();
    }
    
    if (metadata && metadata.confidence) {
      console.log(chalk.blue(`🎯 AI Confidence: ${Math.round(metadata.confidence * 100)}%`));
    }
  }
}

function displayResearchResults(results: any) {
  const { marketAnalysis, metadata } = results;
  
  if (marketAnalysis) {
    console.log(chalk.yellow('📊 Market Research Summary:'));
    console.log(chalk.white(`  ${marketAnalysis.summary}\n`));
    
    if (marketAnalysis.marketTrends && marketAnalysis.marketTrends.length > 0) {
      console.log(chalk.yellow('📈 Market Trends:'));
      marketAnalysis.marketTrends.forEach((trend: any) => {
        const trendColor = trend.trend === 'bullish' ? chalk.green : trend.trend === 'bearish' ? chalk.red : chalk.yellow;
        console.log(chalk.white(`  ${trend.symbol}: ${trendColor(trend.trend.toUpperCase())} (${Math.round(trend.confidence * 100)}% confidence)`));
        console.log(chalk.gray(`    ${trend.reasoning}\n`));
      });
    }
    
    if (marketAnalysis.opportunities && marketAnalysis.opportunities.length > 0) {
      console.log(chalk.yellow('🎯 Opportunities:'));
      marketAnalysis.opportunities.forEach((opp: string) => {
        console.log(chalk.green(`  • ${opp}`));
      });
      console.log();
    }
    
    if (marketAnalysis.risks && marketAnalysis.risks.length > 0) {
      console.log(chalk.yellow('⚠️ Market Risks:'));
      marketAnalysis.risks.forEach((risk: string) => {
        console.log(chalk.red(`  • ${risk}`));
      });
      console.log();
    }
    
    if (metadata && metadata.confidence) {
      console.log(chalk.blue(`🎯 Research Confidence: ${Math.round(metadata.confidence * 100)}%`));
    }
  }
}

// Run the demo
main().catch(console.error);