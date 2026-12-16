import { useLayoutEffect, useRef } from 'react';
import type { ReactNode, KeyboardEvent } from 'react';

export default function ModalBackdrop({ children, onClose, receipt = false }: {
  children: ReactNode;
  onClose: () => void;
  receipt?: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const previous = document.activeElement;
    const dialog = container.current?.querySelector<HTMLElement>('[role="dialog"]');
    if (dialog) {
      dialog.tabIndex = -1;
      dialog.focus();
    }
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
    }
    if (event.key !== 'Tab') return;
    event.stopPropagation();
    const focusable = [...(container.current?.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), a[href], summary, [tabindex="0"]',
    ) ?? [])].filter((element) => element.getClientRects().length > 0);
    const first = focusable.at(0);
    const last = focusable.at(-1);
    if (!first || !last) {
      event.preventDefault();
    } else if (event.shiftKey && (document.activeElement === first || !focusable.includes(document.activeElement as HTMLElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return <div
    ref={container}
    className={receipt ? 'modal-backdrop receipt-backdrop' : 'modal-backdrop'}
    onKeyDown={onKeyDown}
    onMouseDown={(event) => {
      if (event.target !== event.currentTarget || receipt) return;
      event.preventDefault();
      onClose();
    }}
  >{children}</div>;
}
