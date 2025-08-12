#!/usr/bin/env node

import { FinancialCLI, CLIConfigSchema } from './index.js';
import chalk from 'chalk';

async function main() {
  try {
    const cliConfig = CLIConfigSchema.parse({
      verbose: process.env.CLI_VERBOSE === 'true',
      quiet: process.env.CLI_QUIET === 'true',
      streaming: process.env.CLI_STREAMING !== 'false',
      mockData: process.env.CLI_MOCK_DATA !== 'false',
    });

    const cli = new FinancialCLI(cliConfig);
    await cli.run(process.argv);
    
  } catch (error) {
    console.error(chalk.red('Fatal error:'), error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

main();