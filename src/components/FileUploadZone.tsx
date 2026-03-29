import { useState, useRef, useCallback } from 'react';
import { Upload, X, Image, Music, FileText, Loader2 } from 'lucide-react';
import {
  ProcessedFile,
  FileCategory,
  processFiles,
  analyzeImage,
  analyzeDocument,
  isValidFileType,
  formatFileSize,
  ACCEPTED_EXTENSIONS,
} from '@/utils/fileProcessor';

interface FileUploadZoneProps {
  onFilesProcessed: (files: ProcessedFile[]) => void;
  onFileAnalyzed?: (fileId: string, analysis: string) => void;
  acceptedCategories?: FileCategory[];
  maxFiles?: number;
  showPreview?: boolean;
}

export function FileUploadZone({
  onFilesProcessed,
  onFileAnalyzed,
  acceptedCategories = ['image', 'audio', 'document'],
  maxFiles = 10,
  showPreview = true,
}: FileUploadZoneProps) {
  const [files, setFiles] = useState<ProcessedFile[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const fileList = event.target.files;
      if (!fileList || fileList.length === 0) return;

      // Filter valid files
      const validFiles = Array.from(fileList).filter(isValidFileType);
      if (validFiles.length === 0) return;

      setIsProcessing(true);

      try {
        const processed = await processFiles(validFiles);
        
        // Analyze each file
        for (const file of processed) {
          setProcessingIds((prev) => new Set(prev).add(file.id));
          
          let analysis = '';
          if (file.type.startsWith('image/') && file.data) {
            analysis = await analyzeImage(file.data);
          } else if (file.textContent) {
            analysis = await analyzeDocument(file.textContent, file.name);
          }

          if (analysis && onFileAnalyzed) {
            onFileAnalyzed(file.id, analysis);
          }
          
          setProcessingIds((prev) => {
            const next = new Set(prev);
            next.delete(file.id);
            return next;
          });
        }

        // Update files state (limit to maxFiles)
        setFiles((prev) => {
          const newFiles = [...prev, ...processed];
          return newFiles.slice(0, maxFiles);
        });

        // Notify parent
        onFilesProcessed(processed);
      } catch (err) {
        console.error('Error processing files:', err);
      } finally {
        setIsProcessing(false);
        // Reset input
        if (inputRef.current) {
          inputRef.current.value = '';
        }
      }
    },
    [maxFiles, onFilesProcessed, onFileAnalyzed]
  );

  const removeFile = useCallback((fileId: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== fileId));
  }, []);

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return <Image className="w-4 h-4" />;
    if (type.startsWith('audio/')) return <Music className="w-4 h-4" />;
    return <FileText className="w-4 h-4" />;
  };

  const getAcceptedTypes = () => {
    return acceptedCategories.flatMap((cat) => ACCEPTED_EXTENSIONS[cat]);
  };

  return (
    <div className="space-y-3">
      {/* Upload Zone */}
      <div className="relative border-2 border-dashed border-border rounded-lg p-4 text-center hover:bg-muted/30 transition-colors">
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={getAcceptedTypes().join(',')}
          onChange={handleFileChange}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          disabled={isProcessing || files.length >= maxFiles}
        />
        <div className="space-y-1">
          <Upload className="w-6 h-6 mx-auto text-muted-foreground" />
          <p className="text-xs text-muted-foreground">
            Drop scans, reports or files here
          </p>
          <p className="text-[10px] text-muted-foreground/60">
            {acceptedCategories.includes('image') && 'Images (JPG, PNG) · '}
            {acceptedCategories.includes('audio') && 'Audio (MP3, WAV) · '}
            {acceptedCategories.includes('document') && 'Documents (PDF, TXT)'}
          </p>
        </div>
      </div>

      {/* File Preview List */}
      {showPreview && files.length > 0 && (
        <div className="space-y-1 max-h-[150px] overflow-y-auto">
          {files.map((file) => (
            <div
              key={file.id}
              className="flex items-center gap-2 bg-muted/50 rounded px-2 py-1.5"
            >
              {/* Preview thumbnail for images */}
              {file.preview ? (
                <img
                  src={file.preview}
                  alt={file.name}
                  className="w-8 h-8 object-cover rounded"
                />
              ) : (
                <div className="w-8 h-8 flex items-center justify-center bg-muted rounded">
                  {getFileIcon(file.type)}
                </div>
              )}

              {/* File info */}
              <div className="flex-1 min-w-0">
                <p className="text-xs truncate">{file.name}</p>
                <p className="text-[10px] text-muted-foreground">
                  {file.duration || formatFileSize(file.size)}
                  {processingIds.has(file.id) && ' · Analyzing...'}
                </p>
              </div>

              {/* Processing indicator */}
              {processingIds.has(file.id) ? (
                <Loader2 className="w-4 h-4 text-primary animate-spin" />
              ) : (
                <button
                  onClick={() => removeFile(file.id)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* File count */}
      {files.length > 0 && (
        <p className="text-[10px] text-muted-foreground text-center">
          {files.length} of {maxFiles} files
        </p>
      )}
    </div>
  );
}

// Simplified single-category upload button component
interface FileUploadButtonProps {
  category: FileCategory;
  onFilesProcessed: (files: ProcessedFile[]) => void;
  onFileAnalyzed?: (fileId: string, analysis: string) => void;
  disabled?: boolean;
}

export function FileUploadButton({
  category,
  onFilesProcessed,
  onFileAnalyzed,
  disabled,
}: FileUploadButtonProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    setIsProcessing(true);
    try {
      const processed = await processFiles(fileList);
      
      for (const file of processed) {
        let analysis = '';
        if (file.type.startsWith('image/') && file.data) {
          analysis = await analyzeImage(file.data);
        } else if (file.textContent) {
          analysis = await analyzeDocument(file.textContent, file.name);
        }

        if (analysis && onFileAnalyzed) {
          onFileAnalyzed(file.id, analysis);
        }
      }

      onFilesProcessed(processed);
    } finally {
      setIsProcessing(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  const getIcon = () => {
    switch (category) {
      case 'image':
        return <Image className="w-4 h-4" />;
      case 'audio':
        return <Music className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  const getLabel = () => {
    switch (category) {
      case 'image':
        return 'Images';
      case 'audio':
        return 'Audio';
      default:
        return 'Files';
    }
  };

  return (
    <label className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-border hover:bg-muted/50 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPTED_EXTENSIONS[category].join(',')}
        onChange={handleChange}
        className="hidden"
        disabled={disabled || isProcessing}
      />
      {isProcessing ? (
        <Loader2 className="w-4 h-4 text-primary animate-spin" />
      ) : (
        getIcon()
      )}
      <span className="text-xs">{getLabel()}</span>
    </label>
  );
}
