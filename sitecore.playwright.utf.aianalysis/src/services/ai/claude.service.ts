import Anthropic from '@anthropic-ai/sdk';
import { getAIAnalyzerConfig } from '../../config/ai-analyzer.config';
import { logger } from '../../utils/logger';
import { costTracker } from '../../utils/cost-tracker';
import { ProcessedImage } from '../../utils/image-utils';

export interface ClaudeAnalysisResult {
  analysis: any;
  usage: {
    inputTokens: number;
    outputTokens: number;
  };
  cost: {
    inputCost: number;
    outputCost: number;
    totalCost: number;
  };
}

export class ClaudeService {
  private static instance: ClaudeService;
  private client: Anthropic;
  private config = getAIAnalyzerConfig();

  private constructor() {
    this.client = new Anthropic({
      apiKey: this.config.anthropic.apiKey,
    });
  }

  public static getInstance(): ClaudeService {
    if (!ClaudeService.instance) {
      ClaudeService.instance = new ClaudeService();
    }
    return ClaudeService.instance;
  }

  public async analyzeWithRetry(
    prompt: string,
    images?: ProcessedImage[],
    maxRetries: number = 3
  ): Promise<ClaudeAnalysisResult> {
    let lastError: Error | undefined;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        logger.info(`Attempting Claude API call (attempt ${attempt}/${maxRetries})`);
        return await this.analyze(prompt, images);
      } catch (error) {
        lastError = error as Error;
        logger.warn(`Claude API call failed (attempt ${attempt}/${maxRetries})`, error);

        if (attempt < maxRetries) {
          const delay = Math.min(1000 * Math.pow(2, attempt - 1), 10000);
          logger.info(`Retrying in ${delay}ms...`);
          await this.sleep(delay);
        }
      }
    }

    throw new Error(
      `Failed to analyze with Claude after ${maxRetries} attempts: ${lastError?.message}`
    );
  }

  private async analyze(
    prompt: string,
    images?: ProcessedImage[]
  ): Promise<ClaudeAnalysisResult> {
    const content: Anthropic.MessageParam['content'] = [];

    // Add text prompt
    content.push({
      type: 'text',
      text: prompt,
    });

    // Add images if provided
    if (images && images.length > 0) {
      logger.info(`Including ${images.length} image(s) in analysis`);
      images.forEach((image, index) => {
        content.push({
          type: 'image',
          source: {
            type: 'base64',
            media_type: image.mediaType as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp',
            data: image.base64,
          },
        });
        logger.debug(`Added image ${index + 1}`, {
          size: `${(image.processedSize / 1024).toFixed(2)} KB`,
          mediaType: image.mediaType,
        });
      });
    }

    const startTime = Date.now();

    try {
      const response = await this.client.messages.create({
        model: this.config.anthropic.model,
        max_tokens: this.config.anthropic.maxTokens,
        temperature: this.config.anthropic.temperature,
        messages: [
          {
            role: 'user',
            content: content,
          },
        ],
      });

      const duration = Date.now() - startTime;

      logger.info('Claude API call successful', {
        duration: `${duration}ms`,
        model: this.config.anthropic.model,
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
      });

      // Extract text content from response
      const textContent = response.content
        .filter((block): block is Anthropic.TextBlock => block.type === 'text')
        .map(block => block.text)
        .join('\n');

      // Parse JSON response
      let analysis: any;
      try {
        // Try to find JSON in the response
        const jsonMatch = textContent.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          analysis = JSON.parse(jsonMatch[0]);
        } else {
          // If no JSON found, wrap the text response
          analysis = {
            rawResponse: textContent,
            parsed: false,
          };
          logger.warn('Response did not contain valid JSON, storing raw response');
        }
      } catch (parseError) {
        logger.warn('Failed to parse JSON response', parseError);
        analysis = {
          rawResponse: textContent,
          parsed: false,
          parseError: (parseError as Error).message,
        };
      }

      // Track usage and costs
      const usage = {
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
      };

      const cost = costTracker.trackUsage(usage);

      return {
        analysis,
        usage,
        cost,
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error(`Claude API call failed after ${duration}ms`, error);
      throw error;
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  public async healthCheck(): Promise<boolean> {
    try {
      logger.info('Performing Claude API health check');
      const response = await this.client.messages.create({
        model: this.config.anthropic.model,
        max_tokens: 50,
        messages: [
          {
            role: 'user',
            content: 'Respond with "OK" if you can process this message.',
          },
        ],
      });

      const isHealthy = response.content.length > 0;
      logger.info(`Health check ${isHealthy ? 'passed' : 'failed'}`);
      return isHealthy;
    } catch (error) {
      logger.error('Health check failed', error);
      return false;
    }
  }
}

export const claudeService = ClaudeService.getInstance();
