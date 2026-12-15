import type { ImageAdjustmentOptions } from './imageAdjustmentService';

/**
 * Crop settings per CMS image slot. A slot gets a locked aspectRatio only when
 * the public site renders it at that fixed ratio; slots shown in responsive or
 * object-contain containers keep the uploaded image's own ratio ("Original")
 * and leave the ratio presets available.
 *
 * Academic pages crop with their own ratios in AcademicLevelEditorPage and
 * AcademicOverviewPage.
 */
export const IMAGE_SLOTS = {
  // Full-screen home hero (HeroSlides: h-screen, object-cover).
  homeHero: { title: 'Home Hero Image', aspectRatio: 16 / 9, lockAspectRatio: true, outputWidth: 1920, outputHeight: 1080 },
  // News detail cover (aspect-[16/9]).
  newsCover: { title: 'News Cover Image', aspectRatio: 16 / 9, lockAspectRatio: true, outputWidth: 1600, outputHeight: 900 },
  // Community Voices cards and video posters (aspect-[9/16]).
  communityVoice: { title: 'Community Voice Image', aspectRatio: 9 / 16, lockAspectRatio: true, outputWidth: 1080, outputHeight: 1920 },

  // Logos are shown with object-contain at a fixed height; keep their shape.
  partnerLogo: { title: 'Partner Logo', outputWidth: 1200 },
  // Poster is shown with object-contain; keep its shape.
  popupPoster: { title: 'Popup Poster', outputWidth: 1600 },
  campusSpotlight: { title: 'Campus Spotlight Image', outputWidth: 1600 },
  contactHero: { title: 'Contact Image', outputWidth: 1600 },
  ourSchool: { title: 'Our School Image', outputWidth: 1600 },
  admissions: { title: 'Admissions Image', outputWidth: 1600 },
  // Admissions intro media (IntroMediaView: aspect-video).
  admissionsIntroMedia: { title: 'Admissions Intro Image', aspectRatio: 16 / 9, lockAspectRatio: true, outputWidth: 1600, outputHeight: 900 },
  communityStoriesHero: { title: 'Community Stories Hero Image', outputWidth: 1600 },
  communityStoriesPhoto: { title: 'Activity Photo', outputWidth: 1600 },
  articleImage: { title: 'Article Image', outputWidth: 1600 },
  galleryImage: { title: 'Image', outputWidth: 1600 },
} satisfies Record<string, ImageAdjustmentOptions>;
