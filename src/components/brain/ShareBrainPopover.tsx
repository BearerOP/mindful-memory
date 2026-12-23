import { useEffect, useRef, useState } from 'react';
import { Share2 } from 'lucide-react';
import { skipToken, useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { NothingToShareError, useBrainShare } from '@/hooks/useBrainShare';
import { useAuth } from '@/contexts/AuthContext';
import type { Content } from '@/lib/api';
import { notify } from '@/lib/notify';
import { playSound } from '@/components/ui/sound';
import { SharePanel } from './SharePanel';

/** The header's share button: makes the collection public at a link, copies that link, or makes it private again. */
export function ShareBrainPopover() {
  const { isShared, expectShared, url, isLoading, isSaving, setShared } = useBrainShare();
  const { expressToken } = useAuth();
  // The saves the page has already loaded (useContent keeps them under this key). Only read here, never fetched
  const { data: saves } = useQuery<Content[]>({ queryKey: ['content', expressToken], queryFn: skipToken });
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<number>();

  useEffect(() => () => window.clearTimeout(copiedTimer.current), []);

  const copy = async (address: string) => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      playSound('copy');
      window.clearTimeout(copiedTimer.current);
      copiedTimer.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      notify.error({ title: 'Could not copy', description: 'Open the shared page and copy its address instead.' });
    }
  };

  const change = async (share: boolean) => {
    try {
      const link = await setShared(share);
      // Most people open this to send the link, so it is copied as soon as it exists
      if (link) await copy(`${window.location.origin}/shared/${link}`);
      else setCopied(false);
    } catch (error) {
      if (error instanceof NothingToShareError) {
        notify.error({ title: 'Nothing to share yet', description: 'Save a link first, then share your brain.' });
      } else {
        notify.error({ title: 'Sharing failed', description: error instanceof Error ? error.message : 'Please try again.' });
      }
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          data-slot="popover-trigger"
          aria-label={isShared ? 'Share your brain (shared now)' : 'Share your brain'}
          className="relative rounded-full w-10 h-10 text-[#4a3f35] hover:bg-black/5 data-[state=open]:bg-black/5"
        >
          <Share2 className="w-5 h-5" />
          {isShared && <span aria-hidden className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#957e5e] ring-2 ring-white" />}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={10}
        className="w-[min(22rem,calc(100vw-2rem))] origin-[--radix-popover-content-transform-origin] rounded-2xl border-[#957e5e]/15 bg-[#fcfaf8] p-5 text-[#4a3f35] shadow-xl"
      >
        <SharePanel
          // While the first answer loads the panel shows what it was last time, as Settings does
          shared={isLoading ? expectShared : isShared}
          loading={isLoading}
          pending={isSaving}
          url={url}
          copied={copied}
          count={saves ? saves.length : null}
          onShare={change}
          onCopy={() => url && copy(url)}
        />
      </PopoverContent>
    </Popover>
  );
}
