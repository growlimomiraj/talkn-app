import Link from "next/link";
import { AnalyticsChoice } from "@/lib/analytics";
import { DocPage } from "@/lib/legal";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Privacy Policy | DunyaTalk", description: "What DunyaTalk stores about you, why, and how to delete it.", path: "/privacy" });

export default function PrivacyPage() {
  return (
    <DocPage title="Privacy policy" updated="29 December 2026">
      <p>DunyaTalk runs live voice rooms for language practice at dunyatalk.com. This page says what we store, why, and how to remove it.</p>

      <h2>Voice</h2>
      <p>We do not record or store what you say. Sound travels directly between the browsers of the people in a room, encrypted. When a direct connection is not possible it passes through a relay server, still encrypted.</p>
      <p>A direct connection means the browsers of people in your room can see your IP address, which can hint at your rough location.</p>

      <h2>What we store</h2>
      <ul>
        <li><b>Account:</b> your display name, and if you sign up, your email address and a scrambled (hashed) password. We cannot read your password.</li>
        <li><b>Profile:</b> the country, languages and short text you choose to add. Anyone can see these.</li>
        <li><b>Connections:</b> who you follow and block, your notifications, and when you were last online.</li>
        <li><b>Private messages:</b> kept so you can read them later. They are not end-to-end encrypted. We look at them only when needed for safety, to fix a fault, or when the law requires it.</li>
        <li><b>Lounge messages:</b> public, and kept until deleted.</li>
        <li><b>Room chat:</b> held only while the room is open, then gone.</li>
        <li><b>Reports and contact messages:</b> what you write, and who it is about.</li>
        <li><b>IP address:</b> used in memory to limit abuse. If an account is banned, a scrambled form of its address is kept for up to 7 days to stop new accounts.</li>
      </ul>
      <p>We use this to run the service, keep it safe and see what to improve. We do not sell it, and we do not show ads.</p>

      <h2 id="cookies">Cookies</h2>
      <p>One cookie, named tk, keeps you logged in for up to 90 days. The site needs it.</p>
      <p>With analytics on, Google Analytics sets its own cookies (names starting with _ga) and tells us which pages and features are used. We do not send it your name, email or messages. In Europe and the UK it stays off until you allow it. Anywhere, you can change your choice here:</p>
      <AnalyticsChoice />

      <h2>Companies that help us run DunyaTalk</h2>
      <ul>
        <li><b>Render</b> runs the site, and <b>Turso</b> stores the database, both in the United States.</li>
        <li><b>Metered</b> relays calls that cannot connect directly.</li>
        <li><b>Google</b> provides analytics and helps browsers find each other for a call.</li>
        <li><b>Resend</b> delivers password reset emails, when you ask for one.</li>
        <li><b>Anthropic</b> writes the replies of Dunya and Tanisha, our AI practice partners.</li>
      </ul>

      <h2>The AI practice partners</h2>
      <p>Dunya and Tanisha are AI, not people, and are always marked as AI. When they answer, the recent messages in that room&apos;s chat are sent to Anthropic so it can write the reply. Your voice is never sent to them: they only see words typed in the chat, or the words your browser hears while you have Talk to AI switched on. In Chrome and Edge, the browser turns that speech into text with its maker&apos;s speech service. A room&apos;s host can switch the AI partners off in the room settings.</p>

      <h2>How long we keep it, and deleting it</h2>
      <p>We keep your account until you delete it. Open your profile and choose <b>Delete account</b>. That removes your account, profile, connections, private messages (for the other person too), lounge messages and reports straight away. Copies in our database provider&apos;s backups may last a little longer.</p>
      <p>You can edit your profile at any time. To get a copy of your data, correct it, object to how we use it, or ask anything else, <Link className="link" href="/contact">contact us</Link>. Depending on where you live, you may also complain to your data protection authority.</p>

      <h2>Age</h2>
      <p>DunyaTalk is for people aged 13 and over. If you think someone younger is using it, report them or contact us, and we will delete the account.</p>

      <h2>Changes</h2>
      <p>If this policy changes, we update this page and the date at the top.</p>
    </DocPage>
  );
}
