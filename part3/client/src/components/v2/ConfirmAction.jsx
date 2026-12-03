// A button that asks before it acts, in place, without a browser dialog.
// The first click shows the question with "Yes" and "Keep" buttons; focus
// moves to "Yes", Escape or "Keep" puts it back on the button.
//
//   <ConfirmAction
//     prompt="Leave game #12? Your spot opens for someone else."
//     confirmLabel="Yes, leave" onConfirm={() => leave(12)}
//     busy={busy} busyLabel="Leaving…">
//     <Icon icon={LogOut} tone="label" size="16px" />Leave
//   </ConfirmAction>
import { useEffect, useId, useRef, useState } from 'react';
import { cn } from '@/lib/utils.js';
import Button from './Button.jsx';

export default function ConfirmAction({
  children,
  prompt,
  confirmLabel = 'Yes',
  cancelLabel = 'Keep it',
  onConfirm,
  busy = false,
  busyLabel,
  variant = 'danger',
  confirmVariant,
  size = 'sm',
  disabled = false,
  className,
}) {
  const [asking, setAsking] = useState(false);
  const trigger = useRef(null);
  const yes = useRef(null);
  const returnFocus = useRef(false);
  const promptId = useId();

  useEffect(() => {
    if (asking) yes.current?.focus();
    else if (returnFocus.current) trigger.current?.focus();
    returnFocus.current = false;
  }, [asking]);

  function cancel() {
    returnFocus.current = true;
    setAsking(false);
  }

  if (!asking) {
    return (
      <Button ref={trigger} variant={variant} size={size} disabled={disabled || busy} onClick={() => setAsking(true)} className={className}>
        {busy && busyLabel ? busyLabel : children}
      </Button>
    );
  }

  return (
    <div
      role="group"
      aria-labelledby={promptId}
      onKeyDown={(event) => { if (event.key === 'Escape') cancel(); }}
      className={cn('flex max-w-[34ch] flex-col gap-2 rounded-xl border border-line bg-surface-2 p-2.5 dark:bg-surface-3', className)}
    >
      <p id={promptId} className="text-[13px] leading-snug font-medium text-foreground">{prompt}</p>
      <div className="flex flex-wrap gap-2">
        <Button
          ref={yes}
          variant={confirmVariant ?? (variant === 'danger' ? 'danger' : 'primary')}
          size="sm"
          onClick={() => { returnFocus.current = true; setAsking(false); onConfirm(); }}
        >
          {confirmLabel}
        </Button>
        <Button variant="quiet" size="sm" onClick={cancel}>{cancelLabel}</Button>
      </div>
    </div>
  );
}
