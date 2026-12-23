/**
 * Patient List Sidebar - Manage Multiple Patients
 * Allows adding, selecting, and removing patients
 */

import { useState, type FormEvent } from 'react';
import { Plus, User, Trash2, Search } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import type { PatientContext } from '@/types/medical';

// PATIENT SEARCH CHANGE - Sample unregistered patient pool
const unregisteredPatients: PatientContext[] = [
  {
    patient: { id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', name: 'Alice Johnson', age: 45, gender: 'female', birthDate: '1981-06-15' },
    conditions: [{ name: 'Essential Hypertension', status: 'active' }, { name: 'Type 2 Diabetes Mellitus', status: 'active' }],
    medications: [{ name: 'Lisinopril', status: 'active' }, { name: 'Metformin', status: 'active' }],
    allergies: [{ name: 'Penicillin', criticality: 'high' }],
    encounters: [{ type: 'Outpatient', date: '2025-11-10', status: 'finished' }],
  },
  {
    patient: { id: 'e5f6a7b8-c9d0-1234-efab-567890abcdef', name: 'Marcus Lee', age: 31, gender: 'male', birthDate: '1995-03-22' },
    conditions: [],
    medications: [{ name: 'Aspirin', status: 'active' }],
    allergies: [],
    encounters: [{ type: 'Telehealth', date: '2026-01-05', status: 'finished' }],
  },
  {
    patient: { id: 'c9d0e1f2-a3b4-5678-cdef-901234567890', name: 'Priya Patel', age: 52, gender: 'female', birthDate: '1973-09-08' },
    conditions: [{ name: 'Atrial Fibrillation', status: 'active' }],
    medications: [{ name: 'Warfarin', status: 'active' }, { name: 'Metoprolol', status: 'active' }],
    allergies: [{ name: 'Sulfa drugs', criticality: 'high' }],
    encounters: [{ type: 'Emergency', date: '2025-12-20', status: 'finished' }],
  },
  {
    patient: { id: 'd4e5f6a7-b8c9-0123-defa-bcde56789012', name: 'James O\'Brien', age: 67, gender: 'male', birthDate: '1958-12-01' },
    conditions: [{ name: 'Coronary Artery Disease', status: 'active' }, { name: 'Chronic Kidney Disease Stage 2', status: 'active' }],
    medications: [{ name: 'Atorvastatin', status: 'active' }, { name: 'Aspirin', status: 'active' }, { name: 'Omeprazole', status: 'active' }],
    allergies: [{ name: 'Iodine contrast', criticality: 'moderate' }],
    encounters: [{ type: 'Inpatient', date: '2025-10-15', status: 'finished' }],
  },
  {
    patient: { id: 'f6a7b8c9-d0e1-2345-fabc-defa34567890', name: 'Sofia Ramirez', age: 28, gender: 'female', birthDate: '1997-07-19' },
    conditions: [{ name: 'Asthma', status: 'managed' }],
    medications: [],
    allergies: [{ name: 'Peanuts', criticality: 'high' }],
    encounters: [{ type: 'Urgent Care', date: '2026-02-10', status: 'finished' }],
  },
  {
    patient: { id: 'a7b8c9d0-e1f2-3456-abcd-fabc56789012', name: 'David Kim', age: 39, gender: 'male', birthDate: '1986-04-30' },
    conditions: [{ name: 'Depression', status: 'active' }, { name: 'Hyperlipidemia', status: 'active' }],
    medications: [{ name: 'Atorvastatin', status: 'active' }],
    allergies: [],
    encounters: [{ type: 'Outpatient', date: '2026-03-01', status: 'finished' }],
  },
  {
    patient: { id: 'b8c9d0e1-f2a3-4567-bcde-fabc78901234', name: 'Elena Vasquez', age: 71, gender: 'female', birthDate: '1954-11-12' },
    conditions: [{ name: 'Osteoarthritis', status: 'managed' }, { name: 'COPD', status: 'active' }, { name: 'Essential Hypertension', status: 'active' }],
    medications: [{ name: 'Levothyroxine', status: 'active' }, { name: 'Metformin', status: 'active' }],
    allergies: [{ name: 'Latex', criticality: 'moderate' }, { name: 'Shellfish', criticality: 'high' }],
    encounters: [{ type: 'Emergency', date: '2025-09-28', status: 'finished' }],
  },
];

interface PatientListSidebarProps {
  patients: PatientContext[];
  selectedPatientId: string | null;
  onSelectPatient: (patientId: string) => void;
  onAddPatient: (patient: PatientContext) => void;
  onRemovePatient: (patientId: string) => void;
}

export function PatientListSidebar({
  patients,
  selectedPatientId,
  onSelectPatient,
  onAddPatient,
  onRemovePatient,
}: PatientListSidebarProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const query = normalize(searchTerm);
  const matches = ({ patient }: PatientContext) =>
    normalize(patient.name).includes(query) || patient.id.toLowerCase().includes(query);
  const filteredPatients = patients.filter(matches);
  const available = query ? unregisteredPatients.filter(p =>
    matches(p) && !patients.some(existing => existing.patient.id === p.patient.id)
  ) : [];

  function add(record: PatientContext) {
    onAddPatient(record);
    setCreating(false);
    setSearchTerm('');
    setError('');
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get('name') || '').trim().replace(/\s+/g, ' ');
    const birthDate = String(fields.get('birthDate') || '');
    if (!name) return setError('Enter a patient name.');
    if (!birthDate || birthDate > localToday()) return setError('Enter a valid birth date through today.');
    if ([...patients, ...unregisteredPatients].some(({ patient }) =>
      normalize(patient.name) === normalize(name) && patient.birthDate === birthDate
    )) return setError('A patient with this name and birth date already exists. Cancel and search for their name.');
    add(makeRecord(fields, name, birthDate, localToday()));
  }

  return (
    <div className="w-80 border-r bg-muted/30 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <User className="w-5 h-5" />
            Patients
          </h2>
          <Badge variant="outline">{patients.length}</Badge>
        </div>

        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input aria-label="Search by patient name or ID"
            placeholder="Search by patient name or ID..." value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)} className="pl-9" />
        </div>
        {!query && <Button className="w-full" size="sm" onClick={() => setCreating(true)}>
          <Plus className="w-4 h-4 mr-2" /> Add New Patient
        </Button>}
        {available.length > 0 && <div className="max-h-48 overflow-auto">
          <p className="text-xs text-muted-foreground mb-1">Select to add to Patients</p>
          {available.map(record => (
            <button key={record.patient.id} onClick={() => add(record)}
              className="block w-full rounded p-2 text-left text-sm hover:bg-primary/10">
              {record.patient.name} <span className="text-muted-foreground">· {record.patient.id.slice(0,8)}</span>
            </button>
          ))}
        </div>}
        <Dialog open={creating} onOpenChange={open => { setCreating(open); setError(''); }}>
          <DialogContent className="max-w-none h-[100dvh] overflow-y-auto border-0 bg-background p-0 sm:rounded-none">
            <form className="mx-auto w-full max-w-2xl space-y-6 px-6 py-14" onSubmit={save}>
              <DialogTitle className="text-2xl">Create new user</DialogTitle>
              <DialogDescription>Register a fictional patient for this session. This will not create a sign-in account.</DialogDescription>
              <label className="block text-sm">Full name
                <Input name="name" autoFocus required maxLength={120} defaultValue={query && !/^[0-9a-f-]{8,}$/i.test(query) ? searchTerm.trim() : ''} />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm">Date of birth
                  <Input name="birthDate" type="date" required min="0001-01-01" max={localToday()} />
                </label>
                <label className="text-sm">Gender
                  <select name="gender" defaultValue="unknown" className="block h-10 w-full rounded-md border bg-background px-3">
                    <option value="unknown">Unknown</option><option value="female">Female</option>
                    <option value="male">Male</option><option value="other">Other</option>
                  </select>
                </label>
              </div>
              <p className="text-sm text-muted-foreground">Optional history · Separate entries with commas.</p>
              <label className="block text-sm">Active conditions<Input name="conditions" /></label>
              <label className="block text-sm">Current medications<Input name="medications" /></label>
              <label className="block text-sm">Allergies<Input name="allergies" /></label>
              {error && <p role="alert" className="text-destructive">{error}</p>}
              <div className="flex flex-wrap justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => { setCreating(false); setError(''); }}>Cancel</Button>
                <Button type="submit">Save patient</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Patient List */}
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-2">
          {filteredPatients.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              {available.length ? 'No matches in your current list.' : <>
                <p role="status">{query ? 'No patients found' : 'No patients yet'}</p>
                <Button size="sm" className="mt-3" onClick={() => setCreating(true)}>
                  <Plus className="mr-2 h-4 w-4" /> Create new user
                </Button>
              </>}
            </div>
          ) : (
            filteredPatients.map((patient) => (
              <Card
                key={patient.patient.id}
                className={`p-3 cursor-pointer transition-all hover:border-primary/50 ${
                  selectedPatientId === patient.patient.id
                    ? 'border-primary bg-primary/5'
                    : ''
                }`}
                onClick={() => onSelectPatient(patient.patient.id)}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">
                      {patient.patient.name}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {patient.patient.age} yrs • {patient.patient.gender}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      ID: {patient.patient.id.slice(0, 8)}...
                    </div>
                    {patient.conditions.length > 0 && (
                      <div className="mt-2">
                        <Badge variant="secondary" className="text-[10px]">
                          {patient.conditions.length} condition{patient.conditions.length !== 1 ? 's' : ''}
                        </Badge>
                      </div>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 hover:bg-destructive/10 hover:text-destructive"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemovePatient(patient.patient.id);
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

function normalize(value: string) {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

function localToday() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function makeRecord(fields: FormData, name: string, birthDate: string, today: string): PatientContext {
  const age = Number(today.slice(0,4)) - Number(birthDate.slice(0,4)) - Number(today.slice(5) < birthDate.slice(5));
  const list = (key: string) => String(fields.get(key) || '').split(',').map(v => v.trim()).filter(Boolean);
  return {
    patient: { id: crypto.randomUUID(), name, age, birthDate, gender: String(fields.get('gender') || 'unknown') },
    conditions: list('conditions').map(name => ({name, status: 'active'})),
    medications: list('medications').map(name => ({name, status: 'active'})),
    allergies: list('allergies').map(name => ({name, criticality: 'unknown'})),
    encounters: [],
  };
}
