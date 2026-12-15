import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Crosshair, RotateCcw, RotateCw } from 'lucide-react';

import Button from '@/admin/components/ui/Button';
import Modal from '@/admin/components/ui/Modal';
import { markImageAdjusted } from './imageAdjustmentService';

type ImageCropModalProps = {
  aspectRatio: number;
  aspectRatioPresets?: boolean;
  file: File | null;
  heroLayoutPreview?: boolean;
  outputHeight: number;
  outputWidth: number;
  title: string;
  onCancel: () => void;
  onChooseAnother?: () => void;
  onApply: (file: File) => void;
};

const PREVIEW_WIDTH = 800;
const WORKSPACE_HEIGHT = 450;
const WORKSPACE_BACKGROUND = '#9F9F9F';
const OUTSIDE_CROP_OVERLAY = 'rgba(128, 128, 128, 0.45)';

function cropWindowSize(aspectRatio: number) {
  const maxWidth = PREVIEW_WIDTH * 0.82;
  const maxHeight = WORKSPACE_HEIGHT * 0.82;
  const width = Math.min(maxWidth, maxHeight * aspectRatio);
  return { width, height: width / aspectRatio };
}

const MAX_ZOOM = 3;
/** Canvas pixels one arrow click (or Shift+arrow key) moves the image. */
const NUDGE_STEP = 20;
/** Canvas pixels one plain arrow key press moves the image. */
const FINE_NUDGE_STEP = 5;
/**
 * When the image exactly fills the frame on an axis there is nothing to move;
 * an arrow press then zooms in until each side has this share of the frame spare.
 */
const AUTO_ZOOM_MARGIN = 0.06;

function clampPosition(value: number) {
  return Math.max(-1, Math.min(1, value));
}

/**
 * How far (in workspace canvas pixels) the image can move from centre on each
 * axis before an edge enters the crop frame. Position -1..1 maps onto this.
 */
function panRange(image: HTMLImageElement, cropRatio: number, zoom: number, rotation: number) {
  const crop = cropWindowSize(cropRatio);
  const swapsDimensions = rotation % 180 !== 0;
  const rotatedWidth = swapsDimensions ? image.naturalHeight : image.naturalWidth;
  const rotatedHeight = swapsDimensions ? image.naturalWidth : image.naturalHeight;
  const baseScale = Math.max(crop.width / rotatedWidth, crop.height / rotatedHeight);
  const baseWidth = rotatedWidth * baseScale;
  const baseHeight = rotatedHeight * baseScale;
  return {
    baseHeight,
    baseWidth,
    crop,
    x: Math.max(0, (baseWidth * zoom - crop.width) / 2),
    y: Math.max(0, (baseHeight * zoom - crop.height) / 2),
  };
}

/** "16:9", "9:16", "28:11"... for ratios that reduce to small whole numbers. */
function ratioLabel(ratio: number) {
  for (let height = 1; height <= 32; height += 1) {
    const width = ratio * height;
    if (Math.abs(width - Math.round(width)) < 0.01) return `${Math.round(width)}:${height}`;
  }
  return `${ratio.toFixed(2)}:1`;
}

function drawCroppedImage(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  zoom: number,
  positionX: number,
  positionY: number,
  rotation: number,
) {
  const context = canvas.getContext('2d');
  if (!context) return;

  const radians = (rotation * Math.PI) / 180;
  const swapsDimensions = rotation % 180 !== 0;
  const rotatedWidth = swapsDimensions ? image.naturalHeight : image.naturalWidth;
  const rotatedHeight = swapsDimensions ? image.naturalWidth : image.naturalHeight;
  const scale = Math.max(canvas.width / rotatedWidth, canvas.height / rotatedHeight) * zoom;
  const renderedWidth = rotatedWidth * scale;
  const renderedHeight = rotatedHeight * scale;
  const offsetX = positionX * Math.max(0, (renderedWidth - canvas.width) / 2);
  const offsetY = positionY * Math.max(0, (renderedHeight - canvas.height) / 2);

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#0f172a';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.save();
  context.translate(canvas.width / 2 + offsetX, canvas.height / 2 + offsetY);
  context.rotate(radians);
  context.drawImage(
    image,
    (-image.naturalWidth * scale) / 2,
    (-image.naturalHeight * scale) / 2,
    image.naturalWidth * scale,
    image.naturalHeight * scale,
  );
  context.restore();
}

