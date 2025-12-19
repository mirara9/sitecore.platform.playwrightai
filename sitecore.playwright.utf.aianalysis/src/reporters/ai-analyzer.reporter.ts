import {
  Reporter,
  FullConfig,
  Suite,
  TestCase,
  TestResult,
  FullResult,
} from '@playwright/test/reporter';
import { FailureData, AnalysisResult } from './types/ai-analyzer.types';
import { failureExtractorService } from '../services/failure-analysis/failure-extractor.service';
import { attachmentProcessorService } from '../services/failure-analysis/attachment-processor.service';
import { analysisFormatterService } from '../services/failure-analysis/analysis-formatter.service';
import { analysisStorageService } from '../services/storage/analysis-storage.service';
import { claudeService } from '../services/ai/claude.service';
import { promptBuilderService } from '../services/ai/prompt-builder.service';
import { costTracker } from '../utils/cost-tracker';
import { logger } from '../utils/logger';
import { getAIAnalyzerConfig, AIAnalyzerConfig } from '../config/ai-analyzer.config';

/**
 * Configuration options for AI Analyzer Reporter
 */
export interface AIAnalyzerReporterOptions {
  /** Enable/disable AI analysis */
  enabled?: boolean;
  /** Anthropic API key */
  apiKey?: string;
  /** AI model to use */
  model?: string;
  /** Maximum tokens for AI response */
  maxTokens?: number;
  /** Temperature for AI responses (0-1) */
  temperature?: number;
  /** Maximum screenshots to analyze per failure */
  maxScreenshotsPerFailure?: number;
  /** Screenshot compression quality (0-100) */
  screenshotCompressionQuality?: number;
  /** Output directory for analysis results */
  outputDir?: string;
  /** Save individual analysis results */
  saveIndividualAnalyses?: boolean;
  /** Save summary report */
  saveSummary?: boolean;
  /** Maximum cost per test run */
  maxCostPerRun?: number;
  /** Enable screenshot analysis */
  analyzeScreenshots?: boolean;
  /** Log level */
  logLevel?: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';
}

class AIAnalyzerReporter implements Reporter {
  private config: AIAnalyzerConfig;
  private failures: FailureData[] = [];
  private analysisResults: AnalysisResult[] = [];

  /**
   * Creates an instance of AIAnalyzerReporter
   * @param options - Configuration options (optional)
   */
  constructor(options?: AIAnalyzerReporterOptions) {
    // Load default config from environment
    const defaultConfig = getAIAnalyzerConfig();

    // Merge options with default config (options take precedence)
    this.config = {
      enabled: options?.enabled ?? defaultConfig.enabled,
      anthropic: {
        apiKey: options?.apiKey || defaultConfig.anthropic.apiKey,
        model: options?.model || defaultConfig.anthropic.model,
        maxTokens: options?.maxTokens || defaultConfig.anthropic.maxTokens,
        temperature: options?.temperature ?? defaultConfig.anthropic.temperature,
      },
      analysis: {
        maxScreenshotsPerFailure:
          options?.maxScreenshotsPerFailure || defaultConfig.analysis.maxScreenshotsPerFailure,
        screenshotCompressionQuality:
          options?.screenshotCompressionQuality ||
          defaultConfig.analysis.screenshotCompressionQuality,
        maxImageSizeBytes: defaultConfig.analysis.maxImageSizeBytes,
      },
      storage: {
        outputDir: options?.outputDir || defaultConfig.storage.outputDir,
        saveIndividualAnalyses:
          options?.saveIndividualAnalyses ?? defaultConfig.storage.saveIndividualAnalyses,
        saveSummary: options?.saveSummary ?? defaultConfig.storage.saveSummary,
      },
      budget: {
        maxCostPerRun: options?.maxCostPerRun || defaultConfig.budget.maxCostPerRun,
      },
      features: {
        analyzeScreenshots: options?.analyzeScreenshots ?? defaultConfig.features.analyzeScreenshots,
      },
      logging: {
        level: options?.logLevel || defaultConfig.logging.level,
      },
      costs: defaultConfig.costs,
    };
  }

