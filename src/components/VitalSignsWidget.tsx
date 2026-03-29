/**
 * Vital Signs Widget
 * Small floating box at bottom-right showing live vitals
 * Shows emergency popup when values are critical
 */

// VITAL SIGNS ADDITION
import { useState, useEffect, useCallback } from 'react';
import {
  Heart,
  Thermometer,
  Wind,
  Droplets,
  Activity,
  Siren,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  generateVitalSigns,
  getVitalsWithStatus,
  hasCriticalAlert,
  type VitalSigns,
  type VitalWithStatus,
} from '@/utils/vitalSignsGenerator';

// VITAL SIGNS ADDITION - Status colors
const statusColor: Record<string, { text: string; bg: string }> = {
  normal: { text: 'text-green-400', bg: 'bg-green-500/10' },
  warning: { text: 'text-amber-400', bg: 'bg-amber-500/10' },
  critical: { text: 'text-red-400', bg: 'bg-red-500/10' },
};

// VITAL SIGNS ADDITION - Icons
const vitalIcons: Record<string, React.ElementType> = {
  'Heart Rate': Heart,
  'Blood Pressure': Droplets,
  'Diastolic BP': Droplets,
  'Respiratory Rate': Wind,
  'Temperature': Thermometer,
  'SpO2': Activity,
};

