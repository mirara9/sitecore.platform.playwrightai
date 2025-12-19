import { FailureData } from '../../reporters/types/ai-analyzer.types';
import { logger } from '../../utils/logger';

export class PromptBuilderService {
  private static instance: PromptBuilderService;

  private constructor() {}

  public static getInstance(): PromptBuilderService {
    if (!PromptBuilderService.instance) {
      PromptBuilderService.instance = new PromptBuilderService();
    }
    return PromptBuilderService.instance;
  }

  public buildFailureAnalysisPrompt(failure: FailureData): string {
    const sections: string[] = [];

    // Header
    sections.push('Analyze this Playwright test failure and provide actionable insights.\n');

    // Test Information
    sections.push('TEST INFORMATION:');
    sections.push(`Test: ${failure.testTitle}`);
    sections.push(`File: ${failure.testFile}`);
    sections.push(`Status: ${failure.status}`);
    sections.push(`Duration: ${failure.duration}ms`);
    sections.push(`Retry: ${failure.retry}\n`);

    // Error Information
    if (failure.error) {
      sections.push('ERROR DETAILS:');
      sections.push(`Message: ${failure.error.message}`);

      if (failure.error.stack) {
        sections.push('\nStack Trace:');
        sections.push(failure.error.stack);
      }
      sections.push('');
    }

    // Test Steps
    if (failure.steps && failure.steps.length > 0) {
      sections.push('TEST STEPS:');
      failure.steps.forEach((step, index) => {
        sections.push(`${index + 1}. ${step.title} (${step.duration}ms) - ${step.error ? 'FAILED' : 'PASSED'}`);
        if (step.error) {
          sections.push(`   Error: ${step.error}`);
        }
      });
      sections.push('');
    }

    // Browser Context
    if (failure.browserContext) {
      sections.push('BROWSER CONTEXT:');
      sections.push(`Browser: ${failure.browserContext.name}`);
      sections.push(`Viewport: ${failure.browserContext.viewport?.width}x${failure.browserContext.viewport?.height}`);
      sections.push(`User Agent: ${failure.browserContext.userAgent || 'N/A'}`);
      sections.push('');
    }

    // Analysis Request
    sections.push('ANALYSIS REQUIRED:');
    sections.push('1. Root Cause: Identify the primary cause of the test failure');
    sections.push('2. Category: Classify the failure (e.g., UI Issue, Timing, Network, Selector, etc.)');
    sections.push('3. Confidence: Rate your confidence in the analysis (High/Medium/Low)');
    sections.push('4. Recommendations: Provide specific, actionable steps to fix the issue');
    sections.push('5. Suggested Code Fix: Provide actual Playwright code that fixes the issue');
    sections.push('6. Prevention: Suggest how to prevent similar failures in the future');

    if (failure.screenshots && failure.screenshots.length > 0) {
      sections.push('7. Visual Analysis: Analyze the provided screenshot(s) for UI-related issues');
    }

    sections.push('\nProvide your analysis in a structured JSON format with the following schema:');
    sections.push('{');
    sections.push('  "rootCause": "string",');
    sections.push('  "category": "string",');
    sections.push('  "confidence": "High" | "Medium" | "Low",');
    sections.push('  "recommendations": ["string"],');
    sections.push('  "suggestedFix": "string (actual Playwright test code)",');
    sections.push('  "prevention": ["string"],');
    sections.push('  "visualAnalysis": "string" (if screenshots provided)');
    sections.push('}');
    sections.push('\nIMPORTANT:');
    sections.push('1. Return ONLY valid JSON, no markdown code blocks or additional text');
    sections.push('2. The suggestedFix field must contain actual Playwright code that fixes the issue');
    sections.push('3. Use \\n for line breaks in code, do NOT use triple backticks');
    sections.push('4. Properly escape all special characters in strings');
    sections.push('\nExample format for suggestedFix:');
    sections.push('"suggestedFix": "await expect(page).toHaveTitle(\'Google\');"');

    const prompt = sections.join('\n');

    logger.debug('Built failure analysis prompt', {
      testTitle: failure.testTitle,
      promptLength: prompt.length,
      hasScreenshots: (failure.screenshots?.length || 0) > 0,
    });

    return prompt;
  }

  public buildBatchAnalysisPrompt(failures: FailureData[]): string {
    const sections: string[] = [];

    sections.push(`Analyze ${failures.length} Playwright test failures and identify patterns.\n`);

    sections.push('FAILURES SUMMARY:');
    failures.forEach((failure, index) => {
      sections.push(`\n--- Failure ${index + 1} ---`);
      sections.push(`Test: ${failure.testTitle}`);
      sections.push(`File: ${failure.testFile}`);
      sections.push(`Error: ${failure.error?.message || 'Unknown error'}`);
    });

    sections.push('\n\nPATTERN ANALYSIS REQUIRED:');
    sections.push('1. Common Patterns: Identify recurring issues across failures');
    sections.push('2. Root Causes: Group failures by likely root cause');
    sections.push('3. Priority: Rank issues by impact and frequency');
    sections.push('4. System-wide Recommendations: Suggest improvements to prevent these failure types');
    sections.push('\nProvide analysis in structured JSON format.');

    return sections.join('\n');
  }

  public buildSummaryPrompt(
    totalTests: number,
    failedTests: number,
    analyses: any[]
  ): string {
    const sections: string[] = [];

    sections.push('Generate a comprehensive summary of test execution results.\n');

    sections.push('EXECUTION SUMMARY:');
    sections.push(`Total Tests: ${totalTests}`);
    sections.push(`Failed Tests: ${failedTests}`);
    sections.push(`Success Rate: ${((totalTests - failedTests) / totalTests * 100).toFixed(2)}%\n`);

    sections.push('FAILURE CATEGORIES:');
    const categories = analyses.reduce((acc, analysis) => {
      const category = analysis.analysis?.category || 'Unknown';
      acc[category] = (acc[category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    Object.entries(categories).forEach(([category, count]) => {
      sections.push(`- ${category}: ${count}`);
    });

    sections.push('\n\nProvide:');
    sections.push('1. Overall health assessment of the test suite');
    sections.push('2. Critical issues that need immediate attention');
    sections.push('3. Recommended next steps for the team');

    return sections.join('\n');
  }
}

export const promptBuilderService = PromptBuilderService.getInstance();
