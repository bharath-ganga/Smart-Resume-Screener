import React, { useCallback, useRef, useState } from 'react';
import { UploadCloud, X, FileText, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { uploadResume, type Candidate } from '../api';

interface FileWithStatus {
  file: File;
  status: 'pending' | 'uploading' | 'done' | 'error';
  candidate?: Candidate;
  error?: string;
}

interface Props {
  onUploaded: (candidates: Candidate[]) => void;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function ResumeUploader({ onUploaded }: Props) {
  const [files, setFiles] = useState<FileWithStatus[]>([]);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const addFiles = (newFiles: File[]) => {
    const valid = newFiles.filter(f =>
      ['.pdf', '.txt', '.text'].some(ext => f.name.toLowerCase().endsWith(ext))
    );
    setFiles(prev => [
      ...prev,
      ...valid.map(f => ({ file: f, status: 'pending' as const })),
    ]);
  };

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    addFiles(Array.from(e.dataTransfer.files));
  }, []);

  const onDragOver = (e: React.DragEvent) => { e.preventDefault(); setDragging(true); };
  const onDragLeave = () => setDragging(false);

  const removeFile = (idx: number) => {
    setFiles(prev => prev.filter((_, i) => i !== idx));
  };

  const uploadAll = async () => {
    const pending = files.filter(f => f.status === 'pending');
    if (pending.length === 0) return;
    setUploading(true);

    const uploaded: Candidate[] = [];
    for (const fw of pending) {
      setFiles(prev =>
        prev.map(f => f.file === fw.file ? { ...f, status: 'uploading' } : f)
      );
      try {
        const res = await uploadResume(fw.file);
        uploaded.push(res.data);
        setFiles(prev =>
          prev.map(f => f.file === fw.file ? { ...f, status: 'done', candidate: res.data } : f)
        );
      } catch (err: any) {
        setFiles(prev =>
          prev.map(f => f.file === fw.file
            ? { ...f, status: 'error', error: err?.response?.data?.detail || 'Upload failed' }
            : f)
        );
      }
    }

    setUploading(false);
    if (uploaded.length > 0) onUploaded(uploaded);
  };

  const hasPending = files.some(f => f.status === 'pending');

  return (
    <div>
      {/* Drop Zone */}
      <div
        className={`drop-zone ${dragging ? 'drag-over' : ''}`}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.txt,.text"
          style={{ display: 'none' }}
          onChange={e => e.target.files && addFiles(Array.from(e.target.files))}
        />
        <div className="drop-zone-icon">
          <UploadCloud size={26} />
        </div>
        <h3>Drop resumes here</h3>
        <p>Supports PDF and TXT files · Click or drag &amp; drop multiple files</p>
      </div>

      {/* File List */}
      {files.length > 0 && (
        <div className="file-list mt-3">
          {files.map((fw, idx) => (
            <div key={idx} className="file-item">
              <FileText size={16} className="file-item-icon" />
              <span className="file-item-name truncate">{fw.file.name}</span>
              <span className="file-item-size">{formatBytes(fw.file.size)}</span>

              {fw.status === 'uploading' && (
                <div className="file-status status-uploading">
                  <Loader2 size={14} style={{ animation: 'spin 0.7s linear infinite' }} />
                  Parsing with Gemini…
                </div>
              )}
              {fw.status === 'done' && (
                <div className="file-status status-done">
                  <CheckCircle size={14} />
                  {fw.candidate?.name || 'Uploaded'}
                </div>
              )}
              {fw.status === 'error' && (
                <div className="file-status status-error">
                  <AlertCircle size={14} />
                  {fw.error}
                </div>
              )}

              {fw.status === 'pending' && (
                <button className="file-item-remove" onClick={(e) => { e.stopPropagation(); removeFile(idx); }}>
                  <X size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Upload Button */}
      {hasPending && (
        <div className="mt-3">
          <button
            className="btn btn-primary"
            onClick={uploadAll}
            disabled={uploading}
          >
            {uploading ? <><div className="spinner" style={{ width: 16, height: 16 }} /> Processing…</> : <><UploadCloud size={16} /> Upload &amp; Parse All</>}
          </button>
        </div>
      )}
    </div>
  );
}
