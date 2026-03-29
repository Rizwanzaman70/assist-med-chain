/**
 * My Access Key Widget
 * Shows the user's current 6-digit key with countdown and copy button
 */

// KEY AUTH ADDITION
import { useState, useEffect } from 'react';
import { KeyRound, Copy, Check, ShieldAlert } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Progress } from './ui/progress';

interface MyAccessKeyProps {
  userId: string;
}

// KEY AUTH ADDITION - Client-side key generation
function generateKey(userId: string): string {
  const window = Math.floor(Date.now() / 120000);
  const data = `${userId}:${window}`;
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    const char = data.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return String(Math.abs(hash) % 1000000).padStart(6, '0');
}

// KEY AUTH ADDITION
export function MyAccessKey({ userId }: MyAccessKeyProps) {
  const [key, setKey] = useState(() => generateKey(userId));
  const [secondsLeft, setSecondsLeft] = useState(() => {
    const now = Date.now();
    return Math.ceil((120000 - (now % 120000)) / 1000);
  });
  const [copied, setCopied] = useState(false);

  // KEY AUTH ADDITION - Update key every 2 minutes
  useEffect(() => {
    const updateKey = () => {
      setKey(generateKey(userId));
      setSecondsLeft(120);
    };

    const interval = setInterval(updateKey, 120000);
    return () => clearInterval(interval);
  }, [userId]);

  // KEY AUTH ADDITION - Countdown timer
  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) return 120;
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // KEY AUTH ADDITION - Copy to clipboard
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(key);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API not available
    }
  };

  // KEY AUTH ADDITION - Progress bar
  const progressPercent = (secondsLeft / 120) * 100;
  const timerClass = secondsLeft <= 20 ? 'text-red-500' : 'text-foreground';

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="w-5 h-5" />
          My Access Key
        </CardTitle>
        <CardDescription>
          Use this key when logging in. It refreshes every 2 minutes.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* KEY AUTH ADDITION - Large key display */}
        <div className="relative bg-muted rounded-lg p-6 text-center">
          <div className="font-mono text-4xl font-bold tracking-[0.3em] select-all">
            {key.split('').map((digit, i) => (
              <span key={i} className={secondsLeft <= 20 ? 'text-red-500' : 'text-primary'}>
                {digit}
              </span>
            ))}
          </div>

          {/* KEY AUTH ADDITION - Copy button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopy}
            className="absolute top-2 right-2"
          >
            {copied ? (
              <Check className="w-4 h-4 text-green-500" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </Button>
        </div>

        {/* KEY AUTH ADDITION - Countdown progress bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Key expires in</span>
            <span className={`font-mono font-semibold ${timerClass}`}>
              {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
            </span>
          </div>
          <Progress value={progressPercent} className="h-2" />
        </div>

        {/* KEY AUTH ADDITION - Warning */}
        <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30">
          <ShieldAlert className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
          <p className="text-xs text-amber-500/80">
            Never share your access key with anyone.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
