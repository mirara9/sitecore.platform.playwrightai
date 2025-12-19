import { getAIAnalyzerConfig } from '../config/ai-analyzer.config';
import { logger } from './logger';

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface CostBreakdown {
  inputCost: number;
  outputCost: number;
  totalCost: number;
}

export interface CostSummary extends CostBreakdown {
  totalInputTokens: number;
  totalOutputTokens: number;
  apiCallCount: number;
  model: string;
}

class CostTracker {
  private static instance: CostTracker;
  private totalInputTokens: number = 0;
  private totalOutputTokens: number = 0;
  private apiCallCount: number = 0;
  private model: string;

  private constructor() {
    const config = getAIAnalyzerConfig();
    this.model = config.anthropic.model;
  }

  public static getInstance(): CostTracker {
    if (!CostTracker.instance) {
      CostTracker.instance = new CostTracker();
    }
    return CostTracker.instance;
  }

  public trackUsage(usage: TokenUsage): CostBreakdown {
    this.totalInputTokens += usage.inputTokens;
    this.totalOutputTokens += usage.outputTokens;
    this.apiCallCount++;

    const cost = this.calculateCost(usage);

    logger.debug('API call tracked', {
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      cost: cost.totalCost,
      apiCallNumber: this.apiCallCount,
    });

    return cost;
  }

  private calculateCost(usage: TokenUsage): CostBreakdown {
    const config = getAIAnalyzerConfig();
    const modelPricing = config.costs.models[this.model];

    if (!modelPricing) {
      logger.warn(`No pricing information found for model: ${this.model}. Using default pricing.`);
      return {
        inputCost: 0,
        outputCost: 0,
        totalCost: 0,
      };
    }

    // Costs are per 1M tokens, so divide by 1,000,000
    const inputCost = (usage.inputTokens / 1_000_000) * modelPricing.inputTokens;
    const outputCost = (usage.outputTokens / 1_000_000) * modelPricing.outputTokens;

    return {
      inputCost,
      outputCost,
      totalCost: inputCost + outputCost,
    };
  }

  public getSummary(): CostSummary {
    const totalCost = this.calculateCost({
      inputTokens: this.totalInputTokens,
      outputTokens: this.totalOutputTokens,
    });

    return {
      ...totalCost,
      totalInputTokens: this.totalInputTokens,
      totalOutputTokens: this.totalOutputTokens,
      apiCallCount: this.apiCallCount,
      model: this.model,
    };
  }

  public reset(): void {
    this.totalInputTokens = 0;
    this.totalOutputTokens = 0;
    this.apiCallCount = 0;
    logger.info('Cost tracker reset');
  }

  public logSummary(): void {
    const summary = this.getSummary();

    logger.info('Cost Summary', {
      model: summary.model,
      apiCalls: summary.apiCallCount,
      inputTokens: summary.totalInputTokens.toLocaleString(),
      outputTokens: summary.totalOutputTokens.toLocaleString(),
      inputCost: `$${summary.inputCost.toFixed(4)}`,
      outputCost: `$${summary.outputCost.toFixed(4)}`,
      totalCost: `$${summary.totalCost.toFixed(4)}`,
    });
  }
}

export const costTracker = CostTracker.getInstance();
