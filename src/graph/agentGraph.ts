import { StateGraph, StateGraphArgs } from '@langchain/langgraph';
import { AgentState, StateManager, AGENT_NAMES } from './stateManager.js';
import { WorkflowDefinitions } from './workflowDefinitions.js';
import { agentEventEmitter } from '../events/agentEventEmitter.js';
import { configureWorkflowStreaming, completeWorkflowStreaming, handleWorkflowStreamingError } from '../streaming/streamingInitializer.js';

// Import agent implementations (will be created next)
import { OrchestratorAgent } from '../agents/orchestrator/OrchestratorAgent.js';
import { ResearchAgent } from '../agents/research/ResearchAgent.js';
import { AnalysisAgent } from '../agents/analysis/AnalysisAgent.js';
import { TransactionAgent } from '../agents/transaction/TransactionAgent.js';
import { AlertAgent } from '../agents/alert/AlertAgent.js';

// Agent node functions
const orchestratorNode = async (state: AgentState): Promise<Partial<AgentState>> => {
  console.log('🎯 Orchestrator Agent executing...');
  const agent = new OrchestratorAgent();
  return await agent.execute(state);
};

const researchNode = async (state: AgentState): Promise<Partial<AgentState>> => {
  console.log('🔍 Research Agent executing...');
  const agent = new ResearchAgent();
  return await agent.execute(state);
};

const analysisNode = async (state: AgentState): Promise<Partial<AgentState>> => {
  console.log('📊 Analysis Agent executing...');
  const agent = new AnalysisAgent();
  return await agent.execute(state);
};

const transactionNode = async (state: AgentState): Promise<Partial<AgentState>> => {
  console.log('💼 Transaction Agent executing...');
  const agent = new TransactionAgent();
  return await agent.execute(state);
};

const alertNode = async (state: AgentState): Promise<Partial<AgentState>> => {
  console.log('🚨 Alert Agent executing...');
  const agent = new AlertAgent();
  return await agent.execute(state);
};

// Conditional routing functions
const routeFromOrchestrator = (state: AgentState): string | string[] => {
  const nextAgents = WorkflowDefinitions.getOrchestratorRoute(state);
  console.log(`🎯 Orchestrator routing to: ${Array.isArray(nextAgents) ? nextAgents.join(', ') : nextAgents}`);
  return nextAgents;
};

const routeFromResearch = (state: AgentState): string | string[] | '__end__' => {
  const nextAgent = WorkflowDefinitions.getResearchRoute(state);
  if (!nextAgent) {
    console.log('🔍 Research Agent completing workflow');
    return '__end__';
  }
  console.log(`🔍 Research Agent routing to: ${Array.isArray(nextAgent) ? nextAgent.join(', ') : nextAgent}`);
  return nextAgent;
};

const routeFromAnalysis = (state: AgentState): string | string[] | '__end__' => {
  const nextAgent = WorkflowDefinitions.getAnalysisRoute(state);
  if (!nextAgent) {
    console.log('📊 Analysis Agent completing workflow');
    return '__end__';
  }
  console.log(`📊 Analysis Agent routing to: ${Array.isArray(nextAgent) ? nextAgent.join(', ') : nextAgent}`);
  return nextAgent;
};

const routeFromTransaction = (state: AgentState): string | string[] | '__end__' => {
  const nextAgent = WorkflowDefinitions.getTransactionRoute(state);
  if (!nextAgent) {
    console.log('💼 Transaction Agent completing workflow');
    return '__end__';
  }
  console.log(`💼 Transaction Agent routing to: ${Array.isArray(nextAgent) ? nextAgent.join(', ') : nextAgent}`);
  return nextAgent;
};

const routeFromAlert = (state: AgentState): '__end__' => {
  console.log('🚨 Alert Agent completing workflow');
  return '__end__';
};

// Check if workflow is complete
const shouldEnd = (state: AgentState): boolean => {
  const isComplete = WorkflowDefinitions.isWorkflowComplete(state) || state.isComplete;
  if (isComplete) {
    console.log('✅ Workflow marked as complete');
  }
  return isComplete;
};

// Create the multi-agent graph
export class AgentGraph {
  private graph: StateGraph<AgentState>;