// VITAL SIGNS ADDITION - Emergency popup
function EmergencyPopup({
  vitals,
  onClose,
  onSilence,
}: {
  vitals: VitalWithStatus[];
  onClose: () => void;
  onSilence: () => void;
}) {
  const criticals = vitals.filter((v) => v.status === 'critical');
  const warnings = vitals.filter((v) => v.status === 'warning');

  return (
    <div className="fixed inset-0 z-[200] bg-black/70 flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-background border-2 border-red-500 rounded-lg p-6 max-w-md w-full shadow-[0_0_40px_rgba(239,68,68,0.5)] animate-pulse">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
              <Siren className="w-6 h-6 text-red-500" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-red-500">EMERGENCY</h2>
              <p className="text-xs text-muted-foreground">Immediate attention required</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Critical alerts */}
        <div className="space-y-2 mb-4">
          {criticals.map((v) => (
            <div key={v.name} className="flex items-center justify-between p-2 bg-red-500/10 rounded border border-red-500/30">
              <span className="text-sm font-medium">{v.name}</span>
              <span className="text-sm font-bold text-red-500 font-mono">
                {v.value} {v.unit}
              </span>
            </div>
          ))}
          {warnings.map((v) => (
            <div key={v.name} className="flex items-center justify-between p-2 bg-amber-500/10 rounded border border-amber-500/30">
              <span className="text-sm font-medium">{v.name}</span>
              <span className="text-sm font-bold text-amber-500 font-mono">
                {v.value} {v.unit}
              </span>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="p-3 bg-muted rounded text-sm">
          <p className="font-semibold mb-1">Summary</p>
          <p className="text-muted-foreground">
            {criticals.length} critical and {warnings.length} warning readings detected.
            {criticals.some((v) => v.name === 'Heart Rate') && ' Abnormal heart rate.'}
            {criticals.some((v) => v.name.includes('BP')) && ' Blood pressure out of range.'}
            {criticals.some((v) => v.name === 'SpO2') && ' Low oxygen saturation.'}
            {criticals.some((v) => v.name === 'Temperature') && ' Fever detected.'}
            {criticals.some((v) => v.name === 'Respiratory Rate') && ' Abnormal breathing rate.'}
          </p>
        </div>

        <div className="flex gap-2 mt-4">
          <Button onClick={onClose} className="flex-1" variant="destructive">
            Acknowledge
          </Button>
          <Button onClick={onSilence} className="flex-1" variant="outline">
            Silence Alarms
          </Button>
        </div>
      </div>
    </div>
  );
}

// VITAL SIGNS ADDITION
export function VitalSignsWidget() {
  const [vitals, setVitals] = useState<VitalSigns>(() => generateVitalSigns());
  const [isExpanded, setIsExpanded] = useState(false);
  const [showPopup, setShowPopup] = useState(false);
  const [popupShown, setPopupShown] = useState(false);
  const [alarmsSilenced, setAlarmsSilenced] = useState(false); // VITAL SIGNS ADDITION - Silence toggle

  // VITAL SIGNS ADDITION - Update every second
  useEffect(() => {
    const interval = setInterval(() => {
      setVitals(generateVitalSigns());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // VITAL SIGNS ADDITION - Show popup on critical (only if not silenced)
  useEffect(() => {
    const critical = hasCriticalAlert(vitals);
    if (critical && !popupShown && !alarmsSilenced) {
      setShowPopup(true);
      setPopupShown(true);
    }
    if (!critical) {
      setPopupShown(false);
    }
  }, [vitals, popupShown, alarmsSilenced]);

  // VITAL SIGNS ADDITION - Sound on critical (only if not silenced)
  useEffect(() => {
    if (!showPopup || alarmsSilenced) return;
    try {
      const ctx = new AudioContext();
      for (let i = 0; i < 3; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 880;
        osc.type = 'square';
        gain.gain.value = 0.08;
        osc.start(ctx.currentTime + i * 0.2);
        osc.stop(ctx.currentTime + i * 0.2 + 0.1);
      }
    } catch {
      // Audio not available
    }
  }, [showPopup, alarmsSilenced]);

  const handleClosePopup = useCallback(() => {
    setShowPopup(false);
  }, []);

  // VITAL SIGNS ADDITION - Silence all alarms
  const handleSilence = useCallback(() => {
    setAlarmsSilenced(true);
    setShowPopup(false);
  }, []);

  // VITAL SIGNS ADDITION - Re-enable alarms
  const handleUnsilence = useCallback(() => {
    setAlarmsSilenced(false);
    setPopupShown(false);
  }, []);

  const vitalsWithStatus = getVitalsWithStatus(vitals);
  const isCritical = hasCriticalAlert(vitals);

  return (
    <>
      {/* VITAL SIGNS ADDITION - Emergency popup */}
      {showPopup && (
        <EmergencyPopup
          vitals={vitalsWithStatus}
          onClose={handleClosePopup}
          onSilence={handleSilence}
        />
      )}

      {/* VITAL SIGNS ADDITION - Floating widget */}
      <div className="fixed bottom-20 right-4 z-[150]">
        {/* Collapsed view */}
        {!isExpanded && (
          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsExpanded(true)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg border shadow-lg transition-all ${
                isCritical && !alarmsSilenced
                  ? 'bg-red-500/20 border-red-500/50 animate-pulse'
                  : 'bg-card border-border hover:border-primary/50'
              }`}
            >
              <Heart className={`w-4 h-4 ${isCritical ? 'text-red-500' : 'text-primary'}`} />
              <span className="text-xs font-mono">
                {vitals.heartRate} <span className="text-muted-foreground">bpm</span>
              </span>
              <span className="text-xs font-mono">
                {vitals.oxygenSaturation}<span className="text-muted-foreground">%</span>
              </span>
              {isCritical && !alarmsSilenced && (
                <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                  <Siren className="w-3 h-3 mr-1" />
                  ALERT
                </Badge>
              )}
              {alarmsSilenced && (
                <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                  SILENCED
                </Badge>
              )}
            </button>
            {/* VITAL SIGNS ADDITION - Silence/Unsilence button */}
            {isCritical && (
              <button
                onClick={alarmsSilenced ? handleUnsilence : handleSilence}
                className={`px-2 py-2 rounded-lg border shadow-lg text-xs font-medium ${
                  alarmsSilenced
                    ? 'bg-green-500/20 border-green-500/50 text-green-500 hover:bg-green-500/30'
                    : 'bg-red-500/20 border-red-500/50 text-red-500 hover:bg-red-500/30'
                }`}
              >
                {alarmsSilenced ? 'Unsilence' : 'Silence'}
              </button>
            )}
          </div>
        )}

        {/* Expanded view */}
        {isExpanded && (
          <div className="bg-card border border-border rounded-lg shadow-lg w-72 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-3 py-2 border-b bg-muted/50">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold">Vital Signs</span>
                <span className={`w-2 h-2 rounded-full animate-pulse ${alarmsSilenced ? 'bg-amber-500' : 'bg-green-500'}`} />
              </div>
              <div className="flex items-center gap-1">
                {/* VITAL SIGNS ADDITION - Silence toggle in expanded view */}
                {isCritical && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-[10px]"
                    onClick={alarmsSilenced ? handleUnsilence : handleSilence}
                  >
                    {alarmsSilenced ? 'Unsilence' : 'Silence'}
                  </Button>
                )}
                <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => setIsExpanded(false)}>
                  <X className="w-3 h-3" />
                </Button>
              </div>
            </div>

            {/* Vitals grid */}
            <div className="grid grid-cols-2 gap-px bg-border">
              {vitalsWithStatus.map((vital) => {
                const Icon = vitalIcons[vital.name] || Activity;
                const colors = statusColor[vital.status];

                return (
                  <div key={vital.name} className={`p-2 bg-card ${colors.bg}`}>
                    <div className="flex items-center gap-1 mb-1">
                      <Icon className={`w-3 h-3 ${colors.text}`} />
                      <span className="text-[10px] text-muted-foreground truncate">
                        {vital.name}
                      </span>
                    </div>
                    <div className={`text-lg font-bold font-mono ${colors.text}`}>
                      {vital.value}
                      <span className="text-[10px] font-normal ml-0.5">{vital.unit}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Timestamp */}
            <div className="px-3 py-1.5 text-[10px] text-muted-foreground border-t bg-muted/30">
              Updated: {vitals.timestamp.toLocaleTimeString()}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
