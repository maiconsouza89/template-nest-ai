'use client';

import { CameraIcon } from 'lucide-react';
import {
  startTransition,
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { AVATAR_CELL, LINE_CELL } from '@/components/layout/area-header';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Spinner } from '@/components/ui/spinner';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useHydrated } from '@/hooks/use-hydrated';
import { cn } from 'cn';
import { ImageCropDialog } from './image-crop-dialog';
import {
  IMAGE_NOTE,
  IMAGE_REFUSED,
  IMAGE_TYPES,
  isAcceptedImage,
} from './image-file';
import {
  type ImageKind,
  type ImageUploadAction,
  INITIAL_IMAGE_UPLOAD_STATE,
} from './image-kind';

/** The texts of a block, by its kind. */
export interface ImageUploadLabels {
  /** The button without an image: "Enviar foto". */
  send: string;
  /** The button with one, which opens the menu: "Alterar foto". */
  edit: string;
  /** The item of the menu that chooses another image: "Trocar foto". */
  change: string;
  /** The title of the dialog: "Recortar a foto". */
  cropTitle: string;
  /** The title of the alert of a refusal: "Não foi possível salvar a foto". */
  saveErrorTitle: string;
}

interface ImageUploadBlockProps {
  kind: ImageKind;
  /** The avatar, at the size `xl`, of 64px. */
  avatar: React.ReactNode;
  /** The URL of the image, `null` without one. */
  imageUrl: string | null;
  labels: ImageUploadLabels;
  /** Saves the crop, sent as `image`. */
  upload: ImageUploadAction;
  remove: ImageUploadAction;
  /** Whether the account may change the image: without, no button. */
  editable?: boolean;
  /** What the line under the name says when it may not. */
  notice?: React.ReactNode;
}

const NO_JAVASCRIPT =
  'Para enviar uma imagem, ligue o JavaScript do navegador.';

// The round button over the corner of the avatar, on the background as in
// both themes: 28px on the computer; 32px on a phone, with a touch area of
// 44px around it.
const AVATAR_BUTTON =
  'absolute right-0 bottom-0 size-8 rounded-full bg-background after:absolute after:-inset-1.5 md:size-7 md:after:hidden dark:bg-background dark:hover:bg-muted';

/**
 * The image of the header of an area, in two cells of its grid
 * (`area-header.ts`): the avatar, with the button over its corner, and the
 * line under the name. Without an image, the button "Enviar foto" chooses
 * a file; with one, "Alterar foto" opens the menu with "Trocar foto", which
 * chooses one, and "Remover", with no confirmation. The note of the files
 * taken is the tooltip and the description of the button. A file the
 * browser refuses, or a removal the API refuses, shows in the line, and
 * opens no dialog; a file it takes opens the crop. Without JavaScript the
 * crop does not work: the button is not in the HTML of the server, and the
 * line asks for it. A success of the upload or of the removal redirects
 * with a new image: the block starts over, the dialog closed and no error.
 * Not `editable`: the avatar alone, and `notice`, if any, in the line.
 */
export function ImageUploadBlock({
  imageUrl,
  ...props
}: ImageUploadBlockProps) {
  return (
    <ImageCells key={imageUrl ?? ''} hasImage={imageUrl !== null} {...props} />
  );
}

function ImageCells({
  kind,
  avatar,
  hasImage,
  labels,
  upload,
  remove,
  editable = true,
  notice,
}: Omit<ImageUploadBlockProps, 'imageUrl'> & { hasImage: boolean }) {
  const hydrated = useHydrated();
  // Where the menu and the tooltip open: by the avatar, inside the `main`.
  const cell = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const noteId = useId();
  const [refused, setRefused] = useState(false);
  // The URL of the file chosen: a new one for each, which mounts a new
  // dialog. It lives until the dialog closes, or the block goes.
  const [src, setSrc] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [removal, removeAction, removing] = useActionState(
    remove,
    INITIAL_IMAGE_UPLOAD_STATE,
  );

  useEffect(() => {
    if (!src) return;
    return () => URL.revokeObjectURL(src);
  }, [src]);

  const choose = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // The same file may be chosen again.
    event.target.value = '';
    if (!file) return;
    const accepted = isAcceptedImage(file);
    setRefused(!accepted);
    if (!accepted) return;
    setSrc(URL.createObjectURL(file));
    setOpen(true);
  };
  const pick = () => input.current?.click();
  const removeImage = () => startTransition(() => removeAction(new FormData()));

  const error = refused ? IMAGE_REFUSED : removal.error;
  const button = (
    <Button
      variant="outline"
      size="icon"
      className={AVATAR_BUTTON}
      aria-label={hasImage ? labels.edit : labels.send}
      aria-describedby={noteId}
      disabled={removing}
      onClick={hasImage ? undefined : pick}
    >
      {removing ? <Spinner /> : <CameraIcon />}
    </Button>
  );
  const tooltip = (
    <TooltipContent container={cell}>{IMAGE_NOTE}</TooltipContent>
  );

  return (
    <>
      <div ref={cell} data-slot="image-upload" className={AVATAR_CELL}>
        {avatar}
        {editable && hydrated && (
          <>
            {hasImage ? (
              <DropdownMenu>
                <Tooltip>
                  <TooltipTrigger
                    render={<DropdownMenuTrigger render={button} />}
                  />
                  {tooltip}
                </Tooltip>
                <DropdownMenuContent
                  container={cell}
                  align="start"
                  className="w-auto min-w-40 max-md:[&_[role=menuitem]]:min-h-11"
                >
                  <DropdownMenuItem onClick={pick}>
                    {labels.change}
                  </DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" onClick={removeImage}>
                    Remover
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Tooltip>
                <TooltipTrigger render={button} />
                {tooltip}
              </Tooltip>
            )}
            <span id={noteId} className="sr-only">
              {IMAGE_NOTE}
            </span>
            <input
              ref={input}
              type="file"
              accept={IMAGE_TYPES.join(',')}
              className="hidden"
              tabIndex={-1}
              aria-hidden="true"
              onChange={choose}
            />
          </>
        )}
        {src && (
          <ImageCropDialog
            key={src}
            kind={kind}
            src={src}
            open={open}
            title={labels.cropTitle}
            errorTitle={labels.saveErrorTitle}
            upload={upload}
            onClose={() => setOpen(false)}
            onClosed={() => setSrc(null)}
          />
        )}
      </div>
      <div
        data-slot="image-upload-line"
        aria-live="polite"
        className={cn(
          LINE_CELL,
          error ? 'text-destructive' : 'text-muted-foreground',
        )}
      >
        {!editable ? (
          notice
        ) : hydrated ? (
          error
        ) : (
          // In an element of its own, as it was before: the text
          // engine of Playwright skips the text right inside a
          // <noscript>.
          <noscript>
            <span>{NO_JAVASCRIPT}</span>
          </noscript>
        )}
      </div>
    </>
  );
}
