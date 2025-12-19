import { AnalysisResult } from '../../reporters/types/ai-analyzer.types';
import { CostSummary } from '../../utils/cost-tracker';
import { logger } from '../../utils/logger';

export class AnalysisFormatterService {
  private static instance: AnalysisFormatterService;

  private constructor() {}

  public static getInstance(): AnalysisFormatterService {
    if (!AnalysisFormatterService.instance) {
      AnalysisFormatterService.instance = new AnalysisFormatterService();
    }
    return AnalysisFormatterService.instance;
  }

  public formatForConsole(result: AnalysisResult): string {
    const sections: string[] = [];

    // Header
    sections.push('\n' + '='.repeat(80));
    sections.push(`TEST FAILURE ANALYSIS: ${result.testTitle}`);
    sections.push('='.repeat(80));

    // Test Information
    sections.push('\nTEST INFORMATION:');
    sections.push(`  File: ${result.testFile}`);
    sections.push(`  Status: ${result.status}`);
    sections.push(`  Duration: ${result.duration}ms`);
    sections.push(`  Retry: ${result.retry}`);

    // Error
    if (result.error) {
      sections.push('\nERROR:');
      sections.push(`  ${result.error.message}`);
    }

    // AI Analysis
    if (result.analysis) {
      sections.push('\nAI ANALYSIS:');

      if (result.analysis.rootCause) {
        sections.push(`  Root Cause: ${result.analysis.rootCause}`);
      }

      if (result.analysis.category) {
        sections.push(`  Category: ${result.analysis.category}`);
      }

      if (result.analysis.confidence) {
        sections.push(`  Confidence: ${result.analysis.confidence}`);
      }

      if (result.analysis.recommendations) {
        sections.push('\n  Recommendations:');
        result.analysis.recommendations.forEach((rec: string, index: number) => {
          sections.push(`    ${index + 1}. ${rec}`);
        });
      }

      if (result.analysis.prevention) {
        sections.push('\n  Prevention:');
        result.analysis.prevention.forEach((prev: string, index: number) => {
          sections.push(`    ${index + 1}. ${prev}`);
        });
      }

      if (result.analysis.visualAnalysis) {
        sections.push('\n  Visual Analysis:');
        sections.push(`    ${result.analysis.visualAnalysis}`);
      }
    }

    // Cost Information
    if (result.cost) {
      sections.push('\nCOST:');
      sections.push(`  Input: $${result.cost.inputCost.toFixed(4)}`);
      sections.push(`  Output: $${result.cost.outputCost.toFixed(4)}`);
      sections.push(`  Total: $${result.cost.totalCost.toFixed(4)}`);
    }

    sections.push('='.repeat(80) + '\n');

    return sections.join('\n');
  }

