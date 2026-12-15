export type ImageAdjustmentOptions = {
  bypass?: boolean;
  title?: string;
  aspectRatio?: number;
  /**
   * The slot only displays this exact ratio: open the cropper on it and hide the
   * other ratio presets. Ignored when no aspectRatio is given.
   */
  lockAspectRatio?: boolean;
  outputWidth?: number;
  outputHeight?: number;
  /**
   * Shows a "Choose another image" button in the cropper. Pressing it rejects
   * the request (as cancelled) and then calls this, e.g. to open a picker.
   */
  onChooseAnother?: () => void;
};

type AdjustmentRequest = {
  file: File;
  options: ImageAdjustmentOptions;
  resolve: (file: File) => void;
  reject: (reason?: unknown) => void;
};

/** The person closed the cropper or went to choose another image. */
export class ImageAdjustmentCancelledError extends Error {
  constructor() {
    super('Image adjustment cancelled.');
    this.name = 'ImageAdjustmentCancelledError';
  }
}

export function isImageAdjustmentCancelled(error: unknown) {
  return error instanceof ImageAdjustmentCancelledError;
}

let requestHandler: ((request: AdjustmentRequest) => void) | null = null;
const adjustedFiles = new WeakSet<File>();
/** Cropped file -> the uncropped file it was made from. */
const sourceFiles = new WeakMap<File, File>();
/**
 * Uploaded image path -> the uncropped file behind it, for this browser session,
 * so adjusting an image again starts from the full original instead of
 * cropping the previous crop.
 */
const originalsByPath = new Map<string, File>();
const MAX_REMEMBERED_ORIGINALS = 20;

export function registerImageAdjustmentHandler(
  handler: ((request: AdjustmentRequest) => void) | null,
) {
  requestHandler = handler;
}

export function markImageAdjusted(file: File) {
  adjustedFiles.add(file);
  return file;
}

/** The uncropped file a cropped file came from, or the file itself. */
export function originalImageFile(file: File) {
  return sourceFiles.get(file) ?? file;
}

/** Remember the uncropped original of a file that was uploaded to `path`. */
export function rememberUploadedImage(path: string, file: File) {
  const original = sourceFiles.get(file);
  if (!path || !original) return;
  originalsByPath.delete(path);
  originalsByPath.set(path, original);
  while (originalsByPath.size > MAX_REMEMBERED_ORIGINALS) {
    const oldest = originalsByPath.keys().next().value;
    if (oldest === undefined) break;
    originalsByPath.delete(oldest);
  }
}

export function originalImageForPath(path: string) {
  return originalsByPath.get(path) ?? null;
}

export function requestImageAdjustment(
  file: File,
  options: ImageAdjustmentOptions = {},
): Promise<File> {
  if (options.bypass || adjustedFiles.has(file) || !file.type.startsWith('image/')) {
    return Promise.resolve(file);
  }
  if (!requestHandler) return Promise.resolve(file);
  const handler = requestHandler;

  return new Promise<File>((resolve, reject) => {
    handler({
      file,
      options,
      resolve: (adjusted) => {
        sourceFiles.set(adjusted, originalImageFile(file));
        resolve(adjusted);
      },
      reject,
    });
  });
}
