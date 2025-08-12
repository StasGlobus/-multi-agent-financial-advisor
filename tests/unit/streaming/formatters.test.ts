import { describe, test, expect, beforeEach } from '@jest/globals';
import { 
  EventFormatter, 
  JsonFormatter, 
  CompactFormatter,
  DEFAULT_FORMATTER_OPTIONS,
  FormatterOptions 
} from '../../../src/streaming/formatters.js';
import { StreamingEventType } from '../../../src/streaming/eventTypes.js';
import { AgentEventType } from '../../../src/agents/base/AgentTypes.js';

describe('Event Formatters', () => {
  let testStreamingEvent: any;
  let testAgentEvent: any;

  beforeEach(() => {
    testAgentEvent = {
      type: AgentEventType.PROGRESS,
      agent: 'research-agent',
      timestamp: new Date('2024-01-15T10:30:00Z'),
      data: {
        percentage: 0.75,
        message: 'Analyzing market trends',
        details: { symbolsProcessed: 150, totalSymbols: 200 }
      },
      metadata: { requestId: 'req-123', userId: 'user-456' }
    };

    testStreamingEvent = {
      type: StreamingEventType.WORKFLOW_PROGRESS,
      requestId: 'req-123',
      userId: 'user-456',
      sessionId: 'session-789',
      timestamp: new Date('2024-01-15T10:30:00Z'),
      data: { originalEvent: testAgentEvent }
    };
  });

  describe('EventFormatter (Base)', () => {
    let formatter: EventFormatter;

    beforeEach(() => {
      formatter = new EventFormatter();
    });

    describe('Initialization', () => {
      test('should initialize with default options', () => {
        expect(formatter['options']).toEqual(DEFAULT_FORMATTER_OPTIONS);
      });

      test('should initialize with custom options', () => {
        const customOptions: Partial<FormatterOptions> = {
          colors: false,
          compact: true,
          showTimestamp: false,
          maxWidth: 80
        };

        const customFormatter = new EventFormatter(customOptions);
        const options = customFormatter['options'];
        
        expect(options.colors).toBe(false);
        expect(options.compact).toBe(true);
        expect(options.showTimestamp).toBe(false);
        expect(options.maxWidth).toBe(80);
        
        // Should merge with defaults for unspecified options
        expect(options.showAgentName).toBe(DEFAULT_FORMATTER_OPTIONS.showAgentName);
      });
    });

    describe('Event Type Detection', () => {
      test('should detect agent events', () => {
        expect(formatter['isAgentEvent'](testAgentEvent)).toBe(true);
        expect(formatter['isAgentEvent'](testStreamingEvent)).toBe(false);
      });

      test('should detect streaming events', () => {
        expect(formatter['isStreamingEvent'](testStreamingEvent)).toBe(true);
        expect(formatter['isStreamingEvent'](testAgentEvent)).toBe(false);
      });
    });

    describe('Basic Formatting', () => {
      test('should format agent event', () => {
        const formatted = formatter.format(testAgentEvent);
        
        expect(formatted).toContain('research-agent');
        expect(formatted).toContain('Analyzing market trends');
        expect(formatted).toContain('75%');
      });

      test('should format streaming event', () => {
        const formatted = formatter.format(testStreamingEvent);
        
        expect(formatted).toContain('workflow.progress');
        expect(formatted).toContain('research-agent');
        expect(formatted).toContain('Analyzing market trends');
      });

      test('should handle malformed events gracefully', () => {
        const malformedEvent = { type: 'unknown', data: null };
        
        expect(() => formatter.format(malformedEvent)).not.toThrow();
        
        const formatted = formatter.format(malformedEvent);
        expect(formatted).toContain('unknown');
      });
    });

    describe('Formatting Options', () => {
      test('should respect color settings', () => {
        const colorFormatter = new EventFormatter({ colors: true });
        const noColorFormatter = new EventFormatter({ colors: false });
        
        const colorOutput = colorFormatter.format(testAgentEvent);
        const noColorOutput = noColorFormatter.format(testAgentEvent);
        
        // Color output should contain ANSI codes
        expect(colorOutput).toMatch(/\u001b\[\d+m/);
        // No color output should not contain ANSI codes
        expect(noColorOutput).not.toMatch(/\u001b\[\d+m/);
      });

      test('should respect timestamp settings', () => {
        const withTimestamp = new EventFormatter({ showTimestamp: true });
        const withoutTimestamp = new EventFormatter({ showTimestamp: false });
        
        const timestampOutput = withTimestamp.format(testAgentEvent);
        const noTimestampOutput = withoutTimestamp.format(testAgentEvent);
        
        expect(timestampOutput).toContain('10:30:00');
        expect(noTimestampOutput).not.toContain('10:30:00');
      });

      test('should respect agent name settings', () => {
        const withAgent = new EventFormatter({ showAgentName: true });
        const withoutAgent = new EventFormatter({ showAgentName: false });
        
        const agentOutput = withAgent.format(testAgentEvent);
        const noAgentOutput = withoutAgent.format(testAgentEvent);
        
        expect(agentOutput).toContain('research-agent');
        expect(noAgentOutput).not.toContain('research-agent');
      });

      test('should respect metadata settings', () => {
        const withMetadata = new EventFormatter({ showMetadata: true });
        const withoutMetadata = new EventFormatter({ showMetadata: false });
        
        const metadataOutput = withMetadata.format(testAgentEvent);
        const noMetadataOutput = withoutMetadata.format(testAgentEvent);
        
        expect(metadataOutput).toContain('req-123');
        expect(noMetadataOutput).not.toContain('req-123');
      });
    });

    describe('Line Length Handling', () => {
      test('should respect maximum width', () => {
        const narrowFormatter = new EventFormatter({ maxWidth: 50, colors: false });
        const formatted = narrowFormatter.format(testAgentEvent);
        
        const lines = formatted.split('\n');
        lines.forEach(line => {
          // Remove any leading whitespace for width check
          const trimmedLine = line.replace(/^\s+/, '');
          expect(trimmedLine.length).toBeLessThanOrEqual(50);
        });
      });

      test('should handle very short width gracefully', () => {
        const tinyFormatter = new EventFormatter({ maxWidth: 10, colors: false });
        
        expect(() => tinyFormatter.format(testAgentEvent)).not.toThrow();
        const formatted = tinyFormatter.format(testAgentEvent);
        expect(formatted).toBeDefined();
        expect(formatted.length).toBeGreaterThan(0);
      });
    });
  });

  describe('JsonFormatter', () => {
    let jsonFormatter: JsonFormatter;

    beforeEach(() => {
      jsonFormatter = new JsonFormatter();
    });

    test('should format as valid JSON', () => {
      const formatted = jsonFormatter.format(testAgentEvent);
      
      expect(() => JSON.parse(formatted)).not.toThrow();
      
      const parsed = JSON.parse(formatted);
      expect(parsed.type).toBe(testAgentEvent.type);
      expect(parsed.agent).toBe(testAgentEvent.agent);
      expect(parsed.data).toEqual(testAgentEvent.data);
    });

    test('should format with pretty printing by default', () => {
      const formatted = jsonFormatter.format(testAgentEvent);
      
      // Pretty printed JSON should have newlines and indentation
      expect(formatted).toContain('\n');
      expect(formatted).toContain('  '); // 2-space indentation
    });

    test('should format compact JSON when requested', () => {
      const compactJsonFormatter = new JsonFormatter({ compact: true });
      const formatted = compactJsonFormatter.format(testAgentEvent);
      
      // Compact JSON should not have extra whitespace
      expect(formatted).not.toContain('\n');
      expect(formatted.split(' ').length).toBe(1); // No spaces except in values
    });

    test('should handle complex nested objects', () => {
      const complexEvent = {
        ...testAgentEvent,
        data: {
          ...testAgentEvent.data,
          nested: {
            deep: {
              object: {
                array: [1, 2, 3, { key: 'value' }],
                nullValue: null,
                boolValue: true
              }
            }
          }
        }
      };

      const formatted = jsonFormatter.format(complexEvent);
      const parsed = JSON.parse(formatted);
      
      expect(parsed.data.nested.deep.object.array).toEqual([1, 2, 3, { key: 'value' }]);
      expect(parsed.data.nested.deep.object.nullValue).toBeNull();
      expect(parsed.data.nested.deep.object.boolValue).toBe(true);
    });

    test('should handle circular references gracefully', () => {
      const circularEvent: any = { ...testAgentEvent };
      circularEvent.data.circular = circularEvent; // Create circular reference
      
      expect(() => jsonFormatter.format(circularEvent)).not.toThrow();
      
      const formatted = jsonFormatter.format(circularEvent);
      expect(formatted).toContain('[Circular]');
    });
  });

  describe('CompactFormatter', () => {
    let compactFormatter: CompactFormatter;

    beforeEach(() => {
      compactFormatter = new CompactFormatter();
    });

    test('should format as single line', () => {
      const formatted = compactFormatter.format(testAgentEvent);
      
      // Should not contain newlines
      expect(formatted).not.toContain('\n');
    });

    test('should include essential information', () => {
      const formatted = compactFormatter.format(testAgentEvent);
      
      expect(formatted).toContain('research-agent');
      expect(formatted).toContain('progress');
      expect(formatted).toContain('75%');
      expect(formatted).toContain('Analyzing market trends');
    });

    test('should be shorter than regular format', () => {
      const regularFormatter = new EventFormatter();
      const regularFormatted = regularFormatter.format(testAgentEvent);
      const compactFormatted = compactFormatter.format(testAgentEvent);
      
      expect(compactFormatted.length).toBeLessThan(regularFormatted.length);
    });

    test('should handle events without progress data', () => {
      const simpleEvent = {
        type: AgentEventType.STARTED,
        agent: 'test-agent',
        timestamp: new Date(),
        data: { message: 'Starting process' }
      };

      const formatted = compactFormatter.format(simpleEvent);
      
      expect(formatted).toContain('test-agent');
      expect(formatted).toContain('started');
      expect(formatted).toContain('Starting process');
    });

    test('should respect color settings', () => {
      const colorCompactFormatter = new CompactFormatter({ colors: true });
      const noColorCompactFormatter = new CompactFormatter({ colors: false });
      
      const colorOutput = colorCompactFormatter.format(testAgentEvent);
      const noColorOutput = noColorCompactFormatter.format(testAgentEvent);
      
      expect(colorOutput).toMatch(/\u001b\[\d+m/);
      expect(noColorOutput).not.toMatch(/\u001b\[\d+m/);
    });

    test('should truncate long messages', () => {
      const longMessageEvent = {
        ...testAgentEvent,
        data: {
          ...testAgentEvent.data,
          message: 'This is a very long message that should be truncated in compact format to keep the output manageable and readable'
        }
      };

      const formatted = compactFormatter.format(longMessageEvent);
      
      // Should be truncated with ellipsis
      expect(formatted).toContain('...');
      expect(formatted.length).toBeLessThan(200); // Reasonable compact length
    });
  });

  describe('Formatter Factory/Selection', () => {
    test('should create appropriate formatter based on options', () => {
      // This tests that the right formatter class is selected based on options
      // Implementation would depend on a factory method or similar
      const jsonOptions: Partial<FormatterOptions> = { 
        compact: false,
        // other options that would select JsonFormatter
      };
      
      const compactOptions: Partial<FormatterOptions> = { 
        compact: true 
      };

      // These would use a factory method to create appropriate formatter
      const jsonFormatter = new JsonFormatter(jsonOptions);
      const compactFormatter = new CompactFormatter(compactOptions);

      const jsonOutput = jsonFormatter.format(testAgentEvent);
      const compactOutput = compactFormatter.format(testAgentEvent);

      // JSON output should be parseable
      expect(() => JSON.parse(jsonOutput)).not.toThrow();
      
      // Compact output should be single line
      expect(compactOutput.split('\n')).toHaveLength(1);
    });
  });

  describe('Edge Cases and Error Handling', () => {
    test('should handle events with missing properties', () => {
      const incompleteEvent = {
        type: AgentEventType.PROGRESS,
        // missing agent, timestamp, data
      };

      const formatter = new EventFormatter();
      
      expect(() => formatter.format(incompleteEvent)).not.toThrow();
      
      const formatted = formatter.format(incompleteEvent);
      expect(formatted).toBeDefined();
      expect(formatted.length).toBeGreaterThan(0);
    });

    test('should handle events with null/undefined values', () => {
      const nullEvent = {
        type: AgentEventType.PROGRESS,
        agent: null,
        timestamp: undefined,
        data: null,
        metadata: undefined
      };

      const formatter = new EventFormatter();
      
      expect(() => formatter.format(nullEvent)).not.toThrow();
      
      const formatted = formatter.format(nullEvent);
      expect(formatted).toBeDefined();
    });

    test('should handle extremely large data objects', () => {
      const largeData = {
        array: new Array(1000).fill(0).map((_, i) => ({
          index: i,
          value: `value-${i}`,
          nested: { deep: { data: Math.random() } }
        }))
      };

      const largeEvent = {
        ...testAgentEvent,
        data: largeData
      };

      const formatter = new EventFormatter({ maxWidth: 100 });
      
      expect(() => formatter.format(largeEvent)).not.toThrow();
      
      const formatted = formatter.format(largeEvent);
      expect(formatted).toBeDefined();
    });

    test('should handle special characters and unicode', () => {
      const unicodeEvent = {
        type: AgentEventType.PROGRESS,
        agent: 'unicode-agent-🤖',
        timestamp: new Date(),
        data: {
          message: '分析中... Analysé en cours... تحليل... Анализ... 🚀📊💹',
          symbols: ['AAPL', 'GOOGL', '특수문자', 'символы']
        }
      };

      const formatter = new EventFormatter();
      
      expect(() => formatter.format(unicodeEvent)).not.toThrow();
      
      const formatted = formatter.format(unicodeEvent);
      expect(formatted).toContain('unicode-agent-🤖');
      expect(formatted).toContain('분석중');
      expect(formatted).toContain('🚀📊💹');
    });
  });
});