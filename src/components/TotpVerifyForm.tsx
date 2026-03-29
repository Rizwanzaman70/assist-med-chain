/**
 * TOTP Verification Form Component
 * Displays a 6-digit code input for two-factor authentication
 */

import { useState, useRef, useEffect } from 'react';
import { Shield, AlertCircle, Loader2, HelpCircle } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Alert, AlertDescription } from './ui/alert';

interface TotpVerifyFormProps {
  onVerify: (token: string) => Promise<boolean>;
  onCancel?: () => void;
  maxAttempts?: number;
}

export function TotpVerifyForm({
  onVerify,
  onCancel,
  maxAttempts = 3,
}: TotpVerifyFormProps) {
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [showHelp, setShowHelp] = useState(false);
  
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Focus first input on mount
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  // Handle input change
  const handleChange = (index: number, value: string) => {
    // Only allow digits
    if (value && !/^\d$/.test(value)) {
      return;
    }

    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);
    setError('');

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all 6 digits are entered
    if (newCode.every(digit => digit !== '') && !isLoading) {
      handleSubmit(newCode.join(''));
    }
  };

  // Handle backspace
  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  // Handle paste
  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').trim();
    
    // Only accept 6 digits
    if (/^\d{6}$/.test(pastedData)) {
      const newCode = pastedData.split('');
      setCode(newCode);
      setError('');
      
      // Focus last input
      inputRefs.current[5]?.focus();
      
      // Auto-submit
      if (!isLoading) {
        handleSubmit(pastedData);
      }
    }
  };

  // Submit verification
  const handleSubmit = async (token?: string) => {
    const codeToVerify = token || code.join('');
    
    if (codeToVerify.length !== 6) {
      setError('Please enter all 6 digits');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const success = await onVerify(codeToVerify);
      
      if (!success) {
        const newAttempts = attempts + 1;
        setAttempts(newAttempts);
        
        if (newAttempts >= maxAttempts) {
          setError(`Maximum attempts (${maxAttempts}) reached. Please try logging in again.`);
          setTimeout(() => {
            onCancel?.();
          }, 2000);
        } else {
          setError(`Invalid or expired code. ${maxAttempts - newAttempts} attempt(s) remaining.`);
          setCode(['', '', '', '', '', '']);
          inputRefs.current[0]?.focus();
        }
      }
    } catch (err) {
      setError('Verification failed. Please try again.');
      setCode(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="text-center">
        <div className="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4">
          <Shield className="w-6 h-6 text-primary" />
        </div>
        <CardTitle>Two-Factor Authentication</CardTitle>
        <CardDescription>
          Enter the 6-digit code from your authenticator app
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 6-Digit Code Input */}
        <div className="flex gap-2 justify-center" onPaste={handlePaste}>
          {code.map((digit, index) => (
            <Input
              key={index}
              ref={(el) => { inputRefs.current[index] = el; }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              className="w-12 h-14 text-center text-2xl font-bold"
              disabled={isLoading}
              aria-label={`Digit ${index + 1}`}
            />
          ))}
        </div>

        {/* Error Message */}
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Verify Button (fallback) */}
        <Button
          onClick={() => handleSubmit()}
          disabled={code.some(d => !d) || isLoading}
          className="w-full"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Verifying...
            </>
          ) : (
            'Verify Code'
          )}
        </Button>

        {/* Help Section */}
        <div className="space-y-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowHelp(!showHelp)}
            className="w-full text-muted-foreground"
          >
            <HelpCircle className="w-4 h-4 mr-2" />
            Having trouble?
          </Button>

          {showHelp && (
            <Alert>
              <AlertDescription className="text-sm space-y-2">
                <p><strong>Can't access your code?</strong></p>
                <ol className="list-decimal list-inside space-y-1 ml-2">
                  <li>Open your authenticator app (Google Authenticator, Authy, etc.)</li>
                  <li>Find the entry for "MedChain"</li>
                  <li>Enter the 6-digit code shown</li>
                  <li>Codes refresh every 30 seconds</li>
                </ol>
                <p className="text-xs text-muted-foreground mt-2">
                  If you've lost access to your authenticator app, contact your administrator.
                </p>
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* Cancel Button */}
        {onCancel && (
          <Button
            variant="outline"
            onClick={onCancel}
            disabled={isLoading}
            className="w-full"
          >
            Cancel
          </Button>
        )}

        {/* Attempts Counter */}
        {attempts > 0 && attempts < maxAttempts && (
          <p className="text-xs text-center text-muted-foreground">
            {maxAttempts - attempts} attempt(s) remaining
          </p>
        )}
      </CardContent>
    </Card>
  );
}
