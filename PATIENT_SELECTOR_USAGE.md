# Patient Selector Component - Usage Guide

## Overview

The `PatientSelector` component is a fully-featured, searchable dropdown for selecting patients in forms. It includes real-time filtering, keyboard navigation, and a clean UI that integrates seamlessly with your existing design system.

## Features

✅ **Real-time Search**: Filter patients by name or ID as you type (case-insensitive, partial match)  
✅ **Keyboard Accessible**: Full keyboard navigation support  
  - `Arrow Down/Up`: Navigate through options  
  - `Enter`: Select highlighted option  
  - `Escape`: Close dropdown  
✅ **Clear Selection**: Built-in "Clear" button to reset selection  
✅ **Visual Feedback**: Shows selected patient details below the input  
✅ **Loading State**: Optional loading indicator for async data  
✅ **No External Dependencies**: Uses only native HTML and existing UI components  

## Component Location

- **Main Component**: [`src/components/PatientSelector.tsx`](assist-med-chain-main/src/components/PatientSelector.tsx)
- **Example Usage**: [`src/components/ExampleFormWithPatientSelector.tsx`](assist-med-chain-main/src/components/ExampleFormWithPatientSelector.tsx)

## Basic Usage

```tsx
import { useState } from 'react';
import { PatientSelector } from '@/components/PatientSelector';

function MyForm() {
  const [selectedPatient, setSelectedPatient] = useState(null);

  return (
    <form>
      <PatientSelector
        selectedPatient={selectedPatient}
        onSelectPatient={setSelectedPatient}
      />
    </form>
  );
}
```

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `patients` | `Patient[]` | Sample data | Array of patient objects with `id` and `name` |
| `selectedPatient` | `Patient \| null` | `null` | Currently selected patient |
| `onSelectPatient` | `(patient: Patient \| null) => void` | Required | Callback when patient is selected or cleared |
| `placeholder` | `string` | "Search and select a patient..." | Input placeholder text |
| `className` | `string` | `""` | Additional CSS classes |
| `isLoading` | `boolean` | `false` | Show loading state |

## Patient Data Structure

```typescript
interface Patient {
  id: string;    // e.g., "P-00101"
  name: string;  // e.g., "Jane Smith"
}
```

## Advanced Usage

### With API Data

```tsx
import { useState, useEffect } from 'react';
import { PatientSelector } from '@/components/PatientSelector';

function MyForm() {
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Fetch patients from API
    fetch('/api/patients')
      .then(res => res.json())
      .then(data => {
        setPatients(data);
        setIsLoading(false);
      });
  }, []);

  return (
    <PatientSelector
      patients={patients}
      selectedPatient={selectedPatient}
      onSelectPatient={setSelectedPatient}
      isLoading={isLoading}
    />
  );
}
```

### With Form State Management

```tsx
import { useState } from 'react';
import { PatientSelector } from '@/components/PatientSelector';

interface FormData {
  selectedPatient: Patient | null;
  appointmentDate: string;
  notes: string;
}

function AppointmentForm() {
  const [formData, setFormData] = useState<FormData>({
    selectedPatient: null,
    appointmentDate: '',
    notes: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Patient ID:', formData.selectedPatient?.id);
    console.log('Patient Name:', formData.selectedPatient?.name);
    // Submit form...
  };

  return (
    <form onSubmit={handleSubmit}>
      <PatientSelector
        selectedPatient={formData.selectedPatient}
        onSelectPatient={(patient) =>
          setFormData({ ...formData, selectedPatient: patient })
        }
      />
      {/* Other form fields... */}
    </form>
  );
}
```

### Integrating with Existing Patient Data

If you're using the existing patient data from the project:

```tsx
import { PatientSelector } from '@/components/PatientSelector';
import type { PatientContext } from '@/types/medical';

function MyComponent({ patients }: { patients: PatientContext[] }) {
  const [selectedPatient, setSelectedPatient] = useState(null);

  // Transform PatientContext to Patient format
  const patientOptions = patients.map(p => ({
    id: p.patient.id,
    name: p.patient.name,
  }));

  return (
    <PatientSelector
      patients={patientOptions}
      selectedPatient={selectedPatient}
      onSelectPatient={setSelectedPatient}
    />
  );
}
```

## Styling

The component uses Tailwind CSS and integrates with your existing UI component library (shadcn/ui). You can customize the appearance by:

1. **Adding custom classes**:
   ```tsx
   <PatientSelector className="my-custom-class" />
   ```

2. **Modifying the component**: Edit [`PatientSelector.tsx`](assist-med-chain-main/src/components/PatientSelector.tsx) directly

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Enter` or `↓` | Open dropdown (when closed) |
| `↑` / `↓` | Navigate through options |
| `Enter` | Select highlighted option |
| `Escape` | Close dropdown |
| `Tab` | Move to next form field |

## Accessibility

- ✅ Fully keyboard navigable
- ✅ Focus management
- ✅ Clear visual indicators for selected/highlighted items
- ✅ Screen reader friendly (uses semantic HTML)

## Example: Complete Form

See [`ExampleFormWithPatientSelector.tsx`](assist-med-chain-main/src/components/ExampleFormWithPatientSelector.tsx) for a complete working example with:
- Patient selection
- Form validation
- Submit handling
- Reset functionality

## Troubleshooting

### Dropdown not closing when clicking outside
Make sure the component is not inside a container with `pointer-events: none` or similar CSS that prevents click detection.

### Patients not filtering
Verify that your patient objects have both `id` and `name` properties as strings.

### Styling issues
Ensure Tailwind CSS is properly configured and the UI component library is installed.

## Sample Data

The component includes sample patient data by default:

```typescript
const patients = [
  { id: "P-00101", name: "Jane Smith" },
  { id: "P-00102", name: "John Nguyen" },
  { id: "P-00103", name: "Maria Garcia" },
  { id: "P-00104", name: "David Thompson" },
  { id: "P-00105", name: "Sarah Lee" },
];
```

Replace this with your actual patient data source or API call.

## Integration Checklist

- [ ] Import `PatientSelector` component
- [ ] Set up state for selected patient
- [ ] Pass patient data (or use default sample data)
- [ ] Handle `onSelectPatient` callback
- [ ] Access selected patient ID and name in form submission
- [ ] Test keyboard navigation
- [ ] Test search functionality
- [ ] Test clear button

## Support

For issues or questions, refer to the component source code or the example implementation.
