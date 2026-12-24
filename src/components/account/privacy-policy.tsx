import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/brand/logo";
import { CONTACT, MIN_AGE, POLICY } from "@/lib/consent";

/**
 * The privacy policy. It has to stay true to the code: when something new is stored, shared or
 * kept for longer, change it here, and the dates in lib/consent.ts. "Privacy" in README.md says more.
 */

const link = "font-medium text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent";
const Mail = () => <a href={`mailto:${CONTACT}`} className={link}>{CONTACT}</a>;
const Out = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} target="_blank" rel="noreferrer" className={link}>{children}</a>;

function Part({ title, children }: { title: string; children: ReactNode }) {
  return <section className="grid gap-4"><h2 className="mt-6 text-lead">{title}</h2>{children}</section>;
}
const List = ({ children }: { children: ReactNode }) => <ul className="grid list-disc gap-2 pl-5 marker:text-muted">{children}</ul>;

/** Names with what belongs to them. A table would not fit a phone. */
function Terms({ items }: { items: [ReactNode, ReactNode, ReactNode?][] }) {
  return (
    <dl className="divide-y divide-line rounded-group border border-line bg-surface text-body">
      {items.map(([name, what, why], i) => (
        <div key={i} className="px-4 py-3.5 sm:px-5">
          <dt className="font-medium">{name}</dt>
          <dd className="mt-0.5">{what}</dd>
          {why && <dd className="mt-0.5 text-support text-muted">{why}</dd>}
        </div>
      ))}
    </dl>
  );
}

