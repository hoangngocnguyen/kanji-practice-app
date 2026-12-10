import React, { useMemo } from 'react';

const DRAG_THRESHOLD_PX = 5;

export interface PointerTrackState {
  x: number;
  y: number;
  hadSelection: boolean;
}

export function hasActiveTextSelection(): boolean {
  if (typeof window === 'undefined') return false;
  const selection = window.getSelection();
  return Boolean(selection && !selection.isCollapsed && selection.toString().trim().length > 0);
}

/**
 * Checks whether a click inside a selectable container should be ignored because
 * the user dragged to select text, double/triple-clicked to select text, or
 * clicked once to clear an existing text selection.
 */
export function createSelectionSafePointerHandlers() {
  let pointerStart: PointerTrackState | null = null;

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pointerStart = {
      x: e.clientX,
      y: e.clientY,
      hadSelection: hasActiveTextSelection(),
    };
  };

  const onPointerCancel = () => {
    pointerStart = null;
  };

  const shouldSuppressClick = (e: React.MouseEvent): boolean => {
    const start = pointerStart;
    pointerStart = null;

    // Always allow keyboard-initiated clicks (e.detail === 0 when triggered via keyboard)
    if (e.detail === 0 && !start) {
      return false;
    }

    if (hasActiveTextSelection()) {
      return true;
    }

    if (start) {
      if (start.hadSelection) {
        return true;
      }
      const distance = Math.hypot(e.clientX - start.x, e.clientY - start.y);
      if (distance > DRAG_THRESHOLD_PX) {
        return true;
      }
    }

    return false;
  };

  return {
    onPointerDown,
    onPointerCancel,
    shouldSuppressClick,
  };
}

export function useSelectionSafePointer() {
  return useMemo(() => createSelectionSafePointerHandlers(), []);
}
