/**
 * Secure Patient Selector Component with Encryption
 * Features: Real-time search, keyboard navigation, ECC encryption for patient data
 */

import { useState, useRef, useEffect } from 'react';
import { Search, X, ChevronDown, User, Shield } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { SecureDataManager, ECCEncryption, type EncryptedData } from '@/utils/encryption';

// PATIENT SELECTOR WITH ENCRYPTION
interface Patient {
  id: string;
  name: string;
}

interface EncryptedPatient {
  encryptedData: EncryptedData;
  signature: string;
  publicId: string; // Non-sensitive identifier for display
}

interface SecurePatientSelectorProps {
  patients?: Patient[];
  selectedPatient?: Patient | null;
  onSelectPatient: (patient: Patient | null, encrypted?: EncryptedPatient) => void;
  placeholder?: string;
  className?: string;
  isLoading?: boolean;
  enableEncryption?: boolean;
  encryptionKeys?: {
    publicKey: string;
    privateKey: string;
  };
}

export function SecurePatientSelector({
  patients = [
    { id: "P-00101", name: "Jane Smith" },
    { id: "P-00102", name: "John Nguyen" },
    { id: "P-00103", name: "Maria Garcia" },
    { id: "P-00104", name: "David Thompson" },
    { id: "P-00105", name: "Sarah Lee" },
  ],
  selectedPatient = null,
  onSelectPatient,
  placeholder = "Search and select a patient...",
  className = "",
  isLoading = false,
  enableEncryption = true,
  encryptionKeys,
}: SecurePatientSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [keys, setKeys] = useState<{ publicKey: string; privateKey: string } | null>(encryptionKeys || null);
  const [isGeneratingKeys, setIsGeneratingKeys] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Generate encryption keys on mount if not provided
  useEffect(() => {
    if (enableEncryption && !keys && !isGeneratingKeys) {
      setIsGeneratingKeys(true);
      ECCEncryption.generateKeyPair('derive').then(keyPair => {
        setKeys(keyPair);
        setIsGeneratingKeys(false);
      }).catch(error => {
        console.error('Failed to generate encryption keys:', error);
        setIsGeneratingKeys(false);
      });
    }
  }, [enableEncryption, keys, isGeneratingKeys]);

  // Filter patients by name (case-insensitive, partial match)
  const filteredPatients = patients.filter(patient =>
    patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Reset highlighted index when filtered list changes
  useEffect(() => {
    setHighlightedIndex(0);
  }, [searchTerm]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen && (e.key === 'Enter' || e.key === 'ArrowDown')) {
      e.preventDefault();
      setIsOpen(true);
      return;
    }

    if (!isOpen) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex(prev =>
          prev < filteredPatients.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex(prev => (prev > 0 ? prev - 1 : 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (filteredPatients[highlightedIndex]) {
          handleSelectPatient(filteredPatients[highlightedIndex]);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        setSearchTerm('');
        inputRef.current?.blur();
        break;
    }
  };

  const handleSelectPatient = async (patient: Patient) => {
    let encryptedPatient: EncryptedPatient | undefined;

    // Encrypt patient data if encryption is enabled and keys are available
    if (enableEncryption && keys) {
      try {
        const { encrypted, signature } = await SecureDataManager.encryptPatientData(
          patient,
          keys.publicKey,
          keys.privateKey
        );

        encryptedPatient = {
          encryptedData: encrypted,
          signature,
          publicId: patient.id, // Keep ID visible for reference
        };
      } catch (error) {
        console.error('Failed to encrypt patient data:', error);
      }
    }

    onSelectPatient(patient, encryptedPatient);
    setIsOpen(false);
    setSearchTerm('');
    inputRef.current?.blur();
  };

  const handleClearSelection = () => {
    onSelectPatient(null);
    setSearchTerm('');
    inputRef.current?.focus();
  };

  const handleInputClick = () => {
    setIsOpen(true);
  };

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Encryption Status Badge */}
      {enableEncryption && (
        <div className="mb-2 flex items-center gap-2">
          <Badge variant={keys ? "default" : "secondary"} className="text-[10px]">
            <Shield className="w-3 h-3 mr-1" />
            {keys ? 'Encrypted (ECC + AES-256)' : isGeneratingKeys ? 'Generating keys...' : 'Encryption disabled'}
          </Badge>
        </div>
      )}

      {/* Input Field */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
        <Input
          ref={inputRef}
          type="text"
          placeholder={placeholder}
          value={isOpen ? searchTerm : (selectedPatient ? `${selectedPatient.id} — ${selectedPatient.name}` : '')}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onClick={handleInputClick}
          onKeyDown={handleKeyDown}
          className="pl-9 pr-20"
          disabled={isLoading || isGeneratingKeys}
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {selectedPatient && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 hover:bg-destructive/10 hover:text-destructive"
              onClick={handleClearSelection}
              disabled={isLoading}
            >
              <X className="w-3 h-3" />
            </Button>
          )}
          <ChevronDown
            className={`w-4 h-4 text-muted-foreground transition-transform ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </div>
      </div>

      {/* Dropdown List */}
      {isOpen && (
        <Card className="absolute z-50 w-full mt-1 shadow-lg border">
          <ScrollArea className="max-h-64">
            <div className="p-1">
              {isLoading || isGeneratingKeys ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  {isGeneratingKeys ? 'Initializing encryption...' : 'Loading patients...'}
                </div>
              ) : filteredPatients.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  No patients found
                </div>
              ) : (
                filteredPatients.map((patient, index) => (
                  <div
                    key={patient.id}
                    className={`flex items-center gap-3 px-3 py-2 rounded cursor-pointer transition-colors ${
                      index === highlightedIndex
                        ? 'bg-primary/10'
                        : 'hover:bg-muted'
                    } ${
                      selectedPatient?.id === patient.id
                        ? 'bg-primary/5 border border-primary/20'
                        : ''
                    }`}
                    onClick={() => handleSelectPatient(patient)}
                    onMouseEnter={() => setHighlightedIndex(index)}
                  >
                    <User className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">
                        {patient.id} — {patient.name}
                      </div>
                    </div>
                    {selectedPatient?.id === patient.id && (
                      <Badge variant="outline" className="text-[10px]">
                        Selected
                      </Badge>
                    )}
                    {enableEncryption && keys && (
                      <Shield className="w-3 h-3 text-green-500" />
                    )}
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </Card>
      )}

      {/* Selected Patient Display */}
      {selectedPatient && !isOpen && (
        <div className="mt-2 p-3 bg-muted/50 rounded-md border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-muted-foreground" />
              <div>
                <div className="text-sm font-medium">
                  {selectedPatient.name}
                </div>
                <div className="text-xs text-muted-foreground">
                  Patient ID: {selectedPatient.id}
                </div>
                {enableEncryption && keys && (
                  <div className="text-xs text-green-600 dark:text-green-400 mt-1 flex items-center gap-1">
                    <Shield className="w-3 h-3" />
                    Data encrypted with ECC + AES-256-GCM
                  </div>
                )}
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClearSelection}
              className="h-8"
            >
              Clear
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
