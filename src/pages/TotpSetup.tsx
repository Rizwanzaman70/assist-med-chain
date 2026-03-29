/**
 * TOTP Setup Page
 * Allows users to enable two-factor authentication
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, CheckCircle2, AlertCircle, Loader2, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface TotpSetupData {
  qrCode: string;
  secret: string;
  manualEntryKey: string;
}

export function TotpSetup() {
  const navigate = useNavigate();
  const [setupData, setSetupData] = useState<TotpSetupData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [verificationCode, setVerificationCode] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [copied, setCopied] = useState(false);

  // Fetch QR code on mount
  useEffect(() => {
    fetchSetupData();
  }, []);

  const fetchSetupData = async () => {
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('/auth/totp/setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // Add authorization header if needed
          // 'Authorization': `Bearer ${token}`,
        },
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to generate TOTP secret');
      }

      const data = await response.json();
      
      if (data.success) {
        setSetupData({
          qrCode: data.qrCode,
          secret: data.secret,
          manualEntryKey: data.manualEntryKey,
        });
      } else {
        throw new Error(data.message || 'Setup failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load setup data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify = async () => {
    if (verificationCode.length !== 6) {
      setError('Please enter a 6-digit code');
      return;
    }

    setIsVerifying(true);
    setError('');

    try {
      const response = await fetch('/auth/totp/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ token: verificationCode }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSuccess(true);
        setTimeout(() => {
          navigate('/dashboard');
        }, 2000);
      } else {
        setError(data.message || 'Invalid code. Please try again.');
        setVerificationCode('');
      }
    } catch (err) {
      setError('Verification failed. Please try again.');
      setVerificationCode('');
    } finally {
      setIsVerifying(false);
    }
  };

  const copyToClipboard = () => {
    if (setupData?.manualEntryKey) {
      navigator.clipboard.writeText(setupData.manualEntryKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-muted-foreground">Generating setup code...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-green-600" />
              </div>
              <h2 className="text-2xl font-bold">Two-Factor Authentication Enabled!</h2>
              <p className="text-muted-foreground">
                Your account is now protected with 2FA. Redirecting to dashboard...
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
            <Shield className="w-8 h-8 text-primary" />
          </div>
          <CardTitle className="text-2xl">Enable Two-Factor Authentication</CardTitle>
          <CardDescription>
            Secure your account with an additional layer of protection
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Instructions */}
          <div className="space-y-4">
            <h3 className="font-semibold">Setup Instructions:</h3>
            <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
              <li>Install an authenticator app (Google Authenticator, Authy, Microsoft Authenticator, etc.)</li>
              <li>Scan the QR code below with your authenticator app</li>
              <li>Enter the 6-digit code from the app to confirm setup</li>
            </ol>
          </div>

          {/* QR Code */}
          {setupData && (
            <div className="space-y-4">
              <div className="flex justify-center p-6 bg-white rounded-lg border">
                <img
                  src={setupData.qrCode}
                  alt="TOTP QR Code"
                  className="w-64 h-64"
                />
              </div>

              {/* Manual Entry */}
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">
                  Can't scan the QR code? Enter this key manually:
                </Label>
                <div className="flex gap-2">
                  <Input
                    value={setupData.manualEntryKey}
                    readOnly
                    className="font-mono text-sm"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={copyToClipboard}
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-green-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Verification Input */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="verification-code">
                Enter the 6-digit code from your authenticator app
              </Label>
              <Input
                id="verification-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={verificationCode}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, '');
                  setVerificationCode(value);
                  setError('');
                }}
                placeholder="000000"
                className="text-center text-2xl font-mono tracking-widest"
                disabled={isVerifying}
              />
            </div>

            <div className="flex gap-3">
              <Button
                onClick={handleVerify}
                disabled={verificationCode.length !== 6 || isVerifying}
                className="flex-1"
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  'Confirm and Enable 2FA'
                )}
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate('/dashboard')}
                disabled={isVerifying}
              >
                Cancel
              </Button>
            </div>
          </div>

          {/* Security Notice */}
          <Alert>
            <Shield className="h-4 w-4" />
            <AlertDescription className="text-sm">
              <strong>Important:</strong> Save your backup codes in a secure location. 
              You'll need them to access your account if you lose your authenticator device.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    </div>
  );
}
