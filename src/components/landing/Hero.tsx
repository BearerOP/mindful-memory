import { motion, Variants } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Link, useNavigate } from 'react-router-dom';
import { BrainDemo } from '@/components/demos/BrainDemo';
import { easeOut } from '@/lib/motion';

/**
 * The page opens as one move with the title leading: the title rises first, the line and the button follow
 * close behind (80ms and 140ms), and the picture last (220ms). The label above the title and the top bar
 * only fade: they are chrome, and chrome that travels competes with the title.
 */
const rise = (delay: number, distance = 12): Variants => ({
  hidden: { opacity: 0, y: distance },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: easeOut, delay } },
});
const fade: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.4, ease: 'easeOut' } },
};

export function Hero() {
  const navigate = useNavigate();

  return (
    <div className="relative min-h-screen flex flex-col bg-background selection:bg-earth/20 font-sans">
      <motion.header
        className="w-full max-w-7xl mx-auto py-6 px-8 flex items-center justify-between z-20"
        variants={fade}
        initial="hidden"
        animate="visible"
      >
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
          <img src="/logo.svg" width={32} height={32} className="w-8 h-8" alt="Logo" />
          <span className="font-semibold text-xl text-foreground tracking-tight">Second Brain</span>
        </div>

        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-foreground/80">
          <a href="#features" className="hover:text-foreground transition-colors">Features</a>
          <a href="#how-it-works" className="hover:text-foreground transition-colors">How it Works</a>
          <a href="#pricing" className="hover:text-foreground transition-colors">Pricing</a>
        </nav>

        <div className="flex items-center gap-4">
          <Link to="/login" className="text-sm font-medium text-foreground/80 hover:text-foreground transition-colors hidden sm:block">
            Sign In
          </Link>
          <Button
            className="rounded-full px-6 bg-earth hover:bg-earth-dark text-white font-medium"
            onClick={() => navigate('/signup')}
          >
            Get Started
          </Button>
        </div>
      </motion.header>

      <motion.section
        className="flex-1 flex flex-col items-center justify-center px-4 pt-20 z-10"
        initial="hidden"
        animate="visible"
      >
        <div className="max-w-4xl mx-auto text-center w-full">
          <motion.div variants={fade} className="mb-8 flex justify-center">
            <div className="bg-sand/50 border border-border rounded-full px-4 py-1.5 text-xs font-medium text-earth-dark uppercase tracking-widest">
              A NEW WAY TO MANAGE KNOWLEDGE
            </div>
          </motion.div>

          <motion.h1
            variants={rise(0)}
            className="text-5xl md:text-7xl lg:text-[5.5rem] font-serif text-foreground leading-[1.1] mb-8"
          >
            Your digital mind,<br />
            <span className="text-earth italic font-highlight font-[1000] tracking-tight">beautifully organized.</span>
          </motion.h1>

          <motion.p
            variants={rise(0.08, 10)}
            className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto font-light leading-relaxed"
          >
            The modern space to secure ideas, save resources, and build your personal knowledge base without the clutter.
          </motion.p>

          <motion.div variants={rise(0.14, 10)} className="flex flex-col sm:flex-row gap-4 justify-center mb-20">
            <Button
              className="rounded-full bg-earth hover:bg-earth-dark text-white px-10 py-7 text-lg font-medium shadow-glow transition-[background-color,transform] duration-200 active:scale-[0.97]"
              onClick={() => navigate('/signup')}
            >
              Start Your Brain for Free
            </Button>
          </motion.div>

          {/* The product at work, in place of a screenshot. Its window runs off the bottom, onto the rule that ends the hero. */}
          <motion.div id="how-it-works" variants={rise(0.22, 16)} className="mx-auto max-w-5xl scroll-mt-8 border-b border-[#e8dfd5]">
            {/* A picture of the product, not a part of the page: its drawn button is not one to offer anyone */}
            <div aria-hidden>
              <BrainDemo variant="hero" />
            </div>
          </motion.div>
        </div>
      </motion.section>
    </div>
  );
}
