import { BaseAgent } from '../base/BaseAgent.js';
import { 
  AgentCapability, 
  AgentEventType, 
  RequestType,
  AgentStateUpdate 
} from '../base/AgentTypes.js';
import { AgentState, StateManager } from '../../graph/stateManager.js';
import { WorkflowDefinitions, WORKFLOW_METADATA } from '../../graph/workflowDefinitions.js';
import { MockData } from '../../mock/index.js';

export class OrchestratorAgent extends BaseAgent {
  constructor() {
    super({
      name: 'OrchestratorAgent',
      version: '1.0.0',
      description: 'Routes requests and coordinates multi-agent workflows',
      capabilities: [
        AgentCapability.WORKFLOW_ROUTING,
        AgentCapability.AGENT_COORDINATION,
        AgentCapability.STATE_MANAGEMENT,
      ],
      timeout: 10000, // 10 seconds for routing decisions
      retryAttempts: 2,
      enableLogging: true,
    });
  }

  public getCapabilities(): AgentCapability[] {
    return [
      AgentCapability.WORKFLOW_ROUTING,
      AgentCapability.AGENT_COORDINATION,
      AgentCapability.STATE_MANAGEMENT,
    ];
  }

  protected async validateInput(state: AgentState): Promise<boolean> {
    // Orchestrator can handle any valid request
    return true;
  }

  protected async doExecute(state: AgentState): Promise<AgentStateUpdate> {
    this.log('Starting orchestration process', {
      requestId: state.requestId,
      requestType: state.requestType,
      userQuery: state.userQuery,
    });

    // Phase 1: Analyze the request
    this.reportProgress(10, 'Analyzing user request...');
    const requestAnalysis = await this.analyzeRequest(state);
    
    // Phase 2: Load user context if needed
    this.reportProgress(30, 'Loading user context...');
    const contextUpdate = await this.loadUserContext(state);
    
    // Phase 3: Determine workflow routing
    this.reportProgress(50, 'Determining workflow routing...');
    const routingDecision = await this.determineRouting(state, requestAnalysis);
    
    // Phase 4: Set up workflow state
    this.reportProgress(70, 'Setting up workflow state...');
    const workflowState = await this.setupWorkflowState(state, routingDecision);
    
    // Phase 5: Validate workflow
    this.reportProgress(90, 'Validating workflow configuration...');
    await this.validateWorkflow(workflowState);
    
    this.reportProgress(100, 'Orchestration complete, routing to agents...');
    
    // Emit orchestration complete event
    this.emitEvent(AgentEventType.STATUS_UPDATE, {
      phase: 'orchestration_complete',
      routing: routingDecision,
      nextAgents: routingDecision.nextAgents,
      estimatedDuration: routingDecision.estimatedDuration,
    });

    // Return the state update with routing information
    return {
      ...contextUpdate,
      ...workflowState,
      currentAgent: this.config.name,
      nextAgents: routingDecision.nextAgents,
      responseData: {
        orchestrationSummary: {
          requestAnalysis,
          routingDecision,
          workflowMetadata: routingDecision.metadata,
        },
      },
    };
  }

  // Analyze the incoming request to understand intent and requirements
  private async analyzeRequest(state: AgentState): Promise<RequestAnalysis> {
    const { requestType, userQuery, userId } = state;
    
    this.log('Analyzing request', { requestType, userQuery, userId });
    
    // Parse user query for specific requirements
    const queryAnalysis = this.parseUserQuery(userQuery);
    
    // Determine complexity and requirements
    const complexity = this.determineComplexity(requestType, queryAnalysis);
    
    // Check if human approval is required
    const requiresApproval = this.requiresHumanApproval(requestType, queryAnalysis);
    
    // Estimate resource requirements
    const resourceRequirements = this.estimateResourceRequirements(requestType, complexity);
    
    return {
      requestType,
      queryAnalysis,
      complexity,
      requiresApproval,
      resourceRequirements,
      parsedIntent: queryAnalysis.intent,
      extractedEntities: queryAnalysis.entities,
    };
  }

