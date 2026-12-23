// Dashboard - Refactored with Patient List Sidebar and Page Navigation
// Shows ONE agent at a time with tab navigation

import { useState, useCallback, Component, type ReactNode, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PatientListSidebar } from '@/components/PatientListSidebar';
import { PageNavigation, type AgentPage } from '@/components/PageNavigation';
import { PatientIntelAgent } from '@/components/PatientIntelAgent';
import { SafetyGuardianAgent } from '@/components/SafetyGuardianAgent';
import { AmbientScribeAgent } from '@/components/AmbientScribeAgent';
import { ActionAgent } from '@/components/ActionAgent';
import { HypothesisEngine } from '@/components/HypothesisEngine';
import { AlertBanner } from '@/components/AlertBanner';
import { ZeroTrustLogin } from '@/components/ZeroTrustLogin';
import { ContextSelector } from '@/components/ContextSelector';
import { AccessIndicator } from '@/components/AccessIndicator';
import { ZeroTrustGate } from '@/components/ZeroTrustGate';
import { KeyVerifyForm } from '@/components/KeyVerifyForm'; // KEY AUTH ADDITION
import { MyAccessKey } from '@/components/MyAccessKey'; // KEY AUTH ADDITION
import { VitalSignsWidget } from '@/components/VitalSignsWidget'; // VITAL SIGNS ADDITION
import { useZeroTrustSession } from '@/hooks/useZeroTrustSession';
import { fetchPatientContext } from '@/utils/fhirApi';
import { generateSOAPNote, generateActionOutputs } from '@/utils/claudeApi';
import { checkDrugInteractions } from '@/utils/drugApi';
import { generatePatient } from '@/utils/patientDataGenerator';
import type { PatientContext, AgentStatus, DrugInteraction, SOAPNote, ActionOutputs, HypothesisOutput } from '@/types/medical';
import type { FilteredPatientContext, ClinicalRole, ClinicalContext, AuditLogEntry } from '@/types/accessControl';

// Error Boundary
interface ErrorBoundaryState { hasError: boolean; error: Error | null }
interface ErrorBoundaryProps { children: ReactNode; fallback?: ReactNode }
class DashboardErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Dashboard render error:', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="flex items-center justify-center h-screen bg-background">
          <div className="max-w-lg p-6 border border-destructive rounded-lg bg-destructive/10">
            <h2 className="text-lg font-semibold text-destructive mb-2">Something went wrong</h2>
            <pre className="text-xs text-muted-foreground overflow-auto max-h-40">{this.state.error?.message}</pre>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const DEFAULT_NOTES = `Patient presents with worsening shortness of breath over 3 days. Reports mild chest tightness. No fever. Current meds include lisinopril and metformin. Considering adding warfarin for AF management. On examination: HR 88, BP 142/90, O2 sat 96%. Plan to refer to cardiology.`;

