#!/usr/bin/env node

/**
 * Open the Multi-Agent Dashboard in Browser
 */

import { exec } from 'child_process';
import chalk from 'chalk';

const DASHBOARD_URL = 'http://localhost:3001';

console.log(chalk.blue.bold('🌐 Opening Multi-Agent Financial Dashboard...\n'));

// Check if server is running
fetch(DASHBOARD_URL)
  .then(response => {
    if (response.ok) {
      console.log(chalk.green('✅ Dashboard server is running'));
      console.log(chalk.cyan(`📊 Opening ${DASHBOARD_URL} in your default browser...`));
      
      // Open in default browser
      const command = process.platform === 'darwin' ? 'open' : 
                     process.platform === 'win32' ? 'start' : 'xdg-open';
      
      exec(`${command} ${DASHBOARD_URL}`, (error) => {
        if (error) {
          console.log(chalk.yellow(`⚠️ Could not auto-open browser: ${error.message}`));
          console.log(chalk.cyan(`🔗 Please manually open: ${DASHBOARD_URL}`));
        } else {
          console.log(chalk.green('🎉 Dashboard opened in your browser!'));
        }
      });
      
    } else {
      throw new Error('Server not responding');
    }
  })
  .catch(error => {
    console.log(chalk.red('❌ Dashboard server is not running'));
    console.log(chalk.yellow('💡 Please start the server first:'));
    console.log(chalk.gray('   npm run dashboard'));
    console.log();
    console.log(chalk.cyan('🔗 Then visit: ' + DASHBOARD_URL));
  });

// Show instructions
setTimeout(() => {
  console.log();
  console.log(chalk.blue.bold('🚀 Dashboard Features:'));
  console.log(chalk.white('  • Click "🚀 Run AI Analysis" to see agents in action'));
  console.log(chalk.white('  • Watch real-time agent progress and decisions'));
  console.log(chalk.white('  • View interactive portfolio charts and metrics'));
  console.log(chalk.white('  • See complete AI responses and reasoning'));
  console.log();
  console.log(chalk.yellow('📝 Each agent uses real OpenAI API calls for authentic analysis'));
}, 2000);