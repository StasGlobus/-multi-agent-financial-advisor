import { z } from 'zod';
import chalk from 'chalk';

// Basic configuration schema
const ConfigSchema = z.object({
  appName: z.string().default('Multi-Agent System'),
  environment: z.enum(['development', 'production', 'test']).default('development'),
  port: z.number().int().positive().default(3000),
  enableStreaming: z.boolean().default(true),
  enableMockData: z.boolean().default(true),
});

export type Config = z.infer<typeof ConfigSchema>;

/**
 * Main application entry point
 */
export class Application {
  private config: Config;

  constructor(config?: Partial<Config>) {
    this.config = ConfigSchema.parse(config || {});
  }

  /**
   * Initialize and start the application
   */
  public async start(): Promise<void> {
    console.log(chalk.blue.bold(`🚀 Starting ${this.config.appName}`));
    console.log(chalk.gray(`Environment: ${this.config.environment}`));
    console.log(chalk.gray(`Port: ${this.config.port}`));
    console.log(chalk.gray(`Streaming: ${this.config.enableStreaming ? 'enabled' : 'disabled'}`));
    console.log(chalk.gray(`Mock Data: ${this.config.enableMockData ? 'enabled' : 'disabled'}`));

    try {
      await this.initialize();
      console.log(chalk.green.bold('✅ Application started successfully'));
    } catch (error) {
      console.error(chalk.red.bold('❌ Failed to start application:'), error);
      process.exit(1);
    }
  }

  /**
   * Initialize application components
   */
  private async initialize(): Promise<void> {
    // Initialize CLI system
    if (this.config.enableStreaming || this.config.enableMockData) {
      console.log(chalk.blue('🎯 Initializing CLI system...'));
      const { FinancialCLI, CLIConfigSchema } = await import('./cli/index.js');
      
      const cliConfig = CLIConfigSchema.parse({
        verbose: false,
        quiet: false,
        streaming: this.config.enableStreaming,
        mockData: this.config.enableMockData,
      });
      
      const cli = new FinancialCLI(cliConfig);
      
      // Start CLI in interactive mode if no command line arguments
      if (process.argv.length <= 2) {
        console.log(chalk.cyan('Starting interactive mode...'));
        console.log(chalk.gray('Type "help" for available commands or use CLI arguments'));
        console.log('');
        
        // Import and start interactive session
        const { InteractiveSession } = await import('./cli/interactive/session.js');
        const session = new InteractiveSession(cliConfig);
        await session.start();
      } else {
        // Process CLI arguments
        await cli.run(process.argv);
      }
    }
    
    // TODO: Initialize agents system
    // TODO: Initialize graph system  
    // TODO: Initialize streaming system
    // TODO: Initialize event system
    console.log(chalk.yellow('⚠️  Additional systems (Agents, Graph, Streaming) not yet implemented'));
  }

  /**
   * Gracefully stop the application
   */
  public async stop(): Promise<void> {
    console.log(chalk.yellow.bold('🛑 Stopping application...'));
    // TODO: Cleanup resources
    console.log(chalk.green.bold('✅ Application stopped'));
  }

  /**
   * Get current configuration
   */
  public getConfig(): Config {
    return { ...this.config };
  }
}

/**
 * Main function - entry point when run directly
 */
async function main(): Promise<void> {
  const app = new Application();

  // Handle graceful shutdown
  process.on('SIGINT', async () => {
    await app.stop();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    await app.stop();
    process.exit(0);
  });

  await app.start();
}

// Run main function if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(error => {
    console.error(chalk.red.bold('💥 Unhandled error:'), error);
    process.exit(1);
  });
}

export default Application;