  public formatSummaryForConsole(
    results: AnalysisResult[],
    costSummary: CostSummary
  ): string {
    const sections: string[] = [];

    sections.push('\n' + '='.repeat(80));
    sections.push('AI ANALYSIS SUMMARY');
    sections.push('='.repeat(80));

    // Overall Statistics
    sections.push('\nOVERALL STATISTICS:');
    sections.push(`  Total Failures Analyzed: ${results.length}`);
    sections.push(`  API Calls Made: ${costSummary.apiCallCount}`);
    sections.push(`  Model Used: ${costSummary.model}`);

    // Category Breakdown
    const categories = results.reduce((acc, result) => {
      const category = result.analysis?.category || 'Unknown';
      acc[category] = (acc[category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    sections.push('\nFAILURE CATEGORIES:');
    Object.entries(categories)
      .sort(([, a], [, b]) => (b as number) - (a as number))
      .forEach(([category, count]) => {
        sections.push(`  ${category}: ${count}`);
      });

    // Confidence Breakdown
    const confidenceLevels = results.reduce((acc, result) => {
      const confidence = result.analysis?.confidence || 'Unknown';
      acc[confidence] = (acc[confidence] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    sections.push('\nCONFIDENCE LEVELS:');
    Object.entries(confidenceLevels).forEach(([level, count]) => {
      sections.push(`  ${level}: ${count}`);
    });

    // Cost Summary
    sections.push('\nCOST SUMMARY:');
    sections.push(`  Input Tokens: ${costSummary.totalInputTokens.toLocaleString()}`);
    sections.push(`  Output Tokens: ${costSummary.totalOutputTokens.toLocaleString()}`);
    sections.push(`  Input Cost: $${costSummary.inputCost.toFixed(4)}`);
    sections.push(`  Output Cost: $${costSummary.outputCost.toFixed(4)}`);
    sections.push(`  Total Cost: $${costSummary.totalCost.toFixed(4)}`);

    sections.push('='.repeat(80) + '\n');

    return sections.join('\n');
  }

  public formatForHTML(result: AnalysisResult): string {
    const html: string[] = [];

    html.push('<div class="test-failure-analysis">');

    // Header
    html.push(`<h2>${this.escapeHtml(result.testTitle)}</h2>`);

    // Test Info
    html.push('<div class="test-info">');
    html.push(`<p><strong>File:</strong> ${this.escapeHtml(result.testFile)}</p>`);
    html.push(`<p><strong>Status:</strong> <span class="status-${result.status}">${result.status}</span></p>`);
    html.push(`<p><strong>Duration:</strong> ${result.duration}ms</p>`);
    html.push('</div>');

    // Error
    if (result.error) {
      html.push('<div class="error-section">');
      html.push('<h3>Error</h3>');
      html.push(`<pre>${this.escapeHtml(result.error.message)}</pre>`);
      html.push('</div>');
    }

    // AI Analysis
    if (result.analysis) {
      html.push('<div class="ai-analysis">');
      html.push('<h3>AI Analysis</h3>');

      if (result.analysis.rootCause) {
        html.push(`<p><strong>Root Cause:</strong> ${this.escapeHtml(result.analysis.rootCause)}</p>`);
      }

      if (result.analysis.category) {
        html.push(`<p><strong>Category:</strong> <span class="category">${this.escapeHtml(result.analysis.category)}</span></p>`);
      }

      if (result.analysis.confidence) {
        html.push(`<p><strong>Confidence:</strong> <span class="confidence-${result.analysis.confidence.toLowerCase()}">${result.analysis.confidence}</span></p>`);
      }

      if (result.analysis.recommendations) {
        html.push('<h4>Recommendations:</h4>');
        html.push('<ul>');
        result.analysis.recommendations.forEach((rec: string) => {
          html.push(`<li>${this.escapeHtml(rec)}</li>`);
        });
        html.push('</ul>');
      }

      html.push('</div>');
    }

    html.push('</div>');

    return html.join('\n');
  }

  private escapeHtml(text: string): string {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    };
    return text.replace(/[&<>"']/g, m => map[m]);
  }

  public formatAsMarkdown(result: AnalysisResult): string {
    const sections: string[] = [];

    // Header
    sections.push(`# ${result.testTitle}\n`);

    // Test Information
    sections.push('## Test Information\n');
    sections.push(`- **File:** ${result.testFile}`);
    sections.push(`- **Status:** ${result.status}`);
    sections.push(`- **Duration:** ${result.duration}ms`);
    sections.push(`- **Retry:** ${result.retry}\n`);

    // Error
    if (result.error) {
      sections.push('## Error\n');
      sections.push('```');
      sections.push(result.error.message);
      sections.push('```\n');
    }

    // AI Analysis
    if (result.analysis) {
      sections.push('## AI Analysis\n');

      if (result.analysis.rootCause) {
        sections.push(`**Root Cause:** ${result.analysis.rootCause}\n`);
      }

      if (result.analysis.category) {
        sections.push(`**Category:** ${result.analysis.category}\n`);
      }

      if (result.analysis.confidence) {
        sections.push(`**Confidence:** ${result.analysis.confidence}\n`);
      }

      if (result.analysis.recommendations) {
        sections.push('### Recommendations\n');
        result.analysis.recommendations.forEach((rec: string, index: number) => {
          sections.push(`${index + 1}. ${rec}`);
        });
        sections.push('');
      }

      if (result.analysis.prevention) {
        sections.push('### Prevention\n');
        result.analysis.prevention.forEach((prev: string, index: number) => {
          sections.push(`${index + 1}. ${prev}`);
        });
        sections.push('');
      }
    }

    return sections.join('\n');
  }
}

export const analysisFormatterService = AnalysisFormatterService.getInstance();
