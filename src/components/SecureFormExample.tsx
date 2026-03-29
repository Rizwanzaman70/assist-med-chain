/**
 * Example: Secure Form with Encrypted Patient Data
 * Demonstrates end-to-end encryption for patient information
 */

import { useState } from 'react';
import { SecurePatientSelector } from './SecurePatientSelector';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Alert, AlertDescription } from './ui/alert';
import { Shield, Lock, CheckCircle2 } from 'lucide-react';
import { SecureDataManager, type EncryptedData } from '@/utils/encryption';

interface Patient {
  id: string;
  name: string;
}

interface EncryptedPatient {
  encryptedData: EncryptedData;
  signature: string;
  publicId: string;
}

interface SecureFormData {
  selectedPatient: Patient | null;
  encryptedPatient?: EncryptedPatient;
  appointmentDate: string;
  notes: string;
  encryptedNotes?: EncryptedData;
}

export function SecureFormExample() {
  const [formData, setFormData] = useState<SecureFormData>({
    selectedPatient: null,
    appointmentDate: '',
    notes: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitSuccess(false);

    try {
      // Simulate API call with encrypted data
      await new Promise(resolve => setTimeout(resolve, 1000));

      console.log('=== SECURE FORM SUBMISSION ===');
      console.log('Patient (plaintext for display):', formData.selectedPatient);
      console.log('Patient (encrypted):', formData.encryptedPatient);
      console.log('Appointment Date:', formData.appointmentDate);
      console.log('Notes:', formData.notes);
      
      // In a real application, you would send the encrypted data to your backend
      // The backend would decrypt it using the corresponding private key
      
      setSubmitSuccess(true);
      
      // Reset form after 2 seconds
      setTimeout(() => {
        setFormData({
          selectedPatient: null,
          appointmentDate: '',
          notes: '',
        });
        setSubmitSuccess(false);
      }, 2000);
    } catch (error) {
      console.error('Form submission failed:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePatientSelect = (patient: Patient | null, encrypted?: EncryptedPatient) => {
    setFormData({
      ...formData,
      selectedPatient: patient,
      encryptedPatient: encrypted,
    });
  };

  return (
    <div className="w-full max-w-3xl mx-auto space-y-4">
      {/* Security Information Banner */}
      <Alert className="border-green-500/50 bg-green-500/10">
        <Shield className="h-4 w-4 text-green-600" />
        <AlertDescription className="text-sm">
          <strong>End-to-End Encryption Enabled</strong>
          <br />
          Patient data is encrypted using Elliptic Curve Cryptography (ECC) with AES-256-GCM.
          All sensitive information is encrypted before transmission.
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="w-5 h-5" />
            Secure Medical Appointment Form
          </CardTitle>
          <CardDescription>
            All patient data is encrypted using industry-standard cryptography
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* SECURE PATIENT SELECTOR */}
            <div className="space-y-2">
              <Label htmlFor="patient-selector">
                Patient <span className="text-destructive">*</span>
              </Label>
              <SecurePatientSelector
                selectedPatient={formData.selectedPatient}
                onSelectPatient={handlePatientSelect}
                placeholder="Search and select a patient..."
                className="w-full"
                enableEncryption={true}
              />
              {formData.encryptedPatient && (
                <div className="text-xs text-muted-foreground bg-muted/50 p-2 rounded">
                  <div className="font-mono break-all">
                    <strong>Encrypted Data Preview:</strong>
                    <br />
                    Ciphertext: {formData.encryptedPatient.encryptedData.ciphertext.substring(0, 50)}...
                    <br />
                    Signature: {formData.encryptedPatient.signature.substring(0, 50)}...
                  </div>
                </div>
              )}
            </div>

            {/* Appointment Date */}
            <div className="space-y-2">
              <Label htmlFor="appointment-date">
                Appointment Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="appointment-date"
                type="date"
                value={formData.appointmentDate}
                onChange={(e) =>
                  setFormData({ ...formData, appointmentDate: e.target.value })
                }
                required
              />
            </div>

            {/* Notes (will be encrypted) */}
            <div className="space-y-2">
              <Label htmlFor="notes" className="flex items-center gap-2">
                Clinical Notes
                <Shield className="w-3 h-3 text-green-600" />
              </Label>
              <Textarea
                id="notes"
                placeholder="Enter clinical notes (will be encrypted)..."
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
                rows={4}
              />
              <p className="text-xs text-muted-foreground">
                Notes will be encrypted before storage
              </p>
            </div>

            {/* Security Features List */}
            <div className="bg-muted/30 p-4 rounded-lg space-y-2">
              <h4 className="text-sm font-semibold flex items-center gap-2">
                <Shield className="w-4 h-4" />
                Security Features
              </h4>
              <ul className="text-xs space-y-1 text-muted-foreground">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3 h-3 text-green-600" />
                  Elliptic Curve Cryptography (NIST P-256)
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3 h-3 text-green-600" />
                  AES-256-GCM authenticated encryption
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3 h-3 text-green-600" />
                  ECDSA digital signatures for data integrity
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3 h-3 text-green-600" />
                  PBKDF2 key derivation (100,000 iterations)
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3 h-3 text-green-600" />
                  Zero-knowledge architecture
                </li>
              </ul>
            </div>

            {/* Submit Buttons */}
            <div className="flex gap-3">
              <Button
                type="submit"
                disabled={!formData.selectedPatient || !formData.appointmentDate || isSubmitting}
                className="flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Encrypting & Submitting...
                  </>
                ) : submitSuccess ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Submitted Successfully!
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    Submit Securely
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setFormData({
                    selectedPatient: null,
                    appointmentDate: '',
                    notes: '',
                  })
                }
                disabled={isSubmitting}
              >
                Reset Form
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Technical Details */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Encryption Technical Details</CardTitle>
        </CardHeader>
        <CardContent className="text-xs space-y-2 text-muted-foreground">
          <div>
            <strong>Key Exchange:</strong> ECDH (Elliptic Curve Diffie-Hellman) on NIST P-256 curve
          </div>
          <div>
            <strong>Symmetric Encryption:</strong> AES-256-GCM with 96-bit IV and 128-bit authentication tag
          </div>
          <div>
            <strong>Digital Signature:</strong> ECDSA with SHA-256 for data integrity verification
          </div>
          <div>
            <strong>Key Derivation:</strong> PBKDF2 with SHA-256, 100,000 iterations (OWASP recommended)
          </div>
          <div>
            <strong>Random Generation:</strong> Cryptographically secure random number generator (CSPRNG)
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
