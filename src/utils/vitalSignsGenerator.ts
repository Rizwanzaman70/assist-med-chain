/**
 * Vital Signs Generator
 * Uses faker.js to generate realistic random vital signs
 * Includes alarm thresholds for critical values
 */

// VITAL SIGNS ADDITION
import { faker } from '@faker-js/faker';

export interface VitalSigns {
  heartRate: number;
  systolicBP: number;
  diastolicBP: number;
  respiratoryRate: number;
  temperature: number;
  oxygenSaturation: number;
  timestamp: Date;
}

export type VitalStatus = 'normal' | 'warning' | 'critical';

export interface VitalWithStatus {
  name: string;
  unit: string;
  value: number;
  status: VitalStatus;
  normalRange: string;
}

// VITAL SIGNS ADDITION - Alarm thresholds
const THRESHOLDS = {
  heartRate: { criticalLow: 40, low: 50, high: 100, criticalHigh: 130 },
  systolicBP: { criticalLow: 70, low: 90, high: 140, criticalHigh: 180 },
  diastolicBP: { criticalLow: 40, low: 50, high: 90, criticalHigh: 120 },
  respiratoryRate: { criticalLow: 8, low: 12, high: 20, criticalHigh: 30 },
  temperature: { criticalLow: 34.0, low: 35.5, high: 37.8, criticalHigh: 40.0 },
  oxygenSaturation: { criticalLow: 85, low: 90, high: 100, criticalHigh: 100 },
};

// VITAL SIGNS ADDITION - Get status for a value
function getStatus(value: number, thresholds: { criticalLow: number; low: number; high: number; criticalHigh: number }): VitalStatus {
  if (value <= thresholds.criticalLow || value >= thresholds.criticalHigh) return 'critical';
  if (value <= thresholds.low || value >= thresholds.high) return 'warning';
  return 'normal';
}

// VITAL SIGNS ADDITION - Generate random vital signs
export function generateVitalSigns(): VitalSigns {
  // Mostly normal values with occasional spikes
  const spikeChance = faker.number.float({ min: 0, max: 1 });

  return {
    heartRate: spikeChance > 0.9
      ? faker.number.int({ min: 35, max: 145 })
      : faker.number.int({ min: 55, max: 95 }),
    systolicBP: spikeChance > 0.9
      ? faker.number.int({ min: 65, max: 190 })
      : faker.number.int({ min: 100, max: 138 }),
    diastolicBP: spikeChance > 0.9
      ? faker.number.int({ min: 35, max: 125 })
      : faker.number.int({ min: 60, max: 88 }),
    respiratoryRate: spikeChance > 0.9
      ? faker.number.int({ min: 6, max: 35 })
      : faker.number.int({ min: 12, max: 20 }),
    temperature: spikeChance > 0.9
      ? parseFloat(faker.number.float({ min: 33.5, max: 41.0 }).toFixed(1))
      : parseFloat(faker.number.float({ min: 36.0, max: 37.5 }).toFixed(1)),
    oxygenSaturation: spikeChance > 0.9
      ? faker.number.int({ min: 82, max: 100 })
      : faker.number.int({ min: 95, max: 100 }),
    timestamp: new Date(),
  };
}

// VITAL SIGNS ADDITION - Get vitals with status info
export function getVitalsWithStatus(vitals: VitalSigns): VitalWithStatus[] {
  return [
    {
      name: 'Heart Rate',
      unit: 'bpm',
      value: vitals.heartRate,
      status: getStatus(vitals.heartRate, THRESHOLDS.heartRate),
      normalRange: '60–100',
    },
    {
      name: 'Blood Pressure',
      unit: 'mmHg',
      value: vitals.systolicBP,
      status: getStatus(vitals.systolicBP, THRESHOLDS.systolicBP),
      normalRange: '90–140 systolic',
    },
    {
      name: 'Diastolic BP',
      unit: 'mmHg',
      value: vitals.diastolicBP,
      status: getStatus(vitals.diastolicBP, THRESHOLDS.diastolicBP),
      normalRange: '50–90',
    },
    {
      name: 'Respiratory Rate',
      unit: '/min',
      value: vitals.respiratoryRate,
      status: getStatus(vitals.respiratoryRate, THRESHOLDS.respiratoryRate),
      normalRange: '12–20',
    },
    {
      name: 'Temperature',
      unit: '°C',
      value: vitals.temperature,
      status: getStatus(vitals.temperature, THRESHOLDS.temperature),
      normalRange: '35.5–37.8',
    },
    {
      name: 'SpO2',
      unit: '%',
      value: vitals.oxygenSaturation,
      status: getStatus(vitals.oxygenSaturation, THRESHOLDS.oxygenSaturation),
      normalRange: '95–100',
    },
  ];
}

// VITAL SIGNS ADDITION - Check if any vital is critical
export function hasCriticalAlert(vitals: VitalSigns): boolean {
  const withStatus = getVitalsWithStatus(vitals);
  return withStatus.some((v) => v.status === 'critical');
}

// VITAL SIGNS ADDITION - Get alert message for a vital
export function getAlertMessage(vital: VitalWithStatus): string {
  if (vital.status === 'normal') return '';
  const direction = vital.value < parseFloat(vital.normalRange.split('–')[0]) ? 'LOW' : 'HIGH';
  const prefix = vital.status === 'critical' ? 'CRITICAL' : 'WARNING';
  return `${prefix}: ${vital.name} ${vital.value}${vital.unit} is ${direction}`;
}
