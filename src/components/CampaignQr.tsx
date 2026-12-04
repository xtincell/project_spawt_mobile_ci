import qr from "qrcode-generator";
import { useMemo } from "react";
import { type Entry, publicPilotLink } from "../lib/pilot-entry";

export function CampaignQr({ entry, size, alt }: { entry: Entry; size: number; alt: string }) {
  const link = publicPilotLink(entry);
  const src = useMemo(() => {
    const image = qr(0, "M");
    image.addData(link, "Byte");
    image.make();
    return image.createDataURL(4, 16);
  }, [link]);
  return <img src={src} width={size} height={size} alt={alt} loading="lazy" />;
}
