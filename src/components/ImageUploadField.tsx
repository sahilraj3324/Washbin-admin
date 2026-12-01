import { useState } from 'react';
import type { ChangeEvent } from 'react';
import api from '../lib/api';
import { getErrorMessage } from '../lib/errors';

export default function ImageUploadField({
  label,
  value,
  onChange,
  onUploadingChange,
  hint,
  compact = false,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  onUploadingChange: (uploading: boolean) => void;
  hint: string;
  compact?: boolean;
}) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      setUploadError('Choose a JPG, PNG, WebP, or GIF image.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setUploadError('Image must be 4 MB or smaller.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    setUploading(true);
    onUploadingChange(true);
    setProgress(0);
    setUploadError('');

    try {
      const response = await api.post<{ url: string }>('/admin/uploads/image', formData, {
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            setProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
          }
        },
      });
      onChange(response.data.url);
      setProgress(100);
    } catch (requestError) {
      setUploadError(getErrorMessage(requestError, 'Unable to upload the image.'));
    } finally {
      setUploading(false);
      onUploadingChange(false);
    }
  };

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-3">
        <div className="flex items-center gap-3">
          {value ? (
            <img
              src={value}
              alt={`${label} preview`}
              className={`${compact ? 'h-16 w-16' : 'h-20 w-28'} shrink-0 rounded-lg border border-gray-200 bg-white object-cover`}
            />
          ) : (
            <div
              className={`${compact ? 'h-16 w-16' : 'h-20 w-28'} flex shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-xs text-gray-400`}
            >
              No image
            </div>
          )}
          <div className="min-w-0">
            <label className="inline-flex cursor-pointer items-center rounded-lg bg-gray-900 px-3 py-2 text-xs font-semibold text-white hover:bg-gray-700">
              {uploading ? 'Uploading...' : value ? 'Replace image' : 'Choose image'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFile}
                disabled={uploading}
                className="sr-only"
              />
            </label>
            <p className="mt-1 text-xs text-gray-500">{hint}</p>
          </div>
        </div>
        {uploading && (
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full rounded-full bg-amber-400 transition-all"
              style={{ width: `${Math.max(progress, 8)}%` }}
            />
          </div>
        )}
        {uploadError && <p className="mt-2 text-xs text-red-600">{uploadError}</p>}
        {value && !uploading && !uploadError && (
          <p className="mt-2 text-xs text-green-700">
            Uploaded. The generated URL will be saved when you save this form.
          </p>
        )}
      </div>
    </div>
  );
}
