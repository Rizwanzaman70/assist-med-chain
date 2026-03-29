// Ambient Scribe Agent - Modified for Zero Trust Access Control
// SOAP note generation with filtered data awareness

import { useState, useRef } from 'react';
import { AgentCard } from './AgentCard';
import { AccessLevelDot } from './AccessIndicator';
import type { AgentStatus, SOAPNote } from '@/types/medical';
import type { FilteredPatientContext } from '@/types/accessControl';
import { buildAgentContext } from '@/utils/patientDataFilter';
import { Image, Music, FileText, X, Upload, Mic, Shield, AlertCircle } from 'lucide-react';

interface AttachedMedia {
  id: string;
  name: string;
  size: number;
  type: string;
  preview?: string;
  duration?: string;
}

interface AmbientScribeAgentProps {
  status: AgentStatus;
  consultationNotes: string;
  onNotesChange: (notes: string) => void;
  onSubmit: () => void;
  soapNote: SOAPNote | null;
  filteredData: FilteredPatientContext | null;
}

const DEFAULT_NOTES = `Patient presents with worsening shortness of breath over 3 days. Reports mild chest tightness. No fever. Current meds include lisinopril and metformin. Considering adding warfarin for AF management. On examination: HR 88, BP 142/90, O2 sat 96%. Plan to refer to cardiology.`;

