import Application from '../src/index';

describe('Application', () => {
  let app: Application;

  beforeEach(() => {
    app = new Application();
  });

  test('should create application instance', () => {
    expect(app).toBeInstanceOf(Application);
  });

  test('should have default configuration', () => {
    const config = app.getConfig();
    expect(config.appName).toBe('Multi-Agent System');
    expect(config.environment).toBe('development');
    expect(config.port).toBe(3000);
    expect(config.enableStreaming).toBe(true);
    expect(config.enableMockData).toBe(true);
  });

  test('should accept custom configuration', () => {
    const customApp = new Application({
      appName: 'Test App',
      environment: 'test',
      port: 4000,
    });

    const config = customApp.getConfig();
    expect(config.appName).toBe('Test App');
    expect(config.environment).toBe('test');
    expect(config.port).toBe(4000);
  });
});