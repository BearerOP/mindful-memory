import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Profile, userApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

const NAME_KEY = 'query:first-name';

/** "Ankit" from "Ankit Yadav", "ankit.yadav@example.com" or "ankit_y". */
export function firstNameOf(profile: Pick<Profile, 'name' | 'username'>): string | null {
  const source = (profile.name || profile.username.split('@')[0]).trim();
  const first = source.split(/[\s._\-+]+/).find(Boolean);
  return first ? first.charAt(0).toUpperCase() + first.slice(1) : null;
}

/** The name shown last time for this account, so the header does not change a moment after the page opens. */
function readSavedName(userId: string | undefined): string | null {
  try {
    const saved = JSON.parse(localStorage.getItem(NAME_KEY) || 'null');
    return saved && saved.userId === userId && typeof saved.firstName === 'string' ? saved.firstName : null;
  } catch {
    return null;
  }
}

/** Who is signed in. `firstName` is null until it is known, and stays null if the account has no usable name. */
export function useProfile() {
  const { user, expressToken } = useAuth();

  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile', expressToken],
    queryFn: () => userApi.me(expressToken!),
    enabled: !!expressToken,
    staleTime: 10 * 60 * 1000,
  });

  const firstName = profile ? firstNameOf(profile) : readSavedName(user?.id);

  useEffect(() => {
    if (!profile || !user) return;
    try {
      localStorage.setItem(NAME_KEY, JSON.stringify({ userId: user.id, firstName: firstNameOf(profile) }));
    } catch {
      // Without storage the name is simply fetched again next time
    }
  }, [profile, user]);

  return { profile: profile ?? null, firstName, isLoading };
}
