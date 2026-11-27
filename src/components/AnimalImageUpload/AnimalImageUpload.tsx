import { IMAGE_ACCEPT, IMAGE_FORMAT_LABEL, isSupportedImage, needsImageConversion } from '../../utils/imageUploads';
import { SafeImage } from '../SafeImage/SafeImage';
import React, { useState } from 'react';
import { Star, Upload, X } from 'lucide-react';
import { resolveMediaUrl } from '../../utils/media';
import './AnimalImageUpload.css';

export interface ExistingPetImage {
  id: number;
  image_url: string;
  is_primary: boolean;
}

export interface NewPetFile {
  file: File;
  previewUrl: string;
}

interface AnimalImageUploadProps {
  existingImages: ExistingPetImage[];
  newFiles: NewPetFile[];
  removedExistingIds: number[];
  primarySelection: { type: 'existing'; id: number } | { type: 'new'; index: number } | null;
  maxImages?: number;
  maxSizeMb?: number;
  onAddFiles: (files: NewPetFile[]) => void;
  onRemoveNewFile: (index: number) => void;
  onToggleRemoveExisting: (id: number) => void;
  onSelectPrimary: (sel: { type: 'existing'; id: number } | { type: 'new'; index: number }) => void;
  onError: (msg: string) => void;
}

export function AnimalImageUpload({
  existingImages,
  newFiles,
  removedExistingIds,
  primarySelection,
  maxImages = 5,
  maxSizeMb = 5,
  onAddFiles,
  onRemoveNewFile,
  onToggleRemoveExisting,
  onSelectPrimary,
  onError,
}: AnimalImageUploadProps) {
  const [dragging, setDragging] = useState(false);

  const activeExisting = existingImages.filter((img) => !removedExistingIds.includes(img.id));
  const totalCount = activeExisting.length + newFiles.length;

  const processFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const incoming = Array.from(fileList);
    if (totalCount + incoming.length > maxImages) {
      onError(`You can upload at most ${maxImages} photographs per animal.`);
      return;
    }

    const valid: NewPetFile[] = [];
    for (const file of incoming) {
      if (!isSupportedImage(file)) {
        onError(`Unsupported format. Supported: ${IMAGE_FORMAT_LABEL}.`);
        return;
      }
      if (file.size > maxSizeMb * 1024 * 1024) {
        onError(`"${file.name}" exceeds the ${maxSizeMb} MB file size limit.`);
        return;
      }

    }
    for (const file of incoming) valid.push({ file, previewUrl: URL.createObjectURL(file) });
    onError('');
    onAddFiles(valid);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-[var(--text-main)]">
          Animal Photos ({totalCount}/{maxImages})
        </span>
        <span className="text-[11px] text-[var(--text-muted)]">
          {IMAGE_FORMAT_LABEL} · Max {maxSizeMb} MB each
        </span>
      </div>

      <div
        className={`animal-upload-zone ${dragging ? 'animal-upload-zone--dragging' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          processFiles(e.dataTransfer.files);
        }}
      >
        <input
          id="animal-multi-upload"
          type="file"
          multiple
          accept={IMAGE_ACCEPT}
          onChange={(e) => {
            processFiles(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />
        <Upload className="h-6 w-6 mx-auto text-[#F4435A] mb-1.5" />
        <p className="text-xs font-semibold text-[var(--text-main)]">
          Animated images use the first frame. Drag & drop animal photos here, or{' '}
          <label htmlFor="animal-multi-upload" className="text-[#F4435A] font-bold underline cursor-pointer">
            Browse Files
          </label>
        </p>
      </div>

      {(activeExisting.length > 0 || newFiles.length > 0) && (
        <div className="animal-upload-grid">
          {activeExisting.map((img) => {
            const isPrimary =
              primarySelection?.type === 'existing'
                ? primarySelection.id === img.id
                : !primarySelection && img.is_primary;
            const resolved = resolveMediaUrl(img.image_url) || '';
            return (
              <div key={`ex-${img.id}`} className={`animal-upload-card ${isPrimary ? 'animal-upload-card--primary' : ''}`}>
                <SafeImage src={resolved} alt="Animal" />
                {isPrimary && <span className="animal-upload-badge">Primary</span>}
                <div className="animal-upload-card__actions">
                  <button
                    type="button"
                    onClick={() => onSelectPrimary({ type: 'existing', id: img.id })}
                    className="text-[10px] font-bold text-white flex items-center gap-0.5 cursor-pointer"
                    title="Set as primary cover photo"
                  >
                    <Star className="h-3 w-3" /> Cover
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleRemoveExisting(img.id)}
                    className="p-0.5 rounded-full bg-rose-600 text-white cursor-pointer"
                    title="Remove photo"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}

          {newFiles.map((item, idx) => {
            const isPrimary =
              primarySelection?.type === 'new'
                ? primarySelection.index === idx
                : !primarySelection && activeExisting.length === 0 && idx === 0;
            return (
              <div key={`new-${idx}`} className={`animal-upload-card ${isPrimary ? 'animal-upload-card--primary' : ''}`}>
                {needsImageConversion(item.file) ? <div className="animal-upload-conversion" role="status">{item.file.name}<br />Preview available after upload and conversion</div> : <SafeImage src={item.previewUrl} alt={item.file.name} />}
                {isPrimary && <span className="animal-upload-badge">Primary</span>}
                <div className="animal-upload-card__actions">
                  <button
                    type="button"
                    onClick={() => onSelectPrimary({ type: 'new', index: idx })}
                    className="text-[10px] font-bold text-white flex items-center gap-0.5 cursor-pointer"
                    title="Set as primary cover photo"
                  >
                    <Star className="h-3 w-3" /> Cover
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveNewFile(idx)}
                    className="p-0.5 rounded-full bg-rose-600 text-white cursor-pointer"
                    title="Remove selected photo"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