  // Parse user query to extract intent and entities
  private parseUserQuery(query: string): QueryAnalysis {
    const lowerQuery = query.toLowerCase();
    const entities: Record<string, any> = {};
    
    // Extract stock symbols (simplified pattern matching)
    const symbolRegex = /\b[A-Z]{1,5}\b/g;
    const symbols = query.match(symbolRegex) || [];
    if (symbols.length > 0) {
      entities.symbols = symbols;
    }
    
    // Extract monetary amounts
    const amountRegex = /\$[\d,]+(\.\d{2})?/g;
    const amounts = query.match(amountRegex) || [];
    if (amounts.length > 0) {
      entities.amounts = amounts;
    }
    
    // Extract percentages
    const percentageRegex = /\d+(\.\d+)?%/g;
    const percentages = query.match(percentageRegex) || [];
    if (percentages.length > 0) {
      entities.percentages = percentages;
    }
    
    // Determine primary intent
    let intent = 'general_inquiry';
    
    if (lowerQuery.includes('buy') || lowerQuery.includes('purchase')) {
      intent = 'buy_request';
    } else if (lowerQuery.includes('sell')) {
      intent = 'sell_request';
    } else if (lowerQuery.includes('portfolio') && (lowerQuery.includes('performance') || lowerQuery.includes('analysis'))) {
      intent = 'portfolio_analysis';
    } else if (lowerQuery.includes('alert') || lowerQuery.includes('notify')) {
      intent = 'alert_setup';
    } else if (lowerQuery.includes('market') || lowerQuery.includes('research')) {
      intent = 'market_research';
    } else if (lowerQuery.includes('rebalance') || lowerQuery.includes('allocat')) {
      intent = 'portfolio_rebalancing';
    }
    
    // Extract time references
    const timeKeywords = ['today', 'yesterday', 'week', 'month', 'year', 'quarter'];
    const timeReferences = timeKeywords.filter(keyword => lowerQuery.includes(keyword));
    if (timeReferences.length > 0) {
      entities.timeReferences = timeReferences;
    }
    
    return {
      originalQuery: query,
      intent,
      entities,
      confidence: this.calculateConfidence(intent, entities),
      keywords: this.extractKeywords(lowerQuery),
    };
  }

  // Determine request complexity
  private determineComplexity(requestType: string, queryAnalysis: QueryAnalysis): 'low' | 'medium' | 'high' {
    const { entities, intent } = queryAnalysis;
    
    // High complexity scenarios
    if (intent === 'portfolio_rebalancing' || 
        intent === 'buy_request' && entities.amounts && entities.amounts.length > 1 ||
        intent === 'sell_request' && entities.symbols && entities.symbols.length > 3) {
      return 'high';
    }
    
    // Medium complexity scenarios
    if (intent === 'portfolio_analysis' || 
        intent === 'buy_request' || 
        intent === 'sell_request' ||
        (entities.symbols && entities.symbols.length > 1)) {
      return 'medium';
    }
    
    // Low complexity scenarios
    return 'low';
  }

  // Check if human approval is required
  private requiresHumanApproval(requestType: string, queryAnalysis: QueryAnalysis): boolean {
    const { intent, entities } = queryAnalysis;
    
    // Always require approval for trading requests
    if (intent === 'buy_request' || intent === 'sell_request' || intent === 'portfolio_rebalancing') {
      return true;
    }
    
    // Require approval for large amounts
    if (entities.amounts) {
      for (const amount of entities.amounts) {
        const numericAmount = parseFloat(amount.replace(/[$,]/g, ''));
        if (numericAmount > 10000) { // More than $10k
          return true;
        }
      }
    }
    
    return false;
  }

  // Load user context and data
  private async loadUserContext(state: AgentState): Promise<Partial<AgentState>> {
    const { userId } = state;
    
    if (!userId) {
      this.reportWarning('No user ID provided, using test user');
      // Use test user for demo purposes
      const testUser = await MockData.getTestUser();
      const testPortfolios = await MockData.getTestUserPortfolios();
      
      return StateManager.setUserData(state, testUser, testPortfolios);
    }
    
    try {
      // Load user data from mock store
      const users = await MockData.store.getUsers({ userId });
      const user = users.data[0];
      
      if (!user) {
        this.reportWarning(`User ${userId} not found, using test user`);
        const testUser = await MockData.getTestUser();
        const testPortfolios = await MockData.getTestUserPortfolios();
        return StateManager.setUserData(state, testUser, testPortfolios);
      }
      
      // Load user's portfolios
      const portfolios = await MockData.store.getPortfolios({ userId });
      
      this.emitEvent(AgentEventType.DATA_FETCHED, {
        type: 'user_context',
        userId: user.id,
        portfolioCount: portfolios.data.length,
      });
      
      return StateManager.setUserData(state, user, portfolios.data);
      
    } catch (error) {
      const agentError = this.handleError(error, 'Failed to load user context');
      this.reportWarning(agentError.message);
      
      // Fallback to test user
      const testUser = await MockData.getTestUser();
      const testPortfolios = await MockData.getTestUserPortfolios();
      return StateManager.setUserData(state, testUser, testPortfolios);
    }
  }

  // Determine routing based on request analysis
  private async determineRouting(state: AgentState, analysis: RequestAnalysis): Promise<RoutingDecision> {
    const { requestType } = state;
    const metadata = WORKFLOW_METADATA[requestType] || WORKFLOW_METADATA['general_inquiry'];
    
    // Get next agents from workflow definitions
    const nextAgents = WorkflowDefinitions.getOrchestratorRoute(state);
    const agentList = Array.isArray(nextAgents) ? nextAgents : [nextAgents];
    
    // Determine execution strategy
    const canParallelize = WorkflowDefinitions.canExecuteInParallel(agentList);
    
    this.log('Routing decision', {
      requestType,
      nextAgents: agentList,
      canParallelize,
      complexity: analysis.complexity,
      requiresApproval: analysis.requiresApproval,
    });
    
    return {
      nextAgents: agentList,
      executionStrategy: canParallelize ? 'parallel' : 'sequential',
      priority: this.determinePriority(analysis),
      estimatedDuration: metadata.estimatedDuration,
      requiresApproval: analysis.requiresApproval || metadata.requiresApproval,
      metadata,
      reasoning: this.generateRoutingReasoning(analysis, agentList),
    };
  }

