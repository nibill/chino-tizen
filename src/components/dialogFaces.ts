// The faces of the app's own dialogs, shared by an addon's (docs/chino,
// addons in the apps, 19.7): the question before an action is drawn as the
// app asks before it removes an account (who's watching), its buttons as
// that question's; a list row's actions as settings' pickers draw their
// rows. One set of classes, so the two can't drift apart: a change to that
// look is the app's own numbered change, in both at once.
//
// What places and spaces a dialog stays with each: the app's own lay theirs
// out with `inset` and a flex box's `gap`, which the engines of older TVs
// don't know (#10); an addon's lays out the same boxes with margins.

/** The screen behind a dialog, dimmed. */
export const DIALOG_SCRIM = 'z-50 bg-black/80';

/** A question's card: who's watching's removal, an action's question. */
export const QUESTION_CARD = 'w-[26rem] rounded-2xl border border-border-2 bg-surface p-6';

/** A question's title. */
export const QUESTION_TITLE = 'text-center text-xl font-semibold text-text';

/** A question's sentence. */
export const QUESTION_TEXT = 'text-center text-sm text-text';

/** A question's button: its shape and its words. */
export const QUESTION_BUTTON = 'flex h-12 items-center justify-center rounded-lg border px-6 text-lg outline-none transition-colors';

/** A question's button's look: the default one, the danger one for what
 *  takes something away, and the emphasized one for an action that doesn't. */
export const QUESTION_BUTTON_LOOK = {
  default: 'border-border-2 bg-surface-2 text-text',
  danger: 'border-red bg-red/20 text-red',
  emphasized: 'border-accent bg-accent text-bg',
} as const;

/** A menu's card: settings' pickers, a list row's actions. */
export const MENU_CARD = 'w-[34rem] rounded-2xl border border-border-2 bg-surface py-4';

/** A menu's heading, in its face: settings' pickers write theirs in capitals,
 *  an addon's row's title is shown as the addon wrote it. */
export const MENU_HEADING = 'px-5 text-base font-medium text-muted';

/** A menu's row, and its fill while it has the focus. */
export const MENU_ROW = 'mx-2 flex cursor-default select-none flex-col rounded-lg px-5 py-3 transition-colors';
export const MENU_ROW_FOCUSED = 'bg-accent/20';

/** A menu row's words. */
export const MENU_LABEL = 'text-lg text-text';
