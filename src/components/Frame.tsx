// The frame of the TV's screens (docs/chino, the frame, 2.5): one for every
// screen that has it - home, movies, shows, the watchlist, search, the
// notices, settings, a person's page, more and an addon's pages. Each screen
// says which of the rail's items is the one it is (`current`); the frame
// draws the rail and what goes round the page.
//
// Change 2.C7 draws the rail anew here, in one place for all of them. Until
// then the frame draws the rail and the top bar as each screen drew them
// itself.
import type { ReactNode } from 'react';
import { SideRail } from '@/components/SideRail';
import { TopBar } from '@/components/TopBar';

/** The items of the TV's rail, in its order (2.5): the avatar at its top,
 *  then search and the five views; more, notifications and settings at its
 *  foot. The same names as Android TV's. */
export type RailItem =
  | 'avatar'
  | 'search'
  | 'home'
  | 'movies'
  | 'shows'
  | 'watchlist'
  | 'zap'
  | 'more'
  | 'notifications'
  | 'settings';

interface FrameProps {
  /** The rail's item of the screen; null for a screen that is no item's (a
   *  person's page). */
  current: RailItem | null;
  /** The screen is as tall as what it holds, and the page scrolls (home,
   *  settings); otherwise it is the screen's height and scrolls inside. */
  grows?: boolean;
  /** What is drawn over the frame while it is open: the on-screen keyboard,
   *  a dialog. */
  layer?: ReactNode;
  children: ReactNode;
}

/** A screen in the frame: the rail, and beside it the top bar over the
 *  screen's `children`; its `layer` over them. */
export function Frame({ current, grows = false, layer, children }: FrameProps) {
  return (
    <div className={grows ? 'flex min-h-screen bg-bg text-text' : 'flex h-screen w-full bg-bg text-text'}>
      <SideRail current={current} />
      <div className={grows ? 'flex min-h-screen min-w-0 flex-1 flex-col' : 'flex min-w-0 flex-1 flex-col'}>
        <TopBar />
        {children}
      </div>
      {layer}
    </div>
  );
}

export default Frame;
