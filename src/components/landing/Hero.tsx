import { motion, Variants } from 'framer-motion';
import { Brain, Sparkles, Search, Share2 } from 'lucide-react';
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
    <motion.section
      className="relative min-h-screen flex items-center justify-center px-4 py-20"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="max-w-4xl mx-auto text-center z-10">
        {/* Logo/Icon */}
        <motion.div
          variants={itemVariants}
          className="mb-8 flex justify-center"
        >
          <motion.div
            className="relative"
            animate={{
              y: [-5, 5, -5],
            }}
            transition={{
              duration: 4,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-primary/20 to-accent/20 backdrop-blur-sm flex items-center justify-center glow-purple">
              <Brain className="w-12 h-12 text-primary" />
            </div>
            <motion.div
              className="absolute -top-2 -right-2"
              animate={{ rotate: [0, 15, -15, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <Sparkles className="w-6 h-6 text-accent-foreground opacity-70" />
            </motion.div>
          </motion.div>
        </motion.div>

        {/* Title */}
        <motion.h1
          variants={itemVariants}
          className="text-5xl md:text-7xl font-bold mb-6 bg-gradient-to-r from-foreground via-primary to-lavender-deep bg-clip-text text-transparent"
        >
          Your Second Brain
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          variants={itemVariants}
          className="text-xl md:text-2xl text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed"
        >
          Save everything that matters. Find anything with{' '}
          <span className="text-primary font-medium">AI-powered search</span>.
          Your personal knowledge vault, beautifully organized.
        </motion.p>

        {/* CTA Buttons */}
        <motion.div
          variants={itemVariants}
          className="flex flex-col sm:flex-row gap-4 justify-center mb-16"
        >
          <Button
            size="lg"
            className="text-lg px-8 py-6 rounded-2xl glow-purple hover:scale-105 transition-transform"
            onClick={() => navigate('/login')}
          >
            <Sparkles className="w-5 h-5 mr-2" />
            Get Started Free
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="text-lg px-8 py-6 rounded-2xl glass hover:scale-105 transition-transform"
            onClick={() => navigate('/login')}
          >
            Sign In
          </Button>
        </motion.div>

        {/* Features Preview */}
        <motion.div
          variants={itemVariants}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto"
        >
          <FeatureCard
            icon={<Brain className="w-6 h-6" />}
            title="Save Anything"
            description="Articles, videos, products, links, notes — all in one place"
          />
          <FeatureCard
            icon={<Search className="w-6 h-6" />}
            title="Smart Search"
            description="Find resources using natural language queries"
          />
          <FeatureCard
            icon={<Share2 className="w-6 h-6" />}
            title="Share Collections"
            description="Create shareable links to your curated resources"
          />
        </motion.div>
      </div>
    </motion.section>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <motion.div
      className="glass-card p-6 text-center hover-lift"
      whileHover={{ scale: 1.02 }}
      transition={{ type: 'spring', stiffness: 300 }}
    >
      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-4 text-primary">
        {icon}
      </div>
      <h3 className="font-semibold text-lg mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </motion.div>
  );
}
