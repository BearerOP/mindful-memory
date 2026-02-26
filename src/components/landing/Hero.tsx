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
          <div className="w-8 h-8 rounded-lg bg-earth flex items-center justify-center">
            {/* <Brain className="w-5 h-5 text-white" /> */}
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none"><path d="M 28 0 C 83.228 0 128 44.772 128 100 C 128 44.772 172.772 0 228 0 L 256 0 L 256 156 C 256 211.228 211.228 256 156 256 L 100 256 C 44.772 256 0 211.228 0 156 L 0 0 Z" fill="rgb(84, 84, 84)"></path></svg>

          </div>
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
              className="rounded-full bg-earth hover:bg-earth-dark text-white px-8 py-6 text-base font-medium shadow-glow transition-transform hover:scale-105"
              onClick={() => navigate('/login')}
            >
              Start Your Brain for Free
            </Button>
            <Button
              variant="outline"
              className="rounded-full px-8 py-6 text-base font-medium bg-white/50 border-border hover:bg-white text-foreground transition-transform hover:scale-105"
              onClick={() => {
                document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Watch Demo
            </Button>
          </motion.div>

          {/* Dashboard Preview / Mockup */}
          <motion.div
            variants={itemVariants}
            className="relative max-w-5xl mx-auto"
          >
            <div className="aspect-[16/9] w-full bg-white rounded-2xl shadow-2xl border border-border/50 overflow-hidden relative">
              {/* Window Controls */}
              <div className="h-12 border-b border-border/50 bg-background/50 flex items-center px-4 gap-2">
                <div className="w-3 h-3 rounded-full bg-red-400"></div>
                <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                <div className="w-3 h-3 rounded-full bg-green-400"></div>
                {/* Visual Search Bar */}
                <div className="ml-4 flex-1 max-w-md mx-auto h-7 bg-white rounded-md border border-border/50 flex items-center px-3 text-xs text-muted-foreground">
                  Search your second brain...
                </div>
              </div>

              {/* Fake Content Cards */}
              <div className="p-8 bg-background/30 h-full flex gap-6">
                <div className="flex-1 bg-white rounded-xl border border-border/50 shadow-sm p-6 flex flex-col">
                  <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-1 rounded w-max mb-3 uppercase tracking-wider">Article</span>
                  <h3 className="font-semibold text-lg mb-2">Design Principles for 2024</h3>
                  <div className="flex gap-2 mb-auto mt-2">
                    <span className="text-xs bg-muted px-2 py-1 rounded">UI</span>
                    <span className="text-xs bg-muted px-2 py-1 rounded">Aesthetics</span>
                  </div>
                </div>

                <div className="flex-1 bg-white rounded-xl border border-border/50 shadow-sm p-6 flex flex-col opacity-80">
                  <span className="text-[10px] font-bold text-[#e1a140] bg-[#e1a140]/10 px-2 py-1 rounded w-max mb-3 uppercase tracking-wider">Video</span>
                  <h3 className="font-semibold text-lg mb-2">The Philosophy of Stoicism</h3>
                  <div className="flex gap-2 mb-auto mt-2">
                    <span className="text-xs bg-muted px-2 py-1 rounded">Mindset</span>
                    <span className="text-xs bg-muted px-2 py-1 rounded">Life</span>
                  </div>
                </div>

                <div className="flex-1 bg-white rounded-xl border border-border/50 shadow-sm p-6 flex flex-col opacity-60">
                  <span className="text-[10px] font-bold text-[#4eae5a] bg-[#4eae5a]/10 px-2 py-1 rounded w-max mb-3 uppercase tracking-wider">Note</span>
                  <h3 className="font-semibold text-lg mb-2">Sustainable Tech Trends</h3>
                  <div className="flex gap-2 mb-auto mt-2">
                    <span className="text-xs bg-muted px-2 py-1 rounded">Future</span>
                  </div>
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
