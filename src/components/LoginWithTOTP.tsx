/**
 * Enhanced Login Component with TOTP Support
 * Demonstrates how to integrate TOTP verification into existing login flow
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TotpVerifyForm } from './TotpVerifyForm';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Alert, AlertDescription } from './ui/alert';
import { Loader2, AlertCircle } from 'lucide-react';

interface LoginResponse {
  success: boolean;
  message?: string;
  requiresTOTP?: boolean;
  user?: {
    id: string;
    email: string;
    totp_enabled: boolean;
  };
}

export function LoginWithTOTP() {
  const navigate = useNavigate();
  
  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');
  
  // TOTP state
  const [showTOTPForm, setShowTOTPForm] = useState(false);
  const [totpAttempts, setTotpAttempts] = useState(0);
  
  // Handle initial login (username/password)
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginError('');

    try {
      const response = await fetch('/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });

      const data: LoginResponse = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      // TOTP ADDITION
      // Check if user has TOTP enabled
      if (data.user?.totp_enabled || data.requiresTOTP) {
        // Show TOTP verification form instead of redirecting
        setShowTOTPForm(true);
      } else {
        // No TOTP required, proceed to dashboard
        navigate('/dashboard');
      }
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // TOTP ADDITION
  // Handle TOTP verification
  const handleTOTPVerify = async (token: string): Promise<boolean> => {
    try {
      const response = await fetch('/auth/totp/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ token }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        // TOTP verified successfully, redirect to dashboard
        navigate('/dashboard');
        return true;
      }

      return false;
    } catch (err) {
      console.error('TOTP verification error:', err);
      return false;
    }
  };

  // TOTP ADDITION
  // Handle TOTP cancellation (logout and return to login)
  const handleTOTPCancel = async () => {
    try {
      // Log out the user
      await fetch('/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      // Reset form
      setShowTOTPForm(false);
      setPassword('');
      setTotpAttempts(0);
      setLoginError('');
    }
  };

  // TOTP ADDITION
  // If TOTP form should be shown, render it instead of login form
  if (showTOTPForm) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <TotpVerifyForm
          onVerify={handleTOTPVerify}
          onCancel={handleTOTPCancel}
          maxAttempts={3}
        />
      </div>
    );
  }

  // Regular login form
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Sign In</CardTitle>
          <CardDescription>
            Enter your credentials to access your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            {loginError && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{loginError}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                disabled={isLoggingIn}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                disabled={isLoggingIn}
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={isLoggingIn}
            >
              {isLoggingIn ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </Button>

            <div className="text-center text-sm text-muted-foreground">
              <a href="/forgot-password" className="hover:underline">
                Forgot password?
              </a>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
