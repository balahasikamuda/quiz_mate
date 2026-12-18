import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  FileUp,
  Loader2,
  Trash2,
  X,
} from 'lucide-react';
import { ValidationErrors } from '../types/quiz';
import { parseStudyFile } from '../utils/pdfParser';
import { combineStudySources, validateNotesAndPdfInput } from '../utils/quizLogic';

export interface NotesContinuePayload {
  subject: string;
  studyNotes: string;
  pdfText: string;
  pdfPageCount?: number;
  fileName?: string;
  combinedNotes: string;
}

interface NotesInputPageProps {
  initialSubject?: string;
  initialStudyNotes?: string;
  initialPdfText?: string;
  initialPdfPageCount?: number;
  initialFileName?: string;
  onContinue: (data: NotesContinuePayload) => void;
}

export const NotesInputPage: React.FC<NotesInputPageProps> = ({
  initialSubject = '',
  initialStudyNotes = '',
  initialPdfText = '',
  initialPdfPageCount,
  initialFileName,
  onContinue,
}) => {
  const [subject, setSubject] = useState(initialSubject);
  const [studyNotes, setStudyNotes] = useState(initialStudyNotes);
  const [pdfText, setPdfText] = useState(initialPdfText);
  const [pdfPageCount, setPdfPageCount] = useState<number | undefined>(initialPdfPageCount);
  const [fileName, setFileName] = useState<string | undefined>(initialFileName);
  const [isDragging, setIsDragging] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const hasText = studyNotes.trim().length > 0;
  const hasPdf = pdfText.trim().length > 0;
  const combinedLength = combineStudySources(studyNotes, pdfText).length;

  const processSelectedFile = async (file: File) => {
    setFileError(null);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.notes;
      return next;
    });
    setIsExtracting(true);

    try {
      const parsed = await parseStudyFile(file);
      setFileName(parsed.fileName);
      setPdfText(parsed.text);
      setPdfPageCount(parsed.pageCount);
      setShowPdfPreview(false);
    } catch (err) {
      setFileName(undefined);
      setPdfText('');
      setPdfPageCount(undefined);
      setFileError(
        err instanceof Error ? err.message : 'Unable to extract text from this file.'
      );
    } finally {
      setIsExtracting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processSelectedFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processSelectedFile(file);
    }
  };

  const handleRemoveFile = () => {
    setFileName(undefined);
    setPdfText('');
    setPdfPageCount(undefined);
    setFileError(null);
    setShowPdfPreview(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClear = () => {
    setSubject('');
    setStudyNotes('');
    setPdfText('');
    setPdfPageCount(undefined);
    setFileName(undefined);
    setFileError(null);
    setShowPdfPreview(false);
    setErrors({});
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = validateNotesAndPdfInput({ subject, studyNotes, pdfText });
    if (Object.keys(val).length > 0) {
      setErrors(val);
      return;
    }

    onContinue({
      subject: subject.trim(),
      studyNotes: studyNotes.trim(),
      pdfText: pdfText.trim(),
      pdfPageCount,
      fileName,
      combinedNotes: combineStudySources(studyNotes, pdfText),
    });
  };

  const activeSourceLabel =
    hasText && hasPdf
      ? 'Combining Study Notes and PDF content together'
      : hasPdf
        ? 'Generating questions from your uploaded PDF'
        : hasText
          ? 'Generating questions from your Study Notes'
          : 'Provide Study Notes, upload a PDF, or use both together';

  const wordCount = studyNotes.trim() ? studyNotes.trim().split(/\s+/).length : 0;

  return (
    <div className="max-w-5xl mx-auto animate-surface-in">
      <div className="rounded-2xl border border-slate-800 bg-[#111827] shadow-xl shadow-slate-950/50 overflow-hidden">
        <div className="px-6 sm:px-8 py-6 border-b border-slate-800 bg-gradient-to-r from-[#0F1B3D] via-[#131F48] to-[#24134A] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-cyan-300">Step 1 of 2 · Source Material</p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white mt-0.5">
              Add Study Notes or Upload a PDF
            </h2>
            <p className="text-sm text-slate-300 mt-1">
              Both inputs are optional individually—use text notes, a PDF document, or combine both.
            </p>
          </div>
          <div className="text-xs font-mono text-slate-300 tabular-nums shrink-0 px-3 py-1.5 rounded-lg bg-[#0B1120]/70 border border-white/10">
            Total input: <strong className="text-cyan-300">{combinedLength.toLocaleString()}</strong> chars
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 sm:p-8 space-y-6">
          {/* Subject Name */}
          <div>
            <label
              htmlFor="notes-subject-input"
              className="block text-sm font-semibold text-slate-200 mb-1.5"
            >
              Subject Name
            </label>
            <input
              id="notes-subject-input"
              type="text"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                if (errors.subject) setErrors((p) => ({ ...p, subject: '' }));
              }}
              placeholder="Enter subject name (e.g., Biology, Computer Networks, World History)"
              className={`w-full px-4 py-3 text-sm rounded-xl border bg-[#0B1120] text-white placeholder:text-slate-500 transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500/25 ${
                errors.subject ? 'border-red-500' : 'border-slate-700 focus:border-cyan-400'
              }`}
            />
            {errors.subject && <p className="mt-1.5 text-xs font-medium text-red-400">{errors.subject}</p>}
          </div>

          {/* Two Optional Inputs Side-by-Side on Desktop */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Study Notes (Optional) */}
            <div className="lg:col-span-7 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="notes-textarea"
                  className="text-sm font-semibold text-slate-200"
                >
                  Study Notes <span className="font-normal text-slate-400">(Optional)</span>
                </label>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {wordCount.toLocaleString()} words · {studyNotes.length.toLocaleString()} chars
                </span>
              </div>
              <textarea
                id="notes-textarea"
                rows={11}
                value={studyNotes}
                onChange={(e) => {
                  setStudyNotes(e.target.value);
                  if (errors.notes) setErrors((p) => ({ ...p, notes: '' }));
                }}
                placeholder="Type or paste your lecture notes, key terms, or definitions here..."
                className={`flex-1 w-full px-4 py-3.5 text-sm leading-relaxed rounded-xl border bg-[#0B1120] text-white placeholder:text-slate-500 transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500/25 ${
                  errors.notes && !hasPdf ? 'border-red-500' : 'border-slate-700 focus:border-cyan-400'
                }`}
              />
            </div>

            {/* PDF Upload (Optional) */}
            <div className="lg:col-span-5 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-sm font-semibold text-slate-200">
                  Upload PDF <span className="font-normal text-slate-400">(Optional)</span>
                </span>
                <span className="text-xs text-cyan-300 font-medium">PDF or TXT</span>
              </div>

              <input
                ref={fileInputRef}
                id="notes-file-upload"
                type="file"
                accept=".pdf,.txt"
                onChange={handleFileChange}
                className="sr-only"
              />

              {!fileName && !isExtracting ? (
                <label
                  htmlFor="notes-file-upload"
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`flex-1 min-h-[240px] flex flex-col items-center justify-center text-center p-6 rounded-xl border-2 border-dashed transition-all cursor-pointer ${
                    isDragging
                      ? 'border-cyan-400 bg-cyan-500/10'
                      : 'border-slate-700 bg-[#0B1120]/80 hover:bg-[#0F172A] hover:border-cyan-500/60'
                  }`}
                >
                  <span className="h-12 w-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 border border-cyan-500/30 text-cyan-300 flex items-center justify-center mb-3">
                    <FileUp className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-white">
                    Click to upload or drag &amp; drop
                  </span>
                  <span className="text-xs text-slate-400 mt-1 max-w-[230px] leading-relaxed">
                    Upload your lecture PDF or TXT file. Text will be extracted automatically.
                  </span>
                  <span className="mt-4 inline-flex items-center px-3.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-semibold text-cyan-200">
                    Choose PDF or TXT file
                  </span>
                </label>
              ) : isExtracting ? (
                <div className="flex-1 min-h-[240px] rounded-xl border border-cyan-500/40 bg-cyan-500/10 p-6 flex flex-col items-center justify-center text-center">
                  <Loader2 className="h-8 w-8 text-cyan-400 animate-spin mb-3" aria-hidden="true" />
                  <p className="text-sm font-semibold text-white">Reading document content...</p>
                  <p className="text-xs text-slate-300 mt-1">
                    Extracting text from your uploaded file
                  </p>
                </div>
              ) : (
                <div className="flex-1 min-h-[240px] rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="h-10 w-10 rounded-lg bg-emerald-500/20 border border-emerald-500/35 text-emerald-300 flex items-center justify-center shrink-0">
                          <FileText className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">{fileName}</p>
                          <p className="text-xs text-emerald-300 mt-0.5 flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="tabular-nums">
                              Ready · {pdfPageCount ?? 1} {(pdfPageCount ?? 1) === 1 ? 'page' : 'pages'} ·{' '}
                              {pdfText.length.toLocaleString()} chars extracted
                            </span>
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveFile}
                        aria-label={`Remove file ${fileName}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-200 bg-red-500/15 border border-red-500/30 hover:bg-red-500/25 rounded-lg transition-colors cursor-pointer shrink-0"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>

                    <div className="border-t border-emerald-500/25 pt-3">
                      <button
                        type="button"
                        onClick={() => setShowPdfPreview((v) => !v)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 hover:text-cyan-300 cursor-pointer"
                      >
                        {showPdfPreview ? (
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{showPdfPreview ? 'Hide extracted text' : 'Preview extracted text'}</span>
                      </button>
                      {showPdfPreview && (
                        <div className="mt-2 max-h-36 overflow-y-auto rounded-lg bg-[#0B1120] border border-slate-700 p-3 text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                          {pdfText}
                        </div>
                      )}
                    </div>
                  </div>

                  <label
                    htmlFor="notes-file-upload"
                    className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-200 bg-[#0B1120] border border-slate-700 hover:border-cyan-400/50 rounded-lg transition-colors cursor-pointer"
                  >
                    <FileUp className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                    <span>Replace PDF file</span>
                  </label>
                </div>
              )}

              {fileError && (
                <p className="mt-2 text-xs font-medium text-red-200 bg-red-500/15 border border-red-500/35 rounded-lg px-3 py-2">
                  {fileError}
                </p>
              )}
            </div>
          </div>

          {/* Live Source Indicator & Validation Error */}
          <div className="rounded-xl border border-slate-800 bg-[#0B1120] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="font-medium text-cyan-200">{activeSourceLabel}</span>
            <div className="flex items-center gap-3 text-slate-400 tabular-nums">
              <span>Text: {hasText ? 'Added' : 'Empty'}</span>
              <span aria-hidden="true">·</span>
              <span>PDF: {hasPdf ? 'Uploaded' : 'None'}</span>
            </div>
          </div>

          {errors.notes && (
            <p className="text-xs font-medium text-red-200 bg-red-500/15 border border-red-500/35 rounded-xl px-4 py-3">
              {errors.notes}
            </p>
          )}

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={handleClear}
              disabled={!subject && !studyNotes && !fileName && !pdfText}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-300 bg-[#0B1120] border border-slate-700 hover:text-red-300 hover:border-red-500/40 hover:bg-red-500/10 rounded-xl transition-colors disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Clear</span>
            </button>

            <button
              type="submit"
              disabled={isExtracting}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 rounded-xl shadow-lg shadow-blue-950/50 transition-all disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Continue to Quiz Settings</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
