export class ValidationUtils {
  /**
   * Validate stock symbol format
   */
  static validateSymbol(symbol: string): { isValid: boolean; error?: string } {
    if (!symbol || typeof symbol !== 'string') {
      return { isValid: false, error: 'Symbol is required' };
    }

    const trimmed = symbol.trim().toUpperCase();
    
    if (trimmed.length === 0) {
      return { isValid: false, error: 'Symbol cannot be empty' };
    }
    
    if (trimmed.length > 5) {
      return { isValid: false, error: 'Symbol must be 5 characters or less' };
    }
    
    if (!/^[A-Z]+$/.test(trimmed)) {
      return { isValid: false, error: 'Symbol must contain only letters' };
    }
    
    return { isValid: true };
  }

  /**
   * Validate quantity for trading
   */
  static validateQuantity(quantity: any): { isValid: boolean; error?: string; value?: number } {
    if (quantity === null || quantity === undefined) {
      return { isValid: false, error: 'Quantity is required' };
    }

    const num = typeof quantity === 'string' ? parseFloat(quantity) : Number(quantity);
    
    if (isNaN(num)) {
      return { isValid: false, error: 'Quantity must be a valid number' };
    }
    
    if (num <= 0) {
      return { isValid: false, error: 'Quantity must be greater than 0' };
    }
    
    if (!Number.isInteger(num)) {
      return { isValid: false, error: 'Quantity must be a whole number' };
    }
    
    if (num > 1000000) {
      return { isValid: false, error: 'Quantity too large (max 1,000,000)' };
    }
    
    return { isValid: true, value: num };
  }

  /**
   * Validate price for limit orders
   */
  static validatePrice(price: any): { isValid: boolean; error?: string; value?: number } {
    if (price === null || price === undefined) {
      return { isValid: false, error: 'Price is required' };
    }

    const num = typeof price === 'string' ? parseFloat(price) : Number(price);
    
    if (isNaN(num)) {
      return { isValid: false, error: 'Price must be a valid number' };
    }
    
    if (num <= 0) {
      return { isValid: false, error: 'Price must be greater than 0' };
    }
    
    if (num > 1000000) {
      return { isValid: false, error: 'Price too high (max $1,000,000)' };
    }
    
    // Check for reasonable decimal places (cents)
    const decimalPlaces = (num.toString().split('.')[1] || '').length;
    if (decimalPlaces > 2) {
      return { isValid: false, error: 'Price cannot have more than 2 decimal places' };
    }
    
    return { isValid: true, value: num };
  }

  /**
   * Validate timeframe for analysis
   */
  static validateTimeframe(timeframe: string): { isValid: boolean; error?: string } {
    const validTimeframes = ['1d', '1w', '1m', '3m', '6m', '1y', '2y', '5y', '10y'];
    
    if (!timeframe || typeof timeframe !== 'string') {
      return { isValid: false, error: 'Timeframe is required' };
    }
    
    if (!validTimeframes.includes(timeframe.toLowerCase())) {
      return { 
        isValid: false, 
        error: `Invalid timeframe. Valid options: ${validTimeframes.join(', ')}` 
      };
    }
    
    return { isValid: true };
  }

  /**
   * Validate order type
   */
  static validateOrderType(orderType: string): { isValid: boolean; error?: string } {
    const validTypes = ['market', 'limit', 'stop', 'stop-limit'];
    
    if (!orderType || typeof orderType !== 'string') {
      return { isValid: false, error: 'Order type is required' };
    }
    
    if (!validTypes.includes(orderType.toLowerCase())) {
      return { 
        isValid: false, 
        error: `Invalid order type. Valid options: ${validTypes.join(', ')}` 
      };
    }
    
    return { isValid: true };
  }

