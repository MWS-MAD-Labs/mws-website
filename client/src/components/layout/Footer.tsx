import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { logoUrl } from '../../data/site';
import { SOCIAL_PLATFORMS, telLink } from '@/features/site-settings/siteSettingsData';
import { useSiteSettings } from '@/features/site-settings/useSiteSettings';

export default function Footer() {
  const { contact, location, social } = useSiteSettings();
  const socialLinks = SOCIAL_PLATFORMS.filter((platform) => social[platform.key]);
  const footerLinkClassName =
    'text-[14.5px] text-[rgba(248,247,243,0.75)] transition-colors duration-[250ms] hover:text-[var(--gold)]';

  return (
    <footer
      className="bg-[var(--deep-charcoal)] py-20 pb-10 text-[rgba(248,247,243,0.72)]"
      id="contact"
      data-footer
    >
      <div className="mx-auto w-[min(100%_-_96px,1240px)] max-[980px]:w-[min(100%_-_56px,1240px)] max-[680px]:w-[min(100%_-_40px,1240px)] max-[430px]:w-[min(100%_-_32px,1240px)]">
        <div className="grid grid-cols-[1.4fr_1fr_1fr_1fr] gap-10 border-b border-[rgba(248,247,243,0.12)] pb-[60px] max-[1180px]:grid-cols-2 max-[1180px]:gap-9 max-[680px]:grid-cols-1">
          <div className="max-w-[320px] text-xl font-[var(--f-head)] font-bold text-[var(--warm-white)]">
            <Link
              className="mb-[18px] inline-flex h-[72px] w-[72px] items-center justify-center"
              to="/#hero"
              aria-label="Millennia World School home"
            >
              <img
                loading="lazy"
                decoding="async"
                className="h-[54px] w-[54px] object-contain"
                src={logoUrl}
                alt="Millennia World School"
              />
            </Link>
            <p className="max-w-[280px] text-[14.5px] font-normal leading-[1.8] text-[rgba(248,247,243,0.55)]">
              Our curriculum utilizes the full range of activities that are designed to enrich
              creative young minds. We use Finnish Waldorf Framework integrated with Indonesian
              National Curriculum.
            </p>
            {socialLinks.length ? (
              <div className="mt-5">
                <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-[rgba(248,247,243,0.42)]">
                  Follow Us
                </h2>
                <div className="flex flex-wrap gap-x-4 gap-y-2 font-normal">
                  {socialLinks.map((platform) => (
                    <a
                      key={platform.key}
                      className={footerLinkClassName}
                      href={social[platform.key]}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {platform.label}
                    </a>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="flex flex-col items-start">
            <h2 className="mb-[18px] text-[13px] font-semibold uppercase tracking-[0.08em] text-[rgba(248,247,243,0.52)]">
              Explore
            </h2>
            <Link className={footerLinkClassName} to="/about-millennia">
              About us
            </Link>
            <Link className={`mt-3 ${footerLinkClassName}`} to="/academic">
              Academics
            </Link>
            <Link className={`mt-3 ${footerLinkClassName}`} to="/#campus-spotlight">
              Campus environment
            </Link>
            <Link className={`mt-3 ${footerLinkClassName}`} to="/community-stories">
              Community stories
            </Link>
          </div>

          <div className="flex flex-col items-start">
            <h2 className="mb-[18px] text-[13px] font-semibold uppercase tracking-[0.08em] text-[rgba(248,247,243,0.52)]">
              Programs
            </h2>
            <Link className={footerLinkClassName} to="/academic/kindergarten">
              Kindergarten
            </Link>
            <Link className={`mt-3 ${footerLinkClassName}`} to="/academic/elementary">
              Elementary
            </Link>
            <Link className={`mt-3 ${footerLinkClassName}`} to="/academic/high-school">
              High School
            </Link>
            <Link className={`mt-3 ${footerLinkClassName}`} to="/kurikulum">
              Curriculum
            </Link>
          </div>

          <div className="flex flex-col items-start">
            <h2 className="mb-[18px] text-[13px] font-semibold uppercase tracking-[0.08em] text-[rgba(248,247,243,0.52)]">
              Contact
            </h2>
            <p className="mb-3.5 max-w-[280px] text-[14.5px] leading-[1.8] text-[rgba(248,247,243,0.55)]">
              {location.addressLines.map((line, index) => (
                <Fragment key={index}>
                  {index > 0 ? <br /> : null}
                  {line}
                </Fragment>
              ))}
            </p>
            <a className={footerLinkClassName} href={telLink(contact.phone)}>
              {contact.phone}
            </a>
            <a className={`mt-3 ${footerLinkClassName}`} href={`mailto:${contact.email}`}>
              {contact.email}
            </a>
            <Link
              to="/book-a-tour"
              className="mt-[18px] border-b border-[var(--gold)] pb-[5px] text-[14.5px] text-[var(--warm-white)] transition-colors duration-[250ms] hover:text-[var(--gold)] max-[560px]:w-full max-[560px]:text-center"
            >
              Book a Tour
            </Link>
          </div>
        </div>

        <div className="flex items-center justify-between gap-6 pt-8 text-[13px] text-[rgba(248,247,243,0.52)] max-[680px]:flex-col max-[680px]:items-start">
          <p className="m-0">&copy; Millennia World School. All rights reserved.</p>
          <div>
            <Link
              className="text-[rgba(248,247,243,0.62)] transition-colors duration-[250ms] hover:text-[var(--gold)]"
              to="/#hero"
            >
              Back to top
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
