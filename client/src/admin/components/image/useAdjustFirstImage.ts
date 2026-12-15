import { useEffect, useRef, useState } from 'react';

import { publicAssetUrl } from '@/lib/api';
import {
  isImageAdjustmentCancelled,
  originalImageFile,
  originalImageForPath,
  requestImageAdjustment,
  type ImageAdjustmentOptions,
} from './imageAdjustmentService';

/** The parts of a gallery picker selection this flow needs. */
type PickedAsset = {
  kind: string;
  label?: string;
  path: string;
};

type AdjustFirstImageOptions<K> = {
  /** Crop settings for the slot (usually an IMAGE_SLOTS entry). */
  adjustment: (key: K) => ImageAdjustmentOptions;
  /** Path of the image the slot shows now; empty when there is none. */
  currentPath: (key: K) => string | null | undefined;
  /** A chosen file that is not uploaded yet (shown instead of currentPath). */
  currentFile?: (key: K) => File | null | undefined;
  /** Put the adjusted image in the slot, usually by uploading it. */
  apply: (file: File, key: K) => unknown;
  /** A non-image gallery asset (a video) picked for the slot. */
  selectOther?: (asset: PickedAsset, key: K) => void;
  /** A non-image local file (a video) picked for the slot. */
  applyOtherFile?: (file: File, key: K) => unknown;
  onError?: (message: string) => void;
};

const IMAGE_PATH = /\/gallery-images\/|\.(avif|gif|jpe?g|png|webp)(\?|$)/i;
const VIDEO_PATH = /\/videos\/|\/gallery-videos\/|\.(m4v|mov|mp4|webm)(\?|$)/i;

/** Download an image already in the CMS, preferring its uncropped original. */
export async function imagePathToFile(path: string, name = 'current-image') {
  const remembered = originalImageForPath(path);
  if (remembered) return remembered;

  // Plain fetch: paths may be API files or images bundled with the site.
  const response = await fetch(publicAssetUrl(path));
  if (!response.ok) throw new Error('Failed to open the image.');
  const blob = await response.blob();
  const type =
    blob.type.startsWith('image/') || blob.type.startsWith('video/')
      ? blob.type
      : IMAGE_PATH.test(path)
        ? 'image/jpeg'
        : blob.type;
  const extension = type.startsWith('image/') ? type.split('/')[1] || 'jpg' : 'bin';
  return new File([blob], `${name}.${extension}`, { type });
}

/**
 * One flow for every "change image" control: open the cropper on the image the
 * slot already has, with "Choose another image" leading to the picker. A slot
 * with no image (or a video) opens the picker directly; whatever is picked
 * there goes through the cropper before it is applied.
 *
 * Spread `pickerProps` onto CoverImagePickerModal and call `open(key)` from the
 * slot's change button.
 */
export function useAdjustFirstImage<K = 'image'>(
  options: AdjustFirstImageOptions<K>,
) {
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });
  const [pickerKey, setPickerKey] = useState<K | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);

  function reportError(message: string) {
    optionsRef.current.onError?.(message);
  }

  async function adjust(file: File, key: K) {
    const { adjustment, apply } = optionsRef.current;
    setPickerKey(null);
    let adjusted: File;
    try {
      adjusted = await requestImageAdjustment(originalImageFile(file), {
        ...adjustment(key),
        onChooseAnother: () => setPickerKey(key),
      });
    } catch (error) {
      if (!isImageAdjustmentCancelled(error)) reportError('Failed to adjust the image.');
      return;
    }
    try {
      await apply(adjusted, key);
    } catch {
      reportError('Failed to apply the adjusted image.');
    }
  }

  async function open(key: K) {
    if (isPreparing) return;
    const { currentFile, currentPath } = optionsRef.current;

    const pendingFile = currentFile?.(key);
    if (pendingFile?.type.startsWith('image/')) {
      void adjust(pendingFile, key);
      return;
    }

    const path = currentPath(key);
    if (!path || VIDEO_PATH.test(path)) {
      setPickerKey(key);
      return;
    }

    setIsPreparing(true);
    const file = await imagePathToFile(path)
      .catch(() => null)
      .finally(() => setIsPreparing(false));

    // Videos and images that cannot be downloaded go straight to the picker.
    if (!file || !file.type.startsWith('image/')) {
      setPickerKey(key);
      return;
    }
    void adjust(file, key);
  }

  const pickerProps = {
    open: pickerKey !== null,
    onClose: () => setPickerKey(null),
    onSelect: (asset: PickedAsset) => {
      const key = pickerKey;
      if (key === null) return;
      if (asset.kind !== 'IMAGE') {
        setPickerKey(null);
        optionsRef.current.selectOther?.(asset, key);
        return;
      }

      setIsPreparing(true);
      imagePathToFile(asset.path, asset.label || 'gallery-image')
        .then((file) => {
          setIsPreparing(false);
          void adjust(file, key);
        })
        .catch(() => {
          setIsPreparing(false);
          reportError('Failed to open the selected image.');
        });
    },
    onSelectLocalFile: (file: File) => {
      const key = pickerKey;
      if (key === null) return;
      if (!file.type.startsWith('image/')) {
        const { applyOtherFile, apply } = optionsRef.current;
        setPickerKey(null);
        Promise.resolve((applyOtherFile ?? apply)(file, key)).catch(() => {
          reportError('Failed to apply the selected file.');
        });
        return;
      }
      void adjust(file, key);
    },
  };

  return { isPreparing, open, pickerKey, pickerProps };
}
