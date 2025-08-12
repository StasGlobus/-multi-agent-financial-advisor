import { AgentState, AGENT_NAMES } from './stateManager.js';

// Workflow route determination
export type WorkflowRoute = {
  condition: (state: AgentState) => boolean;
  nextAgent: string | string[];
  description: string;
};

// Define workflow transitions and routing logic
export class WorkflowDefinitions {
  // Main orchestrator routing logic
  static getOrchestratorRoute(state: AgentState): string | string[] {
    const { requestType, userQuery } = state;
    
    // Determine initial agent routing based on request type and content
    switch (requestType) {
      case 'portfolio_analysis':
        return [AGENT_NAMES.RESEARCH, AGENT_NAMES.ANALYSIS];
      
      case 'market_research':
        return AGENT_NAMES.RESEARCH;
      
      case 'execute_trade':
        return [AGENT_NAMES.RESEARCH, AGENT_NAMES.TRANSACTION];
      
      case 'monitor_alerts':
        return AGENT_NAMES.ALERT;
      
      case 'general_inquiry':
        // Parse user query to determine appropriate agents
        return WorkflowDefinitions.parseGeneralInquiry(userQuery);
      
      default:
        return AGENT_NAMES.RESEARCH; // Default to research for unknown requests
    }
  }

  // Parse general inquiries to determine routing
  private static parseGeneralInquiry(query: string): string | string[] {
    const lowerQuery = query.toLowerCase();
    
    // Portfolio-related keywords
    if (lowerQuery.includes('portfolio') || lowerQuery.includes('performance') || 
        lowerQuery.includes('allocation') || lowerQuery.includes('holding')) {
      return [AGENT_NAMES.RESEARCH, AGENT_NAMES.ANALYSIS];
    }
    
    // Trading-related keywords  
    if (lowerQuery.includes('buy') || lowerQuery.includes('sell') || 
        lowerQuery.includes('trade') || lowerQuery.includes('order')) {
      return [AGENT_NAMES.RESEARCH, AGENT_NAMES.TRANSACTION];
    }
    
    // Alert-related keywords
    if (lowerQuery.includes('alert') || lowerQuery.includes('notification') || 
        lowerQuery.includes('monitor') || lowerQuery.includes('watch')) {
      return AGENT_NAMES.ALERT;
    }
    
    // Market research keywords
    if (lowerQuery.includes('market') || lowerQuery.includes('stock') || 
        lowerQuery.includes('price') || lowerQuery.includes('trend')) {
      return AGENT_NAMES.RESEARCH;
    }
    
    // Default to research for general queries
    return AGENT_NAMES.RESEARCH;
  }

  // Research agent routing
  static getResearchRoute(state: AgentState): string | string[] | null {
    const { requestType, researchResults } = state;
    
    // If research is complete, route based on request type
    if (Object.keys(researchResults).length > 0) {
      switch (requestType) {
        case 'portfolio_analysis':
          return AGENT_NAMES.ANALYSIS;
        
        case 'execute_trade':
          return AGENT_NAMES.TRANSACTION;
        
        case 'market_research':
          return null; // Complete workflow
        
        default:
          return null; // Complete workflow
      }
    }
    
    return null; // Stay in research if not complete
  }

  // Analysis agent routing
  static getAnalysisRoute(state: AgentState): string | string[] | null {
    const { requestType, analysisResults, userQuery } = state;
    
    // If analysis is complete, check if additional actions needed
    if (Object.keys(analysisResults).length > 0) {
      // Check if user query suggests they want to take action
      const lowerQuery = userQuery.toLowerCase();
      
      if ((lowerQuery.includes('buy') || lowerQuery.includes('sell') || 
           lowerQuery.includes('rebalance') || lowerQuery.includes('adjust')) &&
          requestType !== 'portfolio_analysis') {
        return AGENT_NAMES.TRANSACTION;
      }
      
      // Check if alerts should be set up based on analysis
      if (lowerQuery.includes('alert') || lowerQuery.includes('monitor') ||
          lowerQuery.includes('notify')) {
        return AGENT_NAMES.ALERT;
      }
    }
    
    return null; // Complete workflow
  }

  // Transaction agent routing
  static getTransactionRoute(state: AgentState): string | string[] | null {
    const { transactionResults, userQuery } = state;
    
    // If transaction is complete, check if alerts should be set
    if (Object.keys(transactionResults).length > 0) {
      const lowerQuery = userQuery.toLowerCase();
      
      if (lowerQuery.includes('alert') || lowerQuery.includes('monitor') ||
          lowerQuery.includes('notify')) {
        return AGENT_NAMES.ALERT;
      }
    }
    
    return null; // Complete workflow
  }

  // Alert agent routing (typically terminal)
  static getAlertRoute(state: AgentState): string | string[] | null {
    return null; // Alert agent is typically terminal
  }

  // Workflow completion conditions
  static isWorkflowComplete(state: AgentState): boolean {
    const { requestType, researchResults, analysisResults, transactionResults, alertResults } = state;
    
    switch (requestType) {
      case 'portfolio_analysis':
        return Object.keys(researchResults).length > 0 && Object.keys(analysisResults).length > 0;
      
      case 'market_research':
        return Object.keys(researchResults).length > 0;
      
      case 'execute_trade':
        return Object.keys(researchResults).length > 0 && Object.keys(transactionResults).length > 0;
      
      case 'monitor_alerts':
        return Object.keys(alertResults).length > 0;
      
      case 'general_inquiry':
        // General inquiry is complete if any agent has produced results
        return Object.keys(researchResults).length > 0 || 
               Object.keys(analysisResults).length > 0 || 
               Object.keys(transactionResults).length > 0 || 
               Object.keys(alertResults).length > 0;
      
      default:
        return true;
    }
  }

