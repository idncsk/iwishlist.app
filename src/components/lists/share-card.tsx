"use client";
import { CheckIcon, CopyIcon, DownloadIcon, MailIcon, MessageCircleIcon, QrCodeIcon, RefreshCwIcon, Share2Icon } from "lucide-react";
import QRCode from "qrcode";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { toast } from "sonner";
import { rotateShareCode } from "@/app/actions/lists";
import { FacebookIcon } from "@/components/auth/provider-icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { fmt, useI18n } from "@/i18n/client";

const noop = () => () => {};
const canNativeShare = () => typeof navigator !== "undefined" && typeof navigator.share === "function";
const isMobile = () => typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

/** Plain share links: no Facebook SDK, no tracking pixels (PRD §4.2). */
export function shareLinks(url: string, text: string, subject: string) {
  const u = encodeURIComponent(url);
  return {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
    messenger: `fb-messenger://share/?link=${u}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`,
    email: `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${text}\n\n${url}`)}`,
  };
}

export function ShareCard({
  listId,
  url,
  listName,
  occasionLabel,
  needsPassword,
  canRotate = true,
}: {
  listId: string;
  url: string;
  listName: string;
  occasionLabel: string | null;
  needsPassword: boolean;
  canRotate?: boolean;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [rotating, startRotate] = useTransition();
  const native = useSyncExternalStore(noop, canNativeShare, () => false);
  const mobile = useSyncExternalStore(noop, isMobile, () => false);

  const text = occasionLabel ? fmt(t.share.message, { name: occasionLabel }) : t.share.messageNoOccasion;
  const subject = fmt(t.share.emailSubject, { name: listName });
  const links = shareLinks(url, text, subject);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success(t.share.copied);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(t.share.copy, url);
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({ title: listName, text, url });
    } catch {
      /* user cancelled */
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline"><Share2Icon /> {t.share.shareNative}</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
        <div className="flex flex-col gap-1">
          <DialogTitle>
            {t.share.title}
          </DialogTitle>
          <DialogDescription>{t.share.hint}</DialogDescription>
          {needsPassword && <p className="text-sm font-medium">{t.share.passwordReminder}</p>}
        </div>

        <div className="flex items-center gap-2 rounded-lg border bg-muted/40 p-1.5 pl-3">
          <span className="min-w-0 flex-1 truncate font-mono text-sm" title={url}>
            {url.replace(/^https?:\/\//, "")}
          </span>
          <Button type="button" size="sm" variant="secondary" onClick={copy}>
            {copied ? <CheckIcon /> : <CopyIcon />} {t.share.copy}
          </Button>
        </div>

        <div className="grid gap-2 sm:grid-flow-col sm:auto-cols-fr">
          {native && mobile && (
            <Button type="button" size="lg" className="h-11" onClick={nativeShare}>
              <Share2Icon /> {t.share.shareNative}
            </Button>
          )}
          <Button asChild size="lg" className="h-11 bg-[#1877F2] text-white hover:bg-[#166FE5]">
            <a href={links.facebook} target="_blank" rel="noopener noreferrer">
              <FacebookIcon className="size-4" /> {t.share.facebook}
            </a>
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          {mobile && (
            <Button asChild variant="outline" size="sm">
              <a href={links.messenger}>
                <MessageCircleIcon /> {t.share.messenger}
              </a>
            </Button>
          )}
          <Button asChild variant="outline" size="sm">
            <a href={links.whatsapp} target="_blank" rel="noopener noreferrer">
              <MessageCircleIcon /> {t.share.whatsapp}
            </a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href={links.email}>
              <MailIcon /> {t.share.email}
            </a>
          </Button>
          <QrButton url={url} fileName={listName} />
          {canRotate && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
              title={t.share.rotateHint}
              disabled={rotating}
              onClick={() => {
                if (!window.confirm(t.share.rotateConfirm)) return;
                startRotate(async () => {
                  const res = await rotateShareCode(listId);
                  if (res.ok) {
                    toast.success(t.share.rotated);
                    router.refresh();
                  } else toast.error(t.common.somethingWentWrong);
                });
              }}
            >
              <RefreshCwIcon /> {t.share.rotate}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function QrButton({ url, fileName }: { url: string; fileName: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    QRCode.toDataURL(url, { width: 640, margin: 2, errorCorrectionLevel: "M" }).then((d) => alive && setDataUrl(d));
    return () => {
      alive = false;
    };
  }, [open, url]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <QrCodeIcon /> {t.share.qr}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t.share.qr}</DialogTitle>
          <DialogDescription>{t.share.qrHint}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center gap-4">
          {dataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={dataUrl} alt={url} className="size-64 rounded-lg bg-white" />
          ) : (
            <div className="size-64 animate-pulse rounded-lg bg-muted" />
          )}
          {dataUrl && (
            <Button asChild className="w-full">
              <a href={dataUrl} download={`${fileName.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase() || "wishlist"}-qr.png`}>
                <DownloadIcon /> {t.share.qrDownload}
              </a>
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
