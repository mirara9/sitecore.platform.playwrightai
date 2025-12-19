import path from 'path';
import { FailureData } from '../../reporters/types/ai-analyzer.types';
import { imageProcessor, ProcessedImage } from '../../utils/image-utils';
import { getAIAnalyzerConfig } from '../../config/ai-analyzer.config';
import { logger } from '../../utils/logger';

export class AttachmentProcessorService {
  private static instance: AttachmentProcessorService;
  private config = getAIAnalyzerConfig();

  private constructor() {}

  public static getInstance(): AttachmentProcessorService {
    if (!AttachmentProcessorService.instance) {
      AttachmentProcessorService.instance = new AttachmentProcessorService();
    }
    return AttachmentProcessorService.instance;
  }

  public async processFailureAttachments(
    failure: FailureData
  ): Promise<ProcessedImage[]> {
    if (!failure.attachments || failure.attachments.length === 0) {
      logger.debug(`No attachments found for test: ${failure.testTitle}`);
      return [];
    }

    logger.info(`Processing attachments for test: ${failure.testTitle}`, {
      attachmentCount: failure.attachments.length,
    });

    // Filter for image attachments
    const imageAttachments = failure.attachments.filter(att =>
      this.isImageAttachment(att.contentType)
    );

    if (imageAttachments.length === 0) {
      logger.debug(`No image attachments found for test: ${failure.testTitle}`);
      return [];
    }

    // Limit to max screenshots per failure
    const attachmentsToProcess = imageAttachments.slice(
      0,
      this.config.analysis.maxScreenshotsPerFailure
    );

    if (imageAttachments.length > attachmentsToProcess.length) {
      logger.info(
        `Limited screenshots to ${this.config.analysis.maxScreenshotsPerFailure} out of ${imageAttachments.length}`
      );
    }

    // Process images
    const imagePaths = attachmentsToProcess
      .map(att => att.path)
      .filter((path): path is string => path !== undefined);

    const processedImages = await imageProcessor.processMultipleImages(imagePaths);

    logger.info(`Processed ${processedImages.length} screenshots for test: ${failure.testTitle}`);

    return processedImages;
  }

  public async processMultipleFailures(
    failures: FailureData[]
  ): Promise<Map<string, ProcessedImage[]>> {
    const results = new Map<string, ProcessedImage[]>();

    logger.info(`Processing attachments for ${failures.length} failures`);

    for (const failure of failures) {
      const testKey = `${failure.testFile}::${failure.testTitle}`;
      const processedImages = await this.processFailureAttachments(failure);
      results.set(testKey, processedImages);
    }

    const totalImages = Array.from(results.values()).reduce(
      (sum, images) => sum + images.length,
      0
    );

    logger.info(`Processed total of ${totalImages} images across ${failures.length} failures`);

    return results;
  }

  private isImageAttachment(contentType: string): boolean {
    return (
      contentType.startsWith('image/') &&
      (contentType.includes('png') ||
        contentType.includes('jpeg') ||
        contentType.includes('jpg') ||
        contentType.includes('webp'))
    );
  }

  public extractScreenshotPaths(failure: FailureData): string[] {
    if (!failure.attachments) {
      return [];
    }

    return failure.attachments
      .filter(att => this.isImageAttachment(att.contentType))
      .map(att => att.path)
      .filter((path): path is string => path !== undefined);
  }

  public getAttachmentSummary(failure: FailureData): {
    total: number;
    screenshots: number;
    videos: number;
    traces: number;
    other: number;
  } {
    if (!failure.attachments) {
      return { total: 0, screenshots: 0, videos: 0, traces: 0, other: 0 };
    }

    const summary = {
      total: failure.attachments.length,
      screenshots: 0,
      videos: 0,
      traces: 0,
      other: 0,
    };

    for (const att of failure.attachments) {
      if (this.isImageAttachment(att.contentType)) {
        summary.screenshots++;
      } else if (att.contentType.includes('video')) {
        summary.videos++;
      } else if (att.name.includes('trace') || att.contentType.includes('zip')) {
        summary.traces++;
      } else {
        summary.other++;
      }
    }

    return summary;
  }
}

export const attachmentProcessorService = AttachmentProcessorService.getInstance();
