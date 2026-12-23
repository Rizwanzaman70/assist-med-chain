// Zero Trust Login Component
// Role selection interface for staff authentication

import React, { useState } from 'react';
import { CalendarDays, PhoneCall, Shield, User, BadgeCheck, AlertCircle, Loader2 } from 'lucide-react';
import type { ClinicalRole } from '../types/accessControl';
import { ROLE_METADATA } from '../types/accessControl';
import { getAllRoles, getAccessSummary } from '../utils/accessPolicy';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';

const demoBase = (import.meta.env.VITE_MEDIAGENT_DEMO_URL || 'http://localhost:13002/en').replace(/\/+$/, '');

function TelemedicineCard() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="rounded-xl border bg-card p-4 text-left text-card-foreground shadow-sm transition-all hover:border-primary/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex h-full items-start gap-3">
            <span className="rounded-lg bg-primary/10 p-2 text-primary">
              <PhoneCall className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="flex flex-1 flex-col items-start">
              <span className="mb-1 text-sm font-semibold">Telemedicine</span>
              <span className="mb-3 text-xs text-muted-foreground">
                Try the patient voice assistant or a simulated phone call.
              </span>
              <span className="mb-1.5 text-xs text-muted-foreground">No staff sign-in required</span>
              <span className="rounded-full border px-1.5 text-[10px] font-semibold">Patient demo</span>
            </span>
          </span>
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Telemedicine</DialogTitle>
          <DialogDescription>
            Use fictional details only. These demos do not connect you to a doctor.
          </DialogDescription>
        </DialogHeader>
        <Button asChild>
          <a href={`${demoBase}/assistant`}>Open voice assistant</a>
        </Button>
        <Button asChild variant="outline">
          <a href={`${demoBase}/telephone-demo`}>Try a simulated call</a>
        </Button>
        <p className="text-xs text-muted-foreground">
          Both options require the MediAgent demo server to be running.
        </p>
      </DialogContent>
    </Dialog>
  );
}

function ReceptionistCard() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="rounded-xl border bg-card p-4 text-left text-card-foreground shadow-sm transition-all hover:border-primary/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex h-full items-start gap-3">
            <span className="rounded-lg bg-sky-500/10 p-2 text-sky-500">
              <CalendarDays className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="flex flex-1 flex-col items-start">
              <span className="mb-1 text-sm font-semibold">Receptionist</span>
              <span className="mb-3 text-xs text-muted-foreground">
                Confirm appointments on the clinic calendar and check follow-up tasks.
              </span>
              <span className="mb-1.5 text-xs text-muted-foreground">Receptionist sign-in required</span>
              <span className="rounded-full border px-1.5 text-[10px] font-semibold">Clinic scheduling</span>
            </span>
          </span>
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Receptionist</DialogTitle>
          <DialogDescription>
            Already signed in as a receptionist? Open the clinic calendar. Otherwise, select
            “Sign in as receptionist” on the MediAgent demo page.
          </DialogDescription>
        </DialogHeader>
        <Button asChild>
          <a href={`${demoBase}/portal?tab=scheduling&view=clinic`}>Open clinic calendar</a>
        </Button>
        <Button asChild variant="outline">
          <a href={`${demoBase}/demo`}>Go to demo sign-in</a>
        </Button>
        <p className="text-xs text-muted-foreground">Requires the MediAgent demo server. Use fictional appointments only.</p>
      </DialogContent>
    </Dialog>
  );
}

interface ZeroTrustLoginProps {
  onLogin: (staffId: string, staffName: string, role: ClinicalRole) => void;
}

const badgeColorClasses: Record<string, string> = {
  blue: 'bg-blue-500/10 text-blue-600 border-blue-500/30',
  green: 'bg-green-500/10 text-green-600 border-green-500/30',
  amber: 'bg-amber-500/10 text-amber-600 border-amber-500/30',
  purple: 'bg-purple-500/10 text-purple-600 border-purple-500/30',
  red: 'bg-red-500/10 text-red-600 border-red-500/30',
  slate: 'bg-slate-500/10 text-slate-600 border-slate-500/30',
};

