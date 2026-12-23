import { Toaster } from "sileo";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { GuestRoute } from "@/components/GuestRoute";
import { SoundEffects } from "@/components/ui/sound";
import Index from "./pages/Index";
import Login from "./pages/Login";
import Brain from "./pages/Brain";
import Settings from "./pages/Settings";
import SharedBrain from "./pages/SharedBrain";
import NotFound from "./pages/NotFound";
import AuthCallback from "./pages/AuthCallback";
import { lazy, Suspense, useEffect, useState } from "react";

// Development only: left out of a production build altogether
const PrototypeStage = import.meta.env.DEV ? lazy(() => import("./pages/PrototypeStage")) : null;
const prototypes = import.meta.env.DEV
  ? ([
      ["cards", lazy(() => import("./pages/PrototypeCards"))],
      ["share", lazy(() => import("./pages/PrototypeShare"))],
      ["shared", lazy(() => import("./pages/PrototypeShared"))],
      ["capture", lazy(() => import("./pages/PrototypeCapture"))],
    ] as const)
  : null;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      retry: 1,
    },
  },
});

/**
 * Messages sit at the bottom left, except on a phone. There the capture panel is a sheet along the
 * bottom edge, and a message over it would cover its buttons, so they come in at the top.
 */
function Toasts() {
  const [phone, setPhone] = useState(() => window.matchMedia('(max-width: 639px)').matches);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 639px)');
    const update = () => setPhone(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return <Toaster position={phone ? 'top-center' : 'bottom-left'} />;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    {/* Presses, and what comes back from them, are heard: see components/ui/sound.tsx and lib/notify.ts */}
    <SoundEffects>
    {/* With "user", people who ask for reduced motion get fades without movement */}
    <MotionConfig reducedMotion="user">
    <AuthProvider>
      <TooltipProvider>
        <Toasts />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            {/* One page at two addresses. As a parent route it stays mounted between them, so what was typed is kept */}
            <Route
              element={
                <GuestRoute>
                  <Login />
                </GuestRoute>
              }
            >
              <Route path="/login" element={null} />
              <Route path="/signup" element={null} />
            </Route>
            <Route
              path="/brain"
              element={
                <ProtectedRoute>
                  <Brain />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <Settings />
                </ProtectedRoute>
              }
            />
            <Route path="/shared/:shareLink" element={<SharedBrain />} />
            <Route path="/auth-callback" element={<AuthCallback />} />
            {PrototypeStage && (
              <Route
                path="/prototype/stage"
                element={
                  <Suspense fallback={null}>
                    <PrototypeStage />
                  </Suspense>
                }
              />
            )}
            {prototypes && prototypes.map(([name, Page]) => (
              <Route
                key={name}
                path={`/prototype/${name}`}
                element={
                  <Suspense fallback={null}>
                    <Page />
                  </Suspense>
                }
              />
            ))}
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
    </MotionConfig>
    </SoundEffects>
  </QueryClientProvider>
);

export default App;