  /**
   * Validate email format
   */
  static validateEmail(email: string): { isValid: boolean; error?: string } {
    if (!email || typeof email !== 'string') {
      return { isValid: false, error: 'Email is required' };
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    if (!emailRegex.test(email)) {
      return { isValid: false, error: 'Invalid email format' };
    }
    
    return { isValid: true };
  }

  /**
   * Validate portfolio allocation percentages
   */
  static validateAllocation(allocations: Record<string, number>): { isValid: boolean; error?: string } {
    const values = Object.values(allocations);
    
    if (values.length === 0) {
      return { isValid: false, error: 'At least one allocation is required' };
    }
    
    // Check each value is a valid percentage
    for (const value of values) {
      if (typeof value !== 'number' || isNaN(value)) {
        return { isValid: false, error: 'All allocation values must be numbers' };
      }
      
      if (value < 0 || value > 100) {
        return { isValid: false, error: 'Allocation percentages must be between 0 and 100' };
      }
    }
    
    // Check total doesn't exceed 100%
    const total = values.reduce((sum, value) => sum + value, 0);
    if (total > 100.1) { // Allow small floating point errors
      return { isValid: false, error: 'Total allocation cannot exceed 100%' };
    }
    
    return { isValid: true };
  }

  /**
   * Validate date range for historical data
   */
  static validateDateRange(startDate: string, endDate: string): { isValid: boolean; error?: string } {
    if (!startDate || !endDate) {
      return { isValid: false, error: 'Both start and end dates are required' };
    }
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return { isValid: false, error: 'Invalid date format' };
    }
    
    if (start >= end) {
      return { isValid: false, error: 'Start date must be before end date' };
    }
    
    const now = new Date();
    if (start > now || end > now) {
      return { isValid: false, error: 'Dates cannot be in the future' };
    }
    
    // Check reasonable range (not more than 10 years)
    const maxRange = 10 * 365 * 24 * 60 * 60 * 1000; // 10 years in milliseconds
    if (end.getTime() - start.getTime() > maxRange) {
      return { isValid: false, error: 'Date range cannot exceed 10 years' };
    }
    
    return { isValid: true };
  }

  /**
   * Validate multiple stock symbols
   */
  static validateSymbols(symbols: string[]): { isValid: boolean; error?: string; validSymbols?: string[] } {
    if (!Array.isArray(symbols) || symbols.length === 0) {
      return { isValid: false, error: 'At least one symbol is required' };
    }
    
    const validSymbols: string[] = [];
    const errors: string[] = [];
    
    for (const symbol of symbols) {
      const validation = this.validateSymbol(symbol);
      if (validation.isValid) {
        validSymbols.push(symbol.trim().toUpperCase());
      } else {
        errors.push(`${symbol}: ${validation.error}`);
      }
    }
    
    if (errors.length > 0) {
      return { isValid: false, error: `Invalid symbols: ${errors.join(', ')}` };
    }
    
    // Check for duplicates
    const uniqueSymbols = [...new Set(validSymbols)];
    if (uniqueSymbols.length !== validSymbols.length) {
      return { isValid: false, error: 'Duplicate symbols are not allowed' };
    }
    
    return { isValid: true, validSymbols: uniqueSymbols };
  }

  /**
   * Validate risk tolerance level
   */
  static validateRiskTolerance(risk: string): { isValid: boolean; error?: string } {
    const validRiskLevels = ['conservative', 'moderate', 'aggressive', 'very_aggressive'];
    
    if (!risk || typeof risk !== 'string') {
      return { isValid: false, error: 'Risk tolerance is required' };
    }
    
    const normalizedRisk = risk.toLowerCase().replace(/\s+/g, '_');
    
    if (!validRiskLevels.includes(normalizedRisk)) {
      return { 
        isValid: false, 
        error: `Invalid risk level. Valid options: ${validRiskLevels.join(', ')}` 
      };
    }
    
    return { isValid: true };
  }

  /**
   * Generic validation helper
   */
  static validate<T>(value: T, validators: Array<(value: T) => { isValid: boolean; error?: string }>): { isValid: boolean; error?: string } {
    for (const validator of validators) {
      const result = validator(value);
      if (!result.isValid) {
        return result;
      }
    }
    return { isValid: true };
  }

  /**
   * Create a required field validator
   */
  static required<T>(fieldName: string) {
    return (value: T): { isValid: boolean; error?: string } => {
      if (value === null || value === undefined || value === '') {
        return { isValid: false, error: `${fieldName} is required` };
      }
      return { isValid: true };
    };
  }

  /**
   * Create a range validator for numbers
   */
  static range(min: number, max: number, fieldName: string = 'Value') {
    return (value: number): { isValid: boolean; error?: string } => {
      if (typeof value !== 'number' || isNaN(value)) {
        return { isValid: false, error: `${fieldName} must be a valid number` };
      }
      
      if (value < min || value > max) {
        return { isValid: false, error: `${fieldName} must be between ${min} and ${max}` };
      }
      
      return { isValid: true };
    };
  }
}