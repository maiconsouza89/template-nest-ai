'use client';

import { Trash2Icon, UploadIcon } from 'lucide-react';
import {
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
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
  /** The button with one: "Trocar foto". */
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
  /** Whether the account may change the image: without, no buttons nor note. */
  editable?: boolean;
  /** What shows in place of the buttons when it may not. */
  notice?: React.ReactNode;
}

type ActionsProps = Omit<ImageUploadBlockProps, 'avatar' | 'imageUrl'> & {
  hasImage: boolean;
};

const NO_JAVASCRIPT =
  'Para enviar uma imagem, ligue o JavaScript do navegador.';

const subscribe = () => () => {};

/** Whether React hydrated the page: `false` in the HTML of the server. */
const useHydrated = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

/**
 * The block of the image over the form of the name: the avatar and, by
 * the image, "Enviar foto", or "Trocar foto" and "Remover", with the note
 * of the files taken. A file the browser refuses shows its error in place
 * of the note, and opens no dialog; one it takes opens the crop. Without
 * JavaScript the crop does not work: the buttons are not in the HTML of
 * the server, and the block asks for it. A success of the upload or of the
 * removal redirects with a new image: the buttons start over, the dialog
 * closed and no error.
 */
export function ImageUploadBlock({
  avatar,
  imageUrl,
  ...actions
}: ImageUploadBlockProps) {
  return (
    <div data-slot="image-upload" className="flex items-center gap-4">
      <div className="shrink-0">{avatar}</div>
      <ImageActions
        key={imageUrl ?? ''}
        hasImage={imageUrl !== null}
        {...actions}
      />
    </div>
  );
}

function ImageActions({
  kind,
  hasImage,
  labels,
  upload,
  remove,
  editable = true,
  notice,
}: ActionsProps) {
  const hydrated = useHydrated();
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

  if (!editable) {
    return notice && <p className="text-xs text-muted-foreground">{notice}</p>;
  }
  if (!hydrated) {
    return (
      <noscript>
        <p className="text-xs text-muted-foreground">{NO_JAVASCRIPT}</p>
      </noscript>
    );
  }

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

  const error = refused ? IMAGE_REFUSED : removal.error;

  return (
    <div className="flex min-w-0 flex-col items-start gap-2">
      <form action={removeAction} className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          aria-describedby={noteId}
          disabled={removing}
          onClick={() => input.current?.click()}
        >
          <UploadIcon />
          {hasImage ? labels.change : labels.send}
        </Button>
        {hasImage && (
          <Button type="submit" variant="ghost" disabled={removing}>
            {removing ? <Spinner /> : <Trash2Icon />}
            Remover
          </Button>
        )}
      </form>
      <input
        ref={input}
        type="file"
        accept={IMAGE_TYPES.join(',')}
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={choose}
      />
      <p
        id={noteId}
        aria-live="polite"
        className={
          error ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'
        }
      >
        {error ?? IMAGE_NOTE}
      </p>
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
  );
}
