import { useRef, useState, type SetStateAction } from 'react';
import AppShell from '@/admin/components/layout/AppShell';
import ImageCropModal from '@/admin/components/image/ImageCropModal';
import ContentPageHeader from '@/admin/components/ui/ContentPageHeader';
import StatusMessage from '@/admin/components/ui/StatusMessage';
import GalleryPickerModal from '@/admin/features/gallery/components/GalleryPickerModal';
import CoverImagePickerModal from '@/admin/features/news/components/layouts/CoverImagePickerModal';
import AcademicOverviewMainForm from './components/layout/AcademicOverviewMainForm';
import AcademicOverviewSidebar from './components/layout/AcademicOverviewSidebar';
import { useAcademicOverviewEditor } from './hooks/useAcademicOverviewEditor';
import { useUnsavedChangesGuard } from '@/admin/hooks/useUnsavedChangesGuard';
import { publicAssetUrl } from '@/lib/api';

type OverviewImageField = 'cover' | 'intro' | 'experience';

function overviewImagePath(form: ReturnType<typeof useAcademicOverviewEditor>['form'], field: OverviewImageField) {
  if (field === 'cover') return form.coverImage;
  return form.content[field].image;
}

function overviewAdjustment(field: OverviewImageField) {
  if (field === 'cover') return { aspectRatio: 16 / 10, outputWidth: 1600, outputHeight: 1000, title: 'Academic Cover Image' };
  return { aspectRatio: 4 / 3, outputWidth: 1200, outputHeight: 900, title: field === 'intro' ? 'Introduction Image' : 'Learning Experience Image' };
}

async function pathToFile(path: string, field: OverviewImageField) {
  const response = await fetch(publicAssetUrl(path));
  if (!response.ok) throw new Error('Failed to open the selected image.');
  const blob = await response.blob();
  return new File([blob], `${field}-image`, { type: blob.type || 'image/jpeg' });
}

export default function AcademicOverviewPage() {
  const editor = useAcademicOverviewEditor();
  const originalsRef = useRef<Partial<Record<OverviewImageField, File>>>({});
  const [pending, setPending] = useState<{ field: OverviewImageField; file: File } | null>(null);
  const [pickerField, setPickerField] = useState<OverviewImageField | null>(null);
  const {
    activeImageField,
    form,
    galleries,
    hasUnsavedChanges,
    isGalleryPickerOpen,
    isLoading,
    isSaving,
    message,
    setActiveImageField,
    setIsGalleryPickerOpen,
    uploadImage,
    updateForm,
  } = editor;
  useUnsavedChangesGuard(hasUnsavedChanges && !isSaving);

  async function openAdjustment(field: OverviewImageField) {
    const cached = originalsRef.current[field];
    if (cached) {
      setPending({ field, file: cached });
      return;
    }
    const path = overviewImagePath(form, field);
    if (!path) {
      setPickerField(field);
      setActiveImageField(field);
      return;
    }
    try {
      const file = await pathToFile(path, field);
      originalsRef.current[field] = file;
      setPending({ field, file });
    } catch {
      setPickerField(field);
      setActiveImageField(field);
    }
  }

  const imageEditor = {
    ...editor,
    setActiveImageField: (value: SetStateAction<OverviewImageField | null>) => {
      const field = typeof value === 'function' ? value(activeImageField) : value;
      if (field) void openAdjustment(field);
      else setActiveImageField(null);
    },
  };

  return (
    <AppShell title="Academic Overview">
      <section className="w-full space-y-5 p-6">
        <ContentPageHeader
          breadcrumbs={[{ label: 'Academic' }, { label: 'Overview' }]}
          title="Academic Overview"
          description="Manage the standalone Academic overview content."
        />

        {message ? (
          <div className="rounded-lg border border-[#E2E8F0] bg-white px-5 py-3">
            <StatusMessage>{message}</StatusMessage>
          </div>
        ) : null}

        {isLoading ? (
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B]">
            Loading Academic overview...
          </div>
        ) : (
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            <AcademicOverviewMainForm editor={imageEditor} />
            <AcademicOverviewSidebar editor={imageEditor} />
          </div>
        )}

        <GalleryPickerModal
          galleries={galleries}
          open={isGalleryPickerOpen}
          selectedGalleryId={form.galleryId}
          onClose={() => setIsGalleryPickerOpen(false)}
          onSelect={(galleryId) => updateForm('galleryId', galleryId)}
        />

        <CoverImagePickerModal
          galleries={galleries}
          open={Boolean(activeImageField) && pickerField === activeImageField}
          title="Choose Image"
          onClose={() => {
            setPickerField(null);
            setActiveImageField(null);
          }}
          onSelect={(asset) => {
            if (!activeImageField) return;
            const field = activeImageField;
            void pathToFile(asset.path, field).then((file) => {
              originalsRef.current[field] = file;
              setPickerField(null);
              setActiveImageField(null);
              setPending({ field, file });
            });
          }}
          onSelectLocalFile={(file) => {
            if (!activeImageField) return;
            const field = activeImageField;
            originalsRef.current[field] = file;
            setPickerField(null);
            setActiveImageField(null);
            setPending({ field, file });
          }}
        />

        <ImageCropModal
          key={pending ? `${pending.field}-${pending.file.name}-${pending.file.lastModified}` : 'closed'}
          file={pending?.file ?? null}
          {...overviewAdjustment(pending?.field ?? 'cover')}
          onCancel={() => setPending(null)}
          onChooseAnother={() => {
            const field = pending?.field;
            setPending(null);
            if (field) {
              setPickerField(field);
              setActiveImageField(field);
            }
          }}
          onApply={(file) => {
            const field = pending?.field;
            setPending(null);
            if (field) {
              void uploadImage(file, field);
            }
          }}
        />
      </section>
    </AppShell>
  );
}
