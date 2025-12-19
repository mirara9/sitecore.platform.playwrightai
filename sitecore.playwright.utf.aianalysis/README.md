# Playwright AI Analyzer

**Complete Playwright testing framework with AI-powered failure analysis.**

Automatically analyzes test failures using Claude AI and provides intelligent insights on what went wrong, why it failed, and how to fix it.

## Features

- **AI-Powered Analysis**: Uses Claude Haiku 4.5 for intelligent failure analysis
- **Screenshot Analysis**: Visual inspection of failure screenshots
- **Root Cause Detection**: Identifies why tests fail
- **Fix Suggestions**: Provides code fixes with line numbers
- **Cost Tracking**: Budget controls (~$0.003 per failure)
- **Demo Tests Included**: 2 failing + 1 passing test ready to run

## Quick Start

### 1. Get API Key

1. Visit [https://console.anthropic.com/](https://console.anthropic.com/)
2. Create account → API Keys → Create new key
3. Copy key (starts with `sk-ant-`)

### 2. Configure

Edit `.env`:
```env
AI_ANALYZER_ENABLED=true
ANTHROPIC_API_KEY=sk-ant-your-actual-key-here
```

### 3. Run Tests

```bash
npm test
```

## What You'll See

**Passing test:**
```
PASS should load Google homepage successfully (chromium)
```

**Failing test with AI analysis:**
```
FAIL should fail - search for non-existent element (chromium)

AI Analysis
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Summary: Element selector not found on page
Category: Selector
Confidence: 95%

Root Cause:
  The test is looking for button[data-test="this-does-not-exist"]
  which does not exist in the Google homepage DOM.

Suggested Fix (search.spec.ts:15):
  const searchButton = page.locator('input[name="btnK"]');
  await expect(searchButton).toBeVisible();

Cost: $0.0025
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

**Summary:**
```
═══════════════════════════════════════════════════════════
AI Analysis Summary
═══════════════════════════════════════════════════════════
Analyzed: 2 failure(s)
Total Cost: $0.0050
Average Cost: $0.0025 per failure
Average Confidence: 92%
Categories: selector: 1, assertion: 1
═══════════════════════════════════════════════════════════
```

## Project Structure

```
PlaywrightAI/
├── tests/google/search.spec.ts    # Demo tests (1 pass, 2 fail)
├── src/
│   ├── reporters/                 # AI analyzer reporter
│   ├── services/                  # AI services (Claude, analysis)
│   ├── config/                    # Configuration
│   └── utils/                     # Utilities (cost tracking, images)
├── .env                           # Your config (API key here)
├── playwright.config.ts           # Playwright config with AI reporter
└── AI_ANALYZER_README.md          # Full documentation
```

## Available Commands

```bash
npm test              # Run all tests
npm run test:headed   # Run with visible browser
npm run test:ui       # Interactive UI mode
npm run test:debug    # Debug mode
npm run report        # Show HTML report
npm run clean         # Clean artifacts
```

## Demo Tests

**Test 1: Passing**
- Loads Google homepage
- Verifies title and search box

**Test 2: Failing (Selector)**
- Searches for non-existent element
- AI identifies missing selector

**Test 3: Failing (Assertion)**
- Incorrect title assertion
- AI detects assertion mismatch

## Comprehensive Test Scenarios

Beyond the demo tests, this project includes extensive test scenarios to showcase AI analysis across different failure types:

### UI Tests
- **Timing Issues** (`tests/ui/timing-issues.spec.ts`): Dynamic content, animations, race conditions, stale elements
- **Selector Issues** (`tests/ui/selectors.spec.ts`): CSS, XPath, ambiguous selectors, dynamic IDs
- **Assertions** (`tests/ui/assertions.spec.ts`): Text, visibility, count, attributes, CSS properties
- **Navigation** (`tests/ui/navigation.spec.ts`): Redirects, 404s, iframes, multiple tabs, back navigation
- **Forms** (`tests/ui/forms.spec.ts`): Validation, dropdowns, file uploads, radio buttons, date pickers

### API Tests (`tests/api/rest-api.spec.ts`)
- 404 errors and resource not found
- API timeouts and slow responses
- Invalid JSON and malformed data
- Authentication failures
- Status code mismatches
- Missing response fields

### Performance Tests (`tests/performance/load-time.spec.ts`)
- Page load time thresholds
- API response time monitoring
- Memory usage tracking
- Network payload size limits
- Request count optimization

**See [TEST_SCENARIOS.md](TEST_SCENARIOS.md) for detailed documentation on all test scenarios.**

## Cost Breakdown

- **Per Failure**: ~$0.003 with prompt caching
- **Demo Run**: ~$0.006 (2 failures)
- **Full Test Suite**: ~$0.10-0.20 (varies by failures)
- **Budget**: $0.50 default (~170 failures)

## Configuration

All settings in `.env`:

| Setting | Default | Description |
|---------|---------|-------------|
| `AI_ANALYZER_ENABLED` | `false` | Enable AI analysis |
| `ANTHROPIC_API_KEY` | - | Your API key |
| `AI_MODEL` | `claude-haiku-4.5` | AI model |
| `AI_MAX_COST_PER_RUN` | `0.50` | Budget limit |
| `AI_ANALYZE_SCREENSHOTS` | `true` | Screenshot analysis |

See `AI_ANALYZER_README.md` for full documentation.

## How It Works

1. **Tests Run**: Playwright executes tests normally
2. **Failure Detected**: Reporter captures failure context
3. **AI Analysis**: Sends to Claude API with:
   - Error message & stack trace
   - Test source code
   - Console logs
   - Screenshots
4. **Results**: Displays analysis immediately in CLI and JSON

## Troubleshooting

**No analysis shown:**
- Check `AI_ANALYZER_ENABLED=true` in `.env`
- Verify API key is correct
- Look for errors in console

**API errors:**
- Rate limit: Automatic retry
- Invalid key: Check format `sk-ant-...`
- Timeout: Increase `AI_REQUEST_TIMEOUT`

## Next Steps

1. Run demo tests: `npm test`
2. See AI analysis in action
3. Check `reports/json/results.json` for full data
4. Create your own tests
5. Adjust settings in `.env`

## Documentation

- **AI_ANALYZER_README.md** - Complete AI analyzer documentation
- **.env.example** - Configuration template
- **playwright.config.ts** - Playwright configuration

## Requirements

- Node.js 16+
- Anthropic API key
- ~$0.50 for demo runs

## License

MIT - Free to use and modify

---

**Ready to see AI-powered test analysis in action?**

```bash
npm test
```
