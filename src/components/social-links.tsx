import type { IconType } from "react-icons";
import {
  SiInstagram,
  SiTiktok,
  SiWhatsapp,
  SiX,
  SiYoutube,
} from "react-icons/si";
import { FaLinkedinIn } from "react-icons/fa6";

// Instagram is the exact URL supplied for this update; the other profiles come from the existing footer.
export const SOCIAL_URLS = {
  Instagram: "https://www.instagram.com/ceojacklearninghub?avpt=MXMwdDI0NHB0N2d2OQ==",
  YouTube: "https://www.youtube.com/@ceojacklearninghub",
  TikTok: "https://www.tiktok.com/@ceojacklearninghub",
  X: "https://x.com/ceojackhub",
  LinkedIn: "https://www.linkedin.com/in/ceojacklearninghub",
} as const;

const socialItems: { name: string; href: string; color: string; icon: IconType }[] = [
  { name: "Instagram", href: SOCIAL_URLS.Instagram, color: "#e4405f", icon: SiInstagram },
  { name: "YouTube", href: SOCIAL_URLS.YouTube, color: "#ff0033", icon: SiYoutube },
  { name: "TikTok", href: SOCIAL_URLS.TikTok, color: "#ffffff", icon: SiTiktok },
  { name: "X", href: SOCIAL_URLS.X, color: "#ffffff", icon: SiX },
  { name: "LinkedIn", href: SOCIAL_URLS.LinkedIn, color: "#0a66c2", icon: FaLinkedinIn },
];

const whatsappItem = {
  name: "WhatsApp Channel",
  href: "https://whatsapp.com/channel/0029Vb9OZH84o7qN66Noxx1t",
  color: "#25d366",
  icon: SiWhatsapp,
};

type SocialLinksProps = {
  variant?: "header" | "footer";
  includeWhatsApp?: boolean;
};

export function SocialLinks({ variant = "header", includeWhatsApp = false }: SocialLinksProps) {
  const links = includeWhatsApp ? [...socialItems, whatsappItem] : socialItems;
  const isHeader = variant === "header";

  const linksMarkup = (
    <div className={`flex flex-wrap items-center ${isHeader ? "gap-1.5" : "gap-2.5"}`}>
      {links.map(({ name, href, color, icon: Icon }) => (
        <a
          className={`grid place-items-center rounded-xl border border-white/15 bg-white/[0.04] transition duration-150 hover:-translate-y-0.5 hover:border-[#9b7bff]/65 hover:bg-[#9b7bff]/[0.13] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#b6a5ff] ${isHeader ? "size-8" : "size-[42px]"}`}
          style={{ color, ...(name === "TikTok" ? { filter: "drop-shadow(1px 0 #25f4ee) drop-shadow(-1px 0 #fe2c55)" } : {}) }}
          href={href}
          key={name}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`CEO JACK on ${name}`}
          title={name}
        >
          <Icon aria-hidden="true" className={isHeader ? "size-[17px]" : "size-[19px]"} />
        </a>
      ))}
    </div>
  );

  // Use a group in the header so these links do not become nested navigation landmarks.
  return isHeader ? (
    <div role="group" aria-label="CEO JACK social links">{linksMarkup}</div>
  ) : (
    <nav aria-label="Social media">{linksMarkup}</nav>
  );
}
