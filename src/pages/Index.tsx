import { motion } from 'framer-motion';
import { Hero } from '@/components/landing/Hero';
import { Features } from '@/components/landing/Features';
import { Pricing } from '@/components/landing/Pricing';
import { FAQ } from '@/components/landing/FAQ';
import { Footer } from '@/components/landing/Footer';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { testBackendConnection } from '@/lib/testBackendConnection';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';

const Index = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [backendStatus, setBackendStatus] = useState<{
    checking: boolean;
    success?: boolean;
    message?: string;
    latency?: number;
  }>({ checking: true });

  // Test backend connectivity on mount
  useEffect(() => {
    testBackendConnection().then((result) => {
      setBackendStatus({
        checking: false,
        success: result.success,
        message: result.message,
        latency: result.latency,
      });
      console.log('Backend connectivity test:', result);
    });
  }, []);

  // Redirect to dashboard if already logged in
  useEffect(() => {
    if (!loading && user) {
      navigate('/brain');
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-hero flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-primary"
        >
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </motion.div>
      </div>
    );
  }

  return (
    <motion.div
      className="min-h-screen bg-gradient-hero relative overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >

      {/* Backend Status Indicator */}
      {/* <div className="fixed bottom-4 right-4 z-50">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex items-center gap-2 px-3 py-2 rounded-full text-xs font-medium shadow-lg ${backendStatus.checking
              ? 'bg-muted text-muted-foreground'
              : backendStatus.success
                ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                : 'bg-destructive/10 text-destructive'
            }`}
        >
          {backendStatus.checking ? (
            <>
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>Checking backend...</span>
            </>
          ) : backendStatus.success ? (
            <>
              <CheckCircle className="w-3 h-3" />
              <span>Backend connected {backendStatus.latency && `(${backendStatus.latency}ms)`}</span>
            </>
          ) : (
            <>
              <XCircle className="w-3 h-3" />
              <span>Backend offline</span>
            </>
          )}
        </motion.div>
      </div> */}

      <Hero />
      <Features />
      <Pricing />
      <FAQ />
      <Footer />
    </motion.div>
  );
};

export default Index;
