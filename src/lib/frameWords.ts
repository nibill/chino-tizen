// The words of the TV's frame (docs/chino, the frame, 2.5 and 2.8; changes
// 2.C7, 2.C9 and 15.C7): what the rail writes and a screen reader hears, in
// one place until the message catalogue (2.C13) holds them. The keys are
// Android TV's (`res/values/strings.xml`), so the catalogue maps them once.
//
// Pure: frameWords.test.ts runs it under node --test.

export const FRAME_WORDS = {
  /** The rail, for a screen reader. */
  frame_tv_rail: 'views',
  frame_tv_rail_search: 'search',
  frame_tv_rail_home: 'home',
  frame_tv_rail_movies: 'movies',
  frame_tv_rail_shows: 'shows',
  frame_tv_rail_watchlist: 'watchlist',
  frame_tv_rail_zap: 'zap',
  frame_tv_rail_more: 'more',
  frame_tv_rail_notifications: 'notifications',
  frame_tv_rail_settings: 'settings',
  /** The avatar's row with no account signed in. */
  frame_tv_rail_account: 'Account',
} as const;

/** A sentence with a form for each number the language tells apart: here
 *  English's, one and other. `{n}` is the number. */
export interface Plural {
  one: string;
  other: string;
}

/** The bell, for a screen reader, with some unread. */
export const FRAME_TV_BELL_UNREAD: Plural = {
  one: 'notifications, {n} unread',
  other: 'notifications, {n} unread',
};

/** `plural`'s form for `n`, the number written into it. English's rule:
 *  one for 1, other for every other number. */
export function pluralOf(plural: Plural, n: number): string {
  return (n === 1 ? plural.one : plural.other).replace('{n}', String(n));
}

/** What the bell is called: "notifications, 2 unread", or "notifications"
 *  with none unread. The name carries the exact count; the badge doesn't. */
export function railBellName(unread: number): string {
  return unread > 0 ? pluralOf(FRAME_TV_BELL_UNREAD, unread) : FRAME_WORDS.frame_tv_rail_notifications;
}

/** Where the items' column starts, and what an open row needs beyond its
 *  label (CSS px on the 1920-wide page: 2 × the figures' dp): the column's
 *  start (48 dp), the icon's start (10) and the icon (20), the gap to the
 *  label (14), the label's end (14) and the row's end (16). */
const AROUND_LABEL = 2 * (48 + 10 + 20 + 14 + 14 + 16);

/** The open rail's width, as figure 2.12 draws it (248 dp), and the most it
 *  grows to (320 dp). */
export const RAIL_OPEN = 496;
export const RAIL_OPEN_MOST = 640;

/** The open rail's width where its longest label is `longest` px wide: as
 *  wide as that label needs, between 496 and 640 px. The account's name
 *  doesn't count: it takes two lines rather. */
export function railOpenWidth(longest: number): number {
  return Math.min(Math.max(RAIL_OPEN, Math.ceil(longest) + AROUND_LABEL), RAIL_OPEN_MOST);
}
