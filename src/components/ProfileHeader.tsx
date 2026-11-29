import { MapPin, Sparkles, QrCode, Share2, Camera, Calendar, Ticket, Users } from 'lucide-react';
import type { Profile } from '@/types';
import { COUNTRY_FLAGS } from '@/constants';
import { useApp } from '@/hooks/useApp';
import { UserAvatar } from '@/components/UserAvatar';

interface ProfileHeaderProps {
  profile: Profile;
  eventsCount?: number;
  ticketsCount?: number;
  followersCount?: number;
  followingCount?: number;
  onEditClick?: () => void;
  onAvatarClick?: () => void;
  onOpenQR?: () => void;
  onOpenSubscriptions?: (initialTab?: 'artists' | 'organizers' | 'users' | 'followers') => void;
  onOpenTickets?: () => void;
}

const PROFILE_HEADER_FOCUS_RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#151322]';

export function ProfileHeader({
  profile,
  eventsCount = 0,
  ticketsCount = 0,
  followersCount,
  followingCount = 0,
  onEditClick,
  onAvatarClick,
  onOpenQR,
  onOpenSubscriptions,
  onOpenTickets,
}: ProfileHeaderProps) {
  const { t } = useApp();
  const flag = COUNTRY_FLAGS[profile.country] || '🌍';
  const isCreator = profile.role === 'organizer' || profile.role === 'artist';

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: t('profile', 'shareTitle').replace('{name}', profile.name),
          text: t('profile', 'shareDescription').replace('{name}', profile.name),
          url: window.location.href,
        });
      } catch {
        // Ignorer l'annulation
      }
    }
  };

  return (
    <div className="relative px-5 pt-8 pb-3">
      {/* Carte profil principale en verre dépoli Apple iOS */}
      <div className="relative rounded-[2.5rem] bg-white/85 dark:bg-[#151322]/90 backdrop-blur-2xl p-6 shadow-[0_16px_40px_rgba(102,0,255,0.08)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-black/[0.06] dark:border-white/[0.08] overflow-hidden">
        {/* Lueur d'ambiance de fond */}
        <div className="absolute -right-12 -top-12 w-44 h-44 bg-gradient-to-br from-[#6600FF]/20 to-[#A855F7]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-12 -bottom-12 w-44 h-44 bg-gradient-to-tr from-[#10B981]/15 to-transparent rounded-full blur-3xl pointer-events-none" />

        {/* Rangée supérieure : Actions rapides & Avatar */}
        <div className="flex items-start justify-between mb-4">
          {/* Avatar avec bague VIP et overlay d'édition */}
          <button
            type="button"
            onClick={onAvatarClick || onEditClick}
            disabled={!onAvatarClick && !onEditClick}
            aria-label={t('profile', 'changeAvatar')}
            title={t('profile', 'changeAvatar')}
            className={`relative block ${isCreator ? 'rounded-[2rem]' : 'rounded-full'} cursor-pointer group active:scale-95 transition-transform ${PROFILE_HEADER_FOCUS_RING} disabled:cursor-default disabled:active:scale-100`}
          >
            <UserAvatar
              id={profile.id}
              src={profile.avatar_url}
              name={profile.name}
              role={profile.role}
              size="2xl"
              shape={isCreator ? 'squircle' : 'circle'}
              isVerified={isCreator}
              className="w-24 h-24 ring-4 ring-[#6600FF]/25 dark:ring-[#6600FF]/40 shadow-lg"
            />
            <span aria-hidden="true" className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-white dark:bg-[#1E1B2E] text-gray-700 dark:text-gray-200 ring-2 ring-black/10 dark:ring-white/20 shadow-md flex items-center justify-center pointer-events-none">
              <Camera className="w-4 h-4 text-[#6600FF] dark:text-[#A78BFA]" />
            </span>
          </button>

          {/* Boutons d'action rapides profil */}
          <div className="flex items-center gap-2">
            {onOpenQR && (
              <button
                type="button"
                onClick={onOpenQR}
                aria-label={t('profile', 'openQr')}
                className={`w-11 h-11 rounded-2xl bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-200 flex items-center justify-center hover:bg-gray-200 transition-all active:scale-95 shadow-xs ${PROFILE_HEADER_FOCUS_RING}`}
                title={t('profile', 'openQr')}
              >
                <QrCode className="w-5 h-5" />
              </button>
            )}
            <button
              type="button"
              onClick={handleShare}
              aria-label={t('profile', 'shareProfile')}
              className={`w-11 h-11 rounded-2xl bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-200 flex items-center justify-center hover:bg-gray-200 transition-all active:scale-95 shadow-xs ${PROFILE_HEADER_FOCUS_RING}`}
              title={t('profile', 'shareProfile')}
            >
              <Share2 className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Identité & Statut */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-black text-[#17131D] dark:text-white tracking-tight">
              {profile.name}
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#6600FF]/10 dark:bg-[#6600FF]/25 text-[#6600FF] dark:text-[#A78BFA] text-xs font-bold">
              <Sparkles className="w-3 h-3" />
              {isCreator ? t('profile', 'creatorProBadge') : t('profile', 'memberPassBadge')}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#6600FF]" />
              {flag} {profile.city || t('profile', 'locationUnknown')}
            </span>
            <span>•</span>
            <span className="capitalize">{t('common', profile.role)}</span>
          </div>

          {profile.bio && (
            <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed pt-1 break-words [overflow-wrap:anywhere]">
              {profile.bio}
            </p>
          )}
        </div>

        {/* Grille de métriques clés style iOS Widget avec synchronisation Abonnés & Abonnements */}
        <div className="grid grid-cols-4 gap-2 mt-5 pt-4 border-t border-black/[0.05] dark:border-white/[0.08]">
          <button
            type="button"
            onClick={onOpenTickets}
            disabled={!onOpenTickets}
            aria-label={t('profile', 'metricTicketsAria').replace('{count}', String(ticketsCount))}
            className={`min-h-[68px] p-2.5 rounded-2xl bg-gray-50/80 dark:bg-white/[0.04] text-center border border-black/[0.03] dark:border-white/[0.04] active:scale-95 transition-transform cursor-pointer disabled:cursor-default disabled:active:scale-100 ${PROFILE_HEADER_FOCUS_RING}`}
          >
            <p className="text-lg font-black text-[#17131D] dark:text-white leading-none">
              {ticketsCount}
            </p>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mt-1 flex items-center justify-center gap-1">
              <Ticket className="w-3 h-3 text-[#10B981]" /> {t('profile', 'metricTickets')}
            </p>
          </button>

          <div className="min-h-[68px] p-2.5 rounded-2xl bg-gray-50/80 dark:bg-white/[0.04] text-center border border-black/[0.03] dark:border-white/[0.04] flex flex-col justify-center">
            <p className="text-lg font-black text-[#17131D] dark:text-white leading-none">
              {eventsCount}
            </p>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mt-1 flex items-center justify-center gap-1">
              <Calendar className="w-3 h-3 text-[#6600FF]" /> {t('profile', 'metricEvents')}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenSubscriptions?.('followers')}
            disabled={!onOpenSubscriptions}
            aria-label={t('profile', 'metricFollowersAria').replace('{count}', String(followersCount ?? 0))}
            className={`min-h-[68px] p-2.5 rounded-2xl bg-gray-50/80 dark:bg-white/[0.04] text-center border border-black/[0.03] dark:border-white/[0.04] active:scale-95 transition-transform cursor-pointer disabled:cursor-default disabled:active:scale-100 ${PROFILE_HEADER_FOCUS_RING}`}
            title={t('profile', 'metricFollowers')}
          >
            <p className="text-lg font-black text-[#17131D] dark:text-white leading-none">
              {followersCount ?? 0}
            </p>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mt-1 flex items-center justify-center gap-1">
              <Users className="w-3 h-3 text-[#6600FF]" /> {t('profile', 'metricFollowers')}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onOpenSubscriptions?.('users')}
            disabled={!onOpenSubscriptions}
            aria-label={t('profile', 'metricFollowingAria').replace('{count}', String(followingCount))}
            className={`min-h-[68px] p-2.5 rounded-2xl bg-gray-50/80 dark:bg-white/[0.04] text-center border border-black/[0.03] dark:border-white/[0.04] active:scale-95 transition-transform cursor-pointer disabled:cursor-default disabled:active:scale-100 ${PROFILE_HEADER_FOCUS_RING}`}
            title={t('profile', 'metricFollowing')}
          >
            <p className="text-lg font-black text-[#17131D] dark:text-white leading-none">
              {followingCount}
            </p>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mt-1 flex items-center justify-center gap-1">
              <Users className="w-3 h-3 text-[#EC4899]" /> {t('profile', 'metricFollowing')}
            </p>
          </button>
        </div>
      </div>
    </div>
  );
}
