import chalk from 'chalk';

interface ChartOptions {
  width?: number;
  height?: number;
  title?: string;
  showValues?: boolean;
  showPercentages?: boolean;
  colorScheme?: 'default' | 'green-red' | 'blue-yellow' | 'rainbow';
}

interface DataPoint {
  label: string;
  value: number;
  percentage?: number;
}

export class ChartRenderer {
  private static readonly BLOCK_CHARS = [' ', '▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'];
  private static readonly PIE_CHARS = ['●', '○', '◐', '◑', '◒', '◓'];
  
  private static getColorScheme(scheme: string = 'default') {
    const schemes = {
      'default': [chalk.cyan, chalk.blue, chalk.magenta, chalk.green, chalk.yellow, chalk.red],
      'green-red': [chalk.green, chalk.yellow, chalk.red],
      'blue-yellow': [chalk.blue, chalk.cyan, chalk.yellow],
      'rainbow': [chalk.red, chalk.yellow, chalk.green, chalk.cyan, chalk.blue, chalk.magenta]
    };
    return schemes[scheme as keyof typeof schemes] || schemes.default;
  }

  public static renderBarChart(data: DataPoint[], options: ChartOptions = {}): string {
    const opts = {
      width: 50,
      height: 10,
      showValues: true,
      colorScheme: 'default',
      ...options
    };

    if (data.length === 0) {
      return chalk.gray('No data to display');
    }

    const output: string[] = [];
    
    if (opts.title) {
      output.push(chalk.blue.bold(opts.title));
      output.push(chalk.white('─'.repeat(opts.title.length)));
      output.push('');
    }

    const maxValue = Math.max(...data.map(d => d.value));
    const colors = this.getColorScheme(opts.colorScheme);

    data.forEach((point, index) => {
      const percentage = (point.value / maxValue) * 100;
      const barLength = Math.round((percentage / 100) * opts.width!);
      const color = colors[index % colors.length];
      
      const bar = '█'.repeat(barLength);
      const coloredBar = color(bar);
      
      let line = `${point.label.padEnd(15)} ${coloredBar}`;
      
      if (opts.showValues) {
        line += ` ${chalk.white(point.value.toLocaleString())}`;
      }
      
      if (opts.showPercentages && point.percentage !== undefined) {
        line += ` ${chalk.gray(`(${point.percentage.toFixed(1)}%)`)}`;
      }
      
      output.push(line);
    });

    return output.join('\n') + '\n';
  }

  public static renderLineChart(data: number[], labels?: string[], options: ChartOptions = {}): string {
    const opts = {
      width: 60,
      height: 15,
      showValues: false,
      ...options
    };

    if (data.length === 0) {
      return chalk.gray('No data to display');
    }

    const output: string[] = [];
    
    if (opts.title) {
      output.push(chalk.blue.bold(opts.title));
      output.push(chalk.white('─'.repeat(opts.title.length)));
      output.push('');
    }

    const minValue = Math.min(...data);
    const maxValue = Math.max(...data);
    const range = maxValue - minValue;
    
    if (range === 0) {
      output.push(chalk.gray('All values are identical'));
      return output.join('\n') + '\n';
    }

    // Create the chart grid
    const chart: string[][] = Array(opts.height).fill(null).map(() => 
      Array(opts.width).fill(' ')
    );

    // Plot the data points
    data.forEach((value, index) => {
      const x = Math.floor((index / (data.length - 1)) * (opts.width! - 1));
      const y = Math.floor(((value - minValue) / range) * (opts.height! - 1));
      const chartY = opts.height! - 1 - y; // Invert Y axis
      
      if (chart[chartY] && chart[chartY][x] !== undefined) {
        chart[chartY][x] = '█';
      }
    });

    // Render the chart
    chart.forEach((row, index) => {
      const value = maxValue - (index / (opts.height! - 1)) * range;
      const valueStr = opts.showValues ? 
        `${value.toFixed(1).padStart(8)} │` : 
        '│';
      
      output.push(chalk.gray(valueStr) + chalk.green(row.join('')));
    });

    // Add bottom border and labels
    const bottomBorder = '─'.repeat(opts.width!);
    output.push(chalk.gray(' '.repeat(opts.showValues ? 9 : 0) + '└' + bottomBorder));
    
    if (labels && labels.length > 0) {
      const labelLine = ' '.repeat(opts.showValues ? 10 : 1);
      const labelSpacing = Math.floor(opts.width! / labels.length);
      
      let labelStr = labelLine;
      labels.forEach((label, index) => {
        const position = index * labelSpacing;
        labelStr += label.substring(0, labelSpacing - 1).padEnd(labelSpacing);
      });
      
      output.push(chalk.gray(labelStr));
    }

    return output.join('\n') + '\n';
  }

