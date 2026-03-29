// Reusable file processing utility for all panels

export interface ProcessedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  data?: string; // base64 for images
  preview?: string; // base64 preview for images
  textContent?: string; // extracted text for PDFs
  duration?: string; // for audio files
}

export type FileCategory = 'image' | 'audio' | 'document';

export const ACCEPTED_TYPES: Record<FileCategory, string[]> = {
  image: ['image/jpeg', 'image/png', 'image/jpg'],
  audio: ['audio/mp3', 'audio/wav', 'audio/m4a', 'audio/mpeg'],
  document: ['application/pdf', 'text/plain', 'application/msword', 
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
};

export const ACCEPTED_EXTENSIONS: Record<FileCategory, string[]> = {
  image: ['.jpg', '.jpeg', '.png'],
  audio: ['.mp3', '.wav', '.m4a'],
  document: ['.pdf', '.txt', '.docx'],
};

export const getFileCategory = (fileType: string): FileCategory | null => {
  if (fileType.startsWith('image/')) return 'image';
  if (fileType.startsWith('audio/')) return 'audio';
  if (fileType === 'application/pdf' || fileType === 'text/plain' || 
      fileType.includes('word')) return 'document';
  return null;
};

export const isValidFileType = (file: File): boolean => {
  const category = getFileCategory(file.type);
  if (!category) return false;
  return ACCEPTED_TYPES[category].includes(file.type);
};

export const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
};

export const formatDuration = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

// Process a file: convert to base64, extract text for PDFs, generate preview for images
export const processFile = (file: File): Promise<ProcessedFile> => {
  return new Promise((resolve, reject) => {
    const processedFile: ProcessedFile = {
      id: crypto.randomUUID(),
      name: file.name,
      size: file.size,
      type: file.type,
    };

    const category = getFileCategory(file.type);

    if (category === 'image') {
      // Convert image to base64 for preview
      const reader = new FileReader();
      reader.onload = () => {
        processedFile.data = reader.result as string;
        processedFile.preview = reader.result as string;
        resolve(processedFile);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    } else if (category === 'audio') {
      // Get audio duration
      const audio = new Audio(URL.createObjectURL(file));
      audio.onloadedmetadata = () => {
        const duration = Math.round(audio.duration);
        processedFile.duration = formatDuration(duration);
        // Also get base64 for potential upload
        const reader = new FileReader();
        reader.onload = () => {
          processedFile.data = reader.result as string;
          resolve(processedFile);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      };
      audio.onerror = reject;
    } else if (file.type === 'application/pdf') {
      // Extract text from PDF (basic implementation - would need pdfjs in production)
      const reader = new FileReader();
      reader.onload = async () => {
        processedFile.data = reader.result as string;
        // In production, use pdfjs-dist to extract text
        // For now, simulate extraction
        try {
          const textContent = await extractPdfText(file);
          processedFile.textContent = textContent;
        } catch {
          processedFile.textContent = '[PDF content extraction simulated]';
        }
        resolve(processedFile);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    } else if (file.type === 'text/plain') {
      // Extract text from plain text files
      const reader = new FileReader();
      reader.onload = () => {
        processedFile.textContent = reader.result as string;
        processedFile.data = reader.result as string;
        resolve(processedFile);
      };
      reader.onerror = reject;
      reader.readAsText(file);
    } else {
      // For other files, just get base64
      const reader = new FileReader();
      reader.onload = () => {
        processedFile.data = reader.result as string;
        resolve(processedFile);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    }
  });
};

// Simulated PDF text extraction - in production, use pdfjs-dist
const extractPdfText = async (file: File): Promise<string> => {
  // This is a placeholder - in production, use pdfjs-dist library
  // The library would be loaded from CDN: https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js
  return `[Extracted text from ${file.name}]`;
};

// Process multiple files
export const processFiles = async (files: FileList | File[]): Promise<ProcessedFile[]> => {
  const fileArray = Array.from(files);
  const results: ProcessedFile[] = [];
  
  for (const file of fileArray) {
    if (isValidFileType(file)) {
      try {
        const processed = await processFile(file);
        results.push(processed);
      } catch (err) {
        console.error(`Failed to process file ${file.name}:`, err);
      }
    }
  }
  
  return results;
};

// Analyze image using Claude Vision API (simulated)
export const analyzeImage = async (imageData: string): Promise<string> => {
  // Simulated Claude Vision API response
  // In production, this would call the Claude API with the image
  await new Promise(resolve => setTimeout(resolve, 1500));
  return `Analysis: Medical image shows normal findings. No acute abnormalities detected. Relevant structures appear within normal limits.`;
};

// Analyze PDF/Document using Claude API (simulated)
export const analyzeDocument = async (textContent: string, fileName: string): Promise<string> => {
  // Simulated Claude API response for document analysis
  // In production, this would call the Claude API with the extracted text
  await new Promise(resolve => setTimeout(resolve, 1500));
  return `Document Analysis: ${fileName} contains relevant clinical information. Lab values within normal limits.`;
};

// Analyze audio transcript
export const analyzeAudioTranscript = async (transcript: string): Promise<string[]> => {
  // Simulated extraction of symptoms from transcript
  // In production, this would call Claude API to extract structured symptoms
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Simple parsing - split by common delimiters
  const symptoms = transcript
    .split(/[,.\n]/)
    .map(s => s.trim())
    .filter(s => s.length > 0 && s.length < 50);
  
  return symptoms;
};
