import {
  TestCase,
  TestResult,
  TestStep,
  FullResult,
} from '@playwright/test/reporter';
import { FailureData } from '../../reporters/types/ai-analyzer.types';
import { logger } from '../../utils/logger';

export class FailureExtractorService {
  private static instance: FailureExtractorService;

  private constructor() {}

  public static getInstance(): FailureExtractorService {
    if (!FailureExtractorService.instance) {
      FailureExtractorService.instance = new FailureExtractorService();
    }
    return FailureExtractorService.instance;
  }

  public extractFailures(result: FullResult): FailureData[] {
    const failures: FailureData[] = [];

    logger.debug(`Extracting failures from test run`);

    // Note: FullResult doesn't provide direct access to all test results
    // Failures should be collected during the test run via onTestEnd hook
    // This method is kept for compatibility but doesn't have implementation

    logger.info(`Extracted ${failures.length} failures for analysis`);
    return failures;
  }

  public extractFailureFromTest(
    test: TestCase,
    result: TestResult
  ): FailureData | null {
    if (result.status === 'passed' || result.status === 'skipped') {
      return null;
    }

    logger.debug(`Extracting failure data for test: ${test.title}`);

    const errorData = this.extractError(result);
    const failure: FailureData = {
      testId: test.id,
      testTitle: test.title,
      file: test.location.file,
      testFile: test.location.file,
      line: test.location.line,
      column: test.location.column,
      status: result.status,
      duration: result.duration,
      project: test.parent.project()?.name || 'default',
      retries: result.retry,
      retry: result.retry,
      error: errorData || { message: 'Unknown error', stack: undefined },
      testCode: undefined,
      pageObjectCode: undefined,
      stdout: result.stdout.map(s => s.toString()),
      stderr: result.stderr.map(s => s.toString()),
      attachments: this.extractAttachments(result),
      steps: this.extractSteps(result),
      screenshots: [], // Will be populated by attachment processor
      browserContext: this.extractBrowserContext(test),
    };

    return failure;
  }

  private extractError(result: TestResult): { message: string; stack?: string } | undefined {
    if (!result.error) {
      return undefined;
    }

    return {
      message: result.error.message || 'Unknown error',
      stack: result.error.stack,
    };
  }

  private extractSteps(result: TestResult): Array<{
    title: string;
    duration: number;
    error?: string;
  }> {
    const extractStepsRecursive = (steps: TestStep[]): Array<{
      title: string;
      duration: number;
      error?: string;
    }> => {
      const extracted: Array<{
        title: string;
        duration: number;
        error?: string;
      }> = [];

      for (const step of steps) {
        extracted.push({
          title: step.title,
          duration: step.duration,
          error: step.error?.message,
        });

        // Recursively extract nested steps
        if (step.steps && step.steps.length > 0) {
          extracted.push(...extractStepsRecursive(step.steps));
        }
      }

      return extracted;
    };

    return extractStepsRecursive(result.steps);
  }

  private extractAttachments(result: TestResult): Array<{
    name: string;
    path?: string;
    contentType: string;
  }> {
    return result.attachments.map(attachment => ({
      name: attachment.name,
      path: attachment.path,
      contentType: attachment.contentType,
    }));
  }

  private extractBrowserContext(test: TestCase): {
    name: string;
    viewport?: { width: number; height: number };
    userAgent?: string;
  } | undefined {
    // Extract browser information from test project
    const project = test.parent.project();

    if (!project) {
      return undefined;
    }

    return {
      name: project.name,
      viewport: project.use.viewport || undefined,
      userAgent: project.use.userAgent,
    };
  }

  public groupFailuresByCategory(failures: FailureData[]): Map<string, FailureData[]> {
    const groups = new Map<string, FailureData[]>();

    for (const failure of failures) {
      // Simple categorization based on error message
      let category = 'Unknown';

      if (failure.error?.message) {
        const message = failure.error.message.toLowerCase();

        if (message.includes('timeout')) {
          category = 'Timeout';
        } else if (message.includes('selector')) {
          category = 'Selector';
        } else if (message.includes('navigation') || message.includes('network')) {
          category = 'Network';
        } else if (message.includes('assertion') || message.includes('expect')) {
          category = 'Assertion';
        } else if (message.includes('screenshot')) {
          category = 'Visual';
        }
      }

      if (!groups.has(category)) {
        groups.set(category, []);
      }

      groups.get(category)!.push(failure);
    }

    logger.info('Grouped failures by category', {
      categories: Array.from(groups.keys()),
      counts: Array.from(groups.entries()).map(([cat, fails]) => ({
        category: cat,
        count: fails.length,
      })),
    });

    return groups;
  }
}

export const failureExtractorService = FailureExtractorService.getInstance();