export function PrivacyPolicy() {
  const date = new Date(`${POLICY}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <main className="mx-auto w-full max-w-[42rem] px-page pb-20 pt-[max(1.25rem,env(safe-area-inset-top))] md:pt-10">
      <Link href="/" aria-label="NIYYAH home" className="flex min-h-11 w-fit items-center rounded-control text-accent"><Wordmark className="h-9 w-24" /></Link>
      <h1 className="mt-8 text-title">Privacy policy</h1>
      <p className="mt-1 text-muted">In effect from {date}</p>
      <div className="mt-6 grid gap-4 text-reading">
        <p>NIYYAH helps you keep track of prayer, Quran, fasting, habits and goals. Those records are personal and can reveal your religion, so we collect only what the app needs. We do not sell your information, show ads or use tracking or analytics tools.</p>
        <p>NIYYAH is run by Adib Ahmed in Ontario, Canada (“we”). Adib Ahmed is responsible for privacy and can be reached at <Mail />.</p>

        <Part title="What we collect and why">
          <Terms items={[
            ["Account", "Email address, password (stored only in scrambled form), sign-in times, and when you agreed to this policy", "To sign you in and send confirmation and password emails"],
            ["Profile", "The name you choose, your Quran target and Hijri date adjustment", "To set the app up for you"],
            ["Worship records", "Prayers, Quran pages, dhikr, sunnah habits, fasts, Taraweeh and days marked exempt", "To show your days, streaks and progress"],
            ["Personal records", "Daily intentions, goals, deadlines and personal habits", "To show and organise them"],
            ["Learn", "Articles you saved, how far you read, and mistakes you report", "To keep your place and correct articles"],
            ["Circles", "Memberships, challenges, check-ins, reflections, posts, comments, reactions, invitations and reports", "To run the groups you join"],
            ["Technical records", "IP address, browser type, pages requested and errors", "To keep NIYYAH secure and working"],
          ]} />
          <p>If you mark a day as exempt, we do not ask why. Everything you record is optional.</p>
          <p><strong className="font-medium">Your consent.</strong> Prayer, fasting and similar records are sensitive information. We use them only with your consent, and only to provide NIYYAH to you. You can withdraw consent at any time by erasing your data or deleting your account in Settings.</p>
        </Part>

        <Part title="What stays on your device">
          <List>
            <li><strong className="font-medium">Without an account</strong>, your worship and personal records stay in your browser and are not sent to us.</li>
            <li><strong className="font-medium">Your location</strong> is used to calculate prayer times and never leaves your device. If you allow location access, it is rounded to about one kilometre.</li>
            <li><strong className="font-medium">With an account</strong>, a copy of your records is kept on your device so the app opens quickly. Signing out removes that copy.</li>
            <li><strong className="font-medium">Cookies</strong> are used only to keep you signed in. Your browser also stores display settings and, until you use it, a Circle invitation you opened.</li>
          </List>
        </Part>

        <Part title="What people in your Circles can see">
          <p>Nothing you record elsewhere in NIYYAH is shared with a Circle. Being in a Circle, or joining a challenge about worship, can itself tell other members something about your religious practice.</p>
          <p>All members can see:</p>
          <List>
            <li>the name you use in that Circle, your role and when you joined</li>
            <li>challenges you start, and that you joined a challenge, even if your check-ins are private</li>
            <li>your posts, comments, reactions and any milestone you choose to share</li>
          </List>
          <p>You choose what each check-in shows. New members start with private.</p>
          <Terms items={[
            ["Private", "The Circle sees nothing."],
            ["Only that you met a goal", "The Circle sees that you met a goal, but not which one, with any message you add."],
            ["Shared", "The Circle sees the challenge, your progress and any message you add."],
          ]} />
          <p>Reflections you add to a check-in are never shown to other members, whichever setting you choose.</p>
          <p><strong className="font-medium">The people who run a Circle</strong> (its creator and moderators) can also see requests to join, email addresses that were invited, people who were removed, and reports. They are not told who sent a report, and a report about them is not shown to them.</p>
          <p><strong className="font-medium">Listed Circles.</strong> If the creator lists a Circle, anyone with an account can see its name, description, purpose and number of members.</p>
          <p><strong className="font-medium">Inviting by email.</strong> If you invite someone by email address, we store the address to match it to their account. We do not email them or tell you whether they have an account. The invitation works for 14 days, and we delete the address within about a day after that.</p>
          <p><strong className="font-medium">Blocking.</strong> You and someone you block stop seeing each other’s posts, comments and reactions. You may still see each other’s names in a Circle you share.</p>
          <p>Other members can copy or remember what you share, and we cannot undo that.</p>
        </Part>

        <Part title="Who else handles your information">
          <p>We use these companies to run NIYYAH:</p>
          <Terms items={[
            [<Out key="s" href="https://supabase.com/privacy">Supabase</Out>, "Accounts and database", "Handles everything saved to your account, and technical records"],
            [<Out key="v" href="https://vercel.com/legal/privacy-policy">Vercel</Out>, "Hosts the website", "Handles technical records and your sign-in cookie, but not your worship records"],
            [<Out key="b" href="https://www.brevo.com/legal/privacypolicy/">Brevo</Out>, "Sends account emails", "Handles your email address and the message"],
          ]} />
          <p>Your account data is stored in the United States (Oregon). These companies may also handle information in other countries. Authorities in those countries, including the United States, may be able to request it under local law.</p>
          <p>We otherwise share information only if the law requires it, to protect someone from serious harm, or if NIYYAH changes owner. We would tell you before a new owner takes over your information.</p>
        </Part>

        <Part title="Who at NIYYAH can see your information">
          <p>Your records are encrypted on their way to us, but not in a way that hides them from the people who run NIYYAH. The people who manage the database could technically see them, including private check-ins and reflections. We look only when needed to fix a problem, handle a report, answer your request or meet a legal duty.</p>
        </Part>

        <Part title="How long we keep it">
          <p>We keep your records until you delete them or your account.</p>
          <List>
            <li><strong className="font-medium">Erase my data</strong>, in Settings, deletes your records and takes you out of your Circles, but keeps your account.</li>
            <li><strong className="font-medium">Delete my account</strong>, in Settings, deletes your account, your records and what you wrote in Circles.</li>
            <li><strong className="font-medium">Leaving a Circle</strong> deletes your check-ins, posts, comments and reactions there.</li>
          </List>
          <p>Some things last longer:</p>
          <List>
            <li>A Circle you created passes to another member, and challenges you started stay without your name. A Circle with no members left is deleted.</li>
            <li>Words that someone reported stay in the report, along with what the reporter wrote, even after the original is deleted. Deleting your account removes its link to the report. We delete reports 12 months after they are closed.</li>
            <li>If you were permanently removed from a Circle, it keeps your name on its list until you are let back in, you delete your account or the Circle is deleted.</li>
            <li>If someone blocked you, your name stays on their list until they unblock you or either account is deleted.</li>
            <li>Notifications are deleted after 60 days.</li>
            <li>Backup copies are deleted within 30 days.</li>
            <li>We can see technical records for up to 7 days. Our providers may keep their own security records longer.</li>
          </List>
        </Part>

        <Part title="Your choices and rights">
          <p>You can see and change most of your information in the app. You can also email <Mail /> to:</p>
          <List>
            <li>get a copy of your information</li>
            <li>correct or delete it</li>
            <li>withdraw your consent, or object to how we use it</li>
            <li>ask a question or make a complaint</li>
          </List>
          <p>We answer within 30 days and may first check that the account is yours. You can also complain to your privacy regulator. In Canada, that is the <Out href="https://www.priv.gc.ca/en/">Office of the Privacy Commissioner</Out>.</p>
          <p><strong className="font-medium">If you are in the UK or EU,</strong> we rely on your explicit consent for information that reveals your religion, on our agreement with you to run your account, and on our legitimate interest in keeping NIYYAH secure. We make no automated decisions that have legal or similarly significant effects on you.</p>
        </Part>

        <Part title="Security">
          <p>The database lets each account reach only its own records and what its Circles share with it. Connections are encrypted. No service is perfectly secure. If a breach creates a real risk of serious harm to you, we will tell you and the regulators the law requires.</p>
        </Part>

        <Part title="Age">
          <p>NIYYAH is for people aged {MIN_AGE} and over. If you believe a younger person has an account, email us and we will delete it.</p>
        </Part>

        <Part title="Changes">
          <p>We will post changes here and update the date above. If a change affects how we use or share your information in an important way, we will tell you in the app or by email first, and ask for your consent again where needed.</p>
        </Part>
      </div>
    </main>
  );
}
