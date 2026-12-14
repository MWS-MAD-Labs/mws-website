/**
 * "What's new" notes shown to CMS users after a release.
 *
 * To announce a new release: bump APP_VERSION and replace the items. Everyone
 * sees the popup once more on their next visit. Clicking the version in the
 * sidebar reopens it at any time.
 */

/** CMS version shown in the sidebar; also marks which notes a user has seen. */
export const APP_VERSION = 'V1.0.3';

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
  dateLabel: '14 December 2026',
  items: [
    {
      title: 'Videos in Community Voices',
      description:
        'When adding a voice, the Upload tab now accepts video as well as images. Videos: MP4, WebM or MOV up to 50 MB. Images: up to 5 MB.',
      href: '/admin/content/community-voices',
      linkLabel: 'Open Community Voices',
    },
    {
      title: 'New Settings menu',
      description:
        'Contact details, campus location and map, office hours and social media links are now edited in one place, under Settings. Changes appear on the footer and the Contact, Admissions and Our School pages.',
      href: '/admin/settings/contact',
      linkLabel: 'Open Settings',
    },
    {
      title: 'Redesigned Hero Slide editor',
      description:
        'Each home hero slide now opens in its own editor page, with support for video. The home info section has its own page too.',
      href: '/admin/content/home',
      linkLabel: 'Open Hero Slides',
    },
    {
      title: 'News drafts are kept',
      description:
        'Unsaved edits in the news editor are now kept for your account and restored when you come back to the article.',
      href: '/admin/news',
      linkLabel: 'Open News',
    },
    {
      title: 'Academic Calendar moved to Google Calendar',
      description:
        'The Academic Calendar page has been removed from the CMS. The school calendar on the website, and the chatbot, now read events from the school Google Calendar, so add or change events there.',
    },
    {
      title: 'Invitation emails from the school account',
      description:
        'CMS invitation emails are now sent from the school Google Workspace mailbox.',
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