export function ZeroTrustLogin({ onLogin }: ZeroTrustLoginProps) {
  const [step, setStep] = useState<'role' | 'details'>('role');
  const [selectedRole, setSelectedRole] = useState<ClinicalRole | null>(null);
  const [staffId, setStaffId] = useState('');
  const [staffName, setStaffName] = useState('');
  const [errors, setErrors] = useState<{ staffId?: string; staffName?: string }>({});
  const [isLoading, setIsLoading] = useState(false);

  const allRoles = getAllRoles();

  const handleRoleSelect = (role: ClinicalRole) => {
    setSelectedRole(role);
    setStep('details');
    setErrors({});
  };

  const handleBack = () => {
    setStep('role');
    setSelectedRole(null);
    setStaffId('');
    setStaffName('');
    setErrors({});
  };

  const validateDetails = (): boolean => {
    const newErrors: { staffId?: string; staffName?: string } = {};

    // SECURITY: Only allow specific Staff ID and Name
    const AUTHORIZED_STAFF_ID = '78420'; // KEY AUTH ADDITION - Admin login ID
    const AUTHORIZED_STAFF_NAME = 'Rizwan Zaman';

    if (!staffId.trim()) {
      newErrors.staffId = 'Staff ID is required';
    } else if (staffId.trim() !== AUTHORIZED_STAFF_ID) {
      newErrors.staffId = 'Invalid Staff ID. Access denied.';
    }

    if (!staffName.trim()) {
      newErrors.staffName = 'Staff name is required';
    } else if (staffName.trim() !== AUTHORIZED_STAFF_NAME) {
      newErrors.staffName = 'Invalid staff name. Access denied.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateDetails() || !selectedRole) return;

    setIsLoading(true);

    // Simulate authentication delay
    await new Promise((resolve) => setTimeout(resolve, 500));

    onLogin(staffId.trim(), staffName.trim(), selectedRole);
    setIsLoading(false);
  };

  if (step === 'role') {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-4xl">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
              <Shield className="w-8 h-8 text-primary" />
            </div>
            <h1 className="text-2xl font-bold mb-2">Zero Trust Access Control</h1>
            <p className="text-muted-foreground max-w-md mx-auto">
              Choose a staff role or open Telemedicine as a patient. Access to patient data is controlled by your role and the clinical context.
            </p>
          </div>

          {/* Role Selection Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {allRoles.map((role) => {
              const metadata = ROLE_METADATA[role];
              const accessSummary = getAccessSummary(role, 'routine_checkup');
              
              return (
                <Card
                  key={role}
                  className="p-4 cursor-pointer transition-all hover:border-primary/50 hover:shadow-md"
                  onClick={() => handleRoleSelect(role)}
                >
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg ${badgeColorClasses[metadata.badgeColor]}`}>
                      <BadgeCheck className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-sm">{metadata.label}</h3>
                      </div>
                      <p className="text-xs text-muted-foreground mb-3">
                        {metadata.description}
                      </p>
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <User className="w-3 h-3" />
                          <span>{metadata.accessSummary}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge 
                            variant="outline" 
                            className="text-[10px] px-1.5 py-0"
                          >
                            {accessSummary.fullCount} full
                          </Badge>
                          <Badge 
                            variant="outline" 
                            className="text-[10px] px-1.5 py-0"
                          >
                            {accessSummary.partialCount} partial
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
            <TelemedicineCard />
            <ReceptionistCard />
          </div>

          {/* Footer */}
          <div className="mt-8 text-center">
            <p className="text-xs text-muted-foreground">
              Staff access is logged and audited.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Step 2: Staff Details
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Back Button */}
        <button
          onClick={handleBack}
          className="text-sm text-muted-foreground hover:text-foreground mb-6 flex items-center gap-1"
        >
          ← Back to role selection
        </button>

        <Card className="p-6">
          {/* Selected Role Display */}
          {selectedRole && (
            <div className="mb-6 p-4 rounded-lg bg-muted/50 border">
              <div className="flex items-center gap-2 mb-1">
                <Badge className={badgeColorClasses[ROLE_METADATA[selectedRole].badgeColor]}>
                  <BadgeCheck className="w-3 h-3 mr-1" />
                  {ROLE_METADATA[selectedRole].label}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {ROLE_METADATA[selectedRole].description}
              </p>
            </div>
          )}

          {/* Form */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="staffId" className="flex items-center gap-2">
                <User className="w-4 h-4" />
                Staff ID
              </Label>
              <Input
                id="staffId"
                type="text"
                placeholder="Enter your staff ID"
                value={staffId}
                onChange={(e) => {
                  setStaffId(e.target.value);
                  if (errors.staffId) {
                    setErrors((prev) => ({ ...prev, staffId: undefined }));
                  }
                }}
                className={errors.staffId ? 'border-red-500' : ''}
                autoComplete="off"
              />
              {errors.staffId && (
                <div className="flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="w-3 h-3" />
                  {errors.staffId}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="staffName" className="flex items-center gap-2">
                <BadgeCheck className="w-4 h-4" />
                Full Name
              </Label>
              <Input
                id="staffName"
                type="text"
                placeholder="Enter your full name"
                value={staffName}
                onChange={(e) => {
                  setStaffName(e.target.value);
                  if (errors.staffName) {
                    setErrors((prev) => ({ ...prev, staffName: undefined }));
                  }
                }}
                className={errors.staffName ? 'border-red-500' : ''}
                autoComplete="name"
              />
              {errors.staffName && (
                <div className="flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="w-3 h-3" />
                  {errors.staffName}
                </div>
              )}
            </div>

            <Button
              onClick={handleSubmit}
              className="w-full"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Authenticating...
                </>
              ) : (
                <>
                  <Shield className="w-4 h-4 mr-2" />
                  Begin Session
                </>
              )}
            </Button>
          </div>

          {/* Warning */}
          <div className="mt-6 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-500 mt-0.5" />
              <p className="text-xs text-amber-500/80">
                Your session will be active and all access will be logged. 
                Select the appropriate clinical context after logging in.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
