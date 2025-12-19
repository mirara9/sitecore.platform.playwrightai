import { TestCase, TestResult } from '@playwright/test/reporter';

export type AnalysisCategory =
  | 'timing'
  | 'selector'
  | 'network'
  | 'assertion'
  | 'environment'
  | 'unknown';

export interface FailureData {
  testId: string;
  testTitle: string;
  file: string;
  testFile: string;
  line: number;
  column?: number;
  duration: number;
  status: string;
  project: string;
  retries: number;
  retry: number;
  error: {
    message: string;
    stack?: string;
  };
  testCode?: string;
  pageObjectCode?: string;
  stdout: string[];
  stderr: string[];
  attachments: AttachmentData[];
  screenshots?: any[];
  steps?: any[];
  browserContext?: any;
}

export interface AttachmentData {
  name: string;
  path?: string;
  contentType: string;
  body?: Buffer;
  base64?: string;
  width?: number;
  height?: number;
}

export interface AIAnalysisResponse {
  summary: string;
  root_cause: string;
  analysis: string;
  suggested_fix: string;
  confidence: number;
  category: AnalysisCategory;
}

export interface AIAnalysis {
  testId: string;
  testTitle: string;
  file: string;
  line: number;
  analysis: AIAnalysisResponse;
  cost: number;
  duration: number;
  timestamp: string;
}

export interface AIAnalysisReport {
  timestamp: string;
  model: string;
  totalCost: number;
  failureCount: number;
  analyzedCount: number;
  failures: AIAnalysis[];
}

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  cacheCreationTokens?: number;
  cacheReadTokens?: number;
}

export interface CostBreakdown {
  inputCost: number;
  outputCost: number;
  cacheCreationCost?: number;
  cacheReadCost?: number;
  totalCost: number;
}

export interface AnalysisResult {
  testTitle: string;
  testFile: string;
  status: string;
  duration: number;
  retry: number;
  error: {
    message: string;
    stack?: string;
  };
  analysis: any;
  usage: TokenUsage;
  cost: CostBreakdown;
  timestamp: string;
  screenshots?: any[];
}
