// The keys of the TV's rail (docs/chino, the frame, 2.5; change 2.C7): what
// a key the remote sends comes to, where a screen has a rail. The focus
// engine (@/tv/focus) asks this on each keydown and keyup of the arrows, OK
// and BACK, before the screen's own keys, and does what it says.
//
// The rule underneath: the rail is open exactly while one of its items has
// the focus, and closed otherwise.
//
//   - Only a fresh press of Left opens it, from a page item with nothing
//     left of it on the page. A held Left's repeats move on the page and
//     never open it; Up and Down never cross between the page and the rail.
//   - In the open rail Up and Down move one row and stop at its ends, a
//     held key one row a repeat; Left does nothing.
//   - OK acts on its first keydown only, the remote's OK (Enter) and no
//     other key (not the number pad's Enter). An OK that went down on the
//     rail owns its repeats and its release, wherever the focus goes next:
//     they never reach the page.
//   - Right and BACK close it, back on the page. Where nothing on the page
//     can take the focus yet (a page that loads), Right leaves the rail open,
//     and BACK is the screen's own BACK - except where that would leave the
//     app: there it does nothing. From an open rail the app is never left.
//   - The key that closed the rail, and a BACK the rail passed on, are let
//     go before they do anything again: their repeats and release are
//     dropped.
//
// A keydown is a repeat where the event says so, or where no keyup came
// since that key's last keydown. The window losing the keys (`lost`) ends
// every press.
//
// Pure: railKeys.test.ts runs it under node --test.

/** The keys the rail answers: the arrows, the remote's OK, an Enter that is
 *  not it (the number pad's), and BACK. */
export type RailKey = 'left' | 'up' | 'right' | 'down' | 'ok' | 'enter' | 'back';

/** What the screen is like when a key goes down. */
export interface RailScene {
  /** An item of the rail has the focus: the rail is open. */
  open: boolean;
  /** The screen has a rail with an item to open onto, in reach. */
  rail: boolean;
  /** For Left: an item of the page lies left of the one with the focus. */
  pageLeft: boolean;
  /** Something on the page can take the focus. */
  pageTakes: boolean;
  /** The screen's own BACK would leave the app. */
  backLeaves: boolean;
}

/** What a key comes to. */
export type RailMove =
  /** Not the rail's: the screen's own keys and the page's moves, as without
   *  a rail - which never reach the rail. */
  | 'pass'
  /** Taken, and nothing done. */
  | 'drop'
  /** Into the rail, onto the item it opens onto. */
  | 'open'
  /** One row up or down in the rail; none past its ends. */
  | 'up'
  | 'down'
  /** Out of the rail, back on the page. */
  | 'close'
  /** The OK of the rail's item with the focus. */
  | 'ok';

export class RailKeys {
  /** The keys down: a keydown came, and no keyup since. */
  private down = new Set<RailKey>();
  /** A key whose repeats and release are dropped until it is let go. */
  private letGo: RailKey | null = null;
  /** An OK that went down on the rail. */
  private okOfRail = false;

  /** A keydown of `key`, `repeat` where the event says it repeats, on a
   *  screen as `scene` says. */
  keydown(key: RailKey, repeat: boolean, scene: RailScene): RailMove {
    const again = repeat || this.down.has(key);
    this.down.add(key);
    if (key === this.letGo) return 'drop';
    if ((key === 'ok' || key === 'enter') && this.okOfRail) return 'drop';
    if (!scene.open) return key === 'left' && !again && scene.rail && !scene.pageLeft ? 'open' : 'pass';
    switch (key) {
      case 'up':
      case 'down':
        return key;
      case 'ok':
        if (again) return 'drop';
        this.okOfRail = true;
        return 'ok';
      case 'right':
        if (!scene.pageTakes) return 'drop';
        this.letGo = key;
        return 'close';
      case 'back':
        this.letGo = key;
        if (scene.pageTakes) return 'close';
        return scene.backLeaves ? 'drop' : 'pass';
      default:
        // Left, and an Enter that isn't OK.
        return 'drop';
    }
  }

  /** The keyup of `key`. */
  keyup(key: RailKey): 'pass' | 'drop' {
    this.down.delete(key);
    if (key === this.letGo) {
      this.letGo = null;
      return 'drop';
    }
    if (key === 'ok' && this.okOfRail) {
      this.okOfRail = false;
      return 'drop';
    }
    return 'pass';
  }

  /** The keys went elsewhere: every press ends without its keyup. */
  lost(): void {
    this.down.clear();
    this.letGo = null;
    this.okOfRail = false;
  }
}
