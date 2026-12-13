// An account's avatar: a square with its initials in the mono face, dark on
// the account's own colour, as in chino's other apps (@/lib/accountAvatar).
// The top bar, who's watching and the TV's rail draw it.

import { avatarColour, avatarInitials, avatarSeed } from '@/lib/accountAvatar';

interface AccountAvatarProps {
  name: string;
  email?: string;
  /** The square's side, in `unit`. */
  size: number;
  /** rem (the default), or CSS px: the TV's rail measures in px. */
  unit?: 'rem' | 'px';
}

/** The design system's least for a label on a TV, 14 of the TV's px: 28 on
 *  the 1920 the app draws, in rem of the root's 22 (index.css). */
const LEAST_LETTERS = 28 / 22;

export function AccountAvatar({ name, email, size, unit = 'rem' }: AccountAvatarProps): JSX.Element {
  const least = unit === 'px' ? 28 : LEAST_LETTERS;
  return (
    <div
      // The account's name is beside it, or on the control it is in: a screen
      // reader hears that, never the letters.
      aria-hidden
      data-avatar
      className="flex shrink-0 select-none items-center justify-center font-mono font-semibold leading-none text-bg"
      style={{
        width: `${size}${unit}`,
        height: `${size}${unit}`,
        fontSize: `${Math.max(least, size * 0.4)}${unit}`,
        backgroundColor: avatarColour(avatarSeed(name, email ?? '')),
      }}
    >
      {avatarInitials(name)}
    </div>
  );
}

export default AccountAvatar;
