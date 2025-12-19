# Sitecore Platform - Playwright AI

Monorepo for Sitecore Playwright AI-powered test failure analysis tools.

## Repository Structure

```
sitecore.platform.playwrightai/
├── sitecore.playwright.utf.aianalysis/        # AI Analyzer Framework (NPM Package)
│   ├── src/                                   # TypeScript source code
│   ├── dist/                                  # Compiled JavaScript
│   ├── package.json                           # Package configuration
│   └── README.md                              # Framework documentation
│
└── sitecore.playwright.utf.aianalysis.test/   # Test/Example Project
    ├── tests/                                 # Test scenarios
    ├── playwright.config.ts                   # Playwright configuration
    └── README.md                              # Test project documentation
```

## Projects

### 1. Framework Package (`sitecore.playwright.utf.aianalysis`)

**Purpose:** Publishable npm package providing AI-powered test failure analysis using Claude.

**Key Features:**
- AI-powered failure analysis with Claude Sonnet 4
- Root cause detection and fix suggestions
- Screenshot analysis
- Cost tracking and budget management
- Multiple output formats (JSON, HTML, CSV)
- Monocart reporter integration

**Documentation:** [Framework README](./sitecore.playwright.utf.aianalysis/README.md)

**Development:**
```bash
cd sitecore.playwright.utf.aianalysis
npm install
npm run build
npm pack
```

### 2. Test Project (`sitecore.playwright.utf.aianalysis.test`)

**Purpose:** Example consumer project demonstrating framework usage.

**Features:**
- Comprehensive test scenarios (UI, API, Performance)
- Reference implementation
- Example configurations

**Documentation:** [Test Project README](./sitecore.playwright.utf.aianalysis.test/README.md)

**Running Tests:**
```bash
cd sitecore.playwright.utf.aianalysis.test
npm install
npm test
```

## Quick Start

### For Framework Development

1. Navigate to framework:
   ```bash
   cd sitecore.playwright.utf.aianalysis
   ```

2. Install and build:
   ```bash
   npm install
   npm run build
   npm pack
   ```

3. Test in consumer project:
   ```bash
   cd ../sitecore.playwright.utf.aianalysis.test
   npm install
   npm test
   ```

### For Using the Package

Install from npm (after publishing):
```bash
npm install --save-dev sitecore-playwright-utf-aianalysis
```

Or use local package:
```bash
npm install --save-dev ../sitecore.playwright.utf.aianalysis/sitecore-playwright-utf-aianalysis-1.0.0.tgz
```

## Configuration

**Playwright config example:**
```typescript
import { defineConfig } from '@playwright/test';

export default defineConfig({
  reporter: [
    ['list'],
    ['sitecore-playwright-utf-aianalysis/reporter', {
      apiKey: process.env.ANTHROPIC_API_KEY,
      model: 'claude-sonnet-4-20250514',
      maxCostPerRun: 1.0
    }]
  ]
});
```

**Environment setup:**
```env
ANTHROPIC_API_KEY=sk-ant-your-api-key-here
AI_MODEL=claude-sonnet-4-20250514
AI_MAX_COST_PER_RUN=0.50
```

## Publishing the Framework

See [PUBLISHING_GUIDE.md](./sitecore.playwright.utf.aianalysis/PUBLISHING_GUIDE.md) for detailed instructions.

**Quick publish:**
```bash
cd sitecore.playwright.utf.aianalysis
npm run build
npm login
npm publish --access public
```

## Cost Information

**Claude Models (2025):**
- **Haiku 4.5:** $1/$5 per million → ~$0.003/failure
- **Sonnet 4:** $3/$15 per million → ~$0.015/failure
- **Opus 4.5:** $15/$75 per million → ~$0.075/failure

With prompt caching enabled (90% savings on input tokens).

## Links

- **GitHub Repository:** https://github.com/mirara9/PlaywrightAI
- **npm Package:** https://www.npmjs.com/package/sitecore-playwright-utf-aianalysis (after publishing)
- **Issues:** https://github.com/mirara9/PlaywrightAI/issues

## License

MIT - See [LICENSE](./sitecore.playwright.utf.aianalysis/LICENSE)

## Support

- Open issues: https://github.com/mirara9/PlaywrightAI/issues
- Framework docs: [sitecore.playwright.utf.aianalysis/PACKAGE_README.md](./sitecore.playwright.utf.aianalysis/PACKAGE_README.md)
- Test examples: [sitecore.playwright.utf.aianalysis.test/README.md](./sitecore.playwright.utf.aianalysis.test/README.md)
