import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { motion } from 'framer-motion';
import { notify } from '@/lib/notify';
import { rememberSignIn } from '@/lib/lastSignIn';

export default function AuthCallback() {
    const navigate = useNavigate();
    const location = useLocation();
    const { setToken } = useAuth();

    useEffect(() => {
        const queryParams = new URLSearchParams(location.search);
        const token = queryParams.get('token');

        // Anything can be typed into this address, so the token has to look like a live sign-in
        if (token && setToken(token)) {
            // This page is only reached from a Google sign-in
            rememberSignIn('google');
            navigate('/brain', { replace: true });
        } else {
            notify.error({ title: 'Sign in failed', description: 'Could not complete the sign in. Please try again.' });
            navigate('/login', { replace: true });
        }
    }, [location, navigate, setToken]);

    return (
        <div className="min-h-screen bg-gradient-hero flex items-center justify-center">
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-primary flex flex-col items-center gap-4"
            >
                <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                <h2 className="text-xl font-semibold">Completing sign in...</h2>
            </motion.div>
        </div>
    );
}
