import type React from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import { RECORD_PREVIEW_CLOSE_DELAY_MS, RECORD_PREVIEW_OPEN_DELAY_MS } from '../constants';

/**
 * Hover/focus timing of a D365 preview card: opens after a short rest, stays open
 * while the pointer is on the card, closes on leave, typing or Esc.
 */
export function usePreviewHover() {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const openTimer = useRef<number | undefined>(undefined);
  const closeTimer = useRef<number | undefined>(undefined);
  const id = useId();

  useEffect(
    () => () => {
      window.clearTimeout(openTimer.current);
      window.clearTimeout(closeTimer.current);
    },
    []
  );

  const clearTimers = () => {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
  };
  const scheduleOpen = (element: HTMLElement) => {
    clearTimers();
    openTimer.current = window.setTimeout(() => {
      // An open dropdown list owns the space under the field.
      if (element.querySelector('[aria-expanded="true"]')) return;
      setAnchor(element);
    }, RECORD_PREVIEW_OPEN_DELAY_MS);
  };
  const scheduleClose = () => {
    clearTimers();
    closeTimer.current = window.setTimeout(() => setAnchor(null), RECORD_PREVIEW_CLOSE_DELAY_MS);
  };
  const close = () => {
    clearTimers();
    setAnchor(null);
  };

  /** Spread on the element that wraps the previewed value. */
  const triggerProps = {
    'aria-describedby': anchor ? id : undefined,
    onMouseEnter: (event: React.MouseEvent<HTMLElement>) => scheduleOpen(event.currentTarget),
    onMouseLeave: scheduleClose,
    onFocus: (event: React.FocusEvent<HTMLElement>) => scheduleOpen(event.currentTarget),
    onBlur: close,
    onKeyDown: (event: React.KeyboardEvent) => {
      // Typing, opening a list or Esc hides the preview; Tab leaves via blur.
      if (event.key !== 'Tab' && event.key !== 'Shift') close();
    },
  };

  /** Spread on the card so moving the pointer onto it keeps it open. */
  const cardProps = {
    onMouseEnter: () => window.clearTimeout(closeTimer.current),
    onMouseLeave: scheduleClose,
  };

  return { id, anchor, open: anchor !== null, triggerProps, cardProps };
}