export function AmbientScribeAgent({
  status,
  consultationNotes,
  onNotesChange,
  onSubmit,
  soapNote,
  filteredData,
}: AmbientScribeAgentProps) {
  const [attachments, setAttachments] = useState<AttachedMedia[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const timerRef = useRef<any>(null);

  // Get the filtered context for the AI prompt
  const getFilteredContextPrompt = () => {
    if (!filteredData) return '';
    return buildAgentContext(filteredData);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'audio' | 'file') => {
    const files = event.target.files;
    if (!files) return;

    for (const file of Array.from(files)) {
      const newAttachment: AttachedMedia = {
        id: crypto.randomUUID(),
        name: file.name,
        size: file.size,
        type: file.type,
      };

      // For images, create preview
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = () => {
          setAttachments((prev) =>
            prev.map((a) => (a.id === newAttachment.id ? { ...a, preview: reader.result as string } : a))
          );
        };
        reader.readAsDataURL(file);
      }

      // For audio files, get duration
      if (file.type.startsWith('audio/')) {
        const audio = new Audio(URL.createObjectURL(file));
        audio.onloadedmetadata = () => {
          const duration = Math.round(audio.duration);
          const minutes = Math.floor(duration / 60);
          const seconds = duration % 60;
          setAttachments((prev) =>
            prev.map((a) =>
              a.id === newAttachment.id ? { ...a, duration: `${minutes}:${seconds.toString().padStart(2, '0')}` } : a
            )
          );
        };
      }

      setAttachments((prev) => [...prev, newAttachment]);
    }
    // Reset input
    event.target.value = '';
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const startAudioRecording = async () => {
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
          onNotesChange(consultationNotes + (consultationNotes ? ' ' : '') + transcript);
        };
        recognitionRef.current = recognition;
        recognition.start();
      }

      setIsRecording(true);
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);

      mediaRecorder.start();
    } catch (err) {
      console.error('Failed to start recording:', err);
    }
  };

  const stopAudioRecording = () => {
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
    setRecordingTime(0);
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return <Image className="w-4 h-4" />;
    if (type.startsWith('audio/')) return <Music className="w-4 h-4" />;
    return <FileText className="w-4 h-4" />;
  };

  // Calculate access summary for display
  const grantedCount = filteredData?.permissions.filter((p) => p.level !== 'denied').length || 0;
  const partialCount = filteredData?.partialFields.length || 0;
  const redactedCount = filteredData?.redactedFields.length || 0;

  return (
    <AgentCard
      step={4}
      title="Ambient Scribe"
      subtitle={`SOAP Note Generation${attachments.length > 0 ? ` · ${attachments.length} attachments` : ''}`}
      status={status}
    >
      <div className="space-y-3">
        {/* Zero Trust Access Indicator */}
        {filteredData && (
          <div className="p-3 bg-muted/30 rounded-md border">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-4 h-4 text-primary" />
              <span className="text-xs font-semibold">Access Control Active</span>
              <div className="flex items-center gap-1 ml-auto">
                <AccessLevelDot level="full" />
                <span className="text-[10px] text-muted-foreground ml-1">Full</span>
                <AccessLevelDot level="partial" />
                <span className="text-[10px] text-muted-foreground ml-1">{partialCount}</span>
                <AccessLevelDot level="denied" />
                <span className="text-[10px] text-muted-foreground ml-1">{redactedCount}</span>
              </div>
            </div>
            <p className="text-[10px] text-muted-foreground">
              {grantedCount} fields accessible, {redactedCount} restricted. 
              The generated note will only reference data within your access level.
            </p>
          </div>
        )}

        {/* File/Media Attachment Section */}
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
            Attachments
          </label>

          {/* Upload Buttons */}
          <div className="flex gap-2 mb-3">
            <label className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-border hover:bg-muted/50 cursor-pointer transition-colors">
              <Image className="w-4 h-4 text-primary" />
              <span className="text-xs">Images</span>
              <input
                type="file"
                multiple
                accept=".jpg,.jpeg,.png"
                onChange={(e) => handleFileUpload(e, 'image')}
                className="hidden"
              />
            </label>

            <label className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-border hover:bg-muted/50 cursor-pointer transition-colors">
              <Music className="w-4 h-4 text-primary" />
              <span className="text-xs">Audio</span>
              <input
                type="file"
                multiple
                accept=".mp3,.wav,.m4a"
                onChange={(e) => handleFileUpload(e, 'audio')}
                className="hidden"
              />
            </label>

            <label className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-border hover:bg-muted/50 cursor-pointer transition-colors">
              <FileText className="w-4 h-4 text-primary" />
              <span className="text-xs">Files</span>
              <input
                type="file"
                multiple
                accept=".pdf,.txt,.docx"
                onChange={(e) => handleFileUpload(e, 'file')}
                className="hidden"
              />
            </label>
          </div>

          {/* Live Recording Button */}
          <div className="flex items-center justify-center mb-3">
            {!isRecording ? (
              <button
                onClick={startAudioRecording}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-destructive text-white text-xs hover:bg-destructive/90 transition-colors"
              >
                <Mic className="w-4 h-4" />
                Start Voice Notes
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  onClick={stopAudioRecording}
                  className="flex items-center gap-2 px-4 py-2 rounded-full bg-destructive text-white text-xs hover:bg-destructive/90 transition-colors animate-pulse"
                >
                  <Mic className="w-4 h-4" />
                  Stop ({formatTime(recordingTime)})
                </button>
              </div>
            )}
          </div>

          {/* Attachment Preview */}
          {attachments.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-2">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="shrink-0 flex items-center gap-2 bg-muted/50 rounded px-2 py-1.5"
                >
                  {att.preview ? (
                    <img src={att.preview} alt={att.name} className="w-8 h-8 object-cover rounded" />
                  ) : (
                    <div className="w-8 h-8 flex items-center justify-center bg-muted rounded">
                      {getFileIcon(att.type)}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs truncate max-w-[100px]">{att.name}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {att.duration || formatSize(att.size)}
                    </p>
                  </div>
                  <button
                    onClick={() => removeAttachment(att.id)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Input */}
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
            Consultation Notes
          </label>
          <textarea
            value={consultationNotes}
            onChange={(e) => onNotesChange(e.target.value)}
            placeholder={DEFAULT_NOTES}
            rows={5}
            className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary resize-none"
          />
          <button
            onClick={onSubmit}
            disabled={!consultationNotes.trim() || status === 'thinking'}
            className="mt-2 w-full px-3 py-2 rounded-md bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 disabled:opacity-40 transition-colors"
          >
            Structure into SOAP Note
          </button>
        </div>

        {/* SOAP Output */}
        {soapNote && status === 'complete' && (
          <div className="space-y-3 mt-2">
            {(['subjective', 'objective', 'assessment', 'plan'] as const).map((section) => (
              <div key={section}>
                <h4 className="text-[10px] font-semibold text-primary uppercase tracking-wider mb-1">
                  {section.charAt(0).toUpperCase() + section.slice(1)}
                </h4>
                <p className="text-xs text-foreground/90 whitespace-pre-line leading-relaxed">
                  {soapNote[section]}
                </p>
              </div>
            ))}

            {/* Restricted Data Disclaimer */}
            {filteredData && (filteredData.redactedFields.length > 0 || filteredData.partialFields.length > 0) && (
              <div className="mt-3 pt-3 border-t border-border">
                <div className="flex items-start gap-2 text-[10px] text-muted-foreground">
                  <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                  <p className="italic">
                    Note generated with restricted data access — verify completeness with treating clinician.
                    {filteredData.redactedFields.length > 0 && (
                      <> {filteredData.redactedFields.length} data fields were inaccessible.</>
                    )}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AgentCard>
  );
}

export { DEFAULT_NOTES };