  // Set up workflow state
  private async setupWorkflowState(state: AgentState, routing: RoutingDecision): Promise<Partial<AgentState>> {
    const stateUpdate: Partial<AgentState> = {
      currentAgent: this.config.name,
      nextAgents: routing.nextAgents,
    };
    
    // Set human approval flag if required
    if (routing.requiresApproval) {
      stateUpdate.requiresHumanApproval = true;
      StateManager.addWarning(state, `Human approval required for ${state.requestType}`);
    }
    
    // Initialize agent-specific result containers
    if (routing.nextAgents.includes('research')) {
      stateUpdate.researchResults = {};
    }
    if (routing.nextAgents.includes('analysis')) {
      stateUpdate.analysisResults = {};
    }
    if (routing.nextAgents.includes('transaction')) {
      stateUpdate.transactionResults = {};
    }
    if (routing.nextAgents.includes('alert')) {
      stateUpdate.alertResults = {};
    }
    
    return stateUpdate;
  }

  // Validate the workflow configuration
  private async validateWorkflow(state: Partial<AgentState>): Promise<void> {
    const nextAgents = state.nextAgents || [];
    
    if (nextAgents.length === 0) {
      throw new Error('No agents scheduled for execution');
    }
    
    // Validate agent transitions
    for (let i = 0; i < nextAgents.length - 1; i++) {
      const fromAgent = nextAgents[i];
      const toAgent = nextAgents[i + 1];
      
      if (!WorkflowDefinitions.isValidTransition(fromAgent, toAgent, state as AgentState)) {
        this.reportWarning(`Questionable transition from ${fromAgent} to ${toAgent}`);
      }
    }
    
    this.log('Workflow validation complete', { nextAgents });
  }

  // Helper methods
  private calculateConfidence(intent: string, entities: Record<string, any>): number {
    let confidence = 0.5; // Base confidence
    
    // Increase confidence based on entities found
    if (entities.symbols && entities.symbols.length > 0) confidence += 0.2;
    if (entities.amounts && entities.amounts.length > 0) confidence += 0.2;
    if (entities.percentages && entities.percentages.length > 0) confidence += 0.1;
    
    return Math.min(confidence, 1.0);
  }

  private extractKeywords(query: string): string[] {
    const stopWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'are', 'was', 'were'];
    return query.split(' ')
      .filter(word => word.length > 2 && !stopWords.includes(word))
      .slice(0, 10); // Limit to 10 keywords
  }

  private estimateResourceRequirements(requestType: string, complexity: string): ResourceRequirements {
    const baseRequirements = {
      cpuIntensive: false,
      memoryIntensive: false,
      networkIntensive: true,
      estimatedCost: 0.01,
    };
    
    switch (complexity) {
      case 'high':
        return {
          ...baseRequirements,
          cpuIntensive: true,
          memoryIntensive: true,
          estimatedCost: 0.05,
        };
      case 'medium':
        return {
          ...baseRequirements,
          cpuIntensive: requestType.includes('analysis'),
          estimatedCost: 0.03,
        };
      default:
        return baseRequirements;
    }
  }

  private determinePriority(analysis: RequestAnalysis): 'low' | 'normal' | 'high' | 'critical' {
    if (analysis.intent === 'buy_request' || analysis.intent === 'sell_request') {
      return 'high';
    }
    if (analysis.complexity === 'high') {
      return 'high';
    }
    if (analysis.requiresApproval) {
      return 'high';
    }
    return 'normal';
  }

  private generateRoutingReasoning(analysis: RequestAnalysis, agents: string[]): string {
    const reasons = [];
    
    if (agents.includes('research')) {
      reasons.push('Market research required for current data');
    }
    if (agents.includes('analysis')) {
      reasons.push('Portfolio analysis needed for insights');
    }
    if (agents.includes('transaction')) {
      reasons.push('Transaction execution requested');
    }
    if (agents.includes('alert')) {
      reasons.push('Alert monitoring or setup required');
    }
    
    return reasons.join('; ');
  }
}

// Type definitions for orchestrator-specific data structures
interface RequestAnalysis {
  requestType: string;
  queryAnalysis: QueryAnalysis;
  complexity: 'low' | 'medium' | 'high';
  requiresApproval: boolean;
  resourceRequirements: ResourceRequirements;
  parsedIntent: string;
  extractedEntities: Record<string, any>;
}

interface QueryAnalysis {
  originalQuery: string;
  intent: string;
  entities: Record<string, any>;
  confidence: number;
  keywords: string[];
}

interface RoutingDecision {
  nextAgents: string[];
  executionStrategy: 'parallel' | 'sequential';
  priority: 'low' | 'normal' | 'high' | 'critical';
  estimatedDuration: number;
  requiresApproval: boolean;
  metadata: any;
  reasoning: string;
}

interface ResourceRequirements {
  cpuIntensive: boolean;
  memoryIntensive: boolean;
  networkIntensive: boolean;
  estimatedCost: number;
}