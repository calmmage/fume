import { Pause, Play } from "lucide-react";
import { useEffect, useRef } from "react";

export function RoomPlayback({
  paused,
  reason,
  onPause,
}: {
  paused: boolean;
  reason: string | null;
  onPause: (paused: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    if (!el || !paused) return;
    el.showModal();
    return () => el.close();
  }, [paused]);

  return (
    <>
      <button
        type="button"
        aria-label="Pause"
        title="Pause"
        onClick={() => onPause(true)}
        className="absolute top-[calc(max(1rem,env(safe-area-inset-top))+3.25rem)] right-[max(1rem,env(safe-area-inset-right))] z-30 flex size-11 items-center justify-center rounded-[6px] border border-border bg-surface/70 text-fg backdrop-blur-sm transition-colors hover:bg-surface active:scale-95"
      >
        <Pause aria-hidden className="size-4" />
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="pause-title"
        onCancel={(event) => {
          event.preventDefault();
          onPause(false);
        }}
        className="m-auto max-w-[calc(100%-2rem)] rounded-[6px] border border-border bg-surface/95 p-5 text-center font-sans text-sm text-fg backdrop:bg-black/40"
      >
        <p id="pause-title">{reason ?? "Room paused"}</p>
        <button
          type="button"
          onClick={() => onPause(false)}
          className="mx-auto mt-4 flex h-11 items-center gap-2 rounded-[6px] bg-fg px-4 text-bg transition-opacity hover:opacity-90 active:scale-95"
        >
          <Play aria-hidden className="size-4" />
          Resume room
        </button>
      </dialog>
    </>
  );
}
