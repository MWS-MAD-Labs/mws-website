import { useRef, useState, type SetStateAction } from 'react';
import AppShell from '@/admin/components/layout/AppShell';
import ImageCropModal from '@/admin/components/image/ImageCropModal';
import ContentPageHeader from '@/admin/components/ui/ContentPageHeader';
import StatusMessage from '@/admin/components/ui/StatusMessage';
import CoverImagePickerModal from '@/admin/features/news/components/layouts/CoverImagePickerModal';
import AcademicLevelFaqPickerModal from './components/layout/AcademicLevelFaqPickerModal';
import AcademicLevelMainSections from './components/layout/AcademicLevelMainSections';
import AcademicLevelSidebar from './components/layout/AcademicLevelSidebar';
import { useAcademicLevelEditor } from './hooks/useAcademicLevelEditor';
import type { ImageField } from './lib/academicLevelEditor';
import { useUnsavedChangesGuard } from '@/admin/hooks/useUnsavedChangesGuard';
import { publicAssetUrl } from '@/lib/api';

type PendingImageAdjustment = {
  field: ImageField;
  file: File;
};

function imageForField(editor: ReturnType<typeof useAcademicLevelEditor>, field: ImageField) {
  if (field === 'hero') return editor.content.hero.image;
  if (field === 'cover') return editor.coverImage || editor.content.hero.image;
  if (field === 'intro') return editor.content.overview.introImage;
  const index = Number(field.slice('section-'.length));
  return editor.content.sections[index]?.image ?? '';
}

async function imagePathToFile(path: string, name: string) {
  const response = await fetch(publicAssetUrl(path));
  if (!response.ok) throw new Error('Failed to open the selected image.');
  const blob = await response.blob();
  return new File([blob], name, { type: blob.type || 'image/jpeg' });
}

function adjustmentForField(field: ImageField) {
  if (field === 'hero') {
    return {
      aspectRatio: 1400 / 550,
      heroLayoutPreview: true,
      outputWidth: 2000,
      outputHeight: 786,
      title: 'Hero Image',
    };
  }
  if (field === 'cover') {
    return { aspectRatio: 16 / 10, outputWidth: 1600, outputHeight: 1000, title: 'Program Card Image' };
  }
  if (field === 'intro') {
    return { aspectRatio: 4 / 3, outputWidth: 1200, outputHeight: 900, title: 'Introduction Image' };
  }
  return { aspectRatio: 4 / 3, outputWidth: 1200, outputHeight: 900, title: 'Learning Highlight Image' };
}

export default function AcademicLevelEditorPage() {
  const editor = useAcademicLevelEditor();
  const originalFilesRef = useRef<Record<string, File>>({});
  const [pendingAdjustment, setPendingAdjustment] = useState<PendingImageAdjustment | null>(null);
  const [openPickerForField, setOpenPickerForField] = useState<ImageField | null>(null);
  const [isOpeningAdjustment, setIsOpeningAdjustment] = useState(false);
  const { activeImageField, config, galleries, hasUnsavedChanges, isLoading, isSaving, message } =
    editor;
  useUnsavedChangesGuard(hasUnsavedChanges && !isSaving);

  async function openImageAdjustment(field: ImageField) {
    if (isOpeningAdjustment) return;
    const cacheKey = `${config.key}:${field}`;
    const originalFile = originalFilesRef.current[cacheKey];
    if (originalFile) {
      setPendingAdjustment({ field, file: originalFile });
      setOpenPickerForField(null);
      editor.setActiveImageField(null);
      return;
    }

    const currentImage = imageForField(editor, field);
    if (!currentImage) {
      setOpenPickerForField(field);
      editor.setActiveImageField(field);
      return;
    }

    setIsOpeningAdjustment(true);
    try {
      const file = await imagePathToFile(currentImage, `${field}-current-image`);
      originalFilesRef.current[cacheKey] = file;
      setPendingAdjustment({ field, file });
      setOpenPickerForField(null);
      editor.setActiveImageField(null);
    } catch {
      setOpenPickerForField(field);
      editor.setActiveImageField(field);
    } finally {
      setIsOpeningAdjustment(false);
    }
  }

  const imageEditor = {
    ...editor,
    isBusy: editor.isBusy || isOpeningAdjustment,
    setActiveImageField: (value: SetStateAction<ImageField | null>) => {
      const field = typeof value === 'function' ? value(editor.activeImageField) : value;
      if (field) void openImageAdjustment(field);
      else editor.setActiveImageField(null);
    },
  };

  return (
    <AppShell title={`Academic / ${config.title}`}>
      <section className="w-full space-y-5 p-6">
        <ContentPageHeader
          breadcrumbs={[{ label: 'Academic' }, { label: config.title }]}
          title={config.title}
          description="Manage the content of this academic level page."
        />

        {message ? (
          <div className="rounded-lg border border-[#E2E8F0] bg-white px-5 py-3">
            <StatusMessage>{message}</StatusMessage>
          </div>
        ) : null}

        {isLoading ? (
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B]">
            Loading {config.title}...
          </div>
        ) : (
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            <AcademicLevelMainSections editor={imageEditor} />
            <AcademicLevelSidebar editor={imageEditor} />
          </div>
        )}

        <CoverImagePickerModal
          galleries={galleries}
          open={Boolean(activeImageField) && openPickerForField === activeImageField}
          title="Choose Image"
          onClose={() => {
            setOpenPickerForField(null);
            editor.setActiveImageField(null);
          }}
          onSelect={(asset) => {
            if (!activeImageField) return;
            const field = activeImageField;
            void imagePathToFile(asset.path, `${field}-gallery-image`).then((file) => {
              originalFilesRef.current[`${config.key}:${field}`] = file;
              setOpenPickerForField(null);
              editor.setActiveImageField(null);
              setPendingAdjustment({ field, file });
            });
          }}
          onSelectLocalFile={(file) => {
            if (activeImageField) {
              const field = activeImageField;
              originalFilesRef.current[`${config.key}:${field}`] = file;
              setOpenPickerForField(null);
              editor.setActiveImageField(null);
              setPendingAdjustment({ field, file });
            }
          }}
        />

        <ImageCropModal
          key={pendingAdjustment ? `${pendingAdjustment.field}-${pendingAdjustment.file.name}-${pendingAdjustment.file.lastModified}` : 'closed'}
          file={pendingAdjustment?.file ?? null}
          {...adjustmentForField(pendingAdjustment?.field ?? 'hero')}
          onCancel={() => setPendingAdjustment(null)}
          onChooseAnother={() => {
            const field = pendingAdjustment?.field;
            setPendingAdjustment(null);
            if (field) {
              setOpenPickerForField(field);
              editor.setActiveImageField(field);
            }
          }}
          onApply={(file) => {
            const field = pendingAdjustment?.field;
            setPendingAdjustment(null);
            if (field) void editor.uploadImage(file, field);
          }}
        />

        <AcademicLevelFaqPickerModal editor={editor} />
      </section>
    </AppShell>
  );
}
