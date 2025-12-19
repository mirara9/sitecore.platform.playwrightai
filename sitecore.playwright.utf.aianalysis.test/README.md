# Sitecore Playwright UTF AI Analysis - Test Project

This is a test/consumer project that demonstrates how to use the `sitecore-playwright-utf-aianalysis` package in a Playwright test project.

## Purpose

This project serves as:
- Example usage of the AI analyzer package
- Test suite for validating the AI analysis capabilities
- Reference implementation for consumers

## Setup

### 1. Install Dependencies

```bash
npm install
```

This will install:
- `@playwright/test` - Playwright testing framework
- `monocart-reporter` - HTML report generator
- `sitecore-playwright-utf-aianalysis` - AI-powered failure analyzer (from local tarball)

### 2. Configure Environment

Create or update `.env` file:

```env
ANTHROPIC_API_KEY=sk-ant-your-api-key-here
```

Get your API key from [Anthropic Console](https://console.anthropic.com/).

### 3. Install Playwright Browsers

```bash
npx playwright install
```

## Running Tests

### Run All Tests

```bash
npm test
```

### Run with UI Mode

```bash
npm run test:ui
```

### Run in Headed Mode

```bash
npm run test:headed
```

### Debug Tests

```bash
npm run test:debug
```

### View Reports

```bash
npm run report
```

## Test Structure

```
tests/
├── ui/
│   ├── timing-issues.spec.ts       # Dynamic content, animations, race conditions
│   ├── selectors.spec.ts           # CSS, XPath, ambiguous selectors
│   ├── assertions.spec.ts          # Text, visibility, count assertions
│   ├── navigation.spec.ts          # Redirects, 404s, iframes, tabs
│   └── forms.spec.ts               # Form validation, dropdowns, uploads
├── api/
│   └── rest-api.spec.ts            # API failures, timeouts, auth
└── performance/
    └── load-time.spec.ts           # Performance metrics, memory, network
```

## Configuration

The `playwright.config.ts` file shows how to configure the AI analyzer:

```typescript
import AIAnalyzerReporter from 'sitecore-playwright-utf-aianalysis/reporter';

export default defineConfig({
  reporter: [
    ['list'],
    [AIAnalyzerReporter],  // AI analysis runs first
    ['monocart-reporter', {
      // Monocart configuration
    }]
  ]
});
```

## AI Analysis Output

When tests fail, the AI analyzer will:

1. Analyze each failure with Claude AI
2. Provide root cause analysis
3. Suggest code fixes
4. Recommend prevention strategies
5. Display results in:
   - Console output
   - Monocart HTML report
   - JSON files in `reports/json/`
   - CSV export

## Switching to Published Package

Once the framework is published to npm, update `package.json`:

```json
{
  "devDependencies": {
    "sitecore-playwright-utf-aianalysis": "^1.0.0"
  }
}
```

Then run:

```bash
npm install
```

## Framework Development

If you're developing the framework alongside this test project:

1. Make changes in `../sitecore.playwright.utf.aianalysis/src/`
2. Build the framework:
   ```bash
   cd ../sitecore.playwright.utf.aianalysis
   npm run build
   npm pack
   ```
3. Reinstall in test project:
   ```bash
   cd ../sitecore.playwright.utf.aianalysis.test
   npm install
   ```

## Documentation

For framework documentation, see:
- `../sitecore.playwright.utf.aianalysis/PACKAGE_README.md` - Package usage
- `../sitecore.playwright.utf.aianalysis/PUBLISHING_GUIDE.md` - Publishing guide
- `../sitecore.playwright.utf.aianalysis/README.md` - Framework overview

## Support

- Framework Repository: https://github.com/mirara9/PlaywrightAI
- Issues: https://github.com/mirara9/PlaywrightAI/issues
