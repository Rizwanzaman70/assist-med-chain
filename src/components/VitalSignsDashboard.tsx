/**
 * Vital Signs Dashboard
 * Live monitoring with alarm system for critical values
 */

// VITAL SIGNS ADDITION
import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Activity,
  Heart,
  Thermometer,
  Wind,
  Droplets,
  AlertTriangle,
  Siren,
  X,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  generateVitalSigns,
  getVitalsWithStatus,
  hasCriticalAlert,
  getAlertMessage,
  type VitalSigns,
  type VitalWithStatus,
  type VitalStatus,
} from '@/utils/vitalSignsGenerator';

// VITAL SIGNS ADDITION - Icon mapping
const vitalIcons: Record<string, React.ElementType> = {
  'Heart Rate': Heart,
  'Blood Pressure': Droplets,
  'Diastolic BP': Droplets,
  'Respiratory Rate': Wind,
  'Temperature': Thermometer,
  'SpO2': Activity,
};

// VITAL SIGNS ADDITION - Status colors
const statusColors: Record<VitalStatus, { bg: string; text: string; border: string }> = {
  normal: { bg: 'bg-green-500/10', text: 'text-green-500', border: 'border-green-500/30' },
  warning: { bg: 'bg-amber-500/10', text: 'text-amber-500', border: 'border-amber-500/30' },
  critical: { bg: 'bg-red-500/10', text: 'text-red-500', border: 'border-red-500/30' },
};

interface AlertEntry {
  id: string;
  message: string;
  timestamp: Date;
  acknowledged: boolean;
}

// VITAL SIGNS ADDITION
export function VitalSignsDashboard() {
  const [vitals, setVitals] = useState<VitalSigns>(() => generateVitalSigns());
  const [isPaused, setIsPaused] = useState(false);
  const [alerts, setAlerts] = useState<AlertEntry[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const alertSoundRef = useRef(false);

  // VITAL SIGNS ADDITION - Generate new vitals every second
  useEffect(() => {
    if (isPaused) return;

    const interval = setInterval(() => {
      const newVitals = generateVitalSigns();
      setVitals(newVitals);

      // Check for alerts
      const vitalsWithStatus = getVitalsWithStatus(newVitals);
      const criticals = vitalsWithStatus.filter((v) => v.status === 'critical');

      if (criticals.length > 0) {
        const newAlerts: AlertEntry[] = criticals.map((v) => ({
          id: `${Date.now()}-${v.name}`,
          message: getAlertMessage(v),
          timestamp: new Date(),
          acknowledged: false,
        }));

        setAlerts((prev) => [...newAlerts, ...prev].slice(0, 20));
        alertSoundRef.current = true;
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isPaused]);

  // VITAL SIGNS ADDITION - Play alarm sound for critical alerts
  useEffect(() => {
    if (!alertSoundRef.current || !soundEnabled) {
      alertSoundRef.current = false;
      return;
    }

    // Use Web Audio API for alarm beep
    try {
      const ctx = new AudioContext();
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);
      oscillator.frequency.value = 880;
      oscillator.type = 'square';
      gainNode.gain.value = 0.1;
      oscillator.start();
      oscillator.stop(ctx.currentTime + 0.15);
    } catch {
      // Audio not available
    }

    alertSoundRef.current = false;
  }, [alerts, soundEnabled]);

  // VITAL SIGNS ADDITION - Acknowledge alert
  const acknowledgeAlert = useCallback((id: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, acknowledged: true } : a))
    );
  }, []);

  // VITAL SIGNS ADDITION - Clear all alerts
  const clearAlerts = useCallback(() => {
    setAlerts([]);
  }, []);

  const vitalsWithStatus = getVitalsWithStatus(vitals);
  const unacknowledgedAlerts = alerts.filter((a) => !a.acknowledged);
  const isCritical = hasCriticalAlert(vitals);

  return (
    <div className="space-y-4">
      {/* VITAL SIGNS ADDITION - Alert Banner */}
      {isCritical && (
        <div className="flex items-center gap-3 p-3 bg-red-500/10 border border-red-500/30 rounded-lg animate-pulse">
          <Siren className="w-5 h-5 text-red-500" />
          <span className="text-sm font-semibold text-red-500">
            CRITICAL ALERT — Patient requires immediate attention
          </span>
        </div>
      )}

      {/* VITAL SIGNS ADDITION - Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Badge variant={isPaused ? 'secondary' : 'default'} className="gap-1">
            <Activity className={`w-3 h-3 ${!isPaused ? 'animate-pulse' : ''}`} />
            {isPaused ? 'Paused' : 'Live'}
          </Badge>
          {unacknowledgedAlerts.length > 0 && (
            <Badge variant="destructive" className="gap-1">
              <AlertTriangle className="w-3 h-3" />
              {unacknowledgedAlerts.length} alert{unacknowledgedAlerts.length > 1 ? 's' : ''}
            </Badge>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSoundEnabled(!soundEnabled)}
          >
            {soundEnabled ? 'Sound On' : 'Sound Off'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsPaused(!isPaused)}
          >
            {isPaused ? 'Resume' : 'Pause'}
          </Button>
        </div>
      </div>

      {/* VITAL SIGNS ADDITION - Vital Signs Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {vitalsWithStatus.map((vital) => {
          const Icon = vitalIcons[vital.name] || Activity;
          const colors = statusColors[vital.status];

          return (
            <Card
              key={vital.name}
              className={`p-4 ${colors.bg} ${colors.border} border-2 transition-all duration-300`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Icon className={`w-4 h-4 ${colors.text}`} />
                  <span className="text-sm font-medium">{vital.name}</span>
                </div>
                {vital.status !== 'normal' && (
                  <Badge
                    variant={vital.status === 'critical' ? 'destructive' : 'secondary'}
                    className="text-[10px] px-1.5 py-0"
                  >
                    {vital.status.toUpperCase()}
                  </Badge>
                )}
              </div>

              <div className={`text-3xl font-bold font-mono ${colors.text}`}>
                {vital.value}
                <span className="text-sm font-normal ml-1">{vital.unit}</span>
              </div>

              <div className="text-xs text-muted-foreground mt-1">
                Normal: {vital.normalRange}
              </div>
            </Card>
          );
        })}
      </div>

      {/* VITAL SIGNS ADDITION - Alert Log */}
      {alerts.length > 0 && (
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              Alert Log
            </h3>
            <Button variant="ghost" size="sm" onClick={clearAlerts}>
              Clear All
            </Button>
          </div>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className={`flex items-center justify-between p-2 rounded text-sm ${
                  alert.acknowledged
                    ? 'bg-muted/50 text-muted-foreground'
                    : alert.message.startsWith('CRITICAL')
                    ? 'bg-red-500/10 text-red-500'
                    : 'bg-amber-500/10 text-amber-500'
                }`}
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  <span>{alert.message}</span>
                  <span className="text-xs text-muted-foreground ml-2">
                    {alert.timestamp.toLocaleTimeString()}
                  </span>
                </div>
                {!alert.acknowledged && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => acknowledgeAlert(alert.id)}
                    className="h-6 px-2 text-xs"
                  >
                    ACK
                  </Button>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