function drawCropWorkspace(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  cropRatio: number,
  zoom: number,
  positionX: number,
  positionY: number,
  rotation: number,
) {
  const context = canvas.getContext('2d');
  if (!context) return;

  const crop = cropWindowSize(cropRatio);
  const cropX = (canvas.width - crop.width) / 2;
  const cropY = (canvas.height - crop.height) / 2;
  const radians = (rotation * Math.PI) / 180;
  const swapsDimensions = rotation % 180 !== 0;
  const rotatedWidth = swapsDimensions ? image.naturalHeight : image.naturalWidth;
  const rotatedHeight = swapsDimensions ? image.naturalWidth : image.naturalHeight;
  const scale = Math.max(crop.width / rotatedWidth, crop.height / rotatedHeight) * zoom;
  const renderedWidth = rotatedWidth * scale;
  const renderedHeight = rotatedHeight * scale;
  const offsetX = positionX * Math.max(0, (renderedWidth - crop.width) / 2);
  const offsetY = positionY * Math.max(0, (renderedHeight - crop.height) / 2);

  // Keep a neutral workspace behind the transformed image. The image itself
  // still uses the exact same transform as the exported crop.
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = WORKSPACE_BACKGROUND;
  context.fillRect(0, 0, canvas.width, canvas.height);

  // Draw the exact export transform so the crop window remains
  // pixel-consistent with the generated output.
  context.save();
  context.translate(canvas.width / 2 + offsetX, canvas.height / 2 + offsetY);
  context.rotate(radians);
  context.drawImage(
    image,
    (-image.naturalWidth * scale) / 2,
    (-image.naturalHeight * scale) / 2,
    image.naturalWidth * scale,
    image.naturalHeight * scale,
  );
  context.restore();

  // Semi-transparent gray overlay with a transparent cutout over the crop
  // frame (even-odd fill: outer rect minus inner rect).
  context.save();
  context.beginPath();
  context.rect(0, 0, canvas.width, canvas.height);
  context.rect(cropX, cropY, crop.width, crop.height);
  context.fillStyle = OUTSIDE_CROP_OVERLAY;
  context.fill('evenodd');
  context.restore();
}