export default function Dashboard() {
  // Zero Trust Session State
  const {
    session,
    login,
    logout,
    setContext,
    isAuthenticated,
    hasActiveContext,
    resetContext,
  } = useZeroTrustSession();

  // KEY AUTH ADDITION - Key verification state
  const [keyVerified, setKeyVerified] = useState(false);
  const [showAccessKey, setShowAccessKey] = useState(false);

  // Patient Management State
  const [patients, setPatients] = useState<PatientContext[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [loadingPatient, setLoadingPatient] = useState(false);
  const [filteredData, setFilteredData] = useState<FilteredPatientContext | null>(null);

  // Page Navigation State
  const [currentPage, setCurrentPage] = useState<AgentPage>('intel');

  // Agent states
  const [intelStatus, setIntelStatus] = useState<AgentStatus>('idle');
  const [safetyStatus, setSafetyStatus] = useState<AgentStatus>('idle');
  const [scribeStatus, setScribeStatus] = useState<AgentStatus>('idle');
  const [actionStatus, setActionStatus] = useState<AgentStatus>('idle');
  const [hypothesisStatus, setHypothesisStatus] = useState<AgentStatus>('idle');

  // Agent outputs
  const [interactions, setInteractions] = useState<DrugInteraction[]>([]);
  const [consultationNotes, setConsultationNotes] = useState(DEFAULT_NOTES);
  const [soapNote, setSoapNote] = useState<SOAPNote | null>(null);
  const [actionOutputs, setActionOutputs] = useState<ActionOutputs | null>(null);
  const [hypothesisOutput, setHypothesisOutput] = useState<HypothesisOutput | null>(null);

  // Get selected patient
  const selectedPatient = patients.find(p => p.patient.id === selectedPatientId) || null;

  // Patient Management Handlers
  const handleSelectPatient = useCallback((patientId: string) => {
    setSelectedPatientId(patientId);
    setIntelStatus('complete');
    setFilteredData(null);
    setConsultationNotes('');
    // Reset other agents when switching patients
    setSafetyStatus('idle');
    setScribeStatus('idle');
    setActionStatus('idle');
    setHypothesisStatus('idle');
    setInteractions([]);
    setSoapNote(null);
    setActionOutputs(null);
    setHypothesisOutput(null);
  }, []);

  const handleAddPatient = useCallback((patient: PatientContext) => {
    setPatients(prev => [patient, ...prev]);
    handleSelectPatient(patient.patient.id);
    setCurrentPage('intel');
  }, [handleSelectPatient]);

  const handleRemovePatient = useCallback((patientId: string) => {
    setPatients(prev => prev.filter(p => p.patient.id !== patientId));
    if (selectedPatientId === patientId) {
      setSelectedPatientId(null);
      setIntelStatus('idle');
    }
  }, [selectedPatientId]);

  // KEY AUTH ADDITION - Verify key against generated key
  const handleKeyVerify = useCallback(async (key: string): Promise<boolean> => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const userId = session?.staffId || '';
    const window = Math.floor(Date.now() / 120000);
    const data = `${userId}:${window}`;
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      hash = ((hash << 5) - hash) + data.charCodeAt(i);
      hash = hash & hash;
    }
    const validKey = String(Math.abs(hash) % 1000000).padStart(6, '0');
    if (key === validKey) {
      setKeyVerified(true);
      return true;
    }
    return false;
  }, [session]);

  const handleKeyCancel = useCallback(() => {
    setKeyVerified(false);
    logout();
  }, [logout]);

  // Zero Trust handlers
  const handleLogin = useCallback((staffId: string, staffName: string, role: ClinicalRole) => {
    login(staffId, staffName, role);
    setKeyVerified(false); // KEY AUTH ADDITION - Require key verification, find key at /my-key
  }, [login]);

  const handleContextSelect = useCallback((context: ClinicalContext) => {
    setContext(context);
    // Generate initial patient when context is selected
    const initialPatient = generatePatient();
    setPatients([initialPatient]);
    setSelectedPatientId(initialPatient.patient.id);
    setIntelStatus('complete');
  }, [setContext]);

  const handleLogout = useCallback(() => {
    logout();
    setKeyVerified(false); // KEY AUTH ADDITION
    setPatients([]);
    setSelectedPatientId(null);
    setFilteredData(null);
    setInteractions([]);
    setSoapNote(null);
    setActionOutputs(null);
    setHypothesisOutput(null);
    setIntelStatus('idle');
    setSafetyStatus('idle');
    setScribeStatus('idle');
    setActionStatus('idle');
    setHypothesisStatus('idle');
  }, [logout]);

  const handleChangeContext = useCallback(() => {
    resetContext();
    setPatients([]);
    setSelectedPatientId(null);
    setFilteredData(null);
  }, [resetContext]);

  const handleFilteredData = useCallback((filtered: FilteredPatientContext) => {
    setFilteredData(filtered);
  }, []);

  const handleAuditEntry = useCallback((entry: AuditLogEntry) => {
    // Handle audit entry
  }, []);

  const handleSubmitScribe = useCallback(async () => {
    if (!consultationNotes.trim() || !selectedPatient) return;
    setScribeStatus('thinking');
    try {
      const note = await generateSOAPNote(consultationNotes, selectedPatient);
      setSoapNote(note);
      setScribeStatus('complete');

      // Auto-trigger Action Agent
      setActionStatus('thinking');
      const outputs = await generateActionOutputs(note, selectedPatient);
      setActionOutputs(outputs);
      setActionStatus('complete');

      // Auto-trigger safety check
      if (consultationNotes.toLowerCase().includes('warfarin')) {
        setSafetyStatus('thinking');
        const result = await checkDrugInteractions(
          'Warfarin',
          selectedPatient.medications.map((m) => m.name)
        );
        setInteractions(result);
        setSafetyStatus('complete');
      }
    } catch {
      setScribeStatus('error');
    }
  }, [consultationNotes, selectedPatient]);

  // Page Navigation
  const handleNextPage = () => {
    const currentIndex = PAGES.findIndex(p => p.id === currentPage);
    if (currentIndex < PAGES.length - 1) {
      setCurrentPage(PAGES[currentIndex + 1].id);
    }
  };

  const handlePrevPage = () => {
    const currentIndex = PAGES.findIndex(p => p.id === currentPage);
    if (currentIndex > 0) {
      setCurrentPage(PAGES[currentIndex - 1].id);
    }
  };

  const PAGES = [
    { id: 'intel' as AgentPage, label: 'Patient Intel' },
    { id: 'hypothesis' as AgentPage, label: 'Hypothesis Engine' },
    { id: 'safety' as AgentPage, label: 'Safety Guardian' },
    { id: 'scribe' as AgentPage, label: 'Ambient Scribe' },
    { id: 'action' as AgentPage, label: 'Action Agent' },
  ];

  // Show login if not authenticated
  if (!isAuthenticated) {
    return (
      <DashboardErrorBoundary>
        <ZeroTrustLogin onLogin={handleLogin} />
      </DashboardErrorBoundary>
    );
  }

  // KEY AUTH ADDITION - Show key verification after login, before context selection
  if (!keyVerified) {
    return (
      <DashboardErrorBoundary>
        <KeyVerifyForm onVerify={handleKeyVerify} onCancel={handleKeyCancel} />
      </DashboardErrorBoundary>
    );
  }

  // Show context selector if authenticated but no context
  if (!hasActiveContext) {
    return (
      <DashboardErrorBoundary>
        <ContextSelector
          role={session!.role}
          staffName={session!.staffName}
          onContextSelect={handleContextSelect}
          onLogout={handleLogout}
        />
      </DashboardErrorBoundary>
    );
  }

  // Main dashboard with new layout
  return (
    <DashboardErrorBoundary>
      <div className="h-screen flex flex-col bg-background">
        {/* Zero Trust Access Indicator */}
        <AccessIndicator
          session={session!}
          filteredData={filteredData}
          onChangeContext={handleChangeContext}
          onLogout={handleLogout}
          onShowAccessKey={() => setShowAccessKey(true)} // KEY AUTH ADDITION
        />

        {/* Alert Banner */}
        {interactions.length > 0 && (
          <div className="px-5 pt-2 shrink-0">
            <AlertBanner interactions={interactions} />
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex overflow-hidden">
          {/* Patient List Sidebar */}
          <PatientListSidebar
            patients={patients}
            selectedPatientId={selectedPatientId}
            onSelectPatient={handleSelectPatient}
            onAddPatient={handleAddPatient}
            onRemovePatient={handleRemovePatient}
          />

          {/* Main Content with Page Navigation */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Page Navigation Tabs */}
            <PageNavigation
              currentPage={currentPage}
              onChangePage={setCurrentPage}
              agentStatuses={{
                intel: intelStatus,
                hypothesis: hypothesisStatus,
                safety: safetyStatus,
                scribe: scribeStatus,
                action: actionStatus,
              }}
            />

            {/* Agent Content Area */}
            <div className="flex-1 overflow-auto p-5">
              {selectedPatient ? (
                <ZeroTrustGate
                  patientId={selectedPatient.patient.id}
                  rawPatientData={selectedPatient}
                  loading={loadingPatient}
                  session={session!}
                  onFilteredData={handleFilteredData}
                  onAuditEntry={handleAuditEntry}
                >
                  {/* Show only the current page */}
                  {currentPage === 'intel' && (
                    <PatientIntelAgent
                      status={intelStatus}
                      patientContext={selectedPatient}
                      filteredData={filteredData}
                    />
                  )}

                  {currentPage === 'hypothesis' && (
                    <HypothesisEngine
                      status={hypothesisStatus}
                      patientContext={selectedPatient}
                      soapNote={soapNote}
                      consultationNotes={consultationNotes}
                      onStatusChange={setHypothesisStatus}
                      hypothesisOutput={hypothesisOutput}
                      onHypothesisOutput={setHypothesisOutput}
                    />
                  )}

                  {currentPage === 'safety' && (
                    <SafetyGuardianAgent
                      status={safetyStatus}
                      currentMedications={selectedPatient.medications.map((m) => m.name)}
                      interactions={interactions}
                      onInteractionsFound={setInteractions}
                      onStatusChange={setSafetyStatus}
                      filteredData={filteredData}
                      patientContext={selectedPatient}
                    />
                  )}

                  {currentPage === 'scribe' && (
                    <AmbientScribeAgent
                      status={scribeStatus}
                      consultationNotes={consultationNotes}
                      onNotesChange={setConsultationNotes}
                      onSubmit={handleSubmitScribe}
                      soapNote={soapNote}
                      filteredData={filteredData}
                    />
                  )}

                  {currentPage === 'action' && (
                    <ActionAgent
                      status={actionStatus}
                      outputs={actionOutputs}
                      filteredData={filteredData}
                    />
                  )}

                </ZeroTrustGate>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center text-muted-foreground">
                    <p className="text-lg mb-2">No patient selected</p>
                    <p className="text-sm">Select a patient from the sidebar or add a new one</p>
                  </div>
                </div>
              )}
            </div>

            {/* Navigation Buttons */}
            {selectedPatient && (
              <div className="border-t p-4 flex items-center justify-between bg-muted/30">
                <Button
                  variant="outline"
                  onClick={handlePrevPage}
                  disabled={currentPage === 'intel'}
                >
                  <ChevronLeft className="w-4 h-4 mr-2" />
                  Previous
                </Button>

                <div className="text-sm text-muted-foreground">
                  {PAGES.findIndex(p => p.id === currentPage) + 1} of {PAGES.length}
                </div>

                <Button
                  variant="outline"
                  onClick={handleNextPage}
                  disabled={currentPage === 'action'}
                >
                  Next
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* VITAL SIGNS ADDITION - Floating vital signs widget */}
        <VitalSignsWidget />

        {/* KEY AUTH ADDITION - My Access Key Overlay */}
        {showAccessKey && (
          <div
            className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4"
            onClick={() => setShowAccessKey(false)}
          >
            <div onClick={(e) => e.stopPropagation()}>
              <MyAccessKey userId={session!.staffId} />
              <Button
                variant="outline"
                className="w-full mt-3"
                onClick={() => setShowAccessKey(false)}
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </div>
    </DashboardErrorBoundary>
  );
}
