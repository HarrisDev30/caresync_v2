'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Activity, Eye, EyeOff, Lock, Mail, AlertCircle, ShieldCheck } from 'lucide-react';
import { loginWithCredentials, isAuthenticated, getActiveStaffUser, STAFF_PRESETS } from '@/lib/api';
import { StaffUser } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

function getLandingRoute(role: StaffUser['role']): string {
  switch (role) {
    case 'ADMINISTRATOR':
      return '/analytics';
    case 'PHYSICIAN':
      return '/patients';
    case 'LABORATORY_USER':
      return '/labs';
    case 'PATIENT':
      return '/patient-portal';
    case 'TRIAGE_NURSE':
    case 'RECEPTIONIST':
    default:
      return '/';
  }
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const savedTheme = localStorage.getItem('caresync_theme');
    if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
    }

    if (isAuthenticated()) {
      const user = getActiveStaffUser();
      router.replace(getLandingRoute(user.role));
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const res = await loginWithCredentials(email, password);
    if (res.success && res.user) {
      router.replace(getLandingRoute(res.user.role));
      return;
    }

    setError(res.error || 'Authentication failed.');
    setIsSubmitting(false);
  };

  const handleFillDemoAccount = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('CareSync@2026!');
    setError(null);
  };

  const staffDemoAccounts = STAFF_PRESETS.filter((s) => s.role !== 'PATIENT');

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Activity className="size-6" />
          </div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-foreground">CareSync</h1>
            <Badge variant="outline" className="text-[10px] font-mono text-muted-foreground border-border">
              EHR
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Clinical Coordination &amp; Patient Management
          </p>
        </div>

        {/* Login Card */}
        <Card className="border-border bg-card shadow-sm">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-lg font-semibold text-foreground">Sign in</CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Enter your hospital credentials to access your clinical terminal.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                <AlertCircle className="size-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="email" className="text-xs font-medium text-foreground">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@caresync.org"
                    className="pl-9 h-9 text-sm bg-background border-border"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="password" className="text-xs font-medium text-foreground">
                  Password
                </label>
                <div className="relative">
                  <Lock className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="pl-9 pr-9 h-9 text-sm bg-background border-border"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-9 text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
              >
                {isSubmitting ? 'Signing in...' : 'Sign in'}
              </Button>
            </form>

            {/* Quick Demo Fill */}
            <div className="pt-3 border-t border-border space-y-2">
              <p className="text-[11px] font-medium text-muted-foreground">
                Quick fill demo credentials
              </p>
              <div className="flex flex-wrap gap-1.5">
                {staffDemoAccounts.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => handleFillDemoAccount(acc.email)}
                    className="text-[11px] px-2 py-1 rounded-md border border-border bg-muted/40 hover:bg-muted text-foreground transition-colors cursor-pointer"
                    title={`${acc.fullName} (${acc.email})`}
                  >
                    {acc.role.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Minimal Footer */}
        <p className="text-[11px] text-muted-foreground flex items-center justify-center gap-1.5">
          <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>HIPAA-aligned session security &amp; encrypted PHI</span>
        </p>
      </div>
    </div>
  );
}
