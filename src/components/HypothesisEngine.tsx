import { useState, useEffect, useRef, useCallback } from 'react';
import { AgentCard } from './AgentCard';
import { FileUploadButton, FileUploadZone } from './FileUploadZone';
import { useMedicalStore, type AttachedFile } from '@/store/medicalStore';
import type { AgentStatus, PatientContext, SOAPNote, HypothesisOutput } from '@/types/medical';
import { generateHypothesis } from '@/utils/claudeApi';
import { Mic, Square, X, Image, Music, FileText, Upload } from 'lucide-react';
import { analyzeAudioTranscript, type ProcessedFile } from '@/utils/fileProcessor';

interface HypothesisEngineProps {
  status: AgentStatus;
  patientContext: PatientContext | null;
  soapNote: SOAPNote | null;
  consultationNotes: string;
  onStatusChange: (status: AgentStatus) => void;
  hypothesisOutput: HypothesisOutput | null;
  onHypothesisOutput: (output: HypothesisOutput | null) => void;
}

type InputTab = 'type' | 'record' | 'attach';

// Extend Window interface for SpeechRecognition
declare global {
  interface Window {
    webkitSpeechRecognition: new () => SpeechRecognition;
    SpeechRecognition: new () => SpeechRecognition;
  }
}

export function HypothesisEngine({
  status,
  patientContext,
  soapNote,
  consultationNotes,
  onStatusChange,
  hypothesisOutput,
  onHypothesisOutput,
}: HypothesisEngineProps) {
  const [activeTab, setActiveTab] = useState<InputTab>('type');
  const [symptomText, setSymptomText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const timerRef = useRef<any>(null);

  const hypothesisEngine = useMedicalStore((state) => state.hypothesisEngine);
  const {
    symptoms,
    attachedFiles,
    fileAnalyses,
    includePatientRecord,
    includeScribeNotes,
  } = hypothesisEngine;

  const {
    addSymptom,
    removeSymptom,
    attachFile,
    removeFile,
    addFileAnalysis,
    setIncludePatientRecord,
    setIncludeScribeNotes,
    setHypothesisOutput: setStoreHypothesisOutput,
    setHypothesisStatus: setStoreHypothesisStatus,
  } = useMedicalStore();

  const hasAnyInput = symptoms.length > 0 || attachedFiles.length > 0;

  // Update local output when store changes
  useEffect(() => {
    if (hypothesisOutput) {
      setStoreHypothesisOutput(hypothesisOutput);
    }
  }, [hypothesisOutput, setStoreHypothesisOutput]);

  const handleAddSymptom = useCallback(() => {
    if (symptomText.trim()) {
      addSymptom(symptomText.trim());
      setSymptomText('');
    }
  }, [symptomText, addSymptom]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleAddSymptom();
    }
  };

  // Recording functionality
  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      // Speech recognition
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const recognition: any = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        recognition.onresult = (event: any) => {
          let transcript = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            transcript += event.results[i][0].transcript;
          }
          setTranscript(transcript);
        };
        recognitionRef.current = recognition;
        recognition.start();
      }

      setIsRecording(true);
      setRecordingTime(0);
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);

      mediaRecorder.start();
    } catch (err) {
      console.error('Failed to start recording:', err);
    }
  }, []);

  const stopRecording = useCallback(async () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
    }
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    setIsRecording(false);

    // Parse transcript into symptoms
    if (transcript.trim()) {
      setIsProcessing(true);
      // Simulate Claude API call to extract symptoms
      setTimeout(() => {
        const symptomList = transcript
          .split(/[,.]/)
          .map((s) => s.trim())
          .filter((s) => s.length > 0 && s.length < 50);
        symptomList.forEach((s) => addSymptom(s));
        setTranscript('');
        setIsProcessing(false);
      }, 1500);
    }
  }, [transcript, addSymptom]);

  // Handle files from reusable FileUploadZone
  const handleFilesProcessed = useCallback(
    (files: ProcessedFile[]) => {
      files.forEach((file) => {
        attachFile({
          id: file.id,
          name: file.name,
          size: file.size,
          type: file.type,
          data: file.data,
        });
      });
    },
    [attachFile]
  );

  // Handle file analysis from reusable component
  const handleFileAnalyzed = useCallback(
    (fileId: string, analysis: string) => {
      addFileAnalysis({ fileId, analysis });
    },
    [addFileAnalysis]
  );

  // Remove file
  const handleRemoveFile = useCallback(
    (fileId: string) => {
      removeFile(fileId);
    },
    [removeFile]
  );

  // Generate hypothesis
  const handleGenerate = useCallback(async () => {
    if (symptoms.length === 0) return;

    onStatusChange('thinking');
    setStoreHypothesisStatus('thinking');

    try {
      const result = await generateHypothesis(
        patientContext!,
        soapNote || { subjective: '', objective: '', assessment: '', plan: '' },
        symptoms,
        includePatientRecord,
        includeScribeNotes
      );
      onHypothesisOutput(result);
      setStoreHypothesisOutput(result);
      onStatusChange('complete');
      setStoreHypothesisStatus('complete');
    } catch {
      onStatusChange('error');
      setStoreHypothesisStatus('error');
    }
  }, [
    symptoms,
    patientContext,
    soapNote,
    includePatientRecord,
    includeScribeNotes,
    onStatusChange,
    onHypothesisOutput,
    setStoreHypothesisOutput,
    setStoreHypothesisStatus,
  ]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getLikelihoodBadge = (likelihood: number) => {
    if (likelihood > 70) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-destructive/15 text-destructive border border-destructive/30">
          🔴 High ({likelihood}%)
        </span>
      );
    }
    if (likelihood >= 40) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-caution/15 text-caution border border-caution/30">
          🟡 Moderate ({likelihood}%)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-safe/15 text-safe border border-safe/30">
        🟢 Low ({likelihood}%)
      </span>
    );
  };

  return (
    <AgentCard
      step={2}
      title="Hypothesis Engine"
      subtitle="Differential Diagnosis"
      status={status}
    >
      <div className="space-y-4">
        {/* Section 1: Input Area */}
        <div>
          {/* Tabs */}
          <div className="flex gap-1 border-b border-border/50 pb-2 mb-3">
            {(['type', 'record', 'attach'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  activeTab === tab
                    ? 'bg-primary/15 text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab === 'type' && 'Type'}
                {tab === 'record' && 'Record'}
                {tab === 'attach' && 'Attach'}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          {activeTab === 'type' && (
            <div className="space-y-2">
              <textarea
                value={symptomText}
                onChange={(e) => setSymptomText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Describe symptoms or clinical observations..."
                rows={3}
                className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary resize-none"
              />
              <button
                onClick={handleAddSymptom}
                disabled={!symptomText.trim()}
                className="px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 disabled:opacity-40 transition-colors"
              >
                Add Symptom
              </button>
            </div>
          )}

          {activeTab === 'record' && (
            <div className="space-y-3">
              <div className="flex items-center justify-center gap-4">
                {!isRecording ? (
                  <button
                    onClick={startRecording}
                    className="w-14 h-14 rounded-full bg-destructive flex items-center justify-center hover:bg-destructive/90 transition-colors"
                  >
                    <Mic className="w-6 h-6 text-white" />
                  </button>
                ) : (
                  <button
                    onClick={stopRecording}
                    className="w-14 h-14 rounded-full bg-destructive flex items-center justify-center hover:bg-destructive/90 transition-colors animate-pulse"
                  >
                    <Square className="w-6 h-6 text-white" />
                  </button>
                )}
              </div>
              {isRecording && (
                <div className="text-center">
                  <span className="text-2xl font-mono-data text-destructive">{formatTime(recordingTime)}</span>
                </div>
              )}
              <textarea
                value={transcript}
                readOnly
                placeholder="Live transcript appears here..."
                rows={3}
                className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 resize-none"
              />
              {isProcessing && (
                <p className="text-xs text-primary animate-pulse">Processing transcript...</p>
              )}
            </div>
          )}

          {activeTab === 'attach' && (
            <FileUploadZone
              onFilesProcessed={handleFilesProcessed}
              onFileAnalyzed={handleFileAnalyzed}
              acceptedCategories={['image', 'document']}
              maxFiles={5}
            />
          )}
        </div>

        {/* Section 2: Symptom & Context Preview */}
        {hasAnyInput && (
          <div className="space-y-3 pt-3 border-t border-border">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Hypothesis Context — Review before generating
            </h4>

            {/* Symptoms */}
            <div>
              <span className="text-[10px] font-semibold text-muted-foreground uppercase">Symptoms:</span>
              <div className="flex flex-wrap gap-1 mt-1">
                {symptoms.map((symptom, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary/15 text-primary text-xs"
                  >
                    {symptom}
                    <button onClick={() => removeSymptom(symptom)} className="hover:text-destructive">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Uploaded Files */}
            {attachedFiles.length > 0 && (
              <div>
                <span className="text-[10px] font-semibold text-muted-foreground uppercase">Uploaded Files:</span>
                <div className="space-y-1 mt-1">
                  {attachedFiles.map((file) => {
                    const analysis = fileAnalyses.find((a) => a.fileId === file.id);
                    return (
                      <div key={file.id} className="flex items-start justify-between bg-muted/50 rounded px-2 py-1">
                        <div>
                          <span className="text-xs">{file.name}</span>
                          {analysis && (
                            <p className="text-[10px] text-muted-foreground">{analysis.analysis}</p>
                          )}
                        </div>
                        <button onClick={() => removeFile(file.id)} className="text-muted-foreground hover:text-destructive">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Patient Context */}
            {patientContext && (
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold text-muted-foreground uppercase">Patient Context (from FHIR):</span>
                  <label className="flex items-center gap-1 text-[10px] text-primary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includePatientRecord}
                      onChange={(e) => setIncludePatientRecord(e.target.checked)}
                      className="w-3 h-3"
                    />
                    Include patient record in analysis
                  </label>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {patientContext.patient.age}yo {patientContext.patient.gender} •{' '}
                  {patientContext.conditions.map((c) => c.name).join(', ')}
                </p>
              </div>
            )}

            {/* Scribe Notes */}
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-muted-foreground uppercase">Scribe Notes:</span>
                <label className="flex items-center gap-1 text-[10px] text-primary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeScribeNotes}
                    onChange={(e) => setIncludeScribeNotes(e.target.checked)}
                    disabled={!soapNote && !consultationNotes}
                    className="w-3 h-3"
                  />
                  Include consultation notes
                </label>
              </div>
              {soapNote || consultationNotes ? (
                <p className="text-xs text-primary mt-1">✓ Included</p>
              ) : (
                <p className="text-xs text-muted-foreground mt-1">No consultation notes yet — add via Scribe panel</p>
              )}
            </div>
          </div>
        )}

        {/* Section 3: Generate Button */}
        <button
          onClick={handleGenerate}
          disabled={symptoms.length === 0 || status === 'thinking'}
          title={symptoms.length === 0 ? 'Add at least one symptom to generate' : ''}
          className="w-full px-3 py-2.5 rounded-md bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          {status === 'thinking' ? 'Generating...' : 'Generate Hypothesis'}
        </button>

        {/* Section 5: Output */}
        {hypothesisOutput && status === 'complete' && (
          <div className="space-y-4 pt-3 border-t border-border">
            {/* Card 1: Top 3 Diagnoses */}
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Top 3 Diagnoses
              </h4>
              <div className="space-y-3">
                {hypothesisOutput.topDiagnoses.map((diagnosis, i) => (
                  <div key={i} className="rounded-md border border-border bg-card p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-bold text-foreground">{diagnosis.name}</span>
                      {getLikelihoodBadge(diagnosis.likelihood)}
                    </div>
                    <div className="mb-2">
                      <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                        Supporting evidence:
                      </span>
                      <ul className="text-xs text-muted-foreground mt-1 space-y-0.5">
                        {diagnosis.supportingEvidence.map((evidence, j) => (
                          <li key={j} className="flex items-start gap-1">
                            <span className="text-primary">•</span>
                            {evidence}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold text-caution uppercase">Red flags:</span>
                      <ul className="text-xs text-caution mt-1 space-y-0.5">
                        {diagnosis.redFlags.map((flag, j) => (
                          <li key={j} className="flex items-start gap-1">
                            <span>•</span>
                            {flag}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Card 2: Full Differential List */}
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Full Differential List
              </h4>
              <div className="rounded-md border border-border overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="text-left px-3 py-2 font-semibold text-muted-foreground">#</th>
                      <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Diagnosis</th>
                      <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Likelihood</th>
                      <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Key Indicator</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hypothesisOutput.fullList.map((diagnosis, i) => (
                      <tr key={i} className={i % 2 === 0 ? 'bg-[#111827]' : 'bg-[#1f2937]'}>
                        <td className="px-3 py-2 font-mono-data">{i + 1}</td>
                        <td className="px-3 py-2 font-semibold">{diagnosis.name}</td>
                        <td className="px-3 py-2">{diagnosis.likelihood}%</td>
                        <td className="px-3 py-2 text-muted-foreground">{diagnosis.keyIndicator}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Card 3: Recommended Next Steps */}
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Recommended Next Steps
              </h4>
              <ol className="space-y-2">
                {hypothesisOutput.nextSteps.map((step, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs">
                    <span className="text-muted-foreground font-mono-data shrink-0">{i + 1}.</span>
                    <span
                      className={
                        step.urgency === 'URGENT'
                          ? 'text-destructive font-semibold'
                          : step.urgency === 'ROUTINE'
                          ? 'text-primary font-semibold'
                          : 'text-muted-foreground'
                      }
                    >
                      {step.item}
                    </span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded shrink-0 ${
                        step.urgency === 'URGENT'
                          ? 'bg-destructive/15 text-destructive'
                          : step.urgency === 'ROUTINE'
                          ? 'bg-primary/15 text-primary'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {step.urgency}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}

        {!hasAnyInput && (
          <p className="text-xs text-muted-foreground text-center py-4">
            Add symptoms using Type, Record, or Attach tabs above
          </p>
        )}
      </div>
    </AgentCard>
  );
}
