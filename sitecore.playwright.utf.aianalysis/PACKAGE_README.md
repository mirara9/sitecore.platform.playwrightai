# Sitecore.Playwright.UTF.AiAnalysis

AI-powered Playwright test failure analyzer using Claude. Automatically analyzes test failures with intelligent insights, root cause detection, and actionable fix suggestions.

## Features

- **Intelligent Failure Analysis**: Uses Claude AI to understand why tests fail
- **Root Cause Detection**: Identifies the primary cause of test failures
- **Code Fix Suggestions**: Provides actual Playwright code to fix issues
- **Screenshot Analysis**: Analyzes failure screenshots for visual issues
- **Cost Tracking**: Built-in budget management and cost tracking
- **Multiple Output Formats**: JSON, HTML, CSV, and console output
- **Monocart Integration**: Seamlessly integrates with monocart-reporter

## Installation

```bash
npm install --save-dev sitecore-playwright-utf-aianalysis
```

## Quick Start

### 1. Get Anthropic API Key

1. Visit [https://console.anthropic.com/](https://console.anthropic.com/)
2. Create account → API Keys → Create new key
3. Copy your key (starts with `sk-ant-`)

### 2. Configure Playwright

```typescript
// playwright.config.ts
import { defineConfig } from '@playwright/test';
import AIAnalyzerReporter from 'sitecore-playwright-utf-aianalysis/reporter';

export default defineConfig({
  reporter: [
    ['list'],
    [AIAnalyzerReporter, {
      apiKey: process.env.ANTHROPIC_API_KEY,
      model: 'claude-3-5-sonnet-20241022',
      outputDir: './ai-analysis-results',
      maxCostPerRun: 1.0
    }]
  ]
});
```

### 3. Set Environment Variables

Create `.env` file in your project root:

```env
ANTHROPIC_API_KEY=sk-ant-your-api-key-here
```

### 4. Run Tests

```bash
npx playwright test
```

## Configuration Options

### Via Constructor

```typescript
import AIAnalyzerReporter from 'sitecore-playwright-utf-aianalysis/reporter';

export default defineConfig({
  reporter: [
    [AIAnalyzerReporter, {
      // Required
      apiKey: process.env.ANTHROPIC_API_KEY,

      // Optional - AI Configuration
      model: 'claude-3-5-sonnet-20241022',
      maxTokens: 4096,
      temperature: 0.7,

      // Optional - Analysis Settings
      maxScreenshotsPerFailure: 3,
      screenshotCompressionQuality: 80,
      analyzeScreenshots: true,

      // Optional - Storage
      outputDir: './ai-analysis-results',
      saveIndividualAnalyses: true,
      saveSummary: true,

      // Optional - Budget
      maxCostPerRun: 0.50,

      // Optional - Logging
      logLevel: 'INFO'
    }]
  ]
});
```

### Via Environment Variables

All options can be configured via environment variables:

```env
# Required
ANTHROPIC_API_KEY=sk-ant-your-key-here

# AI Configuration
AI_MODEL=claude-3-5-sonnet-20241022
AI_MAX_TOKENS=4096
AI_TEMPERATURE=0.7

# Analysis Settings
AI_MAX_SCREENSHOTS_PER_FAILURE=3
AI_SCREENSHOT_COMPRESSION_QUALITY=80
AI_ANALYZE_SCREENSHOTS=true

# Storage
AI_OUTPUT_DIR=./ai-analysis-results
AI_SAVE_INDIVIDUAL_ANALYSES=true
AI_SAVE_SUMMARY=true

# Budget
AI_MAX_COST_PER_RUN=0.50

# Logging
LOG_LEVEL=INFO
```

## Usage Examples

### Basic Usage

```typescript
// playwright.config.ts
import AIAnalyzerReporter from 'sitecore-playwright-utf-aianalysis/reporter';

export default defineConfig({
  reporter: [
    ['html'],
    [AIAnalyzerReporter, {
      apiKey: process.env.ANTHROPIC_API_KEY
    }]
  ]
});
```

### With Monocart Reporter

```typescript
import AIAnalyzerReporter from 'sitecore-playwright-utf-aianalysis/reporter';

export default defineConfig({
  reporter: [
    ['list'],
    [AIAnalyzerReporter],  // Runs first for analysis
    ['monocart-reporter', {
      name: 'Test Report with AI Analysis',
      outputFile: 'reports/index.html'
    }]
  ]
});
```

### Advanced Configuration

```typescript
import AIAnalyzerReporter from 'sitecore-playwright-utf-aianalysis/reporter';

export default defineConfig({
  reporter: [
    [AIAnalyzerReporter, {
      apiKey: process.env.ANTHROPIC_API_KEY,
      model: 'claude-3-5-sonnet-20241022',
      maxCostPerRun: 2.0,
      outputDir: './custom-reports',
      maxScreenshotsPerFailure: 5,
      logLevel: 'DEBUG',
      saveIndividualAnalyses: true,
      saveSummary: true
    }]
  ]
});
```

## Output

### Console Output

```
================================================================================
TEST FAILURE ANALYSIS: should fail - incorrect title assertion
================================================================================

TEST INFORMATION:
  File: tests/example.spec.ts
  Status: failed
  Duration: 5610ms

ERROR:
  expect(page).toHaveTitle expected "Facebook" but got "Google"

AI ANALYSIS:
  Root Cause: Incorrect page title assertion
  Category: Assertion Mismatch
  Confidence: High

  Recommendations:
    1. Update test assertion to match actual page title
    2. Verify correct navigation URL in test script
    3. Check if test is targeting correct website

  Suggested Code Fix:
    await expect(page).toHaveTitle('Google');

  Prevention:
    1. Implement robust page navigation checks
    2. Use explicit waits to ensure correct page load
    3. Add logging to track page navigation

COST:
  Input: $0.0023
  Output: $0.0011
  Total: $0.0034
================================================================================
```

### JSON Output

Analysis results are saved to `ai-analysis-results/`:

```json
{
  "testTitle": "should fail - incorrect title assertion",
  "testFile": "tests/example.spec.ts",
  "analysis": {
    "rootCause": "Incorrect page title assertion",
    "category": "Assertion Mismatch",
    "confidence": "High",
    "recommendations": [
      "Update test assertion to match actual page title",
      "Verify correct navigation URL"
    ],
    "suggestedFix": "await expect(page).toHaveTitle('Google');",
    "prevention": [...]
  },
  "cost": {
    "totalCost": 0.0034
  }
}
```

## API Reference

### AIAnalyzerReporter

Main reporter class that implements Playwright's `Reporter` interface.

```typescript
class AIAnalyzerReporter implements Reporter {
  constructor(options?: AIAnalyzerReporterOptions)
}
```

### AIAnalyzerReporterOptions

Configuration options interface:

```typescript
interface AIAnalyzerReporterOptions {
  enabled?: boolean;
  apiKey?: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
  maxScreenshotsPerFailure?: number;
  screenshotCompressionQuality?: number;
  outputDir?: string;
  saveIndividualAnalyses?: boolean;
  saveSummary?: boolean;
  maxCostPerRun?: number;
  analyzeScreenshots?: boolean;
  logLevel?: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';
}
```

### Type Exports

```typescript
import type {
  FailureData,
  AnalysisResult,
  AIAnalyzerConfig
} from 'sitecore-playwright-utf-aianalysis/types';
```

## Cost Management

### Pricing

- **Claude Haiku**: ~$0.003 per failure
- **Claude Sonnet**: ~$0.015 per failure
- **Claude Opus**: ~$0.075 per failure

### Budget Control

Set maximum cost per run:

```typescript
[AIAnalyzerReporter, {
  maxCostPerRun: 1.0  // Stop after $1.00
}]
```

### Cost Tracking

View cost summary in console output:

```
═══════════════════════════════════════
AI ANALYSIS SUMMARY
═══════════════════════════════════════
Analyzed: 5 failure(s)
Total Cost: $0.0150
Average Cost: $0.0030 per failure
═══════════════════════════════════════
```

## Troubleshooting

### No Analysis Shown

1. Check `ANTHROPIC_API_KEY` is set correctly
2. Verify API key starts with `sk-ant-`
3. Check console for error messages
4. Ensure `enabled: true` if configured

### Rate Limits

The analyzer includes automatic retry with exponential backoff. If you hit rate limits:

```typescript
[AIAnalyzerReporter, {
  maxTokens: 2048,  // Reduce token usage
  analyzeScreenshots: false  // Disable screenshots
}]
```

### High Costs

1. Use Claude Haiku instead of Sonnet
2. Set `maxCostPerRun` limit
3. Disable screenshot analysis
4. Reduce `maxTokens`

## Advanced Usage

### Custom Logger

```typescript
import { logger } from 'sitecore-playwright-utf-aianalysis';

// Custom logging
logger.setLevel('DEBUG');
logger.info('Custom message');
```

### Direct Service Access

```typescript
import {
  claudeService,
  promptBuilderService,
  costTracker
} from 'sitecore-playwright-utf-aianalysis';

// Use services directly
const prompt = promptBuilderService.buildFailureAnalysisPrompt(failureData);
const analysis = await claudeService.analyze(prompt);
const cost = costTracker.getSummary();
```

## Requirements

- **Node.js**: 18 or higher
- **Playwright**: 1.40.0 or higher
- **Anthropic API Key**: Required for AI analysis

## License

MIT

## Support

- **Issues**: [GitHub Issues](https://github.com/mirara9/PlaywrightAI/issues)
- **Documentation**: [GitHub Repository](https://github.com/mirara9/PlaywrightAI)

## Contributing

Contributions are welcome! Please see the [GitHub repository](https://github.com/mirara9/PlaywrightAI) for details.