  async onBegin(config: FullConfig, suite: Suite): Promise<void> {
    logger.info('AI Analyzer Reporter initialized');
    logger.info(`Using model: ${this.config.anthropic.model}`);

    try {
      await analysisStorageService.initialize();
    } catch (error) {
      logger.error('Failed to initialize storage service', error);
    }
  }

  async onTestEnd(test: TestCase, result: TestResult): Promise<void> {
    if (result.status === 'passed' || result.status === 'skipped') {
      return;
    }

    logger.info(`Test failed: ${test.title}`);

    const failure = failureExtractorService.extractFailureFromTest(test, result);

    if (failure) {
      this.failures.push(failure);
      logger.debug(`Failure recorded for analysis: ${test.title}`);
    }
  }

  async onEnd(result: FullResult): Promise<void> {
    if (this.failures.length === 0) {
      logger.info('No test failures detected. Skipping AI analysis.');
      return;
    }

    logger.info(`Test run completed. Analyzing ${this.failures.length} failures...`);

    try {
      // Process attachments for all failures
      const attachmentMap = await attachmentProcessorService.processMultipleFailures(
        this.failures
      );

      // Analyze each failure with Claude
      for (const failure of this.failures) {
        try {
          await this.analyzeFailure(failure, attachmentMap);
        } catch (error) {
          logger.error(`Failed to analyze test: ${failure.testTitle}`, error);
        }
      }

      // Generate summary
      await this.generateSummary(result);

      // Save results
      await this.saveResults();

      // Log cost summary
      costTracker.logSummary();

    } catch (error) {
      logger.error('Error during AI analysis', error);
    }
  }

  private async analyzeFailure(
    failure: FailureData,
    attachmentMap: Map<string, any[]>
  ): Promise<void> {
    logger.info(`Analyzing failure: ${failure.testTitle}`);

    try {
      // Get processed images for this failure
      const testKey = `${failure.testFile}::${failure.testTitle}`;
      const processedImages = attachmentMap.get(testKey) || [];

      // Build prompt
      const prompt = promptBuilderService.buildFailureAnalysisPrompt(failure);

      // Analyze with Claude
      const claudeResult = await claudeService.analyzeWithRetry(
        prompt,
        processedImages.length > 0 ? processedImages : undefined
      );

      // Create analysis result
      const analysisResult: AnalysisResult = {
        testTitle: failure.testTitle,
        testFile: failure.testFile,
        status: failure.status,
        duration: failure.duration,
        retry: failure.retry,
        error: failure.error,
        analysis: claudeResult.analysis,
        usage: claudeResult.usage,
        cost: claudeResult.cost,
        timestamp: new Date().toISOString(),
        screenshots: failure.screenshots,
      };

      this.analysisResults.push(analysisResult);

      // Print to console
      const consoleOutput = analysisFormatterService.formatForConsole(analysisResult);
      console.log(consoleOutput);

      // Create HTML attachment for monocart
      await this.attachAnalysisToTest(analysisResult);

    } catch (error) {
      logger.error(`Failed to analyze failure for test: ${failure.testTitle}`, error);

      // Create a failure result
      const failureResult: AnalysisResult = {
        testTitle: failure.testTitle,
        testFile: failure.testFile,
        status: failure.status,
        duration: failure.duration,
        retry: failure.retry,
        error: failure.error,
        analysis: {
          error: 'Failed to analyze with AI',
          details: error instanceof Error ? error.message : 'Unknown error',
        },
        usage: { inputTokens: 0, outputTokens: 0 },
        cost: { inputCost: 0, outputCost: 0, totalCost: 0 },
        timestamp: new Date().toISOString(),
        screenshots: failure.screenshots,
      };

      this.analysisResults.push(failureResult);
    }
  }

  private async generateSummary(result: FullResult): Promise<void> {
    logger.info('Generating analysis summary...');

    try {
      const costSummary = costTracker.getSummary();
      const summaryOutput = analysisFormatterService.formatSummaryForConsole(
        this.analysisResults,
        costSummary
      );

      console.log(summaryOutput);
    } catch (error) {
      logger.error('Failed to generate summary', error);
    }
  }

