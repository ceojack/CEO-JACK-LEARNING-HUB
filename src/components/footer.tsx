import Link from "next/link";
import { getWorldYear } from "@/src/utils/world-time";
import Image from "next/image";
import { SocialLinks } from "@/src/components/social-links";

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "Education", href: "/education" },
  { label: "Digital Skills", href: "/digital-skills" },
  { label: "Entrepreneurship", href: "/entrepreneurship" },
  { label: "CEO JACK AI", href: "/ai" },
  { label: "Services", href: "/services" },
  { label: "How It Works", href: "/how-it-works" },
  { label: "Blog", href: "/blog" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
  { label: "Get Started", href: "/get-started" },
];

export function SiteFooter() {
  return (
    <footer className="w-full border-t border-white/10 bg-[#0b1220] pb-5 pt-[34px] text-left text-[#a8b2c6] min-[601px]:pt-[46px] [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-[3px] [&_a:focus-visible]:outline-[#b6a5ff]">
      <div className="mx-auto grid w-[min(1180px,calc(100%-2rem))] grid-cols-1 items-start gap-7 min-[861px]:grid-cols-[minmax(190px,0.8fr)_minmax(0,1.8fr)] min-[861px]:gap-12">
        <div>
          <Link href="/" className="inline-flex items-center gap-[11px] text-[#f4f6fc] no-underline">
            <Image src="/assets/images/logo1.webp" alt="" className="h-10 w-10 object-contain" width={40} height={40} />
            <span className="grid gap-1">
              <strong className="text-[14px] tracking-[0.06em]">CEO JACK</strong>
              <small className="text-[10px] font-bold tracking-[0.16em] text-[#8794aa]">LEARNING HUB</small>
            </span>
          </Link>
          <p className="mb-[6px] mt-3 text-[14px] text-[#a8b2c6]">Learn. Create. Develop.</p>
          <div className="mt-2 grid justify-items-start gap-1"><span className="text-[10px] font-bold tracking-[0.04em] text-[#a8b2c6]">General enquiries</span><a className="text-[13px] text-[#8794aa] underline-offset-[3px] hover:text-white hover:underline" href="mailto:info@ceojacklearninghub.com">info@ceojacklearninghub.com</a></div>
        </div>
        <div className="grid grid-cols-1 gap-6 min-[601px]:grid-cols-[minmax(0,1fr)_auto] min-[601px]:items-start min-[601px]:gap-[34px]">
          <nav className="grid grid-cols-2 content-start gap-x-[22px] gap-y-3 min-[601px]:grid-cols-3 [&_h2]:col-span-full [&_h2]:mb-0.5 [&_h2]:text-[14px] [&_h2]:font-bold [&_h2]:text-[#edf1fa] [&_a]:text-[13px] [&_a]:text-[#a8b2c6] [&_a]:no-underline [&_a]:transition-colors [&_a:hover]:text-white [&_a:hover]:underline [&_a:hover]:underline-offset-[3px]" aria-label="Quick links">
            <h2>Quick links</h2>
            {quickLinks.map((link) => <Link href={link.href} key={link.href}>{link.label}</Link>)}
          </nav>
          <div>
            <h2 className="mb-0.5 text-[14px] font-bold text-[#edf1fa]">Follow CEO JACK LEARNING HUB</h2>
            <SocialLinks variant="footer" includeWhatsApp />
          </div>
        </div>
      </div>
      <div className="mx-auto mt-[26px] flex w-[min(1180px,calc(100%-2rem))] flex-col gap-3 border-t border-white/[0.08] pt-[18px] text-[12px] text-[#8794aa] min-[601px]:mt-[34px] min-[601px]:flex-row min-[601px]:items-center min-[601px]:justify-between min-[601px]:gap-[18px]">
        <span>© {getWorldYear()} CEO JACK LEARNING HUB. All rights reserved.</span>
        <span className="flex gap-5 [&_a]:text-[13px] [&_a]:text-[#a8b2c6] [&_a]:underline-offset-[3px] [&_a:hover]:text-white [&_a:hover]:underline"><Link href="/privacy">Privacy Policy</Link><Link href="/terms">Terms of Use</Link></span>
      </div>
    </footer>
  );
}