  // Error handling routing
  static getErrorRoute(state: AgentState, error: string): string | null {
    const { errors, currentAgent } = state;
    
    // If we have too many errors, complete the workflow with error
    if (errors.length >= 3) {
      return null; // End workflow
    }
    
    // Route to orchestrator to determine recovery strategy
    if (currentAgent !== AGENT_NAMES.ORCHESTRATOR) {
      return AGENT_NAMES.ORCHESTRATOR;
    }
    
    return null;
  }

  // Parallel execution determination
  static canExecuteInParallel(agents: string[]): boolean {
    // Research and Alert can run in parallel with other agents
    // Analysis and Transaction should run sequentially
    
    const parallelAgents = [AGENT_NAMES.RESEARCH, AGENT_NAMES.ALERT];
    const sequentialAgents = [AGENT_NAMES.ANALYSIS, AGENT_NAMES.TRANSACTION];
    
    // If any sequential agent is present, run sequentially
    if (agents.some(agent => sequentialAgents.includes(agent as any))) {
      return false;
    }
    
    // If only parallel agents, can run in parallel
    return agents.every(agent => parallelAgents.includes(agent as any));
  }

  // Get workflow priority order
  static getAgentPriority(): Record<string, number> {
    return {
      [AGENT_NAMES.ORCHESTRATOR]: 1,
      [AGENT_NAMES.RESEARCH]: 2,
      [AGENT_NAMES.ANALYSIS]: 3,
      [AGENT_NAMES.TRANSACTION]: 4,
      [AGENT_NAMES.ALERT]: 5,
    };
  }

  // Validate workflow state transitions
  static isValidTransition(fromAgent: string, toAgent: string, state: AgentState): boolean {
    // Orchestrator can route to any agent
    if (fromAgent === AGENT_NAMES.ORCHESTRATOR) {
      return true;
    }
    
    // Define valid transitions
    const validTransitions: Record<string, string[]> = {
      [AGENT_NAMES.RESEARCH]: [AGENT_NAMES.ANALYSIS, AGENT_NAMES.TRANSACTION, AGENT_NAMES.ALERT],
      [AGENT_NAMES.ANALYSIS]: [AGENT_NAMES.TRANSACTION, AGENT_NAMES.ALERT],
      [AGENT_NAMES.TRANSACTION]: [AGENT_NAMES.ALERT],
      [AGENT_NAMES.ALERT]: [], // Terminal agent
    };
    
    return validTransitions[fromAgent]?.includes(toAgent) || false;
  }

  // Get next agents based on current state
  static getNextAgents(state: AgentState): string[] {
    const { currentAgent } = state;
    
    if (!currentAgent) {
      return [AGENT_NAMES.ORCHESTRATOR];
    }
    
    switch (currentAgent) {
      case AGENT_NAMES.ORCHESTRATOR:
        const route = WorkflowDefinitions.getOrchestratorRoute(state);
        return Array.isArray(route) ? route : [route];
      
      case AGENT_NAMES.RESEARCH:
        const researchRoute = WorkflowDefinitions.getResearchRoute(state);
        return researchRoute ? (Array.isArray(researchRoute) ? researchRoute : [researchRoute]) : [];
      
      case AGENT_NAMES.ANALYSIS:
        const analysisRoute = WorkflowDefinitions.getAnalysisRoute(state);
        return analysisRoute ? (Array.isArray(analysisRoute) ? analysisRoute : [analysisRoute]) : [];
      
      case AGENT_NAMES.TRANSACTION:
        const transactionRoute = WorkflowDefinitions.getTransactionRoute(state);
        return transactionRoute ? (Array.isArray(transactionRoute) ? transactionRoute : [transactionRoute]) : [];
      
      case AGENT_NAMES.ALERT:
        return []; // Terminal agent
      
      default:
        return [];
    }
  }
}

// Workflow metadata for debugging and monitoring
export interface WorkflowMetadata {
  estimatedDuration: number; // in seconds
  complexity: 'low' | 'medium' | 'high';
  requiresApproval: boolean;
  parallelizable: boolean;
}

export const WORKFLOW_METADATA: Record<string, WorkflowMetadata> = {
  'portfolio_analysis': {
    estimatedDuration: 30,
    complexity: 'medium',
    requiresApproval: false,
    parallelizable: true,
  },
  'market_research': {
    estimatedDuration: 15,
    complexity: 'low',
    requiresApproval: false,
    parallelizable: true,
  },
  'execute_trade': {
    estimatedDuration: 45,
    complexity: 'high',
    requiresApproval: true,
    parallelizable: false,
  },
  'monitor_alerts': {
    estimatedDuration: 10,
    complexity: 'low',
    requiresApproval: false,
    parallelizable: true,
  },
  'general_inquiry': {
    estimatedDuration: 20,
    complexity: 'medium',
    requiresApproval: false,
    parallelizable: true,
  },
};