  private async saveResults(): Promise<void> {
    logger.info('Saving analysis results...');

    try {
      // Save individual analyses
      if (this.config.storage.saveIndividualAnalyses) {
        await analysisStorageService.saveAnalysisResults(this.analysisResults);
      }

      // Save summary
      if (this.config.storage.saveSummary) {
        const costSummary = costTracker.getSummary();
        const summaryPath = await analysisStorageService.saveSummary(
          this.analysisResults,
          costSummary,
          this.failures.length
        );
        logger.info(`Summary saved to: ${summaryPath}`);
      }

      // Save in monocart-compatible format
      await this.saveMonocartFormat();

      // Export as CSV
      const csvPath = await analysisStorageService.exportAsCSV(this.analysisResults);
      logger.info(`CSV export saved to: ${csvPath}`);

    } catch (error) {
      logger.error('Failed to save results', error);
    }
  }

  private async attachAnalysisToTest(result: AnalysisResult): Promise<void> {
    try {
      const fs = require('fs');
      const path = require('path');

      // Generate HTML for the analysis
      const htmlContent = analysisFormatterService.formatForHTML(result);

      // Create attachment directory
      const attachmentDir = path.resolve(process.cwd(), 'test-results', '.ai-analysis');
      if (!fs.existsSync(attachmentDir)) {
        fs.mkdirSync(attachmentDir, { recursive: true });
      }

      // Save HTML file
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const sanitizedTitle = result.testTitle.replace(/[^a-z0-9]/gi, '-').toLowerCase();
      const filename = `ai-analysis-${sanitizedTitle}-${timestamp}.html`;
      const filepath = path.join(attachmentDir, filename);

      fs.writeFileSync(filepath, htmlContent, 'utf-8');

      // Find the matching test result and attach
      const testCase = this.failures.find(f => f.testTitle === result.testTitle);
      if (testCase) {
        // Note: We can't directly modify Playwright's test result attachments here
        // The attachment will be picked up by monocart through the JSON file
        logger.debug(`AI analysis HTML created: ${filepath}`);
      }
    } catch (error) {
      logger.error('Failed to attach AI analysis to test', error);
    }
  }

  private async saveMonocartFormat(): Promise<void> {
    try {
      const fs = require('fs');
      const path = require('path');

      // Create monocart-compatible format
      const monocartReport = {
        timestamp: new Date().toISOString(),
        model: this.config.anthropic.model,
        totalCost: costTracker.getSummary().totalCost,
        failureCount: this.failures.length,
        analyzedCount: this.analysisResults.length,
        failures: this.analysisResults.map(result => {
          // Transform the analysis to the expected format
          const analysis = result.analysis as any;
          return {
            testTitle: result.testTitle,
            testFile: result.testFile,
            file: result.testFile,
            line: 0,
            analysis: {
              summary: analysis.summary || analysis.rootCause || analysis.root_cause || 'Analysis completed',
              root_cause: analysis.rootCause || analysis.root_cause || analysis.summary || 'No root cause identified',
              analysis: analysis.visualAnalysis || analysis.analysis || 'See detailed analysis above',
              suggested_fix: analysis.suggestedFix || analysis.suggested_fix || 'See recommendations',
              recommendations: analysis.recommendations || (analysis.prevention ? analysis.prevention : []),
              prevention: analysis.prevention || [],
              visualAnalysis: analysis.visualAnalysis || '',
              confidence: typeof analysis.confidence === 'number' ? analysis.confidence :
                         analysis.confidence === 'High' ? 0.9 :
                         analysis.confidence === 'Medium' ? 0.7 :
                         analysis.confidence === 'Low' ? 0.5 : 0.8,
              category: analysis.category?.toLowerCase().replace(' issue', '').replace(' error', '') || 'unknown'
            },
            cost: result.cost.totalCost,
            timestamp: result.timestamp
          };
        })
      };

      const monocartPath = path.resolve(process.cwd(), 'reports/json/ai-analysis.json');
      const dir = path.dirname(monocartPath);

      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      fs.writeFileSync(monocartPath, JSON.stringify(monocartReport, null, 2), 'utf-8');
      logger.info(`Monocart-compatible report saved to: ${monocartPath}`);
    } catch (error) {
      logger.error('Failed to save monocart-compatible format', error);
    }
  }
}

export default AIAnalyzerReporter;