export default function ImageCropModal({
  aspectRatio,
  aspectRatioPresets = false,
  file,
  heroLayoutPreview = false,
  outputHeight,
  outputWidth,
  title,
  onCancel,
  onChooseAnother,
  onApply,
}: ImageCropModalProps) {
  const workspaceCanvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{
    canvasScale: number;
    positionX: number;
    positionY: number;
    x: number;
    y: number;
  } | null>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [cropRatio, setCropRatio] = useState(aspectRatio);
  const [zoom, setZoom] = useState(1);
  const [positionX, setPositionX] = useState(0);
  const [positionY, setPositionY] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [isApplying, setIsApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cropWindow = cropWindowSize(cropRatio);
  const ratioChanged = Math.abs(cropRatio - aspectRatio) > 0.001;
  const finalOutputWidth = ratioChanged && cropRatio < 1 ? Math.round(outputWidth * cropRatio) : outputWidth;
  const finalOutputHeight = ratioChanged
    ? cropRatio < 1
      ? outputWidth
      : Math.round(outputWidth / cropRatio)
    : outputHeight;

  useEffect(() => {
    if (!file) return;

    const url = URL.createObjectURL(file);
    const nextImage = new Image();
    nextImage.onload = () => {
      setImage(nextImage);
      setError(null);
    };
    nextImage.onerror = () => setError('Image could not be opened. Please choose another file.');
    nextImage.src = url;

    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (workspaceCanvasRef.current && image) {
      drawCropWorkspace(
        workspaceCanvasRef.current,
        image,
        cropRatio,
        zoom,
        positionX,
        positionY,
        rotation,
      );
    }
  }, [cropRatio, image, positionX, positionY, rotation, zoom]);

  const range = image ? panRange(image, cropRatio, zoom, rotation) : null;
  const imageFitsFrame = Boolean(range && range.x < 1 && range.y < 1);

  /** Move the image by canvas pixels; zooms in a little first if there is no room. */
  function nudge(dx: number, dy: number) {
    if (!image) return;
    const current = panRange(image, cropRatio, zoom, rotation);
    let nextZoom = zoom;
    if (dx !== 0 && current.x < 1) {
      nextZoom = Math.max(nextZoom, (current.crop.width * (1 + 2 * AUTO_ZOOM_MARGIN)) / current.baseWidth);
    }
    if (dy !== 0 && current.y < 1) {
      nextZoom = Math.max(nextZoom, (current.crop.height * (1 + 2 * AUTO_ZOOM_MARGIN)) / current.baseHeight);
    }
    nextZoom = Math.min(MAX_ZOOM, Math.ceil(nextZoom * 100) / 100);
    const next = nextZoom === zoom ? current : panRange(image, cropRatio, nextZoom, rotation);

    if (nextZoom !== zoom) setZoom(nextZoom);
    if (dx !== 0 && next.x > 0) setPositionX((value) => clampPosition(value + dx / next.x));
    if (dy !== 0 && next.y > 0) setPositionY((value) => clampPosition(value + dy / next.y));
  }

  function centerImage() {
    setPositionX(0);
    setPositionY(0);
  }

  function reset() {
    setCropRatio(aspectRatio);
    setZoom(1);
    setPositionX(0);
    setPositionY(0);
    setRotation(0);
  }

  async function applyCrop() {
    if (!file || !image) return;
    setIsApplying(true);
    setError(null);

    try {
      const canvas = document.createElement('canvas');
      canvas.width = finalOutputWidth;
      canvas.height = finalOutputHeight;
      drawCroppedImage(canvas, image, zoom, positionX, positionY, rotation);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.92),
      );
      if (!blob) throw new Error('Failed to prepare the cropped image.');

      const baseName = file.name.replace(/\.[^.]+$/, '') || 'academic-image';
      onApply(markImageAdjusted(new File([blob], `${baseName}-adjusted.jpg`, { type: 'image/jpeg' })));
    } catch (cropError) {
      setError(cropError instanceof Error ? cropError.message : 'Failed to crop the image.');
    } finally {
      setIsApplying(false);
    }
  }

  return (
    <Modal
      closeDisabled={isApplying}
      open={Boolean(file)}
      size="lg"
      title={`Adjust ${title}`}
      onClose={onCancel}
    >
      <div className="grid gap-5">
        <div>
          <div className="flex items-center justify-center overflow-hidden rounded-lg border border-[#E2E8F0] bg-transparent p-3 sm:p-4">
            <div className="relative w-full max-w-[800px] overflow-hidden bg-transparent shadow-[0_8px_28px_rgba(15,23,42,0.16)] ring-1 ring-black/10">
              <canvas
                ref={workspaceCanvasRef}
                aria-label={`${title} crop preview`}
                className="block aspect-[16/9] h-auto w-full cursor-grab touch-none outline-none focus-visible:ring-2 focus-visible:ring-[#3C50E0] active:cursor-grabbing"
                height={WORKSPACE_HEIGHT}
                tabIndex={0}
                width={PREVIEW_WIDTH}
              onKeyDown={(event) => {
                const step = event.shiftKey ? NUDGE_STEP : FINE_NUDGE_STEP;
                const move = {
                  ArrowDown: [0, step],
                  ArrowLeft: [-step, 0],
                  ArrowRight: [step, 0],
                  ArrowUp: [0, -step],
                }[event.key];
                if (!move) return;
                event.preventDefault();
                nudge(move[0], move[1]);
              }}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                const bounds = event.currentTarget.getBoundingClientRect();
                dragRef.current = {
                  canvasScale: bounds.width > 0 ? PREVIEW_WIDTH / bounds.width : 1,
                  positionX,
                  positionY,
                  x: event.clientX,
                  y: event.clientY,
                };
              }}
              onPointerMove={(event) => {
                const drag = dragRef.current;
                if (!drag || !range) return;
                // Follow the pointer 1:1: convert screen pixels to canvas pixels,
                // then to the -1..1 position range for the current zoom.
                const dx = (event.clientX - drag.x) * drag.canvasScale;
                const dy = (event.clientY - drag.y) * drag.canvasScale;
                if (range.x > 0) setPositionX(clampPosition(drag.positionX + dx / range.x));
                if (range.y > 0) setPositionY(clampPosition(drag.positionY + dy / range.y));
              }}
              onPointerUp={() => { dragRef.current = null; }}
              onPointerCancel={() => { dragRef.current = null; }}
              onWheel={(event) => {
                if (!event.ctrlKey) return;
                event.preventDefault();
                const step = event.deltaY < 0 ? 0.1 : -0.1;
                setZoom((value) => Math.max(1, Math.min(MAX_ZOOM, Number((value + step).toFixed(2)))));
              }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 grid -translate-x-1/2 -translate-y-1/2 grid-cols-3 grid-rows-3 border-2 border-white shadow-[0_0_0_1px_rgba(15,23,42,0.35)]"
                style={{
                  width: `${(cropWindow.width / PREVIEW_WIDTH) * 100}%`,
                  height: `${(cropWindow.height / WORKSPACE_HEIGHT) * 100}%`,
                }}
              >
                {Array.from({ length: 9 }, (_, index) => (
                  <span
                    key={index}
                    className={`border-white/65 drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)] ${index % 3 !== 2 ? 'border-r' : ''} ${index < 6 ? 'border-b' : ''}`}
                  />
                ))}
              </div>
              {heroLayoutPreview ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden"
                  style={{
                    width: `${(cropWindow.width / PREVIEW_WIDTH) * 100}%`,
                    height: `${(cropWindow.height / WORKSPACE_HEIGHT) * 100}%`,
                  }}
                >
                  <div className="absolute inset-x-0 bottom-0 h-[42%] bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                  <div className="absolute bottom-[11%] left-[7%] right-[7%] border-t border-white/70 pt-3">
                    <div className="grid grid-cols-[28%_1fr] gap-5">
                      <div className="h-4 w-3/4 rounded bg-white/90" />
                      <div className="grid gap-2">
                        <div className="h-2 w-full rounded bg-white/75" />
                        <div className="h-2 w-4/5 rounded bg-white/75" />
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
          <p className="mt-2 text-xs text-[#64748B]">
            Drag the image, use the arrow buttons or the arrow keys to reposition. Hold Ctrl and scroll up/down to zoom.{' '}
            Output: {finalOutputWidth} × {finalOutputHeight} pixels.
            {aspectRatioPresets ? null : ` Ratio locked to ${ratioLabel(aspectRatio)} for this section.`}
          </p>
        </div>

        <div className="grid gap-2">
          {aspectRatioPresets ? (
            <div className="mb-2 grid gap-2">
              <span className="text-sm font-medium text-[#1C2434]">Auto crop</span>
              <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
                {[
                  { label: 'Original', ratio: aspectRatio },
                  { label: '16:9', ratio: 16 / 9 },
                  { label: '9:16', ratio: 9 / 16 },
                  { label: '1:1', ratio: 1 },
                  { label: '4:3', ratio: 4 / 3 },
                ].map((preset) => {
                  const selected = Math.abs(cropRatio - preset.ratio) < 0.001;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      className={`min-w-0 rounded-md border px-3 py-2 text-sm font-medium transition-colors sm:min-w-[72px] ${
                        selected
                          ? 'border-[#94A3B8] bg-[#E2E8F0]/70 text-[#334155]'
                          : 'border-[#CBD5E1] bg-transparent text-[#64748B] hover:border-[#94A3B8] hover:bg-[#F1F5F9]/70 hover:text-[#334155]'
                      }`}
                      onClick={() => {
                        setCropRatio(preset.ratio);
                        setZoom(1);
                        setPositionX(0);
                        setPositionY(0);
                      }}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
          <label className="grid gap-2 text-sm font-medium text-[#1C2434]">
            Zoom ({zoom.toFixed(2)}×)
            <input
              type="range"
              min="1"
              max={MAX_ZOOM}
              step="0.01"
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
            />
          </label>
          <div className="mt-2 grid gap-2">
            <span className="text-sm font-medium text-[#1C2434]">Position</span>
            <div className="flex flex-wrap items-center gap-2">
              {[
                { label: 'Move image left', icon: <ArrowLeft size={17} />, dx: -NUDGE_STEP, dy: 0 },
                { label: 'Move image up', icon: <ArrowUp size={17} />, dx: 0, dy: -NUDGE_STEP },
                { label: 'Move image down', icon: <ArrowDown size={17} />, dx: 0, dy: NUDGE_STEP },
                { label: 'Move image right', icon: <ArrowRight size={17} />, dx: NUDGE_STEP, dy: 0 },
              ].map((control) => (
                <Button
                  key={control.label}
                  aria-label={control.label}
                  disabled={!image}
                  iconOnly
                  title={control.label}
                  type="button"
                  variant="outline"
                  onClick={() => nudge(control.dx, control.dy)}
                >
                  {control.icon}
                </Button>
              ))}
              <Button
                className="h-10"
                disabled={!image || (positionX === 0 && positionY === 0)}
                title="Center the image in the frame"
                type="button"
                variant="outline"
                onClick={centerImage}
              >
                <Crosshair size={17} />
                Center
              </Button>
            </div>
            {imageFitsFrame ? (
              <p className="text-xs text-[#64748B]">
                The image fills the frame exactly. Zoom in, or press an arrow, to make room to move it.
              </p>
            ) : null}
          </div>
        </div>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <div className="flex flex-wrap justify-between gap-3">
          <div className="flex gap-2">
            <Button
              aria-label="Rotate left"
              title="Rotate left"
              type="button"
              variant="outline"
              onClick={() => setRotation((value) => (value + 270) % 360)}
            >
              <RotateCcw size={17} />
            </Button>
            <Button
              aria-label="Rotate right"
              title="Rotate right"
              type="button"
              variant="outline"
              onClick={() => setRotation((value) => (value + 90) % 360)}
            >
              <RotateCw size={17} />
            </Button>
            <Button type="button" variant="outline" onClick={reset}>Reset</Button>
            {onChooseAnother ? (
              <Button type="button" variant="outline" onClick={onChooseAnother}>
                Choose another image
              </Button>
            ) : null}
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" disabled={isApplying} onClick={onCancel}>Cancel</Button>
            <Button type="button" disabled={!image || isApplying} onClick={() => void applyCrop()}>
              {isApplying ? 'Preparing...' : 'Apply & Upload'}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
