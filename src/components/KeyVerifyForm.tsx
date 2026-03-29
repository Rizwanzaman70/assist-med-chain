/**
 * Key Verification Form
 * Step 2 after password login - user must enter their 6-digit access key
 * Key is NOT shown here — view it at /my-key
 */

// KEY AUTH ADDITION
import { useState, useRef, useEffect, useCallback } from 'react';
import { KeyRound, AlertCircle, Loader2, Clock, ExternalLink } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';

interface KeyVerifyFormProps {
  onVerify: (key: string) => Promise<boolean>;
  onCancel?: () => void;
}

// KEY AUTH ADDITION
export function KeyVerifyForm({ onVerify, onCancel }: KeyVerifyFormProps) {
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(120);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // KEY AUTH ADDITION - Countdown timer
  useEffect(() => {
    const now = Date.now();
    const remaining = Math.ceil((120000 - (now % 120000)) / 1000);
    setSecondsLeft(remaining);

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) return 120;
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // KEY AUTH ADDITION - Reset input on new key window
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (secondsLeft === 120) {
        setCode(['', '', '', '', '', '']);
        setError('');
        inputRefs.current[0]?.focus();
      }
    }, 100);
    return () => clearTimeout(timeout);
  }, [secondsLeft]);

  // KEY AUTH ADDITION - Focus first input on mount
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  // KEY AUTH ADDITION - Handle digit input
  const handleChange = useCallback((index: number, value: string) => {
    if (value && !/^\d$/.test(value)) return;

    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);
    setError('');

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    if (newCode.every((d) => d !== '') && !isLoading) {
      handleSubmit(newCode.join(''));
    }
  }, [code, isLoading]); // eslint-disable-line react-hooks/exhaustive-deps

  // KEY AUTH ADDITION - Handle backspace
  const handleKeyDown = useCallback((index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }, [code]);

  // KEY AUTH ADDITION - Handle paste
  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').trim();
    if (/^\d{6}$/.test(pasted)) {
      const newCode = pasted.split('');
      setCode(newCode);
      setError('');
      inputRefs.current[5]?.focus();
      if (!isLoading) {
        handleSubmit(pasted);
      }
    }
  }, [isLoading]); // eslint-disable-line react-hooks/exhaustive-deps

  // KEY AUTH ADDITION - Submit verification
  const handleSubmit = async (token?: string) => {
    const keyToVerify = token || code.join('');
    if (keyToVerify.length !== 6) {
      setError('Please enter all 6 digits');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const success = await onVerify(keyToVerify);
      if (!success) {
        setError('Invalid or expired key. Keys refresh every 2 minutes.');
        setCode(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
      }
    } catch {
      setError('Verification failed. Please try again.');
      setCode(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setIsLoading(false);
    }
  };

  // KEY AUTH ADDITION - Timer styling
  const timerClass = secondsLeft <= 20 ? 'text-red-500' : 'text-primary';

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4">
            <KeyRound className="w-6 h-6 text-primary" />
          </div>
          <CardTitle>Enter your access key</CardTitle>
          <CardDescription>
            Your key refreshes every 2 minutes.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* KEY AUTH ADDITION - Link to get key */}
          <a
            href="/my-key"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 text-sm text-primary hover:underline"
          >
            <ExternalLink className="w-4 h-4" />
            Open /my-key to get your current key
          </a>

          {/* KEY AUTH ADDITION - Countdown */}
          <div className="flex items-center justify-center gap-2">
            <Clock className={`w-4 h-4 ${timerClass}`} />
            <span className={`text-sm font-mono font-semibold ${timerClass}`}>
              {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
            </span>
            <span className="text-xs text-muted-foreground">remaining</span>
          </div>

          {/* KEY AUTH ADDITION - 6-digit input */}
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

          {/* KEY AUTH ADDITION - Error message */}
          {error && (
            <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 p-3 rounded-lg">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* KEY AUTH ADDITION - Verify button */}
          <Button
            onClick={() => handleSubmit()}
            disabled={code.some((d) => !d) || isLoading}
            className="w-full"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Verifying...
              </>
            ) : (
              <>
                <KeyRound className="w-4 h-4 mr-2" />
                Verify
              </>
            )}
          </Button>

          {/* KEY AUTH ADDITION - Cancel button */}
          {onCancel && (
            <Button variant="outline" onClick={onCancel} disabled={isLoading} className="w-full">
              Back to Login
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
