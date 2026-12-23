import { cardShapeFor, cardShapeVars, useNarrow, type ViewMode } from './layout';
import './content-card.css';

interface ContentCardSkeletonProps {
  /** Its place in the list. Not used for timing: placeholders appear with the page, all at once. */
  index?: number;
  viewMode?: ViewMode;
  /** Buttons the real cards will carry in the rows: five on your own page (edit, refetch, delete, copy, share), two on a shared one. A prototype's card has four. */
  actions?: 2 | 4 | 5;
}

/**
 * A card that has not loaded yet. Built from the same boxes as ContentCard, with the same classes
 * on each, so it is the card's size in both views and at every width. Change one, change the other.
 */
export function ContentCardSkeleton({ viewMode = 'grid', actions = 5 }: ContentCardSkeletonProps) {
  const shape = cardShapeFor(viewMode, useNarrow());
  const isList = viewMode === 'list';

  return (
    <div aria-hidden className="cc-card cc-card--skeleton" data-view={viewMode} style={{ borderRadius: shape.card, ...cardShapeVars(shape) }}>
      <div className="cc-media shimmer" style={{ borderRadius: shape.media }} />
      <div className="cc-words">
        {/* Each bar sits in a box the height of the lines it stands for */}
        <div className="cc-title">
          <span className="cc-bar shimmer" style={{ width: '82%', height: 12 }} />
          {/* The second line: always in the grid, and in the rows only on a phone (the stylesheet decides) */}
          <span className="cc-bar shimmer" style={{ width: '54%', height: 12 }} />
        </div>
        <div className="cc-meta">
          <span className="cc-bar shimmer" style={{ width: 118, height: 9, flexShrink: 1 }} />
        </div>
      </div>
      {/* In the grid the buttons lie over the picture and wait for hover, so they take no room. In the rows they do */}
      {isList && (
        <div className="cc-actions">
          <div className="cc-pill">
            {Array.from({ length: actions }, (_, i) => (
              <span key={i} data-slot="action" data-spare={actions === 5 && i === 3 ? '' : undefined} className="cc-act">
                <span className="cc-bar shimmer" style={{ width: 15, height: 15 }} />
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
