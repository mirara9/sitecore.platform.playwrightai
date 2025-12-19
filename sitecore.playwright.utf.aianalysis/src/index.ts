/**
 * Sitecore.Playwright.UTF.AiAnalysis
 * AI-powered Playwright test failure analyzer using Claude
 *
 * @packageDocumentation
 */

// Main reporter export
export { default as AIAnalyzerReporter } from './reporters/ai-analyzer.reporter';
export { default } from './reporters/ai-analyzer.reporter';

// Type exports
export * from './reporters/types/ai-analyzer.types';

// Configuration exports
export { getAIAnalyzerConfig, type AIAnalyzerConfig } from './config/ai-analyzer.config';

// Service exports (for advanced usage)
export { claudeService } from './services/ai/claude.service';
export { promptBuilderService } from './services/ai/prompt-builder.service';
export { analysisFormatterService } from './services/failure-analysis/analysis-formatter.service';
export { analysisStorageService } from './services/storage/analysis-storage.service';

// Utility exports
export { costTracker } from './utils/cost-tracker';
export { logger } from './utils/logger';
