import { ArrowRight, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Button from '@/admin/components/ui/Button';
import Modal from '@/admin/components/ui/Modal';
import { WHATS_NEW_RELEASE } from './whatsNewData';

type WhatsNewModalProps = {
  open: boolean;
  onClose: () => void;
};

export default function WhatsNewModal({ open, onClose }: WhatsNewModalProps) {
  const navigate = useNavigate();

  return (
    <Modal open={open} title="What's new in the CMS" onClose={onClose}>
      <p className="flex items-center gap-2 text-sm text-[#64748B]">
        <Sparkles size={16} className="text-[#3C50E0]" />
        {WHATS_NEW_RELEASE.version} · {WHATS_NEW_RELEASE.dateLabel}
      </p>

      <ul className="mt-4 space-y-3">
        {WHATS_NEW_RELEASE.items.map((item) => (
          <li key={item.title} className="rounded-lg border border-[#E2E8F0] p-4">
            <h3 className="text-sm font-semibold text-[#1C2434]">{item.title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-[#64748B]">{item.description}</p>

            {item.href ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate(item.href as string);
                }}
                className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-[#3C50E0] hover:underline"
              >
                {item.linkLabel ?? 'Open'}
                <ArrowRight size={14} />
              </button>
            ) : null}
          </li>
        ))}
      </ul>

      <div className="mt-5 flex justify-end">
        <Button type="button" onClick={onClose}>
          Got it
        </Button>
      </div>
    </Modal>
  );
}
