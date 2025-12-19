# Publishing Guide for Sitecore.Playwright.UTF.AiAnalysis

This guide explains how to build, test, and publish the npm package.

## Prerequisites

1. **Node.js** 18 or higher
2. **npm account**: Sign up at [npmjs.com](https://www.npmjs.com/signup)
3. **npm CLI**: Comes with Node.js
4. **Repository access**: Ensure code is pushed to GitHub

## Pre-Publishing Checklist

- [ ] All tests pass locally
- [ ] TypeScript compiles without errors
- [ ] Package.json version is updated
- [ ] README.md is complete
- [ ] LICENSE file exists
- [ ] .env.example is up to date
- [ ] No sensitive data in code

## Step-by-Step Publishing Process

### 1. Clean Build

```bash
# Remove old build artifacts
npm run clean

# Install dependencies
npm install

# Build the package
npm run build
```

Verify `dist/` directory is created with:
- `index.js` and `index.d.ts`
- `reporters/` directory
- `services/` directory
- `utils/` directory
- `config/` directory

### 2. Test Package Locally

```bash
# Create a tarball
npm pack
```

This creates `sitecore-playwright-utf-aianalysis-1.0.0.tgz`

```bash
# Inspect package contents
tar -tzf sitecore-playwright-utf-aianalysis-1.0.0.tgz
```

Verify it includes:
- `package/dist/` - Compiled JavaScript
- `package/README.md`
- `package/LICENSE`
- `package/.env.example`
- `package/PACKAGE_README.md`
- `package/package.json`

### 3. Test in Another Project

Create a test Playwright project:

```bash
# In a different directory
mkdir test-ai-analyzer
cd test-ai-analyzer
npm init -y
npm install --save-dev @playwright/test

# Install your local package
npm install ../path/to/sitecore-playwright-utf-aianalysis-1.0.0.tgz
```

Test configuration:

```typescript
// playwright.config.ts
import { defineConfig } from '@playwright/test';
import AIAnalyzerReporter from 'sitecore-playwright-utf-aianalysis/reporter';

export default defineConfig({
  reporter: [
    ['list'],
    [AIAnalyzerReporter, {
      apiKey: process.env.ANTHROPIC_API_KEY
    }]
  ]
});
```

Run tests:

```bash
npx playwright test
```

Verify:
- Reporter loads without errors
- AI analysis runs (if tests fail)
- Output files are created
- No import errors

### 4. Version Management

Update version before publishing:

```bash
# Patch release (1.0.0 → 1.0.1)
npm version patch

# Minor release (1.0.0 → 1.1.0)
npm version minor

# Major release (1.0.0 → 2.0.0)
npm version major
```

This updates package.json and creates a git tag.

### 5. Login to npm

```bash
npm login
```

Enter:
- **Username**: Your npm username
- **Password**: Your npm password
- **Email**: Your email
- **OTP**: Two-factor code (if enabled)

Verify login:

```bash
npm whoami
```

### 6. Dry Run

Test publishing without actually publishing:

```bash
npm publish --dry-run
```

Review the output:
- Files to be published
- Package size
- Any warnings or errors

### 7. Publish to npm

```bash
# For public package
npm publish --access public

# For scoped package (if using @sitecore scope)
npm publish --access public
```

If successful, you'll see:

```
+ sitecore-playwright-utf-aianalysis@1.0.0
```

### 8. Verify Publication

1. Visit [npmjs.com/package/sitecore-playwright-utf-aianalysis](https://www.npmjs.com/package/sitecore-playwright-utf-aianalysis)
2. Check package details are correct
3. Verify README displays properly

Test installation:

```bash
npm install sitecore-playwright-utf-aianalysis
```

## Post-Publishing

### 1. Tag Release on GitHub

```bash
git tag -a v1.0.0 -m "Release version 1.0.0"
git push origin v1.0.0
```

### 2. Create GitHub Release

1. Go to GitHub repository
2. Click "Releases" → "Create a new release"
3. Select tag `v1.0.0`
4. Add release notes:

```markdown
## Version 1.0.0

### Features
- AI-powered test failure analysis using Claude
- Screenshot analysis capabilities
- Cost tracking and budget management
- Multiple output formats (JSON, HTML, CSV)
- Monocart reporter integration

### Installation
\`\`\`bash
npm install --save-dev sitecore-playwright-utf-aianalysis
\`\`\`

See [npm package](https://www.npmjs.com/package/sitecore-playwright-utf-aianalysis) for details.
```

### 3. Update Documentation

Update main README.md with installation instructions:

```markdown
## Installation

\`\`\`bash
npm install --save-dev sitecore-playwright-utf-aianalysis
\`\`\`

See [PACKAGE_README.md](PACKAGE_README.md) for usage instructions.
```

### 4. Announce Release

- Post in relevant communities
- Update project documentation
- Notify team members

## Updating the Package

### For Bug Fixes (Patch)

```bash
# Fix the bug in src/
npm run build
npm version patch
npm publish
git push && git push --tags
```

### For New Features (Minor)

```bash
# Add feature in src/
npm run build
npm test
npm version minor
npm publish
git push && git push --tags
```

### For Breaking Changes (Major)

```bash
# Make breaking changes
# Update migration guide
npm run build
npm test
npm version major
npm publish
git push && git push --tags
```

## Troubleshooting

### Permission Denied

```bash
npm login
npm publish --access public
```

### Package Name Conflict

If name is taken, use scoped package:

```json
{
  "name": "@sitecore/playwright-utf-aianalysis"
}
```

### 402 Payment Required

Scoped packages require npm Pro unless published as public:

```bash
npm publish --access public
```

### Build Errors

```bash
npm run clean
rm -rf node_modules package-lock.json
npm install
npm run build
```

### TypeScript Errors

Check tsconfig.json:
- `declaration: true` is set
- `outDir` points to `./dist`
- `rootDir` points to `./src`

## Unpublishing (Emergency Only)

```bash
# Unpublish specific version (within 72 hours)
npm unpublish sitecore-playwright-utf-aianalysis@1.0.0

# Unpublish entire package (within 72 hours)
npm unpublish sitecore-playwright-utf-aianalysis --force
```

**Warning**: Unpublishing is permanent and can break dependent projects.

## CI/CD Integration (Optional)

### GitHub Actions

Create `.github/workflows/publish.yml`:

```yaml
name: Publish Package

on:
  release:
    types: [created]

jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
          registry-url: 'https://registry.npmjs.org'
      - run: npm install
      - run: npm run build
      - run: npm test
      - run: npm publish --access public
        env:
          NODE_AUTH_TOKEN: ${{secrets.NPM_TOKEN}}
```

Add `NPM_TOKEN` secret in GitHub repository settings.

## Package Maintenance

### Regular Updates

1. **Dependencies**: Update monthly
   ```bash
   npm outdated
   npm update
   ```

2. **Security**: Check weekly
   ```bash
   npm audit
   npm audit fix
   ```

3. **TypeScript**: Keep updated
   ```bash
   npm install --save-dev typescript@latest
   ```

4. **Playwright**: Match consumer versions
   ```bash
   npm install --save-dev @playwright/test@latest
   ```

### Deprecating Versions

```bash
npm deprecate sitecore-playwright-utf-aianalysis@1.0.0 "Please upgrade to 1.1.0"
```

## Resources

- [npm Publishing Guide](https://docs.npmjs.com/packages-and-modules/contributing-packages-to-the-registry)
- [Semantic Versioning](https://semver.org/)
- [npm CLI Documentation](https://docs.npmjs.com/cli/v9/commands)
- [TypeScript Declaration Files](https://www.typescriptlang.org/docs/handbook/declaration-files/publishing.html)
