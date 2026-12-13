// The TV's rail (docs/chino, the frame, 2.5, figures 2.11 and 2.12; changes
// 2.C7, 2.C9 and 15.C7): the frame's one part on a TV, with no top bar. From
// its top: the avatar, search, home, movies, shows, watchlist and zap; at its
// foot more (while the server offers an addon's page, 19.5.5), notifications
// (while the server's notifications answer, 15.8) and settings.
//
// It is the focus engine's rail region (@/tv/focus, `data-focus-rail`): open
// exactly while one of its items has the focus, which the engine marks on it
// (`data-rail-open`) in the same step. Closed it is a column of icons, the
// current item marked by a blue bar on its left; open, each icon has its name
// beside it, the avatar the account's name, and the focused row the design
// system's TV focus for a row. The panel grows from 208 px to as wide as the
// longest name needs - 496 px as drawn, 640 at the most - over the page,
// which stays where it is. Its look is in index.css (`.tv-rail`), in CSS px
// on the 1920-wide page, 2 × the figures' dp.
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Bell, Bookmark, Ellipsis, Film, House, Search, Settings, Tv, User, Zap, type LucideIcon } from 'lucide-react';
import { useFocusable } from '@/tv/focus';
import { badgeText } from '@/lib/notices';
import { FRAME_WORDS, RAIL_OPEN, railBellName, railOpenWidth } from '@/lib/frameWords';
import { AccountAvatar } from '@/components/AccountAvatar';
import type { RailItem } from '@/components/Frame';

/** What the rail's bell shows: the person's unread notifications. */
export interface RailBell {
  unread: number;
}

/** The account whose avatar the rail shows. */
export interface RailAccount {
  name: string;
  email?: string;
}

interface RailProps {
  /** The screen's item; null for a screen that is no item's. */
  current: RailItem | null;
  /** The account signed in; null for none. */
  account: RailAccount | null;
  /** The bell's count; null where the server's notifications don't answer:
   *  no bell. */
  bell: RailBell | null;
  /** Whether the server offers an addon's page: more is on the rail. */
  more: boolean;
  /** OK on an item. */
  onItem: (item: RailItem) => void;
}

/** The rail's items but the avatar: each has its icon and its name. */
type RailRowItem = Exclude<RailItem, 'avatar'>;

const ICONS: Record<RailRowItem, LucideIcon> = {
  search: Search,
  home: House,
  movies: Film,
  shows: Tv,
  watchlist: Bookmark,
  zap: Zap,
  more: Ellipsis,
  notifications: Bell,
  settings: Settings,
};

/** The focusKey of a rail item. */
export const railKey = (item: RailItem): string => `rail/${item}`;

/** The avatar's square: 32 dp, in rem of the root's 22 px. */
const AVATAR_REM = 64 / 22;

function RailRow({
  item,
  current,
  enter,
  gap,
  unread = 0,
  onItem,
}: {
  item: RailRowItem;
  current: boolean;
  enter: boolean;
  gap: '' | 'tv-rail-gap' | 'tv-rail-gap-avatar';
  unread?: number;
  onItem: (item: RailItem) => void;
}) {
  const { ref, focused } = useFocusable({ onEnter: () => onItem(item), focusKey: railKey(item) });
  const Glyph = ICONS[item];
  const label = FRAME_WORDS[`frame_tv_rail_${item}`];
  const badge = item === 'notifications' ? badgeText(unread) : '';
  return (
    <div
      ref={ref}
      role="button"
      aria-label={item === 'notifications' ? railBellName(unread) : label}
      aria-current={current ? 'page' : undefined}
      data-focus-enter={enter ? '' : undefined}
      data-focused={focused}
      data-rail-item={item}
      className={`tv-rail-row ${gap}`}
    >
      <div className="tv-rail-cell">
        {current ? <span className="tv-rail-bar" data-rail-bar="" /> : null}
        <Glyph className="tv-rail-icon" strokeWidth={2} aria-hidden />
        {badge ? (
          <span className="tv-rail-badge" data-rail-badge="" aria-hidden>
            {badge}
          </span>
        ) : null}
      </div>
      <span className="tv-rail-label" data-rail-label="">
        {label}
      </span>
    </div>
  );
}

function AvatarRow({ account, onItem }: { account: RailAccount | null; onItem: (item: RailItem) => void }) {
  const { ref, focused } = useFocusable({ onEnter: () => onItem('avatar'), focusKey: railKey('avatar') });
  return (
    <div
      ref={ref}
      role="button"
      aria-label={account ? account.name : FRAME_WORDS.frame_tv_rail_account}
      data-focused={focused}
      data-rail-item="avatar"
      className="tv-rail-row"
    >
      <div className="tv-rail-cell">
        {account ? (
          <div className="tv-rail-avatar">
            <AccountAvatar name={account.name} email={account.email} size={AVATAR_REM} />
          </div>
        ) : (
          <User className="tv-rail-icon" strokeWidth={2} aria-hidden />
        )}
      </div>
      {account ? (
        <span className="tv-rail-name" data-rail-name="">
          {account.name}
        </span>
      ) : null}
    </div>
  );
}

/** The rail, closed or open as its focus has it. */
export function Rail({ current, account, bell, more, onItem }: RailProps) {
  const nav = useRef<HTMLElement | null>(null);
  const [openWidth, setOpenWidth] = useState(RAIL_OPEN);

  // As wide as the longest name needs, once the rail's face is there.
  useLayoutEffect(() => {
    let gone = false;
    const measure = () => {
      if (gone || !nav.current) return;
      const labels = nav.current.querySelectorAll('[data-rail-label]');
      let longest = 0;
      for (let i = 0; i < labels.length; i++) longest = Math.max(longest, labels[i].getBoundingClientRect().width);
      setOpenWidth(railOpenWidth(longest));
    };
    measure();
    const fonts = (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts;
    if (fonts) void fonts.ready.then(measure);
    return () => {
      gone = true;
    };
  }, [more, bell === null]);

  const top: RailRowItem[] = ['search', 'home', 'movies', 'shows', 'watchlist', 'zap'];
  const foot: RailRowItem[] = [...(more ? ['more' as const] : []), ...(bell ? ['notifications' as const] : []), 'settings'];
  // Where the rail opens: the current item, else home.
  const shown: RailItem[] = [...top, ...foot];
  const landing: RailItem = current !== null && shown.indexOf(current) >= 0 ? current : 'home';
  const row = (item: RailRowItem, gap: '' | 'tv-rail-gap' | 'tv-rail-gap-avatar') => (
    <RailRow
      key={item}
      item={item}
      current={item === current}
      enter={item === landing}
      gap={gap}
      unread={item === 'notifications' && bell ? bell.unread : 0}
      onItem={onItem}
    />
  );
  return (
    <nav
      ref={nav}
      data-focus-rail=""
      aria-label={FRAME_WORDS.frame_tv_rail}
      className="tv-rail"
      style={{ '--rail-open': `${openWidth}px` } as CSSProperties}
    >
      <div className="tv-rail-column">
        <AvatarRow account={account} onItem={onItem} />
        {top.map((item, i) => row(item, i === 0 ? 'tv-rail-gap-avatar' : 'tv-rail-gap'))}
        <div className="tv-rail-fill" />
        {foot.map((item, i) => row(item, i === 0 ? '' : 'tv-rail-gap'))}
      </div>
    </nav>
  );
}

export default Rail;
