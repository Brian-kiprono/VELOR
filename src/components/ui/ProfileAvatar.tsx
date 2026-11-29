import { PROFILE_AVATARS } from '../../config/brand';

export function ProfileAvatar({
  avatarKey,
  name,
  size = 'md',
}: {
  avatarKey: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}) {
  const preset =
    PROFILE_AVATARS.find((a) => a.key === avatarKey) || PROFILE_AVATARS[0];

  const sizeClass =
    size === 'xs'
      ? 'w-7 h-7 text-xs rounded-md'
      : size === 'sm'
        ? 'w-9 h-9 text-sm rounded-lg'
        : size === 'lg'
          ? 'w-20 h-20 text-2xl rounded-2xl'
          : 'w-12 h-12 text-base rounded-xl';

  return (
    <div
      className={`${sizeClass} shrink-0 flex items-center justify-center font-display font-semibold select-none border border-white/10 relative overflow-hidden`}
      style={{ backgroundColor: preset.bg, color: preset.fg }}
      aria-label={`${name} avatar`}
    >
      <svg
        viewBox="0 0 40 40"
        className="absolute inset-0 w-full h-full opacity-20"
        aria-hidden="true"
      >
        <circle cx="20" cy="20" r="14" stroke="currentColor" strokeWidth="1.2" fill="none" />
        <path d="M10 12L20 28L30 12" stroke="currentColor" strokeWidth="1.4" fill="none" />
      </svg>
      <span className="relative z-10">{name.trim().charAt(0).toUpperCase() || 'V'}</span>
    </div>
  );
}
