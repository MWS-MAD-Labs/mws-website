import { useCallback, useEffect, useState, type ReactNode } from 'react';

import ImageCropModal from './ImageCropModal';
import {
  ImageAdjustmentCancelledError,
  registerImageAdjustmentHandler,
  type ImageAdjustmentOptions,
} from './imageAdjustmentService';

type PendingAdjustment = {
  file: File;
  options: ImageAdjustmentOptions;
  resolve: (file: File) => void;
  reject: (reason?: unknown) => void;
};

export default function GlobalImageAdjustmentProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<PendingAdjustment | null>(null);
  const [sourceRatio, setSourceRatio] = useState(4 / 3);

  const receiveRequest = useCallback((request: PendingAdjustment) => {
    setPending(request);
    const url = URL.createObjectURL(request.file);
    const image = new Image();
    image.onload = () => {
      setSourceRatio(image.naturalWidth / image.naturalHeight || 4 / 3);
      URL.revokeObjectURL(url);
    };
    image.onerror = () => URL.revokeObjectURL(url);
    image.src = url;
  }, []);

  useEffect(() => {
    registerImageAdjustmentHandler(receiveRequest);
    return () => registerImageAdjustmentHandler(null);
  }, [receiveRequest]);

  const aspectRatio = pending?.options.aspectRatio ?? sourceRatio;
  const ratioLocked = Boolean(pending?.options.lockAspectRatio && pending.options.aspectRatio);
  const outputWidth = pending?.options.outputWidth ?? 1600;
  const outputHeight =
    pending?.options.outputHeight ?? Math.max(1, Math.round(outputWidth / aspectRatio));

  return (
    <>
      {children}
      <ImageCropModal
        key={pending ? `${pending.file.name}-${pending.file.lastModified}-${aspectRatio}` : 'closed'}
        file={pending?.file ?? null}
        aspectRatio={aspectRatio}
        aspectRatioPresets={!ratioLocked}
        outputWidth={outputWidth}
        outputHeight={outputHeight}
        title={pending?.options.title ?? 'Image'}
        onCancel={() => {
          pending?.reject(new ImageAdjustmentCancelledError());
          setPending(null);
        }}
        onChooseAnother={
          pending?.options.onChooseAnother
            ? () => {
                const chooseAnother = pending.options.onChooseAnother;
                pending.reject(new ImageAdjustmentCancelledError());
                setPending(null);
                chooseAnother?.();
              }
            : undefined
        }
        onApply={(file) => {
          pending?.resolve(file);
          setPending(null);
        }}
      />
    </>
  );
}
