import fs from 'fs/promises';
import path from 'path';
import { AnalysisResult } from '../../reporters/types/ai-analyzer.types';
import { CostSummary } from '../../utils/cost-tracker';
import { getAIAnalyzerConfig } from '../../config/ai-analyzer.config';
import { logger } from '../../utils/logger';

export interface StorageSummary {
  analysisResults: AnalysisResult[];
  costSummary: CostSummary;
  timestamp: string;
  totalFailures: number;
  analyzedFailures: number;
}

export class AnalysisStorageService {
  private static instance: AnalysisStorageService;
  private config = getAIAnalyzerConfig();

  private constructor() {}

  public static getInstance(): AnalysisStorageService {
    if (!AnalysisStorageService.instance) {
      AnalysisStorageService.instance = new AnalysisStorageService();
    }
    return AnalysisStorageService.instance;
  }

  public async initialize(): Promise<void> {
    try {
      await fs.mkdir(this.config.storage.outputDir, { recursive: true });
      logger.info(`Storage directory initialized: ${this.config.storage.outputDir}`);
    } catch (error) {
      logger.error('Failed to initialize storage directory', error);
      throw error;
    }
  }

  public async saveAnalysisResult(result: AnalysisResult): Promise<string> {
    if (!this.config.storage.saveIndividualAnalyses) {
      logger.debug('Individual analysis saving is disabled');
      return '';
    }

    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const sanitizedTitle = this.sanitizeFilename(result.testTitle);
      const filename = `${timestamp}_${sanitizedTitle}.json`;
      const filepath = path.join(this.config.storage.outputDir, filename);

      await fs.writeFile(filepath, JSON.stringify(result, null, 2), 'utf-8');

      logger.info(`Analysis result saved: ${filename}`);
      return filepath;
    } catch (error) {
      logger.error('Failed to save analysis result', error);
      throw error;
    }
  }

  public async saveAnalysisResults(results: AnalysisResult[]): Promise<string[]> {
    const savedPaths: string[] = [];

    for (const result of results) {
      try {
        const filepath = await this.saveAnalysisResult(result);
        if (filepath) {
          savedPaths.push(filepath);
        }
      } catch (error) {
        logger.error(`Failed to save analysis for test: ${result.testTitle}`, error);
      }
    }

    return savedPaths;
  }

  public async saveSummary(
    results: AnalysisResult[],
    costSummary: CostSummary,
    totalFailures: number
  ): Promise<string> {
    if (!this.config.storage.saveSummary) {
      logger.debug('Summary saving is disabled');
      return '';
    }

    try {
      const summary: StorageSummary = {
        analysisResults: results,
        costSummary,
        timestamp: new Date().toISOString(),
        totalFailures,
        analyzedFailures: results.length,
      };

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `summary_${timestamp}.json`;
      const filepath = path.join(this.config.storage.outputDir, filename);

      await fs.writeFile(filepath, JSON.stringify(summary, null, 2), 'utf-8');

      logger.info(`Summary saved: ${filename}`);
      return filepath;
    } catch (error) {
      logger.error('Failed to save summary', error);
      throw error;
    }
  }

  public async loadSummary(filepath: string): Promise<StorageSummary> {
    try {
      const content = await fs.readFile(filepath, 'utf-8');
      const summary: StorageSummary = JSON.parse(content);

      logger.info(`Summary loaded from: ${filepath}`);
      return summary;
    } catch (error) {
      logger.error(`Failed to load summary from: ${filepath}`, error);
      throw error;
    }
  }

  public async listSummaries(): Promise<string[]> {
    try {
      const files = await fs.readdir(this.config.storage.outputDir);
      const summaries = files
        .filter(file => file.startsWith('summary_') && file.endsWith('.json'))
        .map(file => path.join(this.config.storage.outputDir, file));

      logger.info(`Found ${summaries.length} summary files`);
      return summaries;
    } catch (error) {
      logger.error('Failed to list summaries', error);
      return [];
    }
  }

  public async cleanOldFiles(daysToKeep: number = 7): Promise<number> {
    try {
      const files = await fs.readdir(this.config.storage.outputDir);
      const now = Date.now();
      const maxAge = daysToKeep * 24 * 60 * 60 * 1000;
      let deletedCount = 0;

      for (const file of files) {
        const filepath = path.join(this.config.storage.outputDir, file);
        const stats = await fs.stat(filepath);
        const age = now - stats.mtimeMs;

        if (age > maxAge) {
          await fs.unlink(filepath);
          deletedCount++;
          logger.debug(`Deleted old file: ${file}`);
        }
      }

      logger.info(`Cleaned up ${deletedCount} old files (older than ${daysToKeep} days)`);
      return deletedCount;
    } catch (error) {
      logger.error('Failed to clean old files', error);
      return 0;
    }
  }

  private sanitizeFilename(filename: string): string {
    return filename
      .replace(/[^a-z0-9]/gi, '_')
      .replace(/_+/g, '_')
      .substring(0, 50);
  }

  public async exportAsCSV(results: AnalysisResult[]): Promise<string> {
    try {
      const headers = [
        'Test Title',
        'Test File',
        'Status',
        'Duration (ms)',
        'Category',
        'Confidence',
        'Root Cause',
        'Cost',
      ];

      const rows = results.map(result => [
        `"${this.escapeCsv(result.testTitle)}"`,
        `"${this.escapeCsv(result.testFile)}"`,
        result.status,
        result.duration.toString(),
        result.analysis?.category || 'N/A',
        result.analysis?.confidence || 'N/A',
        `"${this.escapeCsv(result.analysis?.rootCause || 'N/A')}"`,
        result.cost ? `$${result.cost.totalCost.toFixed(4)}` : 'N/A',
      ]);

      const csv = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `export_${timestamp}.csv`;
      const filepath = path.join(this.config.storage.outputDir, filename);

      await fs.writeFile(filepath, csv, 'utf-8');

      logger.info(`CSV export saved: ${filename}`);
      return filepath;
    } catch (error) {
      logger.error('Failed to export as CSV', error);
      throw error;
    }
  }

  private escapeCsv(value: string): string {
    return value.replace(/"/g, '""');
  }
}

export const analysisStorageService = AnalysisStorageService.getInstance();
