import type { SetStateAction } from 'react';

import AppShell from '@/admin/components/layout/AppShell';
import ContentPageHeader from '@/admin/components/ui/ContentPageHeader';
import StatusMessage from '@/admin/components/ui/StatusMessage';
import GalleryPickerModal from '@/admin/features/gallery/components/GalleryPickerModal';
import CoverImagePickerModal from '@/admin/features/news/components/layouts/CoverImagePickerModal';
import OurSchoolMainSections from './components/layout/OurSchoolMainSections';
import OurSchoolSidebar from './components/layout/OurSchoolSidebar';
import { useOurSchoolEditor } from './hooks/useOurSchoolEditor';
import { useUnsavedChangesGuard } from '@/admin/hooks/useUnsavedChangesGuard';
import { IMAGE_SLOTS } from '@/admin/components/image/imageSlots';
import { useAdjustFirstImage } from '@/admin/components/image/useAdjustFirstImage';
import type { OurSchoolImageField } from './lib/ourSchoolEditor';

export default function OurSchoolPage() {
  const editor = useOurSchoolEditor();
  const {
    content,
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
  const image = useAdjustFirstImage<OurSchoolImageField>({
    adjustment: () => IMAGE_SLOTS.ourSchool,
    currentPath: (field) => content[field].image,
    apply: (file, field) => uploadImage(file, field),
    onError: setMessage,
  });
  // The sections' "choose image" buttons call setActiveImageField(field).
  const imageEditor = {
    ...editor,
    isBusy: editor.isBusy || image.isPreparing,
    setActiveImageField: (value: SetStateAction<OurSchoolImageField | null>) => {
      const field = typeof value === 'function' ? value(editor.activeImageField) : value;
      if (field) void image.open(field);
    },
  };

  useUnsavedChangesGuard(hasUnsavedChanges && !isSaving);

  return (
    <AppShell title="About MWS">
      <section className="w-full space-y-5 p-6">
        <ContentPageHeader
          breadcrumbs={[{ label: 'Content' }, { label: 'About MWS' }]}
          title="About MWS"
          description="Edit the public About MWS page content."
        />

        {message ? (
          <div className="rounded-lg border border-[#E2E8F0] bg-white px-5 py-3">
            <StatusMessage>{message}</StatusMessage>
          </div>
        ) : null}

        {isLoading ? (
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B]">
            Loading Our School page...
          </div>
        ) : (
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            <OurSchoolMainSections editor={imageEditor} />
            <OurSchoolSidebar editor={imageEditor} />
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
