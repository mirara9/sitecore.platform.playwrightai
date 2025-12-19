import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  timeout: 30000,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,

  reporter: [
    ['list'],
    ['sitecore-playwright-utf-aianalysis/reporter', {
      apiKey: process.env.ANTHROPIC_API_KEY,
      model: process.env.AI_MODEL || 'claude-sonnet-4-20250514',
      maxCostPerRun: 1.0
    }], // AI-powered failure analysis (runs first)
    ['monocart-reporter', {
      name: 'Playwright Test Report with AI Analysis',
      outputFile: 'reports/monocart-report.html',
      attachmentPath: (currentPath: string) => currentPath,
      visitor: (data: any, metadata: any, collect: any) => {
        const fs = require('fs');
        const path = require('path');

        const escapeHtml = (text: string) => {
          if (!text) return '';
          const map: Record<string, string> = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
          };
          return text.replace(/[&<>"']/g, m => map[m]);
        };

        try {
          const aiJsonPath = path.resolve(process.cwd(), 'reports/json/ai-analysis.json');
          if (!fs.existsSync(aiJsonPath)) return data;

          const aiReport = JSON.parse(fs.readFileSync(aiJsonPath, 'utf-8'));
          const analysisMap = new Map();

          aiReport.failures.forEach((analysis: any) => {
            analysisMap.set(analysis.testTitle, analysis);
          });

          if (data.type === 'case' && data.status === 'failed') {
            const analysis = analysisMap.get(data.title);
            if (analysis) {
              const content = analysis.analysis;
              const confidence = typeof content.confidence === 'number'
                ? content.confidence
                : content.confidence === 'High' ? 0.9 : content.confidence === 'Medium' ? 0.7 : 0.5;

              // Extract different analysis components with multiple fallbacks
              const rootCause = content.root_cause || content.rootCause || content.summary || 'Analysis pending';
              const category = content.category || 'Unknown';
              const recommendations = Array.isArray(content.recommendations) && content.recommendations.length > 0
                ? content.recommendations
                : (Array.isArray(content.prevention) && content.prevention.length > 0 ? content.prevention : []);
              const suggestedFix = content.suggested_fix || content.suggestedFix || '';
              const detailedAnalysis = content.analysis || content.visualAnalysis || '';
              const prevention = Array.isArray(content.prevention) && content.prevention.length > 0 ? content.prevention : [];

              // Build AI analysis text without header
              let aiAnalysisText = `Root Cause: ${rootCause}
Category: ${category}
Confidence: ${typeof content.confidence === 'string' ? content.confidence : Math.round(confidence * 100) + '%'}`;

              // Add recommendations if available
              if (recommendations.length > 0) {
                aiAnalysisText += '\n\nRecommendations:\n';
                aiAnalysisText += recommendations.map((r, i) => `  ${i + 1}. ${String(r).trim()}`).join('\n');
              }

              // Add prevention tips if available and different from recommendations
              if (prevention.length > 0 && JSON.stringify(prevention) !== JSON.stringify(recommendations)) {
                aiAnalysisText += '\n\nPrevention:\n';
                aiAnalysisText += prevention.map((p, i) => `  ${i + 1}. ${String(p).trim()}`).join('\n');
              }

              // Add detailed analysis if available and meaningful
              if (detailedAnalysis && detailedAnalysis !== '[]' && detailedAnalysis !== 'See detailed analysis above') {
                aiAnalysisText += '\n\nDetailed Analysis:\n  ' + detailedAnalysis;
              }

              // Add suggested code fix section
              if (suggestedFix && suggestedFix.trim() && suggestedFix !== 'See recommendations') {
                // Check if it looks like actual code
                const isCode = suggestedFix.includes('await ') || suggestedFix.includes('const ') ||
                               suggestedFix.includes('function') || suggestedFix.includes('=>') ||
                               suggestedFix.includes('page.') || suggestedFix.includes('expect(') ||
                               suggestedFix.includes('test(') || suggestedFix.includes('//') ||
                               (suggestedFix.includes('{') && suggestedFix.includes('}'));

                const sectionTitle = isCode ? 'Suggested Code Fix:' : 'How to Fix:';
                aiAnalysisText += '\n\n' + sectionTitle + '\n';
                aiAnalysisText += suggestedFix.split('\n').map(line => '  ' + line).join('\n');
              }

              aiAnalysisText += '\n\nCost: $' + analysis.cost.toFixed(4) + ' | Model: ' + aiReport.model + ' | ' + new Date(analysis.timestamp).toLocaleString();

              // Add to logs as text (will appear as expandable section)
              if (!data.logs) {
                data.logs = [];
              }

              // Add with clear header
              data.logs.push('\n─────────────────────────────────────────────────');
              data.logs.push('AI ANALYSIS:');
              data.logs.push('─────────────────────────────────────────────────');
              data.logs.push(aiAnalysisText);
              data.logs.push('─────────────────────────────────────────────────');

              // Set structured data
              data.aiAnalysis = {
                summary: content.root_cause || content.rootCause || content.summary || 'Analysis completed',
                confidence: Math.round(confidence * 100),
                category: content.category || 'Unknown'
              };
            }
          }
        } catch (error) {
          console.error('Failed to inject AI analysis:', error);
        }

        return data;
      },
      columns: (defaultColumns: any) => {
        // Add AI Analysis summary column
        defaultColumns.push({
          id: 'aiAnalysis',
          name: 'AI Analysis',
          align: 'left',
          searchable: true,
          width: 400,
          formatter: function(value, rowItem, columnItem) {
            if (rowItem.type === 'case' && rowItem.aiAnalysis) {
              var ai = rowItem.aiAnalysis;
              return '<div style="padding:8px;background:#f0f7ff;border-left:4px solid #0969da;border-radius:4px;">' +
                '<div style="font-weight:600;margin-bottom:4px;font-size:13px;">' + ai.summary + '</div>' +
                '<div style="font-size:11px;color:#666;display:flex;gap:8px;">' +
                '<span style="background:#dafbe1;color:#1a7f37;padding:2px 8px;border-radius:10px;font-weight:600;">' + ai.confidence + '% Confidence</span>' +
                '<span style="background:#ddf4ff;color:#0969da;padding:2px 8px;border-radius:10px;font-weight:600;">' + ai.category + '</span>' +
                '</div>' +
                '</div>';
            }
            return '';
          }
        });
        return defaultColumns;
      }
    }]
  ],

  use: {
    baseURL: 'https://www.google.com',
    headless: true,
    viewport: { width: 1920, height: 1080 },
    actionTimeout: 10000,
    navigationTimeout: 30000,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  outputDir: './test-results',
});
