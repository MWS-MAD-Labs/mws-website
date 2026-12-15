export const APP_VERSION = 'V1.0.4';

export type WhatsNewItem = {
  title: string;
  description: string;
  /** Optional admin page to open, e.g. /admin/settings/contact. */
  href?: string;
  linkLabel?: string;
};

export type WhatsNewRelease = {
  version: string;
  dateLabel: string;
  items: WhatsNewItem[];
};

export const WHATS_NEW_RELEASE: WhatsNewRelease = {
  version: APP_VERSION,
  dateLabel: '15 Desember 2026',
  items: [
    {
      title: 'Peningkatan penyesuaian dan crop gambar',
      description:
        'Upload gambar kini memiliki proses penyesuaian yang lebih konsisten. Anda dapat melakukan crop, mengatur posisi, memperbesar, dan memutar gambar sebelum diunggah, dengan format yang sesuai untuk setiap bagian konten. Gambar yang sudah digunakan juga dapat disesuaikan kembali. Gambar panorama untuk Virtual Tour 360° tidak mengalami perubahan.',
    },
  ],
};

const SEEN_KEY = 'mws-cms-whats-new-seen';

export function hasSeenWhatsNew() {
  try {
    return window.localStorage.getItem(SEEN_KEY) === WHATS_NEW_RELEASE.version;
  } catch {
    // Storage blocked: do not keep popping up.
    return true;
  }
}

export function markWhatsNewSeen() {
  try {
    window.localStorage.setItem(SEEN_KEY, WHATS_NEW_RELEASE.version);
  } catch {
    // Ignore: storage may be unavailable (private mode, quota).
  }
}
