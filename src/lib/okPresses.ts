// What a press of the remote's OK does (docs/chino, addons in the apps,
// 19.5.3 and 19.7): the focus engine (@/tv/focus) asks this on each keydown
// and keyup of OK.
//
// A TV hands a held key to the app as one keydown, then its keydown again
// and again, then one keyup. The engine acts on the keydown, so that OK
// answers at once, and on its repeats as before - except for two kinds of
// item:
//
//   - An item that also has something for a held OK (a list's row with
//     actions): its OK can't act on the keydown, since a hold can't be told
//     from a press until the key repeats or is let go. Let go before it
//     repeats, the press is OK; at its first repeat, the hold - once. What
//     the press repeats after that does nothing, wherever the focus is; and
//     such an item acts on no press but one that went down on it, so a key
//     held on a row's action doesn't open the row the focus comes back to.
//   - An item that acts once a press (`once`: an action's button, the
//     question's buttons, a row's actions): the repeats of a held OK don't
//     press it, and once a press has acted on one, its repeats do nothing
//     wherever the focus goes until the key is let go - the page read again
//     after the action may put the focus on a card, or on the rail. So a
//     held OK sends an action once and presses nothing after it, and the
//     question or the actions it opens are answered by a fresh press only.
//
// A press belongs to the screen it went down on (`screen`, a token the
// engine changes with every navigation): on a screen it opened - a notice
// opening a page, an item of more opening one - its repeats and its release
// do nothing, and the next press is the new screen's own.
//
// A keydown is a repeat where the event says so, or where no keyup came
// since the last keydown: an engine that doesn't mark repeats still marks
// them here. The window losing the keys (`lost`) ends a press without a
// keyup; a held key's repeats after that do nothing.
//
// Pure: okPresses.test.ts runs it under node --test.

/** What the focused item offers OK: whether it has something for a held
 *  OK, and whether it acts once a press. */
export interface OkItem {
  holds: boolean;
  once: boolean;
}

/** What a key event of OK comes to: the item's OK, its held OK, or
 *  nothing. */
export type OkDo = 'enter' | 'hold' | 'nothing';

export class OkPresses<T> {
  /** OK is down: a keydown came, and no keyup since. */
  private down = false;
  /** The press under way: the item it went down on, where that has
   *  something for a held OK, and whether its hold was done. */
  private press: { at: T; held: boolean } | null = null;
  /** The press under way acted on an item that acts once a press. */
  private spent = false;
  /** The screen the press under way went down on; none after `lost`. */
  private screen: unknown = NO_SCREEN;

  /**
   * A keydown of OK on `at`, which offers `item` (null for nothing focused),
   * on `screen`; `repeat` where the event says it repeats.
   */
  keydown(at: T | null, item: OkItem | null, repeat: boolean, screen: unknown): OkDo {
    const again = repeat || this.down;
    this.down = true;
    if (!again) this.screen = screen;
    // A press acts on the screen it went down on alone.
    if (screen !== this.screen) return 'nothing';
    if (!again) {
      this.spent = false;
      this.press = at !== null && item && item.holds ? { at, held: false } : null;
      if (this.press) return 'nothing';
      this.spent = item !== null && item.once;
      return item ? 'enter' : 'nothing';
    }
    if (this.spent) return 'nothing';
    const press = this.press;
    if (press) {
      // A press that went down on an item with a hold: held, it holds once,
      // where the focus still is on it; its repeats do nothing else.
      if (press.held || press.at !== at) return 'nothing';
      press.held = true;
      return 'hold';
    }
    if (!item || item.once || item.holds) return 'nothing';
    return 'enter';
  }

  /** The keyup of OK, on `at` on `screen`: the OK of an item with a hold,
   *  let go before it was held, where the focus still is on it. */
  keyup(at: T | null, screen: unknown): OkDo {
    this.down = false;
    this.spent = false;
    const press = this.press;
    this.press = null;
    return press && !press.held && press.at === at && screen === this.screen ? 'enter' : 'nothing';
  }

  /** The keys went elsewhere: the press ends without its keyup. */
  lost(): void {
    this.down = false;
    this.spent = false;
    this.press = null;
    this.screen = NO_SCREEN;
  }
}

/** The screen of no press: no screen is it. */
const NO_SCREEN = {};