  public static renderPieChart(data: DataPoint[], options: ChartOptions = {}): string {
    const opts = {
      showValues: true,
      showPercentages: true,
      colorScheme: 'rainbow',
      ...options
    };

    if (data.length === 0) {
      return chalk.gray('No data to display');
    }

    const output: string[] = [];
    
    if (opts.title) {
      output.push(chalk.blue.bold(opts.title));
      output.push(chalk.white('─'.repeat(opts.title.length)));
      output.push('');
    }

    const total = data.reduce((sum, point) => sum + point.value, 0);
    const colors = this.getColorScheme(opts.colorScheme);

    // Simple text-based pie chart representation
    data.forEach((point, index) => {
      const percentage = (point.value / total) * 100;
      const color = colors[index % colors.length];
      
      // Create a visual bar representing the slice
      const barLength = Math.round(percentage / 2); // Scale down for display
      const bar = '█'.repeat(Math.max(1, barLength));
      
      let line = `${color('●')} ${point.label.padEnd(15)} ${color(bar)}`;
      
      if (opts.showPercentages) {
        line += ` ${chalk.white(`${percentage.toFixed(1)}%`)}`;
      }
      
      if (opts.showValues) {
        line += ` ${chalk.gray(`(${point.value.toLocaleString()})`)}`;   
      }
      
      output.push(line);
    });

    return output.join('\n') + '\n';
  }

  public static renderSparkline(data: number[], options: { color?: (text: string) => string, width?: number } = {}): string {
    const opts = {
      color: chalk.green,
      width: 50,
      ...options
    };

    if (data.length === 0) {
      return chalk.gray('No data');
    }

    if (data.length === 1) {
      return opts.color('█');
    }

    const minValue = Math.min(...data);
    const maxValue = Math.max(...data);
    const range = maxValue - minValue;
    
    if (range === 0) {
      return opts.color('▄'.repeat(Math.min(data.length, opts.width)));
    }

    const sparkline = data.slice(0, opts.width).map(value => {
      const normalized = (value - minValue) / range;
      const index = Math.floor(normalized * (this.BLOCK_CHARS.length - 1));
      return this.BLOCK_CHARS[Math.max(0, index)];
    }).join('');

    return opts.color(sparkline);
  }

  public static renderProgressBar(current: number, total: number, options: { width?: number, label?: string } = {}): string {
    const opts = {
      width: 30,
      ...options
    };

    const percentage = Math.round((current / total) * 100);
    const filled = Math.round((percentage / 100) * opts.width);
    const empty = opts.width - filled;
    
    const filledBar = chalk.green('█'.repeat(filled));
    const emptyBar = chalk.gray('░'.repeat(empty));
    
    let result = `[${filledBar}${emptyBar}] ${percentage}%`;
    
    if (opts.label) {
      result = `${opts.label}: ${result}`;
    }
    
    return result;
  }

  public static renderHeatmap(data: number[][], labels?: { x?: string[], y?: string[] }, options: ChartOptions = {}): string {
    const opts = {
      title: 'Heatmap',
      ...options
    };

    if (data.length === 0 || data[0].length === 0) {
      return chalk.gray('No data to display');
    }

    const output: string[] = [];
    
    if (opts.title) {
      output.push(chalk.blue.bold(opts.title));
      output.push(chalk.white('─'.repeat(opts.title.length)));
      output.push('');
    }

    // Find min and max values for color scaling
    const allValues = data.flat();
    const minValue = Math.min(...allValues);
    const maxValue = Math.max(...allValues);
    const range = maxValue - minValue;

    // Render heatmap
    data.forEach((row, rowIndex) => {
      let line = '';
      
      if (labels?.y && labels.y[rowIndex]) {
        line += `${labels.y[rowIndex].padEnd(8)} `;
      }
      
      row.forEach(value => {
        const intensity = range > 0 ? (value - minValue) / range : 0;
        const colorIntensity = Math.floor(intensity * 4);
        
        let color: (text: string) => string;
        switch (colorIntensity) {
          case 0: color = chalk.blue; break;
          case 1: color = chalk.cyan; break;
          case 2: color = chalk.yellow; break;
          case 3: color = chalk.red; break;
          default: color = chalk.red.bold; break;
        }
        
        line += color('██');
      });
      
      output.push(line);
    });

    // Add X-axis labels if provided
    if (labels?.x && labels.x.length > 0) {
      const labelOffset = labels?.y ? '         ' : '';
      let xLabels = labelOffset;
      
      labels.x.forEach(label => {
        xLabels += label.substring(0, 2).padEnd(2);
      });
      
      output.push('');
      output.push(chalk.gray(xLabels));
    }

    return output.join('\n') + '\n';
  }
}