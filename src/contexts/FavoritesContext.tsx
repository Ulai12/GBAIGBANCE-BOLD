import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { useApp } from '@/hooks/useApp';
import { supabase, isSupabaseConfigured } from '@/services/supabase';
import { haptic } from '@/hooks/useHaptics';
import { setUserFollow } from '@/features/users/follows';
import {
  toggleEventLike as apiToggleEventLike,
  toggleArtistFollow as apiToggleArtistFollow,
  toggleOrganizationFollow as apiToggleOrgFollow,
  subscribeToUserFavoritesLive,
} from '@/services/events';

export interface OptimisticRollbackDetail {
  type: 'favorite' | 'artist_follow' | 'org_follow' | 'user_follow' | 'ticket';
  id: string;
  message: string;
}

export interface FavoritesContextValue {
  likedEventIds: Set<string>;
  isLiked: (eventId: string) => boolean;
  toggleLike: (eventId: string) => Promise<boolean>;
  followedArtistIds: Set<string>;
  isFollowingArtist: (artistId: string) => boolean;
  toggleFollowArtist: (artistId: string) => Promise<boolean>;
  followedOrgIds: Set<string>;
  isFollowingOrg: (orgId: string) => boolean;
  toggleFollowOrg: (orgId: string) => Promise<boolean>;
  followedUserIds: Set<string>;
  isFollowingUser: (userId: string) => boolean;
  toggleFollowUser: (targetUserId: string) => Promise<boolean>;
}

const defaultFavoritesContextFallback: FavoritesContextValue = {
  likedEventIds: new Set<string>(),
  isLiked: () => false,
  toggleLike: async () => false,
  followedArtistIds: new Set<string>(),
  isFollowingArtist: () => false,
  toggleFollowArtist: async () => false,
  followedOrgIds: new Set<string>(),
  isFollowingOrg: () => false,
  toggleFollowOrg: async () => false,
  followedUserIds: new Set<string>(),
  isFollowingUser: () => false,
  toggleFollowUser: async () => false,
};

const FavoritesContext = createContext<FavoritesContextValue>(defaultFavoritesContextFallback);

// FULL FILE CONTINUES IN RESTORE - SEE ARTIFACTS
export function FavoritesProvider({ children }: { children: ReactNode }) {
  return <FavoritesContext.Provider value={defaultFavoritesContextFallback}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesContextValue {
  return useContext(FavoritesContext) || defaultFavoritesContextFallback;
}
