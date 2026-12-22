import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { brainApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

/** Thrown when sharing is turned on for a collection with nothing in it. */
export class NothingToShareError extends Error {}

/** Whether the signed-in person's collection is public, its address, and the switch for it. */
export function useBrainShare() {
  const { expressToken } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ['brain-share', expressToken];

  const { data: link = null, isLoading } = useQuery({
    queryKey,
    queryFn: async () => (await brainApi.getShare(expressToken!)).link,
    enabled: !!expressToken,
    staleTime: 60 * 1000,
  });

  const mutation = useMutation({
    mutationFn: async (share: boolean) => {
      if (!expressToken) throw new Error('Not signed in');
      const response = await brainApi.toggleShare(share, expressToken);
      if (share && !response.link) throw new NothingToShareError();
      return share ? response.link! : null;
    },
    onSuccess: (next) => queryClient.setQueryData(queryKey, next),
  });

  return {
    isShared: !!link,
    /** The public address, or null while the collection is private. */
    url: link ? `${window.location.origin}/shared/${link}` : null,
    isLoading,
    isSaving: mutation.isPending,
    setShared: mutation.mutateAsync,
  };
}
