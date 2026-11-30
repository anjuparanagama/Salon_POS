import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { ArrowRight, Check, Copy, ExternalLink, Lock, Sparkles } from "lucide-react";
import Modal from "../../../../components/modal";
import type { ShareProductsModalProps } from "../../../../interface/product.types";
import { Button } from "../../../../components/button";
import { SHARE_WEB_URL } from "../../../../config/api.config";
import { sharedWebService } from "../../../../services/shared-web.service";
import { useSubscription } from "../../../../context/use-subscription";

const DEFAULT_SLUG = "sribees";

function getCachedSlug(): string {
  try {
    const raw = localStorage.getItem("sribees_shared_web_settings");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.slug) return String(parsed.slug);
    }
  } catch {
    // ignore
  }
  return DEFAULT_SLUG;
}

export function ShareProductsModal({
  isOpen,
  onClose,
  shareUrl,
}: ShareProductsModalProps) {
  const navigate = useNavigate();
  const { hasFeature, activePlan } = useSubscription();
  const isFeatureLocked =
    !hasFeature("share product catalog") && !hasFeature("shared web");
  const [copied, setCopied] = useState(false);
  const [slug, setSlug] = useState<string>(getCachedSlug);

  useEffect(() => {
    if (!isOpen || shareUrl || isFeatureLocked) return;
    let mounted = true;
    sharedWebService
      .getSharedWebSettings()
      .then((settings) => {
        if (mounted && settings?.slug) {
          setSlug(settings.slug);
        }
      })
      .catch(() => {
        // keep cached/default slug
      });
    return () => {
      mounted = false;
    };
  }, [isOpen, shareUrl]);

  const resolvedUrl = shareUrl || `${SHARE_WEB_URL}/products/${slug}`;

  // Uses SHARE_WEB_URL configured from .env (VITE_SHARE_WEB_URL)
  const openUrl = resolvedUrl.startsWith("http")
    ? resolvedUrl.replace(/^https?:\/\/[^/]+/, SHARE_WEB_URL)
    : `${SHARE_WEB_URL}${resolvedUrl.startsWith("/") ? "" : "/"}${resolvedUrl}`;

  const handleCopy = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(openUrl);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = openUrl;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const facebookShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(openUrl)}`;
  const whatsappShareUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(
    `Check out our Salon Products Catalog: ${openUrl}`,
  )}`;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Share Product Catalog"
      size="sm"
    >
      {isFeatureLocked ? (
        <div className="flex flex-col items-center justify-center py-4 px-2 text-center space-y-4">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#D81B60] to-pink-400 text-white shadow-lg shadow-pink-500/25">
            <Lock className="size-7" />
          </div>
          <div className="space-y-1.5 max-w-xs">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-pink-100/70 border border-pink-200 text-[#D81B60] text-[11px] font-bold">
              <Sparkles className="size-3" />
              <span>Feature Locked</span>
            </div>
            <h3 className="text-base font-extrabold text-slate-900">
              Share Product Catalog Not Included
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Sharing your public product catalog link is not enabled on your current plan (
              <span className="font-semibold text-primary">{activePlan?.name || "Starter"}</span>
              ). Upgrade your package to unlock public catalog sharing.
            </p>
          </div>
          <div className="flex items-center gap-2.5 pt-1">
            <Button
              type="button"
              onClick={() => {
                onClose();
                navigate("/packages");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D81B60] to-[#E91E63] px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-pink-500/25 hover:opacity-95 transition cursor-pointer"
            >
              <span>Upgrade Package</span>
              <ArrowRight className="size-3.5" />
            </Button>
            <Button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Close
            </Button>
          </div>
        </div>
      ) : (
      <div className="flex flex-col py-1">
        {/* Header statement */}
        <p className="text-xs sm:text-sm font-bold text-primary tracking-tight">
          Share Your All Products with this Link
        </p>

        {/* Link & Copy Box */}
        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-primary-lighter/25 p-2 sm:p-2.5 transition focus-within:border-primary">
          <a
            href={openUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Click to open salon web catalog"
            className="truncate font-mono text-xs text-primary hover:text-primary-dark underline decoration-dotted underline-offset-2 select-all pl-1 transition flex items-center gap-1 group"
          >
            <span className="truncate">{openUrl}</span>
            <ExternalLink className="size-3 shrink-0 opacity-70 group-hover:opacity-100 transition-opacity" />
          </a>

          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href={openUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-primary/30 bg-white px-2.5 py-2 text-xs font-semibold text-primary transition-all hover:bg-primary-lighter/40 cursor-pointer shadow-2xs active:scale-95"
              title="Open public website in new tab"
            >
              <ExternalLink className="size-3.5" />
              <span>Open</span>
            </a>

            <Button
              type="button"
              onClick={handleCopy}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white transition-all cursor-pointer shrink-0 shadow-xs active:scale-95 ${
                copied
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-primary hover:bg-primary-dark shadow-primary/20"
              }`}
            >
              {copied ? (
                <>
                  <Check className="size-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="size-3.5" />
                  <span>Copy</span>
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Social Share Section */}
        <div className="mt-6 flex flex-col items-center justify-center">
          <p className="text-xs text-slate-500 font-medium">
            Share this link via social media
          </p>

          <div className="mt-3.5 flex items-center justify-center gap-4">
            {/* Facebook Button */}
            <a
              href={facebookShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on Facebook"
              className="flex size-10 items-center justify-center rounded-full bg-[#1877F2] text-white shadow-xs transition-transform hover:scale-110 hover:shadow-md cursor-pointer"
            >
              <svg className="size-5 fill-current" viewBox="0 0 24 24">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
            </a>

            {/* WhatsApp Button */}
            <a
              href={whatsappShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on WhatsApp"
              className="flex size-10 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xs transition-transform hover:scale-110 hover:shadow-md cursor-pointer"
            >
              <svg className="size-5 fill-current" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
            </a>
          </div>
        </div>
      </div>
      )}
    </Modal>
  );
}

export default ShareProductsModal;
