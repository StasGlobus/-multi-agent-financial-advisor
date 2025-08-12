import chalk from 'chalk';

interface TableColumn {
  header: string;
  key: string;
  width?: number;
  align?: 'left' | 'right' | 'center';
  formatter?: (value: any) => string;
}

interface TableOptions {
  title?: string;
  maxWidth?: number;
  showBorder?: boolean;
  alternateRows?: boolean;
  compact?: boolean;
}

export class TableFormatter {
  private columns: TableColumn[];
  private options: TableOptions;

  constructor(columns: TableColumn[], options: TableOptions = {}) {
    this.columns = columns;
    this.options = {
      maxWidth: 120,
      showBorder: true,
      alternateRows: false,
      compact: false,
      ...options
    };
  }

  public render(data: any[]): string {
    if (data.length === 0) {
      return chalk.gray('No data to display');
    }

    const output: string[] = [];

    // Title
    if (this.options.title) {
      output.push(chalk.blue.bold(this.options.title));
      output.push(chalk.white('─'.repeat(Math.min(this.options.title.length, this.options.maxWidth || 120))));
    }

    // Calculate column widths
    const colWidths = this.calculateColumnWidths(data);
    
    // Header
    const headerRow = this.renderHeaderRow(colWidths);
    output.push(headerRow);
    
    // Separator
    if (this.options.showBorder) {
      const separator = this.renderSeparator(colWidths);
      output.push(separator);
    }

    // Data rows
    data.forEach((row, index) => {
      const dataRow = this.renderDataRow(row, colWidths, index);
      output.push(dataRow);
    });

    return output.join('\n') + '\n';
  }

  public static quick(headers: string[], rows: string[][], title?: string): string {
    const columns: TableColumn[] = headers.map(header => ({
      header,
      key: header.toLowerCase().replace(/\s+/g, '_')
    }));

    const data = rows.map(row => {
      const obj: any = {};
      headers.forEach((header, index) => {
        const key = header.toLowerCase().replace(/\s+/g, '_');
        obj[key] = row[index] || '';
      });
      return obj;
    });

    const formatter = new TableFormatter(columns, { title });
    return formatter.render(data);
  }

  public static portfolio(holdings: any[]): string {
    const columns: TableColumn[] = [
      { 
        header: 'SYMBOL', 
        key: 'symbol', 
        width: 8, 
        formatter: (value: string) => chalk.cyan.bold(value) 
      },
      { 
        header: 'SHARES', 
        key: 'shares', 
        width: 10, 
        align: 'right',
        formatter: (value: number) => value.toLocaleString()
      },
      { 
        header: 'AVG COST', 
        key: 'avgCost', 
        width: 12, 
        align: 'right',
        formatter: (value: number) => `$${value.toFixed(2)}`
      },
      { 
        header: 'CURRENT', 
        key: 'currentPrice', 
        width: 12, 
        align: 'right',
        formatter: (value: number) => chalk.green(`$${value.toFixed(2)}`)
      },
      { 
        header: 'VALUE', 
        key: 'totalValue', 
        width: 15, 
        align: 'right',
        formatter: (value: number) => chalk.green.bold(`$${value.toLocaleString()}`)
      },
      { 
        header: 'CHANGE', 
        key: 'changePercent', 
        width: 10, 
        align: 'right',
        formatter: (value: number) => {
          const color = value >= 0 ? chalk.green : chalk.red;
          const sign = value >= 0 ? '+' : '';
          return color(`${sign}${value.toFixed(2)}%`);
        }
      },
    ];

    const formatter = new TableFormatter(columns, {
      title: '💼 Portfolio Holdings',
      showBorder: true,
      alternateRows: true
    });

    return formatter.render(holdings);
  }