  constructor() {
    // Define the state graph configuration
    const graphConfig: StateGraphArgs<AgentState>['channels'] = {
      // Core entities
      userId: null,
      user: null,
      portfolios: {
        reducer: (x: any, y: any) => y || x,
        default: () => [],
      },
      marketData: {
        reducer: (x: any, y: any) => y || x,
        default: () => [],
      },
      transactions: {
        reducer: (x: any, y: any) => y || x,
        default: () => [],
      },
      alerts: {
        reducer: (x: any, y: any) => y || x,
        default: () => [],
      },
      
      // Request context
      requestId: null,
      requestType: null,
      userQuery: null,
      
      // Agent workflow state
      currentAgent: null,
      agentHistory: {
        reducer: (x: any, y: any) => y || x,
        default: () => [],
      },
      nextAgents: {
        reducer: (x: any, y: any) => y || x,
        default: () => [],
      },
      
      // Processing results
      researchResults: {
        reducer: (x: any, y: any) => ({ ...x, ...y }),
        default: () => ({}),
      },
      analysisResults: {
        reducer: (x: any, y: any) => ({ ...x, ...y }),
        default: () => ({}),
      },
      transactionResults: {
        reducer: (x: any, y: any) => ({ ...x, ...y }),
        default: () => ({}),
      },
      alertResults: {
        reducer: (x: any, y: any) => ({ ...x, ...y }),
        default: () => ({}),
      },
      
      // Workflow control
      isComplete: {
        reducer: (x: any, y: any) => y || x,
        default: () => false,
      },
      requiresHumanApproval: {
        reducer: (x: any, y: any) => y || x,
        default: () => false,
      },
      errors: {
        reducer: (x: any, y: any) => [...(x || []), ...(Array.isArray(y) ? y : y ? [y] : [])],
        default: () => [],
      },
      warnings: {
        reducer: (x: any, y: any) => [...(x || []), ...(Array.isArray(y) ? y : y ? [y] : [])],
        default: () => [],
      },
      
      // Event streaming
      events: {
        reducer: (x: any, y: any) => [...(x || []), ...(Array.isArray(y) ? y : y ? [y] : [])],
        default: () => [],
      },
      
      // Final response
      response: null,
      responseData: {
        reducer: (x: any, y: any) => ({ ...x, ...y }),
        default: () => ({}),
      },
    };

    // Initialize the state graph
    this.graph = new StateGraph<AgentState>({ channels: graphConfig });

    this.buildGraph();
  }

  private buildGraph(): void {
    // Add agent nodes
    this.graph.addNode(AGENT_NAMES.ORCHESTRATOR, orchestratorNode);
    this.graph.addNode(AGENT_NAMES.RESEARCH, researchNode);
    this.graph.addNode(AGENT_NAMES.ANALYSIS, analysisNode);
    this.graph.addNode(AGENT_NAMES.TRANSACTION, transactionNode);
    this.graph.addNode(AGENT_NAMES.ALERT, alertNode);

    // Set entry point
    this.graph.setEntryPoint(AGENT_NAMES.ORCHESTRATOR);

    // Add conditional edges for routing
    this.graph.addConditionalEdges(
      AGENT_NAMES.ORCHESTRATOR,
      routeFromOrchestrator,
      {
        [AGENT_NAMES.RESEARCH]: AGENT_NAMES.RESEARCH,
        [AGENT_NAMES.ANALYSIS]: AGENT_NAMES.ANALYSIS,
        [AGENT_NAMES.TRANSACTION]: AGENT_NAMES.TRANSACTION,
        [AGENT_NAMES.ALERT]: AGENT_NAMES.ALERT,
      }
    );

    this.graph.addConditionalEdges(
      AGENT_NAMES.RESEARCH,
      routeFromResearch,
      {
        [AGENT_NAMES.ANALYSIS]: AGENT_NAMES.ANALYSIS,
        [AGENT_NAMES.TRANSACTION]: AGENT_NAMES.TRANSACTION,
        [AGENT_NAMES.ALERT]: AGENT_NAMES.ALERT,
        '__end__': '__end__',
      }
    );

    this.graph.addConditionalEdges(
      AGENT_NAMES.ANALYSIS,
      routeFromAnalysis,
      {
        [AGENT_NAMES.TRANSACTION]: AGENT_NAMES.TRANSACTION,
        [AGENT_NAMES.ALERT]: AGENT_NAMES.ALERT,
        '__end__': '__end__',
      }
    );

    this.graph.addConditionalEdges(
      AGENT_NAMES.TRANSACTION,
      routeFromTransaction,
      {
        [AGENT_NAMES.ALERT]: AGENT_NAMES.ALERT,
        '__end__': '__end__',
      }
    );

    this.graph.addEdge(AGENT_NAMES.ALERT, '__end__');
  }

  // Compile and return the runnable graph
  getCompiledGraph() {
    return this.graph.compile();
  }

  // Estimate total workflow steps based on request type
  private estimateWorkflowSteps(state: AgentState): number {
    // Base step for orchestrator
    let steps = 1;
    
    switch (state.requestType) {
      case 'portfolio_analysis':
        steps += 2; // Research + Analysis
        break;
      case 'market_research':
        steps += 1; // Research only
        break;
      case 'execute_trade':
        steps += 3; // Research + Analysis + Transaction
        break;
      case 'monitor_alerts':
        steps += 1; // Alert only
        break;
      case 'general_inquiry':
        steps += 2; // Research + Analysis (default path)
        break;
      default:
        steps += 2; // Default path
    }
    
    return steps;
  }

