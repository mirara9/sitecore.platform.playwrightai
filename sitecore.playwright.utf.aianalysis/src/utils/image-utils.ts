import sharp from 'sharp';
import fs from 'fs/promises';
import { getAIAnalyzerConfig } from '../config/ai-analyzer.config';
import { logger } from './logger';

export interface ProcessedImage {
  base64: string;
  mediaType: string;
  originalSize: number;
  processedSize: number;
  compressionRatio: number;
}

export class ImageProcessor {
  private static instance: ImageProcessor;
  private config = getAIAnalyzerConfig();

  private constructor() {}

  public static getInstance(): ImageProcessor {
    if (!ImageProcessor.instance) {
      ImageProcessor.instance = new ImageProcessor();
    }
    return ImageProcessor.instance;
  }

  public async processImage(imagePath: string): Promise<ProcessedImage | null> {
    try {
      const imageBuffer = await fs.readFile(imagePath);
      const originalSize = imageBuffer.length;

      logger.debug(`Processing image: ${imagePath}`, {
        originalSize: `${(originalSize / 1024).toFixed(2)} KB`,
      });

      // Get image metadata
      const metadata = await sharp(imageBuffer).metadata();

      // Compress and convert to appropriate format
      let processedBuffer: Buffer;
      let mediaType: string;

      if (metadata.format === 'png') {
        processedBuffer = await sharp(imageBuffer)
          .png({
            quality: this.config.analysis.screenshotCompressionQuality,
            compressionLevel: 9,
          })
          .toBuffer();
        mediaType = 'image/png';
      } else {
        // Convert to JPEG for better compression
        processedBuffer = await sharp(imageBuffer)
          .jpeg({
            quality: this.config.analysis.screenshotCompressionQuality,
          })
          .toBuffer();
        mediaType = 'image/jpeg';
      }

      const processedSize = processedBuffer.length;

      // Check if processed image is still too large
      if (processedSize > this.config.analysis.maxImageSizeBytes) {
        logger.warn(`Image too large after compression: ${imagePath}`, {
          processedSize: `${(processedSize / 1024).toFixed(2)} KB`,
          maxSize: `${(this.config.analysis.maxImageSizeBytes / 1024).toFixed(2)} KB`,
        });

        // Try more aggressive compression
        const scaleFactor = Math.sqrt(
          this.config.analysis.maxImageSizeBytes / processedSize
        );

        const newWidth = Math.floor((metadata.width || 1920) * scaleFactor);

        processedBuffer = await sharp(imageBuffer)
          .resize(newWidth)
          .jpeg({ quality: 70 })
          .toBuffer();

        const finalSize = processedBuffer.length;

        if (finalSize > this.config.analysis.maxImageSizeBytes) {
          logger.error(`Unable to compress image below size limit: ${imagePath}`);
          return null;
        }

        logger.info(`Image resized and compressed to fit limit: ${imagePath}`, {
          finalSize: `${(finalSize / 1024).toFixed(2)} KB`,
        });
      }

      const base64 = processedBuffer.toString('base64');
      const compressionRatio = originalSize / processedSize;

      logger.debug(`Image processed successfully: ${imagePath}`, {
        originalSize: `${(originalSize / 1024).toFixed(2)} KB`,
        processedSize: `${(processedSize / 1024).toFixed(2)} KB`,
        compressionRatio: `${compressionRatio.toFixed(2)}x`,
      });

      return {
        base64,
        mediaType,
        originalSize,
        processedSize,
        compressionRatio,
      };
    } catch (error) {
      logger.error(`Failed to process image: ${imagePath}`, error);
      return null;
    }
  }

  public async processMultipleImages(
    imagePaths: string[]
  ): Promise<ProcessedImage[]> {
    const results = await Promise.all(
      imagePaths.map(path => this.processImage(path))
    );

    return results.filter((result): result is ProcessedImage => result !== null);
  }
}

export const imageProcessor = ImageProcessor.getInstance();
