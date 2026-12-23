import { motion } from 'framer-motion';
import { ArrowLeft, User, Bell, Palette, Shield, Share2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TactileButton } from '@/components/craft/tactile-button';
import { setSoundMuted, useSoundMuted } from '@/components/ui/sound';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

import { useProfile } from '@/hooks/useProfile';
import { NothingToShareError, useBrainShare } from '@/hooks/useBrainShare';
import { notify } from '@/lib/notify';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function Settings() {
  const { profile } = useProfile();
  const share = useBrainShare();
  const soundMuted = useSoundMuted();

  const signInMethods = [profile?.hasPassword && 'Password', profile?.hasGoogle && 'Google'].filter(Boolean).join(' and ');

  const changeSharing = async (on: boolean) => {
    try {
      await share.setShared(on);
    } catch (error) {
      if (error instanceof NothingToShareError) {
        notify.error({ title: 'Nothing to share yet', description: 'Save a link first, then share your brain.' });
      } else {
        notify.error({ title: 'Sharing failed', description: error instanceof Error ? error.message : 'Please try again.' });
      }
    }
  };

  return (
    <motion.div
      className="min-h-screen bg-gradient-hero relative"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      {/* <FloatingBubbles /> */}

      <div className="container mx-auto px-4 py-8 relative z-10 max-w-2xl">
        {/* Back Button */}
        <motion.div
          variants={itemVariants}
          initial="hidden"
          animate="visible"
          className="mb-8"
        >
          <Link
            to="/brain"
            className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Brain
          </Link>
        </motion.div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-6"
        >
          {/* Header */}
          <motion.div variants={itemVariants}>
            <h1 className="text-3xl font-bold mb-2">Settings</h1>
            <p className="text-muted-foreground">
              Manage your account and preferences
            </p>
          </motion.div>

          {/* Account */}
          <motion.div variants={itemVariants}>
            <Card className="glass-card border-0 shadow-glass">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5 text-primary" />
                  Account
                </CardTitle>
                <CardDescription>Your account information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="font-medium">{profile?.email ? 'Email' : 'Username'}</p>
                  <p className="text-sm text-muted-foreground break-all">
                    {profile ? profile.email || profile.username : '\u00a0'}
                  </p>
                </div>
                <div>
                  <p className="font-medium">Sign-in</p>
                  <p className="text-sm text-muted-foreground">{profile ? signInMethods : '\u00a0'}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Sharing */}
          <motion.div variants={itemVariants}>
            <Card className="glass-card border-0 shadow-glass">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Share2 className="w-5 h-5 text-primary" />
                  Sharing
                </CardTitle>
                <CardDescription>Control who can see your brain</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Public Brain</Label>
                    <p className="text-sm text-muted-foreground">
                      Allow others to view your collection via share link
                    </p>
                  </div>
                  <Switch
                    // While the answer loads the switch shows what it was last time, so it does not flick on
                    checked={share.isLoading ? share.expectShared : share.isShared}
                    disabled={share.isLoading || share.isSaving}
                    onCheckedChange={changeSharing}
                    aria-label="Public Brain"
                  />
                </div>
                {/* This line is always here: blank while the answer loads, then the link or the word that
                    there is none. The cards below never move when sharing loads or is switched. */}
                <p className="text-sm text-muted-foreground">
                  {share.isLoading ? (
                    '\u00a0'
                  ) : share.url ? (
                    <a href={share.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline break-all">
                      {share.url}
                    </a>
                  ) : (
                    'Private: only you can see your brain.'
                  )}
                </p>
              </CardContent>
            </Card>
          </motion.div>

          {/* Notifications */}
          <motion.div variants={itemVariants}>
            <Card className="glass-card border-0 shadow-glass">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="w-5 h-5 text-primary" />
                  Notifications
                </CardTitle>
                <CardDescription>Manage notification preferences</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Email Notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      Receive updates about your brain
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Appearance */}
          <motion.div variants={itemVariants}>
            <Card className="glass-card border-0 shadow-glass">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Palette className="w-5 h-5 text-primary" />
                  Appearance
                </CardTitle>
                <CardDescription>Customize the look and feel</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Dark Mode</Label>
                    <p className="text-sm text-muted-foreground">
                      Switch to dark theme
                    </p>
                  </div>
                  <Switch />
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="interface-sounds">Interface sounds</Label>
                    <p className="text-sm text-muted-foreground">
                      A soft sound for a press, a send and a save
                    </p>
                  </div>
                  <Switch id="interface-sounds" checked={!soundMuted} onCheckedChange={(on) => setSoundMuted(!on)} />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Privacy */}
          <motion.div variants={itemVariants}>
            <Card className="glass-card border-0 shadow-glass">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-primary" />
                  Privacy & Security
                </CardTitle>
                <CardDescription>Your data and security settings</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-3">
                <TactileButton variant="secondary" size="md" className="h-10">
                  Export My Data
                </TactileButton>
                <TactileButton variant="destructive" size="md" className="h-10">
                  Delete Account
                </TactileButton>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
}
