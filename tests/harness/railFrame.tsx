// The rail's focus in a frame of its own (change 2.C7): a rail region beside
// a made-up page of two rows of three cards, driven by the app's focus
// engine, as a screen will hold them. The rail here is a stand-in - a column
// of named items, as wide as the rail is when closed and when open - so the
// tests see the engine's rules and nothing else.
//
//   /harness/?frame=rail&current=movies&loaded=1&behind=1&first=0
//
// `current` the screen's item ("none" for none), `loaded=0` a page whose
// cards aren't drawn yet, `behind=0` a screen whose BACK leaves the app,
// `first` the column of the first row's card the screen names as its first
// focus. window.railFrame.set() changes them, and more's and the bell's
// presence, at once; window.railFrame.seen() is what the items and cards were
// pressed for, and how often the screen's BACK ran.
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useFocusable, useRailOpen, useRemoteKey, focusKey } from '@/tv/focus';
import { heldFocus } from '@/tv/heldFocus';
import { TVKey } from '@/tv/keys';

type Item = 'avatar' | 'search' | 'home' | 'movies' | 'shows' | 'watchlist' | 'zap' | 'more' | 'notifications' | 'settings';

interface Scene {
  current: Item | null;
  more: boolean;
  bell: boolean;
  loaded: boolean;
  behind: boolean;
  first: number;
  /** How often the second row was drawn anew. */
  drawn: number;
}

const seen = { opened: [] as string[], pressed: {} as Record<string, number>, backs: 0 };

const NAMES: Record<Item, string> = {
  avatar: 'Alex Urban',
  search: 'search',
  home: 'home',
  movies: 'movies',
  shows: 'shows',
  watchlist: 'watchlist',
  zap: 'zap',
  more: 'more',
  notifications: 'notifications',
  settings: 'settings',
};

const railKey = (item: Item) => `rail/${item}`;

/** One of the rail's items: an 80-px cell, a row of the open rail's width
 *  while it is open. */
function RailItemStandIn({ item, current, enter, open, top }: { item: Item; current: boolean; enter: boolean; open: boolean; top: number }) {
  const { ref, focused } = useFocusable({ onEnter: () => seen.opened.push(item), focusKey: railKey(item) });
  return (
    <div
      ref={ref}
      role="button"
      aria-label={NAMES[item]}
      aria-current={current ? 'page' : undefined}
      data-focus-enter={enter ? '' : undefined}
      data-focused={focused}
      style={{ height: 80, width: open ? 368 : 80, marginTop: top, background: '#161B26', flexShrink: 0 }}
    />
  );
}

function RailStandIn({ scene }: { scene: Scene }) {
  const open = useRailOpen();
  const top: Item[] = ['avatar', 'search', 'home', 'movies', 'shows', 'watchlist', 'zap'];
  const foot: Item[] = [...(scene.more ? (['more'] as Item[]) : []), ...(scene.bell ? (['notifications'] as Item[]) : []), 'settings'];
  const landing = scene.current && (top.includes(scene.current) || foot.includes(scene.current)) ? scene.current : 'home';
  const item = (it: Item, i: number, gap: number) => (
    <RailItemStandIn key={it} item={it} current={it === scene.current} enter={it === landing} open={open} top={i === 0 ? 0 : gap} />
  );
  return (
    <nav
      data-focus-rail=""
      aria-label="views"
      style={{
        position: 'fixed',
        left: 0,
        top: 0,
        height: 1080,
        width: open ? 496 : 208,
        boxSizing: 'border-box',
        padding: '56px 0 56px 96px',
        display: 'flex',
        flexDirection: 'column',
        background: '#0B0F19',
        zIndex: 12,
      }}
    >
      {top.map((it, i) => item(it, i, i === 1 ? 24 : 12))}
      <div style={{ flexGrow: 1 }} />
      {foot.map((it, i) => item(it, i, 12))}
    </nav>
  );
}

function Card({ row, col, first }: { row: number; col: number; first: boolean }) {
  const name = `row ${row} card ${col}`;
  const { ref, focused } = useFocusable({
    onEnter: () => {
      seen.pressed[name] = (seen.pressed[name] ?? 0) + 1;
    },
    focusKey: `card/${row}/${col}`,
  });
  return (
    <div
      ref={ref}
      aria-label={name}
      data-focus-first={first ? '' : undefined}
      data-focused={focused}
      style={{ width: 240, height: 160, marginLeft: col === 0 ? 0 : 48, background: '#161B26', flexShrink: 0 }}
    />
  );
}

function Row({ row, first }: { row: number; first: number }) {
  return (
    <div style={{ display: 'flex', marginTop: row === 0 ? 0 : 48 }}>
      {[0, 1, 2].map((col) => (
        <Card key={col} row={row} col={col} first={row === 0 && col === first} />
      ))}
    </div>
  );
}

/** The made-up screen: it gives its first focus the focus once its cards are
 *  drawn, and holds it on the rail until then - only while nobody moved it. */
function Page({ scene }: { scene: Scene }) {
  const held = useRef(heldFocus()).current;
  const landing = scene.current ?? 'home';
  useRemoteKey(
    TVKey.BACK,
    () => {
      seen.backs++;
    },
    { leavesApp: !scene.behind },
  );
  useEffect(() => {
    if (!scene.loaded) held.hold([railKey(landing)]);
    else held.put(() => focusKey(`card/0/${scene.first}`));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene.loaded]);
  if (!scene.loaded) return null;
  return (
    <div style={{ paddingLeft: 264, paddingTop: 510 }}>
      <Row row={0} first={scene.first} />
      <Row key={scene.drawn} row={1} first={scene.first} />
    </div>
  );
}

export function RailFrame({ params }: { params: URLSearchParams }) {
  const [scene, setScene] = useState<Scene>(() => ({
    current: params.get('current') === 'none' ? null : ((params.get('current') ?? 'movies') as Item),
    more: params.get('more') !== '0',
    bell: params.get('bell') !== '0',
    loaded: params.get('loaded') !== '0',
    behind: params.get('behind') !== '0',
    first: Number(params.get('first') ?? 0),
    drawn: 0,
  }));
  (window as unknown as { railFrame: unknown }).railFrame = {
    set: (patch: Partial<Scene>) => flushSync(() => setScene((s) => ({ ...s, ...patch }))),
    redraw: () => flushSync(() => setScene((s) => ({ ...s, drawn: s.drawn + 1 }))),
    seen: () => JSON.parse(JSON.stringify(seen)),
  };
  return (
    <div style={{ minHeight: 1080, background: '#11161F' }} data-rail-frame="">
      <Page scene={scene} />
      <RailStandIn scene={scene} />
    </div>
  );
}
