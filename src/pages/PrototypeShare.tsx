import { useEffect, useRef, useState } from 'react';
import { Share2, Settings, LogOut } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { sileo } from 'sileo';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { SharePanel, type SharePanelProps } from '@/components/proto/SharePanel';
import { SAMPLE_SAVES } from '@/components/proto/samples';
import { Seg } from '@/components/proto/Chrome';

/**
 * Development only: the share panel in two drawings. The one under the header button is live (it
 * waits 700 ms where the server would answer); the four below are each state held still.
 * /prototype/share?v=switch|link&from=off|on&open=0
 */
const URL_ON = 'https://query.bearerop.in/shared/3fa9c27b61e84d0f9a5c2e7b1d4f8a6c0e3b9d7f5a1c4e8b2d6f0a3c7e9bd41e07';
// The classes ShareBrainPopover gives its popover today, so the panel is at its real size
const BOX = 'w-[min(22rem,calc(100vw-2rem))] origin-[--radix-popover-content-transform-origin] rounded-2xl border-[#957e5e]/15 bg-[#fcfaf8] p-5 text-[#4a3f35] shadow-xl';
const STATES: { name: string; note: string; props: Pick<SharePanelProps, 'shared' | 'pending' | 'copied'> }[] = [
  { name: 'Off', note: 'private', props: { shared: false, pending: false, copied: false } },
  { name: 'Turning on', note: 'waiting for the server', props: { shared: false, pending: true, copied: false } },
  { name: 'On', note: 'public', props: { shared: true, pending: false, copied: false } },
  { name: 'Copied', note: 'for 1.6 s after a copy', props: { shared: true, pending: false, copied: true } },
];
const LEADS = {
  switch: <><b>A. Led by a switch.</b> The switch is the state and the line under it says it in words. The link is cut in its middle so both ends read, the copy icon turns into a tick, and the last line says how many saves a visitor can see.</>,
  link: <><b>B. Led by the link.</b> The link and its Copy are the first thing in the panel. Under it, a strip of what a visitor will see. Opening the page and stopping are two buttons of equal size, and stopping is marked as the one that ends something.</>,
};

export default function PrototypeShare() {
  const [params, setParams] = useSearchParams();
  const variant = params.get('v') === 'link' ? 'link' : 'switch';
  const [shared, setShared] = useState(params.get('from') !== 'off');
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(URL_ON);
      setCopied(true);
      timers.current.push(window.setTimeout(() => setCopied(false), 1600));
    } catch {
      sileo.error({ title: 'Could not copy', description: 'Open the shared page and copy its address instead.' });
    }
  };
  const change = (share: boolean) => {
    setPending(true);
    timers.current.push(window.setTimeout(() => {
      setPending(false);
      setShared(share);
      // As today: most people open this to send the link, so it is copied as soon as it exists
      if (share) copy();
    }, 700));
  };
  const facts = { variant, url: URL_ON, saves: SAMPLE_SAVES } as const;

  return (
    <div className="pr-page">
      <div className="pr-bar">
        <p className="pr-bar__name">Share panel<small>prototype</small></p>
        <Seg label="Panel" value={variant} onChange={(v) => setParams({ v }, { replace: true })} options={[['switch', 'A. Switch'], ['link', 'B. Link']] as const} />
      </div>

      {/* The brain page's header, with the same classes, so the button and the panel are where they will be */}
      <header className="px-6 py-4 bg-white/40 backdrop-blur-md border-b border-earth/5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-white/40 backdrop-blur-md flex items-center justify-center border border-[#957e5e]/20 shadow-sm overflow-hidden">
              <img src="/logo.svg" width={20} height={20} className="w-5 h-5" alt="" />
            </div>
            <span className="min-w-0 truncate font-serif text-[#4a3f35] text-lg font-medium tracking-tight">Mira's Brain</span>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <Popover defaultOpen={params.get('open') !== '0'}>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={shared ? 'Share your brain (shared now)' : 'Share your brain'} className="relative rounded-full w-10 h-10 text-[#4a3f35] hover:bg-black/5 data-[state=open]:bg-black/5">
                  <Share2 className="w-5 h-5" />
                  {shared && <span aria-hidden className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#957e5e] ring-2 ring-white" />}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" sideOffset={10} className={BOX}>
                <SharePanel {...facts} shared={shared} pending={pending} copied={copied} onShare={change} onCopy={copy} />
              </PopoverContent>
            </Popover>
            <Button variant="ghost" size="icon" aria-label="Settings" className="rounded-full w-10 h-10 text-[#4a3f35] hover:bg-black/5"><Settings className="w-5 h-5" /></Button>
            <Button variant="ghost" size="icon" aria-label="Sign out" className="rounded-full w-10 h-10 text-[#4a3f35] hover:bg-black/5"><LogOut className="w-5 h-5" /></Button>
          </div>
        </div>
      </header>

      <p className="ps-lead">{LEADS[variant]} The panel under the header button is live. Below, each state held still, at the panel's real size: all four are one box.</p>
      <div className="ps-board">
        {STATES.map((state) => (
          <div key={state.name} className="ps-cell" data-state={state.name}>
            <p className="ps-cell__label">{state.name}<small>{state.note}</small></p>
            <div className={`${BOX} border`} {...{ inert: '' }}>
              <SharePanel {...facts} {...state.props} onShare={() => {}} onCopy={() => {}} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
