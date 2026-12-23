import { motion } from 'framer-motion';
import { BrainDemo } from '@/components/demos/BrainDemo';

/**
 * The right half of the sign-in page: a panel with one line of words and the product at work under it.
 * Hidden below `lg`, where the form has the whole screen.
 */
export function SignInAside({ className = '' }: { className?: string }) {
  return (
    <motion.aside
      aria-hidden
      // A picture, like the one on the landing page: nothing in it is pressed or heard
      {...{ inert: '' }}
      className={`relative p-3 ${className}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4, delay: 0.12 }}
    >
      <div className="flex h-full flex-col overflow-hidden rounded-[28px] bg-[#efe9e1] [container-type:size]">
        {/* One line at any width: it is sized from the panel, so a late font or a narrow window never changes its height */}
        <p className="flex min-h-[96px] flex-1 items-center whitespace-nowrap px-[5.7cqw] font-serif-premium text-[clamp(15px,3.7cqw,26px)] leading-8 text-[#4a3f35]">
          Save anything. Find it by what it was about.
        </p>
        {/* The demo keeps its own shape and sits in the panel's bottom right corner, where its window runs off both edges */}
        <div className="ml-auto w-full shrink-0" style={{ maxWidth: 'calc((100cqh - 96px) * 640 / 620)' }}>
          <BrainDemo variant="side" />
        </div>
      </div>
    </motion.aside>
  );
}
