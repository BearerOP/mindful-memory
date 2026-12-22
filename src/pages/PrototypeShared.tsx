import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SharedBrainView } from '@/components/brain/SharedBrainView';
import { SAMPLE_SAVES } from '@/components/proto/samples';

/**
 * Development only: the shared-brain page over the sample saves. The view itself is the one the
 * real page uses (/shared/:shareLink); this is a way to look at it without a share link.
 * /prototype/shared?state=loading&owner=none
 * It loads for 600 ms, as the real page does while it asks the server; `state=loading` holds that.
 */
export default function PrototypeShared() {
  const [params] = useSearchParams();
  const hold = params.get('state') === 'loading';
  const [isLoading, setIsLoading] = useState(true);
  useEffect(() => {
    if (hold) return;
    const timer = window.setTimeout(() => setIsLoading(false), 600);
    return () => window.clearTimeout(timer);
  }, [hold]);
  const content = params.get('owner') === 'none' ? SAMPLE_SAVES.map((item) => ({ ...item, userId: undefined })) : SAMPLE_SAVES;
  return <SharedBrainView content={isLoading ? [] : content} isLoading={isLoading} placeholders={SAMPLE_SAVES.length} />;
}
