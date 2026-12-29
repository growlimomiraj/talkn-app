import Link from "next/link";
import { DocPage } from "@/lib/legal";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Terms of Use | DunyaTalk", description: "The rules for using DunyaTalk: who can join, how to behave in rooms, and what happens when someone breaks the rules.", path: "/terms" });

export default function TermsPage() {
  return (
    <DocPage title="Terms of use" updated="29 December 2026">
      <p>By using DunyaTalk you agree to these terms. If you do not agree, please do not use it.</p>

      <h2>Who can use it</h2>
      <p>You must be 13 or older, or older still if the law where you live asks for it. If you are under 18, a parent or guardian must agree to you using DunyaTalk. Keep your password to yourself: you are responsible for what happens on your account.</p>

      <h2>House rules</h2>
      <p>You will be talking with strangers from many countries. Do not:</p>
      <ul>
        <li>harass, threaten or bully anyone</li>
        <li>attack people for their race, religion, nationality, gender, sexuality or disability</li>
        <li>share sexual content, or make sexual advances after someone says no</li>
        <li>share anything that sexualises or endangers children</li>
        <li>record people, or share what they said, without their agreement</li>
        <li>post someone else&apos;s private information, or pretend to be someone else</li>
        <li>spam, advertise, run scams or ask people for money</li>
        <li>break the law, or try to break, overload or get around the limits of the site</li>
      </ul>

      <h2>Reports and bans</h2>
      <p>Hosts can mute and remove people from their rooms. You can block or report anyone from their profile. Moderators can delete messages, close rooms and ban accounts that break these rules, without warning when it is serious. If you think we got it wrong, <Link className="link" href="/contact">contact us</Link>.</p>

      <h2>What you post</h2>
      <p>What you say and write stays yours. You let us store it and show it to others as needed to run DunyaTalk. You are responsible for it.</p>

      <h2>The service</h2>
      <p>DunyaTalk is free and offered as it is. It may be slow, change, or be unavailable, and we cannot promise that calls always connect. We do not check who people are, and we are not responsible for what other people say or do. Take care before sharing personal details or meeting anyone. As far as the law allows, we are not liable for losses from using DunyaTalk. Nothing here removes rights that the law gives you.</p>

      <h2>Leaving</h2>
      <p>You can delete your account from your profile at any time. The <Link className="link" href="/privacy">privacy policy</Link> says what is removed.</p>

      <h2>Changes</h2>
      <p>If these terms change, we update this page and the date at the top. Using DunyaTalk after that means you accept the new terms.</p>
    </DocPage>
  );
}
