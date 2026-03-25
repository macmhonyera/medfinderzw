import * as FileSystem from 'expo-file-system';
import { api } from '@/lib/api';

export interface OcrResult {
  drugs: string[];
  rawText: string;
}

/**
 * Sends a prescription image to the backend OCR endpoint.
 * The backend uses Claude vision to extract drug names.
 *
 * @param imageUri  - Local file URI from expo-image-picker
 * @returns         - Array of drug name strings extracted from the prescription
 */
export async function scanPrescription(imageUri: string): Promise<OcrResult> {
  // Read the image as base64
  const base64 = await FileSystem.readAsStringAsync(imageUri, {
    encoding: 'base64',
  });

  // Detect mime type from extension
  const lower = imageUri.toLowerCase();
  let mediaType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif' = 'image/jpeg';
  if (lower.includes('.png'))  mediaType = 'image/png';
  if (lower.includes('.webp')) mediaType = 'image/webp';
  if (lower.includes('.gif'))  mediaType = 'image/gif';

  const res = await api.post<OcrResult>('/ocr/prescription', { image: base64, mediaType });
  return res.data;
}
