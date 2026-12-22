import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, RotateCw } from 'lucide-react';

import { SharedBrainView } from '@/components/brain/SharedBrainView';
import { ApiError, brainApi, Content } from '@/lib/api';
import { readLastCount, saveLastCount } from '@/lib/lastCount';

/** 'missing': there is no shared brain at this address. 'failed': the page could not ask, or the server could not answer. */
type Failure = 'missing' | 'failed';

export default function SharedBrain() {
  const { shareLink } = useParams<{ shareLink: string }>();
  const [content, setContent] = useState<Content[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [failure, setFailure] = useState<Failure | null>(null);
  // As many placeholders as this brain held on the last visit from this device
  const [placeholders] = useState(() => readLastCount(`shared:${shareLink ?? ''}`));

  const load = useCallback(async () => {
    if (!shareLink) return;
    setFailure(null);
    setIsLoading(true);
    try {
      const response = await brainApi.getShared(shareLink);
      setContent(response.content);
      saveLastCount(`shared:${shareLink}`, response.content.length);
    } catch (err) {
      // Only a 404 says the brain is not there. Anything else may be the visitor's connection
      setFailure(err instanceof ApiError && err.status === 404 ? 'missing' : 'failed');
    } finally {
      setIsLoading(false);
    }
  }, [shareLink]);

  useEffect(() => {
    load();
  }, [load]);

  if (failure) {
    return (
      <motion.div
        className="min-h-screen bg-gradient-hero relative flex items-center justify-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <div className="text-center z-10 px-4">
          <div className="w-20 h-20 rounded-3xl bg-muted flex items-center justify-center mx-auto mb-6">
            <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 256 256" fill="none" aria-hidden="true"><path d="M 28 0 C 83.228 0 128 44.772 128 100 C 128 44.772 172.772 0 228 0 L 256 0 L 256 156 C 256 211.228 211.228 256 156 256 L 100 256 C 44.772 256 0 211.228 0 156 L 0 0 Z" fill="rgb(84, 84, 84)"></path></svg>
          </div>
          <h1 className="text-3xl font-highlight mb-4">{failure === 'missing' ? 'Brain Not Found' : 'Could not load this brain'}</h1>
          <p className="text-muted-foreground mb-6 max-w-md">
            {failure === 'missing'
              ? 'Could not find this brain. It may not exist or has been made private.'
              : 'Something went wrong on the way. Check your connection and try again.'}
          </p>
          <div className="flex items-center justify-center gap-6">
            {failure === 'failed' && (
              <button type="button" onClick={load} className="inline-flex items-center text-primary hover:underline">
                <RotateCw className="w-4 h-4 mr-2" />
                Try again
              </button>
            )}
            <Link to="/" className="inline-flex items-center text-primary hover:underline">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Go to homepage
            </Link>
          </div>
        </div>
      </motion.div>
    );
  }

  return <SharedBrainView content={content} isLoading={isLoading} placeholders={placeholders} />;
}
