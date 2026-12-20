import Link from "next/link";
import { SiteFooter } from "@/src/components/footer";

export const metadata = {
  title: "Privacy Policy",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-[radial-gradient(ellipse_at_15%_0%,rgba(99,133,255,0.11),transparent_42%),radial-gradient(ellipse_at_90%_100%,rgba(155,123,255,0.08),transparent_36%)] px-4 py-7 min-[561px]:px-6 min-[561px]:py-16">
      <article className="w-full max-w-[780px] rounded-[18px] border border-white/10 bg-[linear-gradient(145deg,rgba(18,28,48,0.96),rgba(12,19,34,0.98))] p-[clamp(28px,6vw,58px)] shadow-[0_28px_90px_rgba(0,0,0,0.3)] min-[561px]:rounded-[24px]">
        <Link className="mb-[35px] inline-flex text-[13px] font-bold text-[#bdc9df] transition duration-200 hover:-translate-x-[3px] hover:text-white min-[561px]:mb-11" href="/">← Back to home</Link>
        <span className="mb-3 block text-[11px] font-extrabold tracking-[0.14em] text-[#9b7bff]">CEO JACK LEARNING HUB</span>
        <h1 className="mb-3 text-[clamp(38px,7vw,60px)] tracking-[-0.045em]">Privacy Policy</h1>
        <p className="max-w-[560px] text-[clamp(16px,2.5vw,19px)] leading-[1.65] text-[#b6c0d2]">This page explains what information the Learning Hub uses, why it is used, and what choices you have.</p>
        <p className="mt-[14px] text-[13px] text-[#8491aa]">Last updated: <time dateTime="2026-11-01">1 November 2026</time></p>
        <div className="mt-[30px] rounded-[14px] border border-white/[0.08] bg-white/[0.025] p-[18px] min-[561px]:px-6 min-[561px]:py-[22px] [&_a]:text-[#b8a5ff] [&_a]:underline [&_a]:underline-offset-[3px] [&_h2]:mb-[10px] [&_h2]:text-[clamp(18px,2.5vw,22px)] [&_h2]:leading-[1.4] [&_h2]:tracking-[-0.02em] [&_h2]:text-[#f0f3fb] [&_li]:text-[15px] [&_li]:leading-[1.8] [&_li]:marker:text-[#9b7bff] [&_p]:mb-[14px] [&_p]:text-[15px] [&_p]:leading-[1.85] [&_p]:text-[#a7b1c7] [&_section+section]:mt-7 [&_section+section]:border-t [&_section+section]:border-white/[0.08] [&_section+section]:pt-6 [&_strong]:text-[#e7ebf8] [&_ul]:my-0 [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-3 [&_ul]:pl-[22px] [&_.legal-related]:mt-7 [&_.legal-related]:border-t [&_.legal-related]:border-white/[0.08] [&_.legal-related]:pt-5">
          <section aria-labelledby="privacy-controller">
            <h2 id="privacy-controller">1. Who is responsible</h2>
            <p>CEO JACK LEARNING HUB operates this website. For privacy questions or requests, contact <a href="mailto:support@ceojacklearninghub.com">support@ceojacklearninghub.com</a>. We are based in Uganda and aim to handle personal information in line with applicable data protection law, including Uganda’s <a href="https://ict.go.ug/ims/public/site/documents/Data-Protection-and-Privacy-Act-2019.pdf" target="_blank" rel="noreferrer">Data Protection and Privacy Act, 2019</a>.</p>
          </section>
          <section aria-labelledby="privacy-information">
            <h2 id="privacy-information">2. Information the site uses</h2>
            <ul>
              <li><strong>Account:</strong> when Supabase is configured, your email address and the name you provide are processed by Supabase Auth to create and secure your account. The website does not store your raw password. Account access is disabled when the service is not configured.</li>
              <li><strong>Onboarding:</strong> when Supabase is configured, your learning level, broad age group, interests and goals are saved to your account in the Learning Hub database. Without Supabase, these choices are saved in this browser for the local demo.</li>
              <li><strong>Lesson progress:</strong> when Supabase is configured, your sample lesson completion and score are saved to your account. Without Supabase, completion is saved in this browser.</li>
              <li><strong>AI companion and memory:</strong> if live AI is enabled, your prompt and recent conversation context are sent to our server and OpenAI to generate a reply. If OpenAI is unavailable, the request may be retried through Groq. JACK AI also saves a short summary of recent learning conversations to your account to help personalize later replies. Avoid sharing personal, sensitive or confidential information.</li>
              <li><strong>AI chat history and work plans:</strong> signed-in learners’ recent conversations are saved in the Learning Hub database and synced across signed-in devices until the learner deletes them. JACK AI’s saved learning memory is stored with the account profile and can be cleared from JACK AI. Work plans remain in local browser storage on the device you use.</li>
              <li><strong>Voice input:</strong> dictation uses speech recognition provided by your browser or device. Its handling of audio or speech data is governed by that provider’s privacy terms.</li>
              <li><strong>Contact:</strong> when you submit the contact form, your name, email address, subject and message are sent to CEO JACK LEARNING HUB through Resend so we can respond. Contact messages are delivered to the relevant support or general enquiries inbox and are not stored in the Learning Hub database. Do not include passwords or other sensitive information.</li>
            </ul>
          </section>
          <section aria-labelledby="privacy-purpose">
            <h2 id="privacy-purpose">3. Why we use it</h2>
            <p>Information is used to authenticate you, display your selected learning path and progress, respond to AI requests when enabled, and help you contact us. With Supabase configured, your profile and lesson progress are associated with your account and can be loaded on another device after you sign in.</p>
          </section>
          <section aria-labelledby="privacy-storage">
            <h2 id="privacy-storage">4. Storage, providers and retention</h2>
            <p>When Supabase is configured, Supabase Auth processes account credentials and the Learning Hub database stores your profile, lesson progress, AI conversation history and a short AI learning-memory summary. Supabase may process this information on our behalf under its service terms. When Supabase is not configured, profile and lesson details use this browser’s local storage. AI work plans remain in local storage. If live AI is enabled, your prompt and recent chat context are sent to our server and OpenAI; if OpenAI is unavailable, a request may be retried through Groq. Those providers process requests under their own service terms. Contact form submissions are sent through Resend and delivered to our relevant email inbox; the Learning Hub does not save them to its database. Messages may remain in the receiving inbox and email provider systems as part of ordinary email handling. Website hosting may also process basic technical information needed to deliver and protect the service. Contact us to request account-data access or deletion; self-service account deletion and data export are not yet available.</p>
          </section>
          <section aria-labelledby="privacy-sharing">
            <h2 id="privacy-sharing">5. When information is shared</h2>
            <p>We do not sell personal information. Information is shared only when needed to provide a feature you request (such as sending an AI prompt to OpenAI or, as a backup, Groq), to operate and secure the website through service providers, or when disclosure is required by law.</p>
          </section>
          <section aria-labelledby="privacy-children">
            <h2 id="privacy-children">6. Children and young learners</h2>
            <p>The site is intended for learners, including young people. A parent or guardian should review the site and give permission before a child’s personal information is submitted. The Learning Hub does not currently verify a parent or guardian’s consent. Do not create an account or submit a child’s personal information until the required parent or guardian permission has been obtained. Parents or guardians can contact us with questions or requests about a child’s information.</p>
          </section>
          <section aria-labelledby="privacy-rights">
            <h2 id="privacy-rights">7. Your choices and requests</h2>
            <p>You can delete individual or all saved AI conversations and clear JACK AI’s saved learning memory from JACK AI. Your work plan can also be deleted there. In local-demo mode, clear profile and progress from your browser storage. For account profile and progress data, or to request account deletion, email <a href="mailto:support@ceojacklearninghub.com">support@ceojacklearninghub.com</a>. Under applicable law, you may request access, correction or deletion where those rights apply. We may need to verify your identity before responding. You can also raise a concern with Uganda’s Personal Data Protection Office.</p>
          </section>
          <section aria-labelledby="privacy-security">
            <h2 id="privacy-security">8. Security</h2>
            <p>We take reasonable steps to protect the service, but no website or browser storage can be guaranteed completely secure. Do not use a shared device without signing out of your browser profile, and do not put passwords or sensitive personal information in contact messages or AI chats.</p>
          </section>
          <section aria-labelledby="privacy-changes">
            <h2 id="privacy-changes">9. Changes to this policy</h2>
            <p>We will update this page when the website’s data practices change, including when new account, analytics or other data services are enabled. This includes changes to our use of cookies and advertising services.</p>
          </section>
          <section aria-labelledby="privacy-cookies">
            <h2 id="privacy-cookies">10. Cookies</h2>
            <p>This site stores your cookie and advertising choice in your browser so it can remember whether you accepted or declined. You can clear this choice by clearing this site’s local storage in your browser settings.</p>
          </section>
          <section aria-labelledby="privacy-adsense">
            <h2 id="privacy-adsense">11. Google AdSense</h2>
            <p>We may use Google AdSense to display advertisements. Google and its partners may use cookies or similar technologies to serve, measure and personalize ads, subject to your choice and applicable settings. Learn more in <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noreferrer">Google’s advertising policies</a>.</p>
          </section>
          <section aria-labelledby="privacy-third-party-ads">
            <h2 id="privacy-third-party-ads">12. Third-party ads</h2>
            <p>Advertisements may be provided by Google and its advertising partners. Those third parties may collect or receive information from your browser as described in their own privacy policies. We do not control third-party ad technologies.</p>
          </section>
          <section aria-labelledby="privacy-ad-choices">
            <h2 id="privacy-ad-choices">13. Your advertising choices</h2>
            <p>You can accept or decline advertising preferences using the site’s cookie banner. To review or change Google’s personalized advertising settings, visit <a href="https://www.google.com/settings/ads" target="_blank" rel="noreferrer">Google Ad Settings</a>.</p>
          </section>
          <section aria-labelledby="privacy-contact">
            <h2 id="privacy-contact">14. Contact</h2>
            <p>For a privacy question or request, email <a href="mailto:support@ceojacklearninghub.com">support@ceojacklearninghub.com</a> or visit our <Link href="/contact">contact page</Link>. You may also contact Uganda’s <a href="https://pdpo.go.ug/" target="_blank" rel="noreferrer">Personal Data Protection Office</a>.</p>
          </section>
          <p className="legal-related">See also our <Link href="/terms">Terms of Use</Link>.</p>
        </div>
      </article>
      <SiteFooter />
    </main>
  );
}
