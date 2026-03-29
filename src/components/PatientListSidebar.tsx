/**
 * Patient List Sidebar - Manage Multiple Patients
 * Allows adding, selecting, and removing patients
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { Plus, User, Trash2, Search, X } from 'lucide-react';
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

  // PATIENT SEARCH CHANGE - New state for add patient search
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchAddTerm, setSearchAddTerm] = useState('');
  const [validationError, setValidationError] = useState('');
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // PATIENT SEARCH CHANGE - Filter unregistered patients not already on dashboard
  const availablePatients = unregisteredPatients.filter(
    up => !patients.some(p => p.patient.id === up.patient.id)
  );

  // PATIENT SEARCH CHANGE - Filter dropdown results
  const searchResults = searchAddTerm.trim().length >= 2
    ? availablePatients.filter(p => {
        const term = searchAddTerm.toLowerCase();
        return p.patient.name.toLowerCase().includes(term) ||
               p.patient.id.toLowerCase().includes(term);
      }).slice(0, 6)
    : [];

  const noResults = searchAddTerm.trim().length >= 2 && searchResults.length === 0;

  // PATIENT SEARCH CHANGE - Handle click outside to close search
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
        setSearchAddTerm('');
        setValidationError('');
      }
    };
    if (isSearchOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isSearchOpen]);

  // PATIENT SEARCH CHANGE - Handle Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setSearchAddTerm('');
        setValidationError('');
      }
    };
    if (isSearchOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isSearchOpen]);

  // PATIENT SEARCH CHANGE - Focus input when search opens
  useEffect(() => {
    if (isSearchOpen) {
      searchInputRef.current?.focus();
    }
  }, [isSearchOpen]);

  // PATIENT SEARCH CHANGE - Open search instead of auto-adding
  const handleOpenSearch = () => {
    setIsSearchOpen(true);
    setSearchAddTerm('');
    setValidationError('');
  };

  // PATIENT SEARCH CHANGE - Select patient from dropdown
  const handleSelectFromDropdown = useCallback((patient: PatientContext) => {
    onAddPatient(patient);
    setIsSearchOpen(false);
    setSearchAddTerm('');
    setValidationError('');
  }, [onAddPatient]);

  // PATIENT SEARCH CHANGE - Validate on submit attempt
  const handleSearchSubmit = () => {
    if (searchAddTerm.trim().length > 0 && searchResults.length > 0) {
      setValidationError('Please select a valid patient from the list');
    } else if (searchAddTerm.trim().length >= 2) {
      setValidationError('Please select a valid patient from the list');
    }
  };

  const filteredPatients = patients.filter(p =>
    p.patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.patient.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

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

        {/* Search */}
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search patients..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* PATIENT SEARCH CHANGE - Add Patient search UI */}
        <div ref={searchContainerRef} className="relative">
          {!isSearchOpen ? (
            <Button
              onClick={handleOpenSearch}
              className="w-full"
              size="sm"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add New Patient
            </Button>
          ) : (
            <div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  ref={searchInputRef}
                  placeholder="Search by patient name or ID..."
                  value={searchAddTerm}
                  onChange={(e) => {
                    setSearchAddTerm(e.target.value);
                    setValidationError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleSearchSubmit();
                    }
                  }}
                  className="pl-9 pr-8"
                />
                <button
                  onClick={() => {
                    setIsSearchOpen(false);
                    setSearchAddTerm('');
                    setValidationError('');
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* PATIENT SEARCH CHANGE - Validation error */}
              {validationError && (
                <p className="text-xs text-destructive mt-1">{validationError}</p>
              )}

              {/* PATIENT SEARCH CHANGE - Dropdown results */}
              {(searchResults.length > 0 || noResults) && (
                <div className="absolute z-50 left-0 right-0 mt-1 bg-popover border border-border rounded-md shadow-lg max-h-52 overflow-y-auto">
                  {searchResults.length > 0 ? (
                    searchResults.map((patient) => (
                      <button
                        key={patient.patient.id}
                        onClick={() => handleSelectFromDropdown(patient)}
                        className="w-full text-left px-3 py-2 hover:bg-primary/10 hover:text-primary transition-colors text-sm border-b border-border last:border-b-0"
                      >
                        <div className="font-medium truncate">{patient.patient.name}</div>
                        <div className="text-xs text-muted-foreground">
                          ID: {patient.patient.id.slice(0, 8)}...
                        </div>
                      </button>
                    ))
                  ) : (
                    <div className="px-3 py-3 text-sm text-muted-foreground text-center">
                      No patients found
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Patient List */}
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-2">
          {filteredPatients.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              {searchTerm ? 'No patients found' : 'No patients yet. Click "Add New Patient" to start.'}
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
