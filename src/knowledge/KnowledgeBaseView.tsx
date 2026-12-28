import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FileText,
  Loader2,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal.tsx';
import { authFetch } from '../lib/firebase.ts';
import { INDUSTRIES, INDUSTRY_BY_ID, type IndustryId } from '../shared/industries.ts';
import type { KnowledgeDocument } from '../types/app.ts';

interface KnowledgeBaseViewProps {
  organizationId: string;
  initialIndustryFilter?: IndustryId | 'all';
  canUpload: boolean;
  isAdmin: boolean;
  currentProfileId: string;
  onDataMutated: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const KnowledgeBaseView: React.FC<KnowledgeBaseViewProps> = ({
  organizationId,
  initialIndustryFilter = 'all',
  canUpload,
  isAdmin,
  currentProfileId,
  onDataMutated,
}) => {
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [industryFilter, setIndustryFilter] = useState<string>(initialIndustryFilter);
  const [uploadIndustry, setUploadIndustry] = useState<IndustryId>(
    initialIndustryFilter !== 'all' ? initialIndustryFilter : 'hospitality',
  );
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<KnowledgeDocument | null>(null);
  const [deleting, setDeleting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setIndustryFilter(initialIndustryFilter);
    if (initialIndustryFilter !== 'all') {
      setUploadIndustry(initialIndustryFilter);
    }
  }, [initialIndustryFilter]);

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (industryFilter !== 'all') params.set('industryId', industryFilter);
      if (search.trim()) params.set('search', search.trim());

      const res = await authFetch(`/api/knowledge?${params.toString()}`, {}, organizationId);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not load documents.');
        return;
      }
      setDocuments(data.documents || []);
    } catch {
      setError('Network error while loading knowledge base documents.');
    } finally {
      setLoading(false);
    }
  }, [organizationId, industryFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadDocuments();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadDocuments]);

  const handleFileUpload = async (file: File) => {
    setError('');
    setNotice('');

    const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (!['.pdf', '.docx', '.txt', '.csv'].includes(ext)) {
      setError('Unsupported file format. Upload PDF, DOCX, TXT, or CSV files only.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('File size exceeds the 10 MB limit.');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('industryId', uploadIndustry);

      const res = await authFetch(
        '/api/knowledge/upload',
        {
          method: 'POST',
          body: formData,
        },
        organizationId,
      );
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Document processing failed.');
        if (data.document) {
          void loadDocuments();
        }
        return;
      }

      setNotice(
        `Indexed "${data.document.fileName}" into ${data.document.chunkCount} searchable excerpts.`,
      );
      void loadDocuments();
      onDataMutated();
    } catch {
      setError('Upload failed due to a network error.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await authFetch(
        `/api/knowledge/${deleteTarget.id}`,
        { method: 'DELETE' },
        organizationId,
      );
      if (res.ok) {
        setDocuments((prev) => prev.filter((d) => d.id !== deleteTarget.id));
        onDataMutated();
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to delete document.');
      }
    } catch {
      setError('Failed to delete document.');
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
          Knowledge Base
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Upload organization documents (PDF, DOCX, TXT, CSV up to 10 MB) so assistants answer using your approved internal material.
        </p>
      </div>

      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (canUpload) setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          if (!canUpload) return;
          const dropped = e.dataTransfer.files?.[0];
          if (dropped) void handleFileUpload(dropped);
        }}
        className={`rounded-xl border border-dashed p-6 transition-colors ${
          dragActive
            ? 'border-[var(--accent-cyan)] bg-[var(--accent-soft)]'
            : 'border-[var(--border-strong)] bg-[var(--bg-card)]'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-cyan)] flex items-center justify-center shrink-0">
              {uploading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Upload className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                {canUpload ? 'Upload document for indexing' : 'Uploads restricted by administrator'}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Supported formats: PDF, DOCX, TXT, CSV · Max 10 MB · Isolated to your organization
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={uploadIndustry}
              onChange={(e) => setUploadIndustry(e.target.value as IndustryId)}
              aria-label="Target industry workspace"
              disabled={!canUpload || uploading}
              className="px-3 py-2 text-sm rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)] disabled:opacity-50"
            >
              {INDUSTRIES.map((ind) => (
                <option key={ind.id} value={ind.id}>
                  {ind.displayLabel}
                </option>
              ))}
            </select>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.csv"
              className="hidden"
              onChange={(e) => {
                const picked = e.target.files?.[0];
                if (picked) void handleFileUpload(picked);
              }}
            />
            <button
              type="button"
              disabled={!canUpload || uploading}
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? 'Extracting & Indexing...' : 'Choose File'}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-600 dark:text-red-300">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search uploaded documents..."
            className="w-full pl-9 pr-3.5 py-2.5 text-sm rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]"
          />
        </div>
        <select
          value={industryFilter}
          onChange={(e) => setIndustryFilter(e.target.value)}
          aria-label="Filter documents by industry"
          className="px-3.5 py-2.5 text-sm rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]"
        >
          <option value="all">All Industries</option>
          {INDUSTRIES.map((ind) => (
            <option key={ind.id} value={ind.id}>
              {ind.displayLabel}
            </option>
          ))}
        </select>
      </div>

      {/* Document Table */}
      <div className="rounded-xl surface-card overflow-hidden">
        {loading ? (
          <div className="p-10 flex items-center justify-center gap-2 text-sm text-[var(--text-muted)]">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading documents...
          </div>
        ) : documents.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <FileText className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
              No knowledge documents uploaded
            </h3>
            <p className="text-sm text-[var(--text-secondary)]">
              Upload policies, menus, syllabi, FAQs, or technical guides to ground assistant responses.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--text-muted)]">
                  <th className="py-3 px-5">File</th>
                  <th className="py-3 px-4">Industry</th>
                  <th className="py-3 px-4">Size</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Uploaded</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {documents.map((doc) => {
                  const canDelete = isAdmin || doc.uploadedBy === currentProfileId;
                  const industry = INDUSTRY_BY_ID[doc.industryId];
                  return (
                    <tr key={doc.id} className="hover:bg-[var(--bg-secondary)]/40 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-[var(--text-primary)] break-all">
                          {doc.fileName}
                        </div>
                        {doc.errorMessage && (
                          <div className="mt-0.5 text-xs text-red-400">{doc.errorMessage}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-[var(--text-secondary)] whitespace-nowrap">
                        {industry?.displayLabel || doc.industryId}
                      </td>
                      <td className="py-3.5 px-4 text-[var(--text-secondary)] font-mono text-xs tabular-nums whitespace-nowrap">
                        {formatBytes(doc.fileSizeBytes)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                        {doc.status === 'indexed' && (
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium tabular-nums">
                            Indexed · {doc.chunkCount} excerpts
                          </span>
                        )}
                        {doc.status === 'processing' && (
                          <span className="text-amber-600 dark:text-amber-300 font-medium">
                            Processing
                          </span>
                        )}
                        {doc.status === 'failed' && (
                          <span className="text-red-600 dark:text-red-400 font-medium">
                            Failed
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-[var(--text-muted)] text-xs tabular-nums whitespace-nowrap">
                        {new Date(doc.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {canDelete ? (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(doc)}
                            aria-label={`Delete ${doc.fileName}`}
                            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ) : (
                          <span className="text-xs text-[var(--text-muted)]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete knowledge document?"
        description={`Remove "${deleteTarget?.fileName || ''}" and all extracted excerpts from this organization's knowledge base?`}
        confirmLabel="Delete document"
        destructive
        busy={deleting}
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
