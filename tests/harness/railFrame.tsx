// The TV's rail in a frame of its own (change 2.C7): the rail
// (@/components/Rail) beside a made-up page of two rows of three cards,
// driven by the app's focus engine, as a screen will hold them.
//
//   /harness/?frame=rail&current=movies&loaded=1&behind=1&first=0
//
// `current` the screen's item ("none" for none), `loaded=0` a page whose
// cards aren't drawn yet, `behind=0` a screen whose BACK leaves the app,
// `first` the column of the first row's card the screen names as its first
// focus; `more=0` no more, `bell=0` no bell, `unread` its count, `name` the
// account's name (`account=0` none), `page=white` a white page behind the
// rail. window.railFrame.set() changes them at once; window.railFrame.seen()
// is what the items and cards were pressed for, and how often the screen's
// BACK ran.
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useFocusable, useRemoteKey, focusKey } from '@/tv/focus';
import { Rail, railKey } from '@/components/Rail';
import type { RailItem as Item } from '@/components/Frame';
import { heldFocus } from '@/tv/heldFocus';
import { TVKey } from '@/tv/keys';

interface Scene {
  current: Item | null;
  more: boolean;
  bell: boolean;
  loaded: boolean;
  behind: boolean;
  first: number;
  unread: number;
  /** The account's name; null for no account. */
  name: string | null;
  white: boolean;
  /** How often the second row was drawn anew. */
  drawn: number;
}

const seen = { opened: [] as string[], pressed: {} as Record<string, number>, backs: 0 };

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
    unread: Number(params.get('unread') ?? 0),
    name: params.get('account') === '0' ? null : (params.get('name') ?? 'Alex Urban'),
    white: params.get('page') === 'white',
    drawn: 0,
  }));
  (window as unknown as { railFrame: unknown }).railFrame = {
    set: (patch: Partial<Scene>) => flushSync(() => setScene((s) => ({ ...s, ...patch }))),
    redraw: () => flushSync(() => setScene((s) => ({ ...s, drawn: s.drawn + 1 }))),
    seen: () => JSON.parse(JSON.stringify(seen)),
  };
  return (
    <div style={{ minHeight: 1080, background: scene.white ? '#FFFFFF' : '#11161F' }} data-rail-frame="">
      <Page scene={scene} />
      <Rail
        current={scene.current}
        account={scene.name === null ? null : { name: scene.name, email: 'alex.urban@example.org' }}
        bell={scene.bell ? { unread: scene.unread } : null}
        more={scene.more}
        onItem={(item) => seen.opened.push(item)}
      />
    </div>
  );
}
