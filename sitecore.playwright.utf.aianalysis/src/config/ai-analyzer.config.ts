import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

export interface AIAnalyzerConfig {
  enabled: boolean;
  anthropic: {
    apiKey: string;
    model: string;
    maxTokens: number;
    temperature: number;
  };
  analysis: {
    maxScreenshotsPerFailure: number;
    screenshotCompressionQuality: number;
    maxImageSizeBytes: number;
  };
  storage: {
    outputDir: string;
    saveIndividualAnalyses: boolean;
    saveSummary: boolean;
  };
  budget: {
    maxCostPerRun: number;
  };
  features: {
    analyzeScreenshots: boolean;
  };
  logging: {
    level: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';
  };
  costs: {
    models: {
      [key: string]: {
        inputTokens: number;  // Cost per 1M input tokens
        outputTokens: number; // Cost per 1M output tokens
      };
    };
  };
}

class AIAnalyzerConfigManager {
  private static instance: AIAnalyzerConfigManager;
  private config: AIAnalyzerConfig;

  private constructor() {
    this.config = {
      enabled: process.env.AI_ANALYZER_ENABLED !== 'false',
      anthropic: {
        apiKey: process.env.ANTHROPIC_API_KEY || '',
        model: process.env.AI_MODEL || 'claude-3-5-sonnet-20241022',
        maxTokens: parseInt(process.env.MAX_TOKENS || '4096', 10),
        temperature: parseFloat(process.env.TEMPERATURE || '0.7'),
      },
      analysis: {
        maxScreenshotsPerFailure: parseInt(process.env.MAX_SCREENSHOTS_PER_FAILURE || '3', 10),
        screenshotCompressionQuality: parseInt(process.env.SCREENSHOT_COMPRESSION_QUALITY || '80', 10),
        maxImageSizeBytes: parseInt(process.env.MAX_IMAGE_SIZE_BYTES || '5242880', 10), // 5MB default
      },
      storage: {
        outputDir: process.env.OUTPUT_DIR || path.join(process.cwd(), 'ai-analysis-results'),
        saveIndividualAnalyses: process.env.SAVE_INDIVIDUAL_ANALYSES !== 'false',
        saveSummary: process.env.SAVE_SUMMARY !== 'false',
      },
      budget: {
        maxCostPerRun: parseFloat(process.env.AI_MAX_COST_PER_RUN || '0.50'),
      },
      features: {
        analyzeScreenshots: process.env.AI_ANALYZE_SCREENSHOTS !== 'false',
      },
      logging: {
        level: (process.env.LOG_LEVEL as 'DEBUG' | 'INFO' | 'WARN' | 'ERROR') || 'INFO',
      },
      costs: {
        models: {
          // Claude 4 models (2025)
          'claude-sonnet-4-20250514': {
            inputTokens: 3.00,   // $3 per 1M input tokens
            outputTokens: 15.00, // $15 per 1M output tokens
          },
          'claude-haiku-4-5-20251022': {
            inputTokens: 1.00,   // $1 per 1M input tokens
            outputTokens: 5.00,  // $5 per 1M output tokens
          },
          'claude-opus-4-5-20251101': {
            inputTokens: 15.00,  // $15 per 1M input tokens
            outputTokens: 75.00, // $75 per 1M output tokens
          },
          // Legacy Claude 3 models (deprecated)
          'claude-3-5-sonnet-20241022': {
            inputTokens: 3.00,   // $3 per 1M input tokens
            outputTokens: 15.00, // $15 per 1M output tokens
          },
          'claude-3-5-haiku-20241022': {
            inputTokens: 1.00,   // $1 per 1M input tokens
            outputTokens: 5.00,  // $5 per 1M output tokens
          },
          'claude-3-opus-20240229': {
            inputTokens: 15.00,  // $15 per 1M input tokens
            outputTokens: 75.00, // $75 per 1M output tokens
          },
        },
      },
    };

    this.validateConfig();
  }

  public static getInstance(): AIAnalyzerConfigManager {
    if (!AIAnalyzerConfigManager.instance) {
      AIAnalyzerConfigManager.instance = new AIAnalyzerConfigManager();
    }
    return AIAnalyzerConfigManager.instance;
  }

  public getConfig(): AIAnalyzerConfig {
    return this.config;
  }

  private validateConfig(): void {
    if (!this.config.anthropic.apiKey) {
      throw new Error(
        'ANTHROPIC_API_KEY is not set. Please set it in your .env file or environment variables.'
      );
    }

    if (this.config.anthropic.maxTokens < 1 || this.config.anthropic.maxTokens > 8192) {
      throw new Error('MAX_TOKENS must be between 1 and 8192');
    }

    if (this.config.anthropic.temperature < 0 || this.config.anthropic.temperature > 1) {
      throw new Error('TEMPERATURE must be between 0 and 1');
    }
  }
}

export const getAIAnalyzerConfig = (): AIAnalyzerConfig => {
  return AIAnalyzerConfigManager.getInstance().getConfig();
};
