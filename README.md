# Multi-Agent Financial System

A sophisticated multi-agent financial advisor system with **real-time LLM integration** and **premium web dashboard**. Built with TypeScript, LangGraph, OpenAI API, and modern web technologies. Features complete agent transparency and beautiful data flow visualization.

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Quick Start](#quick-start)
- [Installation](#installation)
- [Usage](#usage)
- [System Components](#system-components)
- [Development](#development)
- [Testing](#testing)
- [API Reference](#api-reference)
- [Contributing](#contributing)

## Overview

The Multi-Agent Financial System is designed to provide comprehensive financial analysis and advisory services through a coordinated network of specialized AI agents. Each agent focuses on specific financial domains while working together to deliver intelligent, contextual responses to user queries.

### Key Features

- **🧠 Real LLM-Powered Agents**: OpenAI GPT-4o-mini integration for authentic AI decision-making
- **🌐 Premium Web Dashboard**: Real-time visualization with agent transparency and data flow arrows  
- **🔄 Multi-Agent Architecture**: 5 specialized agents (Orchestrator, Research, Analysis, Transaction, Alert)
- **📊 Complete Agent Transparency**: See exactly what each agent receives, processes, and outputs
- **⚡ Real-time Streaming**: Live updates and progress tracking through WebSocket connections
- **🎨 Professional UI/UX**: High-contrast charts, responsive design, premium styling
- **🛠️ Interactive CLI**: Rich command-line interface with real-time displays
- **🔒 Type-Safe**: Built with TypeScript for robust development and maintenance

### Use Cases

- Portfolio performance analysis and optimization
- Market research and trend analysis
- Automated trade execution with risk management
- Real-time alert monitoring and notification
- Financial advisory chatbot integration
- Investment research and recommendations

## Architecture

The system follows a microservices-inspired architecture with autonomous agents coordinated through LangGraph workflows:

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   CLI Interface │    │  Web Interface  │    │  API Gateway    │
└─────────┬───────┘    └─────────┬───────┘    └─────────┬───────┘
          │                      │                      │
          └──────────────────────┼──────────────────────┘
                                 │
                    ┌─────────────▼──────────────┐
                    │     Orchestrator Agent     │
                    └─────────────┬──────────────┘
                                  │
                ┌─────────────────┼─────────────────┐
                │                 │                 │
    ┌───────────▼──┐   ┌─────────▼──┐   ┌─────────▼──┐
    │ Research     │   │ Analysis   │   │Transaction │
    │ Agent        │   │ Agent      │   │Agent       │
    └───────────┬──┘   └─────────┬──┘   └─────────┬──┘
                │                 │                 │
                └─────────────────┼─────────────────┘
                                  │
                      ┌─────────▼──┐
                      │Alert Agent │
                      └────────────┘
```

### Core Components

1. **Agent System** - Specialized AI agents for different financial domains
2. **LangGraph Workflow** - Coordinates agent interactions and state management
3. **Streaming System** - Real-time event streaming and notifications
4. **Mock Data System** - Comprehensive financial data generation and management
5. **CLI Interface** - Interactive command-line interface
6. **Testing Infrastructure** - Comprehensive test coverage

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- OpenAI API key ([Get one here](https://platform.openai.com/api-keys))

### Installation & Setup
```bash
# Clone the repository
git clone <repository-url>
cd agentsTesting

# Install dependencies
npm install

# Set up OpenAI API key (required for LLM agents)
export OPENAI_API_KEY="your-api-key-here"
```

### 🌐 Premium Web Dashboard (Recommended)
```bash
# Start the premium web dashboard
npm run dashboard

# Open browser to http://localhost:3001
# Click "🚀 Run AI Analysis" to see real LLM agents in action
```

### 🛠️ CLI Interface
```bash
# Start interactive CLI
npm run cli

# Or run LLM demo
npm run llm-demo
```

## Installation

### Prerequisites

- Node.js 18.x or higher
- npm 8.x or higher
- TypeScript 5.x

### Setup

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Build the Project**
   ```bash
   npm run build
   ```

3. **Run Tests** (optional)
   ```bash
   npm test
   ```

4. **Start Development Server**
   ```bash
   npm run dev
   ```

### Development Dependencies

The project uses several key dependencies:

- **@langchain/langgraph**: Agent workflow orchestration
- **zod**: Schema validation and type safety
- **chalk**: Terminal styling and colors
- **inquirer**: Interactive CLI prompts
- **socket.io**: Real-time communication
- **faker**: Mock data generation

## Usage

### Interactive CLI Mode

Start the interactive CLI for guided interactions:

```bash
npm run cli
```

The interactive mode provides:
- Main menu with available commands
- Guided prompts for complex operations
- Real-time progress tracking
- Formatted output with colors and tables

### Command Line Interface

Use specific commands directly:

```bash
# Portfolio Analysis
npm run cli -- portfolio analyze --user-id user123

# Market Research
npm run cli -- research --symbol AAPL --timeframe 1m

# Execute Trades
npm run cli -- trade --action buy --symbol TSLA --quantity 10 --type market

# Monitor Alerts
npm run cli -- alerts monitor --user-id user123

# Set Up Alerts
npm run cli -- alerts create --symbol AAPL --type price --condition gt --value 150
```

### Programmatic Usage

```typescript
import { Application } from './src/index.js';
import { FinancialCLI } from './src/cli/index.js';

// Start the application
const app = new Application({
  environment: 'development',
  enableStreaming: true,
  enableMockData: true,
});

await app.start();
```

## System Components

### Agents

- **Orchestrator Agent**: Routes requests and coordinates workflows
- **Research Agent**: Market data analysis and trend identification
- **Analysis Agent**: Portfolio performance and risk analysis
- **Transaction Agent**: Trade execution and validation
- **Alert Agent**: Monitoring and notification management

### Mock Data System

Generates realistic financial data including:
- User profiles with investment preferences
- Portfolio holdings and performance metrics
- Market data with historical prices
- Transaction records and trade history
- Alert rules and notification preferences

### Streaming System

Real-time event streaming provides:
- Agent execution progress
- Workflow status updates
- Data updates and notifications
- Error handling and recovery
- Performance metrics

### CLI Interface

Rich command-line experience with:
- Interactive menus and prompts
- Real-time streaming displays
- Formatted tables and charts
- Color-coded output
- Progress indicators

## Development

### Project Structure

```
src/
├── agents/          # Agent implementations
├── cli/             # Command-line interface
├── events/          # Event system
├── graph/           # LangGraph workflow definitions
├── mock/            # Mock data generation
├── streaming/       # Real-time streaming
└── index.ts         # Main application entry

tests/
├── unit/            # Unit tests
├── integration/     # Integration tests
└── fixtures/        # Test data and utilities
```

### Scripts

```bash
# Development
npm run dev          # Start with hot reload
npm run build        # Build TypeScript
npm run clean        # Clean build artifacts

# Testing
npm test             # Run all tests
npm run test:watch   # Watch mode
npm run test:coverage # Coverage report

# Code Quality
npm run lint         # ESLint
npm run lint:fix     # Fix linting issues
npm run format       # Prettier formatting
npm run typecheck    # TypeScript type checking
```

### Adding New Agents

1. Create agent class extending `BaseAgent`
2. Define agent capabilities and configuration
3. Implement `execute` method with business logic
4. Add workflow routing in `WorkflowDefinitions`
5. Register agent in agent index
6. Add CLI commands if needed
7. Write comprehensive tests

### Configuration

Environment variables and configuration options:

```typescript
interface Config {
  appName: string;           // Application name
  environment: 'development' | 'production' | 'test';
  port: number;              // Server port
  enableStreaming: boolean;  // Real-time streaming
  enableMockData: boolean;   // Mock data generation
}
```

## Testing

The project includes comprehensive test coverage:

### Test Categories

- **Unit Tests**: Individual component testing
- **Integration Tests**: Multi-component workflows
- **End-to-End Tests**: Complete system scenarios
- **Performance Tests**: Scalability and efficiency

### Running Tests

```bash
# All tests
npm test

# Specific test categories
npm test tests/unit/
npm test tests/integration/
npm test tests/e2e/

# Coverage report
npm run test:coverage
```

### Test Coverage Targets

- Unit Tests: >90% line coverage
- Integration Tests: >80% workflow coverage
- E2E Tests: >95% critical path coverage

## API Reference

### Core Types

```typescript
// Agent configuration
interface AgentConfig {
  name: string;
  version: string;
  capabilities: string[];
  timeout: number;
}

// Agent execution result
interface AgentResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  metrics: AgentMetrics;
}

// Financial metrics
interface FinancialMetrics {
  totalValue: number;
  totalReturn: number;
  volatility?: number;
  sharpeRatio?: number;
}
```

### Agent Methods

```typescript
// Base agent interface
abstract class BaseAgent {
  abstract execute(input: AgentInput): Promise<AgentResult>;
  
  // Event emission
  protected emit(event: AgentEvent): void;
  
  // Metrics tracking
  protected trackMetrics(): AgentMetrics;
}
```

### Workflow Methods

```typescript
// Workflow execution
interface WorkflowExecution {
  executeWorkflow(request: WorkflowRequest): Promise<WorkflowResult>;
  getWorkflowStatus(id: string): WorkflowStatus;
  cancelWorkflow(id: string): Promise<void>;
}
```

## Detailed Documentation

For comprehensive documentation on specific components:

- [System Architecture](docs/ARCHITECTURE.md) - Detailed system design and patterns
- [Agent Development](docs/AGENTS.md) - Agent capabilities and development guide
- [Workflow Management](docs/WORKFLOWS.md) - Workflow definitions and execution
- [Mock Data System](docs/MOCK_DATA.md) - Data generation and schemas
- [API Reference](docs/API.md) - Complete API documentation
- [Usage Examples](docs/examples/) - Practical implementation examples

## Performance Considerations

### Scalability

- Agents can run in parallel when dependencies allow
- State management is optimized for concurrent access
- Event streaming uses efficient batching
- Mock data generation is optimized for large datasets

### Resource Usage

- Memory-efficient event handling
- Configurable timeouts and retry logic
- Automatic cleanup of completed workflows
- Performance monitoring and metrics

## Troubleshooting

### Common Issues

1. **Build Errors**: Ensure TypeScript version compatibility
2. **Missing Dependencies**: Run `npm install` to update packages
3. **Port Conflicts**: Configure different port in environment
4. **Permission Issues**: Check file system permissions

### Debug Mode

Enable debug logging:

```bash
DEBUG=agents:* npm run dev
```

### Performance Issues

Monitor system performance:

```bash
# Check memory usage
npm run cli -- system status

# Performance profiling
npm run test:performance
```

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

### Development Guidelines

- Follow TypeScript best practices
- Write comprehensive tests
- Update documentation
- Use conventional commit messages
- Ensure all tests pass

## License

This project is licensed under the ISC License - see the LICENSE file for details.

## Support

For questions and support:
- Create an issue on GitHub
- Check the documentation in the `docs/` directory
- Review the test examples in `tests/`

---

**Built with ❤️ using TypeScript, LangGraph, and modern development practices**