  public static earnings(earnings: any[]): string {
    const columns: TableColumn[] = [
      { 
        header: 'DATE', 
        key: 'date', 
        width: 12,
        formatter: (value: string) => chalk.white(value)
      },
      { 
        header: 'SYMBOL', 
        key: 'symbol', 
        width: 8,
        formatter: (value: string) => chalk.cyan.bold(value)
      },
      { 
        header: 'TIME', 
        key: 'time', 
        width: 12,
        formatter: (value: string) => chalk.gray(value)
      },
      { 
        header: 'ESTIMATE', 
        key: 'estimate', 
        width: 10, 
        align: 'right',
        formatter: (value: string) => chalk.green(value)
      },
      { 
        header: 'ACTUAL', 
        key: 'actual', 
        width: 10, 
        align: 'right',
        formatter: (value: string) => value ? chalk.white(value) : chalk.gray('TBD')
      },
    ];

    const formatter = new TableFormatter(columns, {
      title: '📊 Earnings Calendar',
      showBorder: true
    });

    return formatter.render(earnings);
  }

  public static trades(trades: any[]): string {
    const columns: TableColumn[] = [
      { 
        header: 'DATE', 
        key: 'date', 
        width: 12,
        formatter: (value: string) => chalk.white(value)
      },
      { 
        header: 'SYMBOL', 
        key: 'symbol', 
        width: 8,
        formatter: (value: string) => chalk.cyan.bold(value)
      },
      { 
        header: 'TYPE', 
        key: 'type', 
        width: 6,
        formatter: (value: string) => {
          return value === 'BUY' ? chalk.green(value) : chalk.red(value);
        }
      },
      { 
        header: 'QTY', 
        key: 'quantity', 
        width: 8, 
        align: 'right',
        formatter: (value: number) => value.toLocaleString()
      },
      { 
        header: 'PRICE', 
        key: 'price', 
        width: 12, 
        align: 'right',
        formatter: (value: number) => `$${value.toFixed(2)}`
      },
      { 
        header: 'TOTAL', 
        key: 'total', 
        width: 15, 
        align: 'right',
        formatter: (value: number) => chalk.white.bold(`$${value.toLocaleString()}`)
      },
    ];

    const formatter = new TableFormatter(columns, {
      title: '📜 Trading History',
      showBorder: true,
      alternateRows: true
    });

    return formatter.render(trades);
  }

  private calculateColumnWidths(data: any[]): number[] {
    return this.columns.map((column, index) => {
      if (column.width) {
        return column.width;
      }

      const headerLength = column.header.length;
      const maxDataLength = Math.max(...data.map(row => {
        const value = row[column.key];
        const formatted = column.formatter ? column.formatter(value) : String(value || '');
        // Remove ANSI codes for length calculation
        return formatted.replace(/\u001b\[[0-9;]*m/g, '').length;
      }));

      return Math.max(headerLength, maxDataLength);
    });
  }

  private renderHeaderRow(colWidths: number[]): string {
    const cells = this.columns.map((column, index) => {
      const width = colWidths[index];
      const aligned = this.alignText(column.header, width, 'center');
      return chalk.cyan.bold(aligned);
    });

    return cells.join('  ');
  }

  private renderSeparator(colWidths: number[]): string {
    const separators = colWidths.map(width => '─'.repeat(width));
    return chalk.gray(separators.join('──'));
  }

  private renderDataRow(row: any, colWidths: number[], rowIndex: number): string {
    const cells = this.columns.map((column, index) => {
      const value = row[column.key];
      const width = colWidths[index];
      
      let formatted = column.formatter ? column.formatter(value) : String(value || '');
      
      // Apply alternating row colors if enabled
      if (this.options.alternateRows && rowIndex % 2 === 1 && !column.formatter) {
        formatted = chalk.gray(formatted);
      }
      
      return this.alignText(formatted, width, column.align || 'left');
    });

    return cells.join('  ');
  }

  private alignText(text: string, width: number, align: 'left' | 'right' | 'center' = 'left'): string {
    // Calculate actual text length without ANSI codes
    const cleanText = text.replace(/\u001b\[[0-9;]*m/g, '');
    const actualLength = cleanText.length;
    
    if (actualLength >= width) {
      return text;
    }
    
    const padding = width - actualLength;
    
    switch (align) {
      case 'right':
        return ' '.repeat(padding) + text;
      case 'center':
        const leftPad = Math.floor(padding / 2);
        const rightPad = padding - leftPad;
        return ' '.repeat(leftPad) + text + ' '.repeat(rightPad);
      default: // left
        return text + ' '.repeat(padding);
    }
  }
}