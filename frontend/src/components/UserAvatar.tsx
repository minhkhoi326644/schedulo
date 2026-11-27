import {
  BookOpen,
  Briefcase,
  Cat,
  Code2,
  Compass,
  Crown,
  Flame,
  GraduationCap,
  Heart,
  Music,
  Rocket,
  Sparkles,
} from 'lucide-react';
import { ScheduleCategory } from '../types';

export const IMAGE_AVATARS = [
  { id: 'img-astronaut', label: 'Phi hành gia', src: '/avatars/astronaut.jpg' },
  { id: 'img-cosmos', label: 'Vũ trụ 3D', src: '/avatars/cosmos.jpg' },
  { id: 'img-aurora', label: 'Aurora', src: '/avatars/aurora.svg' },
  { id: 'img-eclipse', label: 'Nhật thực', src: '/avatars/eclipse.svg' },
  { id: 'img-tempora', label: 'Tempora', src: '/tempora-icon.jpg' },
] as const;

export const AVATAR_PRESETS = [
  { id: 'initials', label: 'Chữ cái' },
  { id: 'rocket', label: 'Tên lửa', Icon: Rocket },
  { id: 'grad', label: 'Sinh viên', Icon: GraduationCap },
  { id: 'code', label: 'Lập trình', Icon: Code2 },
  { id: 'cat', label: 'Mèo con', Icon: Cat },
  { id: 'music', label: 'Âm nhạc', Icon: Music },
  { id: 'crown', label: 'Vương miện', Icon: Crown },
  { id: 'flame', label: 'Năng lượng', Icon: Flame },
  { id: 'compass', label: 'Khám phá', Icon: Compass },
] as const;

export const AVATAR_GRADIENTS: Record<string, string> = {
  '#4f46e5': 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
  '#0ea5e9': 'linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%)',
  '#10b981': 'linear-gradient(135deg, #10b981 0%, #0d9488 100%)',
  '#f59e0b': 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)',
  '#ef4444': 'linear-gradient(135deg, #ef4444 0%, #db2777 100%)',
  '#8b5cf6': 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
  '#ec4899': 'linear-gradient(135deg, #ec4899 0%, #f43f5e 100%)',
  '#14b8a6': 'linear-gradient(135deg, #14b8a6 0%, #06b6d4 100%)',
};

interface UserAvatarProps {
  fullName?: string;
  color?: string;
  preset?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function UserAvatar({
  fullName = 'U',
  color = '#4f46e5',
  preset = 'img-astronaut',
  size = 'md',
}: UserAvatarProps) {
  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-9 h-9 text-xs',
    lg: 'w-16 h-16 text-xl',
  }[size];

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-4 h-4',
    lg: 'w-8 h-8',
  }[size];

  const imgAvatar = IMAGE_AVATARS.find((a) => a.id === preset);
  if (imgAvatar) {
    return (
      <img
        src={imgAvatar.src}
        alt={fullName}
        className={`${sizeClasses} rounded-full object-cover shrink-0 shadow-sm ring-2 ring-white`}
      />
    );
  }

  const initials = fullName
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .slice(-2)
    .join('')
    .toUpperCase();

  const presetObj = AVATAR_PRESETS.find((p) => p.id === preset);
  const bg = AVATAR_GRADIENTS[color] || color;

  return (
    <div
      style={{ background: bg }}
      className={`${sizeClasses} rounded-full text-white font-bold flex items-center justify-center shrink-0 shadow-sm ring-2 ring-white`}
    >
      {presetObj && 'Icon' in presetObj ? (
        <presetObj.Icon className={iconSizes} />
      ) : (
        <span>{initials || 'U'}</span>
      )}
    </div>
  );
}

export function BrandLogo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const dim = {
    sm: 'w-8 h-8 rounded-xl',
    md: 'w-9 h-9 rounded-xl',
    lg: 'w-12 h-12 rounded-2xl',
  }[size];

  return (
    <img
      src="/tempora-icon.jpg"
      alt="Tempora"
      className={`${dim} object-cover shrink-0 shadow-md shadow-indigo-500/20 ring-1 ring-white/25`}
    />
  );
}

export function CategoryIcon({
  category,
  className = 'w-3.5 h-3.5',
}: {
  category: ScheduleCategory;
  className?: string;
}) {
  switch (category) {
    case 'STUDY':
      return <BookOpen className={className} />;
    case 'WORK':
      return <Briefcase className={className} />;
    case 'EXAM':
      return <GraduationCap className={className} />;
    case 'PERSONAL':
      return <Heart className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}
