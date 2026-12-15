import type { SetStateAction } from 'react';

import AppShell from '@/admin/components/layout/AppShell';
import ContentPageHeader from '@/admin/components/ui/ContentPageHeader';
import StatusMessage from '@/admin/components/ui/StatusMessage';
import GalleryPickerModal from '@/admin/features/gallery/components/GalleryPickerModal';
import CoverImagePickerModal from '@/admin/features/news/components/layouts/CoverImagePickerModal';

import AdmissionsProgramsForm from './components/layout/AdmissionsProgramsForm';
import AdmissionsSidebar from './components/layout/AdmissionsSidebar';
import { useAdmissionsEditor, type AdmissionImageTarget } from './hooks/useAdmissionsEditor';
import { useUnsavedChangesGuard } from '@/admin/hooks/useUnsavedChangesGuard';
import { IMAGE_SLOTS } from '@/admin/components/image/imageSlots';
import { useAdjustFirstImage } from '@/admin/components/image/useAdjustFirstImage';

function imageForTarget(
  editor: ReturnType<typeof useAdmissionsEditor>,
  target: AdmissionImageTarget,
) {
  const { content, programs } = editor;
  if (target.type === 'hero') return content.heroImage;
  // Intro media can also be a video; only an image can be adjusted.
  if (target.type === 'introMedia') return content.introMedia.type === 'image' ? content.introMedia.src : '';
  if (target.type === 'step') return content.steps[target.index]?.image;
  if (target.type === 'infoTile') return content.infoTiles[target.index]?.image;
  return programs.find((program) => program.id === target.id)?.image;
}

export default function AdmissionsPage() {
  const editor = useAdmissionsEditor();
  const {
    galleries,
    galleryId,
    hasUnsavedChanges,
    isGalleryPickerOpen,
    isLoading,
    isSaving,
    message,
    selectGallery,
    setIsGalleryPickerOpen,
    setMessage,
    uploadImage,
  } = editor;
  const image = useAdjustFirstImage<AdmissionImageTarget>({
    adjustment: (target) =>
      target.type === 'introMedia' ? IMAGE_SLOTS.admissionsIntroMedia : IMAGE_SLOTS.admissions,
    currentPath: (target) => imageForTarget(editor, target),
    apply: (file, target) => uploadImage(file, target),
    onError: setMessage,
  });
  // The form's "choose image" buttons call setActiveImageTarget(target).
  const imageEditor = {
    ...editor,
    isBusy: editor.isBusy || image.isPreparing,
    setActiveImageTarget: (value: SetStateAction<AdmissionImageTarget | null>) => {
      const target = typeof value === 'function' ? value(editor.activeImageTarget) : value;
      if (target) void image.open(target);
    },
  };

  useUnsavedChangesGuard(hasUnsavedChanges && !isSaving);

  return (
    <AppShell title="Admissions">
      <section className="w-full space-y-5 p-6">
        <ContentPageHeader
          breadcrumbs={[{ label: 'Content' }, { label: 'Admissions' }]}
          title="Admissions"
          description="Manage the program cards shown on the public Admissions page."
        />

        {message ? (
          <div className="rounded-lg border border-[#E2E8F0] bg-white px-5 py-3">
            <StatusMessage>{message}</StatusMessage>
          </div>
        ) : null}

        {isLoading ? (
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B]">
            Loading admissions...
          </div>
        ) : (
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            <AdmissionsProgramsForm editor={imageEditor} />
            <AdmissionsSidebar editor={imageEditor} />
          </div>
        )}

        <GalleryPickerModal
          galleries={galleries}
          isLoading={isLoading}
          open={isGalleryPickerOpen}
          selectedGalleryId={galleryId}
          onClose={() => setIsGalleryPickerOpen(false)}
          onSelect={selectGallery}
        />

        <CoverImagePickerModal
          {...image.pickerProps}
          allowedKinds={['IMAGE']}
          galleries={galleries}
          title="Choose Image"
        />
      </section>
    </AppShell>
  );
}
