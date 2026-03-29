/**
 * Example Form Component with Patient Selector
 * Demonstrates how to integrate the PatientSelector into a form
 */

import { useState } from 'react';
import { PatientSelector } from './PatientSelector';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';

interface Patient {
  id: string;
  name: string;
}

interface FormData {
  selectedPatient: Patient | null;
  appointmentDate: string;
  notes: string;
}

export function ExampleFormWithPatientSelector() {
  const [formData, setFormData] = useState<FormData>({
    selectedPatient: null,
    appointmentDate: '',
    notes: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Form submitted:', formData);
    // Handle form submission here
    alert(`Form submitted!\nPatient: ${formData.selectedPatient?.name || 'None'}\nID: ${formData.selectedPatient?.id || 'None'}`);
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Medical Appointment Form</CardTitle>
        <CardDescription>
          Select a patient and fill in the appointment details
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* PATIENT SELECTOR */}
          <div className="space-y-2">
            <Label htmlFor="patient-selector">
              Patient <span className="text-destructive">*</span>
            </Label>
            <PatientSelector
              selectedPatient={formData.selectedPatient}
              onSelectPatient={(patient) =>
                setFormData({ ...formData, selectedPatient: patient })
              }
              placeholder="Search and select a patient..."
              className="w-full"
            />
          </div>

          {/* Other Form Fields */}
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

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              placeholder="Enter any additional notes..."
              value={formData.notes}
              onChange={(e) =>
                setFormData({ ...formData, notes: e.target.value })
              }
              rows={4}
            />
          </div>

          {/* Submit Button */}
          <div className="flex gap-3">
            <Button
              type="submit"
              disabled={!formData.selectedPatient || !formData.appointmentDate}
            >
              Submit Appointment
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
            >
              Reset Form
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