  // Execute the workflow with initial state
  async execute(initialState: AgentState): Promise<AgentState> {
    console.log('🚀 Starting multi-agent workflow execution...');
    console.log(`Request ID: ${initialState.requestId}`);
    console.log(`Request Type: ${initialState.requestType}`);
    console.log(`User Query: ${initialState.userQuery}`);
    
    const startTime = Date.now();
    const workflowName = `${initialState.requestType}_workflow`;
    const totalSteps = this.estimateWorkflowSteps(initialState);
    
    // Configure workflow streaming
    configureWorkflowStreaming(
      initialState.requestId,
      workflowName,
      totalSteps,
      initialState.userId,
      undefined // sessionId - could be passed in if available
    );
    
    const compiledGraph = this.getCompiledGraph();
    
    try {
      // Stream the execution for real-time updates
      let finalState: AgentState = initialState;
      let stepNumber = 0;
      
      for await (const chunk of await compiledGraph.stream(initialState)) {
        // Each chunk contains the updated state from the current node
        const [nodeName, nodeState] = Object.entries(chunk)[0];
        console.log(`📍 Node '${nodeName}' executed`);
        stepNumber++;
        
        // Emit workflow step progress
        agentEventEmitter.emitWorkflowStep(
          initialState.requestId,
          stepNumber,
          nodeName,
          `Executing ${nodeName} agent`,
          initialState.userId
        );
        
        // Merge the state update
        finalState = { ...finalState, ...nodeState };
        
        // Log current state summary
        const summary = StateManager.getSummary(finalState);
        console.log('📊 State Summary:', summary);
      }
      
      const duration = Date.now() - startTime;
      console.log('✅ Multi-agent workflow execution completed');
      
      // Complete workflow streaming
      completeWorkflowStreaming(
        initialState.requestId,
        workflowName,
        duration,
        finalState.response,
        initialState.userId
      );
      
      return finalState;
    } catch (error) {
      console.error('❌ Error during workflow execution:', error);
      
      // Handle workflow streaming error
      handleWorkflowStreamingError(
        initialState.requestId,
        workflowName,
        error instanceof Error ? error : new Error(String(error)),
        initialState.userId
      );
      
      // Add error to state and return
      const errorState = StateManager.addError(
        initialState,
        `Workflow execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
      
      return StateManager.setComplete(
        errorState,
        'Workflow failed due to an error. Please try again or contact support.',
        { error: error instanceof Error ? error.message : 'Unknown error' }
      );
    }
  }

  // Stream execution for real-time updates
  async *streamExecution(initialState: AgentState): AsyncGenerator<{
    node: string;
    state: AgentState;
    isComplete: boolean;
  }> {
    console.log('🔄 Starting streaming workflow execution...');
    
    const compiledGraph = this.getCompiledGraph();
    let currentState: AgentState = initialState;
    
    try {
      for await (const chunk of await compiledGraph.stream(initialState)) {
        const [nodeName, nodeState] = Object.entries(chunk)[0];
        currentState = { ...currentState, ...nodeState };
        
        yield {
          node: nodeName,
          state: currentState,
          isComplete: currentState.isComplete || WorkflowDefinitions.isWorkflowComplete(currentState),
        };
      }
    } catch (error) {
      console.error('❌ Error during streaming execution:', error);
      
      const errorState = StateManager.addError(
        currentState,
        `Streaming execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
      
      yield {
        node: 'error',
        state: errorState,
        isComplete: true,
      };
    }
  }

  // Get workflow visualization (for debugging)
  getWorkflowVisualization(): string {
    return `
Multi-Agent Financial Workflow:

┌─────────────────┐
│   Orchestrator  │ (Entry Point)
└─────────┬───────┘
          │
    ┌─────▼─────┐
    │  Research │
    └─────┬─────┘
          │
    ┌─────▼─────┐
    │ Analysis  │
    └─────┬─────┘
          │
  ┌───────▼───────┐
  │  Transaction  │
  └───────┬───────┘
          │
    ┌─────▼─────┐
    │   Alert   │ (Terminal)
    └───────────┘

Agent Responsibilities:
- 🎯 Orchestrator: Route requests and coordinate workflow
- 🔍 Research: Fetch market data and financial news  
- 📊 Analysis: Calculate portfolio metrics and risk assessment
- 💼 Transaction: Execute trades and validate orders
- 🚨 Alert: Monitor thresholds and generate notifications
`;
  }
}

// Singleton instance
export const agentGraph = new AgentGraph();