import { useCallback, useRef, useState } from 'react';
import { UploadCloud, X, Image as ImageIcon, AlertCircle } from 'lucide-react';

interface ImageDropzoneProps {
  file: File | null;
  previewUrl: string | null;
  onSelectFile: (file: File | null, previewUrl: string | null) => void;
  maxSizeMb?: number;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function ImageDropzone({
  file,
  previewUrl,
  onSelectFile,
  maxSizeMb = 10,
}: ImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback(
    (candidate: File | undefined) => {
      setError(null);
      if (!candidate) return;

      const ext = candidate.name.split('.').pop()?.toLowerCase() || '';
      const validExt = ['jpg', 'jpeg', 'png', 'webp'].includes(ext);
      if (!ALLOWED_TYPES.includes(candidate.type) && !validExt) {
        setError('Unsupported format. Please upload JPG, JPEG, PNG, or WEBP.');
        return;
      }

      if (candidate.size > maxSizeMb * 1024 * 1024) {
        setError(`File exceeds ${maxSizeMb} MB limit.`);
        return;
      }

      const url = URL.createObjectURL(candidate);
      onSelectFile(candidate, url);
    },
    [maxSizeMb, onSelectFile]
  );

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-700">
        Product Photograph (JPG, JPEG, PNG, WEBP)
      </label>

      {!previewUrl ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          onClick={() => inputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition ${
            dragging
              ? 'border-indigo-500 bg-indigo-50/70'
              : 'border-slate-300 bg-slate-50/70 hover:border-indigo-400 hover:bg-slate-100/60'
          }`}
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
            <UploadCloud className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-slate-800">
            Drag & drop your product photo here, or{' '}
            <span className="text-indigo-600 underline">browse files</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Supports JPG, PNG, WEBP up to {maxSizeMb} MB
          </p>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center justify-between pb-2">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <ImageIcon className="h-4 w-4 text-indigo-600" />
              <span className="truncate max-w-[220px]">{file?.name}</span>
              {file && (
                <span className="text-slate-400">
                  ({(file.size / 1024).toFixed(0)} KB)
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => onSelectFile(null, null)}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              aria-label="Remove image"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <img
            src={previewUrl}
            alt="Original product preview"
            className="mx-auto max-h-64 rounded-lg object-contain"
          />
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {error && (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}
    </div>
  );
}
