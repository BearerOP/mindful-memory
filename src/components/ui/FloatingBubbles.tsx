import { motion } from 'framer-motion';

interface Bubble {
  id: number;
  size: number;
  x: number;
  y: number;
  duration: number;
  delay: number;
}

const bubbles: Bubble[] = [
  { id: 1, size: 120, x: 10, y: 20, duration: 8, delay: 0 },
  { id: 2, size: 80, x: 80, y: 60, duration: 10, delay: 1 },
  { id: 3, size: 60, x: 25, y: 70, duration: 7, delay: 2 },
  { id: 4, size: 100, x: 70, y: 30, duration: 9, delay: 0.5 },
  { id: 5, size: 50, x: 50, y: 80, duration: 11, delay: 1.5 },
  { id: 6, size: 90, x: 90, y: 45, duration: 8.5, delay: 2.5 },
  { id: 7, size: 70, x: 15, y: 50, duration: 9.5, delay: 0.8 },
];

export function FloatingBubbles() {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      {bubbles.map((bubble) => (
        <motion.div
          key={bubble.id}
          className="absolute rounded-full opacity-30"
          style={{
            width: bubble.size,
            height: bubble.size,
            left: `${bubble.x}%`,
            top: `${bubble.y}%`,
            background: `radial-gradient(circle at 30% 30%, 
              hsl(270 60% 90% / 0.8), 
              hsl(270 50% 80% / 0.4), 
              hsl(25 60% 90% / 0.2)
            )`,
            filter: 'blur(1px)',
          }}
          animate={{
            y: [-20, 20, -20],
            x: [-10, 10, -10],
            scale: [1, 1.05, 1],
          }}
          transition={{
            duration: bubble.duration,
            repeat: Infinity,
            delay: bubble.delay,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
}
