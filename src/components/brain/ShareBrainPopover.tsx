import { useEffect, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, Loader2, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { NothingToShareError, useBrainShare } from '@/hooks/useBrainShare';
import { sileo } from 'sileo';

/** The header's share button: makes the collection public at a link, copies that link, or makes it private again. */
export function ShareBrainPopover() {
  const { isShared, expectShared, url, isLoading, isSaving, setShared } = useBrainShare();
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<number>();

  useEffect(() => () => window.clearTimeout(copiedTimer.current), []);

  const copy = async (address: string) => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      window.clearTimeout(copiedTimer.current);
      copiedTimer.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      sileo.error({ title: 'Could not copy', description: 'Select the link and copy it by hand.' });
    }
  };

  const change = async (share: boolean) => {
    try {
      const link = await setShared(share);
      // Most people open this to send the link, so it is copied as soon as it exists
      if (link) await copy(`${window.location.origin}/shared/${link}`);
    } catch (error) {
      if (error instanceof NothingToShareError) {
        sileo.error({ title: 'Nothing to share yet', description: 'Save a link first, then share your brain.' });
      } else {
        sileo.error({ title: 'Sharing failed', description: error instanceof Error ? error.message : 'Please try again.' });
      }
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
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
        <h2 className="font-serif text-lg font-medium leading-tight">Share your brain</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[#4a3f35]/60">
          {expectShared
            ? 'Anyone with this link can see your saved links. They cannot change anything.'
            : 'Create a link that lets anyone see your saved links. They cannot change anything.'}
        </p>

        {isLoading ? (
          // The shape of what is about to load: the link and its two actions when the collection
          // was shared last time, the single button when it was not
          <div aria-hidden>
            <div className="mt-4 h-10 rounded-xl shimmer" />
            {expectShared && (
              <div className="mt-3 flex h-5 items-center justify-between">
                <div className="h-3 w-36 rounded shimmer" />
                <div className="h-3 w-20 rounded shimmer" />
              </div>
            )}
          </div>
        ) : url ? (
          <>
            <div className="mt-4 flex items-center gap-2">
              <input
                readOnly
                value={url}
                aria-label="Share link"
                onFocus={(event) => event.currentTarget.select()}
                className="h-10 min-w-0 flex-1 rounded-xl border border-[#957e5e]/20 bg-white px-3 text-sm text-[#4a3f35]/80 outline-none focus-visible:ring-2 focus-visible:ring-[#957e5e]/30"
              />
              <Button
                onClick={() => copy(url)}
                className="h-10 shrink-0 rounded-xl bg-[#957e5e] px-3.5 text-white hover:bg-[#4a3f35] active:scale-[0.97] transition-[background-color,transform] duration-150"
              >
                {copied ? <Check className="mr-1.5 h-4 w-4" /> : <Copy className="mr-1.5 h-4 w-4" />}
                {/* Both words share one place, so the button is as wide as the longer one from the start
                    and the link beside it keeps its width when the word changes */}
                <span className="grid text-left">
                  <span className={`col-start-1 row-start-1 ${copied ? 'invisible' : ''}`}>Copy</span>
                  <span className={`col-start-1 row-start-1 ${copied ? '' : 'invisible'}`}>Copied</span>
                </span>
              </Button>
            </div>
            <div className="mt-3 flex items-center justify-between text-sm">
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-[#957e5e] hover:text-[#4a3f35] transition-colors"
              >
                Open the shared page <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => change(false)}
                className="font-medium text-[#4a3f35]/50 hover:text-destructive transition-colors disabled:opacity-50"
              >
                Stop sharing
              </button>
            </div>
          </>
        ) : (
          <Button
            disabled={isSaving}
            onClick={() => change(true)}
            className="mt-4 h-10 w-full rounded-xl bg-[#957e5e] text-white hover:bg-[#4a3f35] active:scale-[0.97] transition-[background-color,transform] duration-150"
          >
            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Share2 className="mr-2 h-4 w-4" />}
            Create share link
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}
