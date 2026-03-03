import { motion, Variants } from 'framer-motion';
import { Brain } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
      delayChildren: 0.2,
    },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: 'spring' as const,
      stiffness: 100,
      damping: 12,
    },
  },
};

export function Hero() {
  const navigate = useNavigate();

  return (
    <div className="relative min-h-screen flex flex-col bg-background selection:bg-earth/20 font-sans">
      {/* Top Header */}
      <motion.header
        className="w-full max-w-7xl mx-auto py-6 px-8 flex items-center justify-between z-20"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
          <img src="/logo.svg" className="w-8 h-8" alt="Logo" />
          <span className="font-semibold text-xl text-foreground tracking-tight">Second Brain</span>
        </div>

        {/* Center Nav Links */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-foreground/80">
          <a href="#features" className="hover:text-foreground transition-colors">Features</a>
          <a href="#how-it-works" className="hover:text-foreground transition-colors">How it Works</a>
          <a href="#pricing" className="hover:text-foreground transition-colors">Pricing</a>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-4">
          <a href="/login" className="text-sm font-medium text-foreground/80 hover:text-foreground transition-colors hidden sm:block">
            Sign In
          </a>
          <Button
            className="rounded-full px-6 bg-earth hover:bg-earth-dark text-white font-medium"
            onClick={() => navigate('/login')}
          >
            Get Started
          </Button>
        </div>
      </motion.header>

      {/* Main Hero Content */}
      <motion.section
        className="flex-1 flex flex-col items-center justify-center px-4 pt-20 pb-32 z-10"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <div className="max-w-4xl mx-auto text-center w-full">
          {/* Subtitle Pill */}
          <motion.div variants={itemVariants} className="mb-8 flex justify-center">
            <div className="bg-sand/50 border border-border rounded-full px-4 py-1.5 text-xs font-medium text-earth-dark uppercase tracking-widest">
              A NEW WAY TO MANAGE KNOWLEDGE
            </div>
          </motion.div>

          {/* Title */}
          <motion.h1
            variants={itemVariants}
            className="text-5xl md:text-7xl lg:text-[5.5rem] font-serif text-foreground leading-[1.1] mb-8"
          >
            Your digital mind,<br />
            <span className="text-earth italic font-highlight font-[1000] tracking-tight">beautifully organized.</span>
          </motion.h1>

          <motion.p
            variants={itemVariants}
            className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto font-light leading-relaxed"
          >
            The modern space to secure ideas, save resources, and build your personal knowledge base without the clutter.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div variants={itemVariants} className="flex flex-col sm:flex-row gap-4 justify-center mb-24">
            <Button
              className="rounded-full bg-earth hover:bg-earth-dark text-white px-10 py-7 text-lg font-medium shadow-glow transition-all hover:scale-105 active:scale-95"
              onClick={() => navigate('/login')}
            >
              Start Your Brain for Free
            </Button>
          </motion.div>

          {/* Dashboard Preview / Mockup */}
          <motion.div
            variants={itemVariants}
            className="relative max-w-5xl mx-auto"
          >
            <div className="relative p-[6px] bg-white/20 backdrop-blur-md rounded-[2.2rem] shadow-3xl border border-white/30 group">
              <div className="aspect-[16/10] w-full bg-white rounded-3xl overflow-hidden relative border border-border/50">
                {/* Window Header */}
                <div className="h-10 border-b border-border/50 bg-sand/20 flex items-center px-4 gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-400/80"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-yellow-400/80"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-green-400/80"></div>
                </div>

                {/* Real Preview Image */}
                <div className="relative w-full h-full">
                  <img
                    src="/hero-preview.png"
                    alt="Dashboard Preview"
                    className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.01]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/5 to-transparent pointer-events-none" />
                </div>
              </div>
            </div>
            {/* Soft decorative background shadow underneath the mock */}
            <div className="absolute -inset-10 bg-earth/5 rounded-[3rem] -z-10 blur-3xl"></div>
          </motion.div>
        </div>
      </motion.section>
    </div>
  );
}
