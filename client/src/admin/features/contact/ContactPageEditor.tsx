import AppShell from '@/admin/components/layout/AppShell';
import ContentPageHeader from '@/admin/components/ui/ContentPageHeader';
import StatusMessage from '@/admin/components/ui/StatusMessage';
import CoverImagePickerModal from '@/admin/features/news/components/layouts/CoverImagePickerModal';
import ContactMainSections from './components/layout/ContactMainSections';
import ContactSidebar from './components/layout/ContactSidebar';
import { useContactPageEditor } from './hooks/useContactPageEditor';
import { useUnsavedChangesGuard } from '@/admin/hooks/useUnsavedChangesGuard';
import { IMAGE_SLOTS } from '@/admin/components/image/imageSlots';
import { useAdjustFirstImage } from '@/admin/components/image/useAdjustFirstImage';

export default function ContactPageEditor() {
  const {
    content,
    error,
    galleries,
    hasPendingMap,
    hasUnsavedChanges,
    isDefault,
    isLoading,
    isSaving,
    isUploadingImage,
    notice,
    resetContent,
    saveContent,
    setError,
    updateContent,
    updateMapPending,
    uploadHeroImage,
  } = useContactPageEditor();
  const heroImage = useAdjustFirstImage({
    adjustment: () => IMAGE_SLOTS.contactHero,
    currentPath: () => content.hero.image,
    apply: (file) => uploadHeroImage(file),
    onError: setError,
  });
  const isBusy = isLoading || isSaving || isUploadingImage || heroImage.isPreparing;
  useUnsavedChangesGuard(hasUnsavedChanges && !isSaving);

  return (
    <AppShell title="Contact">
      <section className="w-full space-y-5 p-6">
        <ContentPageHeader
          breadcrumbs={[{ label: 'Content' }, { label: 'Contact' }]}
          title="Contact"
          description="Manage the public Contact page content, office details, and contact form labels."
        />

        {error && (
          <div className="rounded-lg border border-[#E2E8F0] bg-white px-5 py-3">
            <StatusMessage tone="error">{error}</StatusMessage>
          </div>
        )}

        {notice && (
          <div className="rounded-lg border border-[#E2E8F0] bg-white px-5 py-3">
            <StatusMessage tone="success">{notice}</StatusMessage>
          </div>
        )}

        {isLoading ? (
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B]">
            Loading Contact page...
          </div>
        ) : (
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            <ContactMainSections
              content={content}
              isBusy={isBusy}
              onChooseHeroImage={() => void heroImage.open('image')}
              updateContent={updateContent}
              onMapPendingChange={updateMapPending}
            />
            <ContactSidebar
              hasPendingMap={hasPendingMap}
              isBusy={isBusy}
              isDefault={isDefault}
              isLoading={isLoading}
              isSaving={isSaving}
              isUploadingImage={isUploadingImage}
              onReset={resetContent}
              onSave={saveContent}
            />
          </div>
        )}

        <CoverImagePickerModal
          {...heroImage.pickerProps}
          allowedKinds={['IMAGE']}
          galleries={galleries}
          title="Choose contact image"
        />
      </section>
    </AppShell>
  );
}
