import { useLayoutEffect } from 'react';

// Must match `grid-auto-rows` on `.is-masonry` grids (styles/lists.css).
const ROW_UNIT = 8;
const NESTED_GRID = '.folder-children';

/**
 * Packs cards in the lists grid (and folder grids inside it) like masonry:
 * each card spans as many small rows as its height needs, so a short card no
 * longer leaves a hole beside a tall one. DOM order stays the visual order, so
 * drag-reordering still means what it shows. The grids carry `is-masonry`.
 */
export default function useMasonry(rootRef, enabled) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || !enabled || typeof ResizeObserver === 'undefined') return undefined;

    const grids = () => [root, ...root.querySelectorAll(NESTED_GRID)];
    const cells = () => grids().flatMap((grid) => [...grid.children]);

    const place = (cell) => {
      const grid = cell.parentElement;
      if (!grid) return;
      // Row gap is 0 in masonry mode; the column gap is reused as vertical spacing.
      const gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
      // offsetHeight ignores drag transforms (dnd-kit scales cards while sorting).
      const span = Math.max(1, Math.ceil((cell.offsetHeight + gap) / ROW_UNIT));
      const value = `span ${span}`;
      if (cell.style.gridRowEnd !== value) cell.style.gridRowEnd = value;
    };

    const resizeObserver = new ResizeObserver((entries) => {
      entries.forEach((entry) => place(entry.target));
    });
    const observeAll = () => {
      resizeObserver.disconnect();
      cells().forEach((cell) => resizeObserver.observe(cell));
    };

    // Lists added, removed, reordered, or a folder opened: re-observe the cells.
    const isGridChange = (m) =>
      m.target === root || m.target.matches?.(NESTED_GRID) || m.target.classList?.contains('folder-section');
    const mutationObserver = new MutationObserver((mutations) => {
      if (mutations.some(isGridChange)) observeAll();
    });
    mutationObserver.observe(root, { childList: true, subtree: true });
    observeAll();

    return () => {
      mutationObserver.disconnect();
      resizeObserver.disconnect();
      cells().forEach((cell) => cell.style.removeProperty('grid-row-end'));
    };
  }, [rootRef, enabled]);
}
