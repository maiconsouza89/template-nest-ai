'use client';

import { MinusIcon, PlusIcon } from 'lucide-react';
import {
  useActionState,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
} from 'react';
import Cropper, {
  type Area,
  type MediaSize,
  type Point,
} from 'react-easy-crop';
import { DialogError } from '@/components/form/dialog-error';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Slider } from '@/components/ui/slider';
import { Spinner } from '@/components/ui/spinner';
import { cropImage } from './crop-image';
import { IMAGE_REFUSED } from './image-file';
import {
  type ImageKind,
  type ImageUploadAction,
  INITIAL_IMAGE_UPLOAD_STATE,
} from './image-kind';

// The frame, as a part of the side of the area: 260 of 300 in the frame
// of the design.
const FRAME = 260 / 300;
// The largest zoom, over the smallest.
const ZOOM_RANGE = 3;

/**
 * How each kind crops. A photo: the round frame, the image covering the
 * area, and so the frame, at any zoom, kept from leaving it. A logo: the
 * square frame, the image whole in it at the smallest zoom, free to move,
 * over the checkerboard of the transparency.
 */
const CROP = {
  photo: {
    cropShape: 'round',
    objectFit: 'cover',
    minZoom: 1,
    restrictPosition: true,
  },
  logo: {
    cropShape: 'rect',
    objectFit: 'contain',
    minZoom: FRAME,
    restrictPosition: false,
  },
} as const;

/** The side of `area`, kept as it changes: 0 before the layout. */
function useSide(area: HTMLDivElement | null) {
  const [side, setSide] = useState(0);
  useEffect(() => {
    if (!area) return;
    const observer = new ResizeObserver(([entry]) =>
      setSide(entry.contentRect.width),
    );
    observer.observe(area);
    return () => observer.disconnect();
  }, [area]);
  return side;
}

interface ImageCropDialogProps {
  kind: ImageKind;
  /** The URL of the file chosen. */
  src: string;
  open: boolean;
  title: string;
  /** The title of the alert of a refusal. */
  errorTitle: string;
  upload: ImageUploadAction;
  /** Closes the dialog: Cancelar, the close button or Escape. */
  onClose: () => void;
  /** Once the dialog closed, its animation over. */
  onClosed: () => void;
}

/**
 * The dialog that crops the image of `src`: the frame of the kind, the
 * zoom and, in the footer, Cancelar and Salvar. Salvar sends the square of
 * the frame, as `image`, to `upload`, and shows "Salvando…" while it waits,
 * when the dialog does not close. A refusal stays in the dialog; a success
 * redirects. Mount one for each file chosen: the crop, the zoom and the
 * refusal start over.
 */
export function ImageCropDialog({
  kind,
  src,
  open,
  title,
  errorTitle,
  upload,
  onClose,
  onClosed,
}: ImageCropDialogProps) {
  const crop = CROP[kind];
  const [state, formAction, sending] = useActionState(
    upload,
    INITIAL_IMAGE_UPLOAD_STATE,
  );
  const [cropping, startTransition] = useTransition();
  const pending = sending || cropping;
  const [position, setPosition] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState<number>(crop.minZoom);
  const [minZoom, setMinZoom] = useState<number>(crop.minZoom);
  // Whether the image loaded: Salvar waits for it.
  const [loaded, setLoaded] = useState(false);
  // Why the browser could not crop the file, before any call.
  const [cropError, setCropError] = useState<string>();
  // Measured after the dialog opened: the scale of its animation would
  // make the crop measure the area smaller than it is.
  const [settled, setSettled] = useState(false);
  const cropped = useRef<Area | null>(null);
  const zoomLabel = useId();
  const [area, setArea] = useState<HTMLDivElement | null>(null);
  const frame = Math.round(useSide(area) * FRAME);

  // A logo smaller than the area shows at its own size: the smallest zoom
  // is the one that fits it whole in the frame.
  const onMediaLoaded = useCallback(
    ({ width, height }: MediaSize) => {
      setLoaded(true);
      if (kind !== 'logo' || frame === 0) return;
      const fit = frame / Math.max(width, height);
      setMinZoom(fit);
      setZoom(fit);
    },
    [kind, frame],
  );

  const onCropComplete = useCallback((_: Area, pixels: Area) => {
    cropped.current = pixels;
  }, []);

  const save = () => {
    const pixels = cropped.current;
    if (!pixels) return;
    setCropError(undefined);
    startTransition(async () => {
      const image = await cropImage(src, pixels).catch(() => null);
      if (!image) return setCropError(IMAGE_REFUSED);
      const formData = new FormData();
      formData.set(
        'image',
        image,
        image.type === 'image/webp' ? 'image.webp' : 'image.png',
      );
      startTransition(() => formAction(formData));
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !pending) onClose();
      }}
      onOpenChangeComplete={(isOpen) => {
        if (isOpen) setSettled(true);
        else onClosed();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="sr-only">
            Arraste a imagem e ajuste o zoom para escolher o recorte.
          </DialogDescription>
        </DialogHeader>
        <DialogError title={errorTitle} error={cropError ?? state.error} />
        <div className="flex flex-col items-center gap-4">
          <div
            ref={setArea}
            data-slot="image-crop-area"
            data-kind={kind}
            className="relative aspect-square w-full max-w-75 overflow-hidden rounded-md bg-background data-[kind=logo]:bg-[repeating-conic-gradient(var(--muted)_0_25%,transparent_0_50%)] data-[kind=logo]:bg-size-[16px_16px]"
          >
            {settled && frame > 0 && (
              <Cropper
                image={src}
                crop={position}
                zoom={zoom}
                aspect={1}
                cropSize={{ width: frame, height: frame }}
                cropShape={crop.cropShape}
                objectFit={crop.objectFit}
                minZoom={minZoom}
                maxZoom={minZoom * ZOOM_RANGE}
                restrictPosition={crop.restrictPosition}
                showGrid={false}
                keyboardStep={8}
                onCropChange={setPosition}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
                onMediaLoaded={onMediaLoaded}
                mediaProps={{ onError: () => setCropError(IMAGE_REFUSED) }}
                style={{
                  containerStyle: { background: 'transparent' },
                  cropAreaStyle: {
                    border: '2px solid white',
                    color: 'rgb(0 0 0 / 0.8)',
                  },
                }}
              />
            )}
          </div>
          <div className="flex w-full items-center gap-3">
            <MinusIcon aria-hidden="true" className="size-4 shrink-0" />
            {/* The label of the group goes to the field of the thumb too. */}
            <span id={zoomLabel} className="sr-only">
              Zoom
            </span>
            <Slider
              aria-labelledby={zoomLabel}
              className="flex-1"
              // In a list: the Slider makes one thumb for each value.
              value={[zoom]}
              min={minZoom}
              max={minZoom * ZOOM_RANGE}
              step={0.01}
              onValueChange={(value) =>
                setZoom(Array.isArray(value) ? value[0] : value)
              }
            />
            <PlusIcon aria-hidden="true" className="size-4 shrink-0" />
          </div>
        </div>
        {/* Side by side on a phone too, as the frame of the design. */}
        <DialogFooter className="flex-row justify-end">
          <DialogClose
            render={<Button variant="outline" size="lg" />}
            disabled={pending}
          >
            Cancelar
          </DialogClose>
          <Button size="lg" onClick={save} disabled={pending || !loaded}>
            {pending && <Spinner />}
            {pending ? 'Salvando…' : 'Salvar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
