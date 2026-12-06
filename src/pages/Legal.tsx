import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Page } from '../components/ui';

// The app stores link to these pages (/privacy, /terms), so keep the paths stable.
export const CONTACT_EMAIL = 'info@ziptechlimited.com';
const UPDATED = '6 December 2026';

function Doc({ title, children }: { title: string; children: ReactNode }) {
  const navigate = useNavigate();
  return (
    <Page>
      <button type="button" aria-label="Back" onClick={() => navigate(-1)} className="-ml-2 mb-3 rounded-full p-2 hover:bg-surface"><ArrowLeft /></button>
      <h1 className="text-[32px] font-extrabold tracking-tight">{title}</h1>
      <p className="mt-1 text-sm text-faint">Last updated {UPDATED}</p>
      <div className="mt-6 grid gap-3 leading-relaxed text-subtle [&_h2]:mt-5 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-ink [&_strong]:text-ink [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-1.5 [&_ul]:pl-5">
        {children}
      </div>
    </Page>
  );
}

const Mail = () => <a className="font-semibold text-accent" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

export function Privacy() {
  return (
    <Doc title="Privacy policy">
      <p>
        ZipPlay is a party games app and website made by <strong>ZipTech Limited</strong>, a company in Nigeria
        (<a className="font-semibold text-accent" href="https://www.ziptechlimited.com">ziptechlimited.com</a>). This policy explains what
        ZipPlay collects, why, and how you can have it deleted. Questions: <Mail />.
      </p>

      <h2>The short version</h2>
      <ul>
        <li>You can play without an account. We only ask for an email address (or a Google sign-in) if you want to host public rooms or keep a profile picture.</li>
        <li>Profile photos are optional. In public rooms only cartoon avatars are shown, never photos.</li>
        <li>No ads, no advertising IDs, and no third-party analytics or tracking tools.</li>
        <li>We never sell your data.</li>
      </ul>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Online rooms.</strong> The nickname you type, the avatar or photo you pick, and what you enter during a game (clues,
          answers, votes) are held on our server so everyone in the room can play. A room is deleted 24 hours after its last activity.
        </li>
        <li>
          <strong>Profile photos</strong> (optional). If you choose "Use a photo", the app shrinks it to a small square and uploads it to
          our image host, Cloudinary. It is shown only to people in the same private room. Photos uploaded without an account are deleted
          automatically after 30 days; photos on an account are deleted when you replace them or delete the account.
        </li>
        <li>
          <strong>Accounts</strong> (optional, for public rooms and a profile picture): your email address, the name you choose, your
          profile picture, and your password, which is stored as a one-way hash and never in readable form. Kept until you delete the account.
        </li>
        <li>
          <strong>Sign in with Google</strong> (optional). Google tells us your email address, name, profile picture and a Google account
          ID, which we use to create or find your ZipPlay account. We don't get your Google password or access to anything else in your
          Google account.
        </li>
        <li>
          <strong>Feedback.</strong> If you send feedback or a bug report, we keep your message, the type and rating, the app version,
          your browser or phone model and system version, and the email address you choose to give (or your account's, if you're signed
          in) so we can reply. Kept until we no longer need it to improve ZipPlay; email us to have it deleted.
        </li>
        <li>
          <strong>Anonymous game stats.</strong> The app creates a random ID for your device. It is not your name, email, phone
          number or advertising ID, and it isn't linked to a host account. With it we record which games are played, for which group
          type (Friends, Office, Church or Campus), how (on one phone, online or Local Play), how many players there were, when, and any 👍/👎
          you give a game. We use this to show popular games and recommend games to each type of group.
        </li>
        <li>
          <strong>Reports.</strong> If a player reports someone in a room, we keep the room code, group type, game, both nicknames, the
          reason and the time, so we can moderate public rooms.
        </li>
        <li>
          <strong>Technical data.</strong> Your IP address is used briefly to stop abuse such as repeated sign-in attempts. Our hosting
          provider may keep standard server logs, which include IP addresses, for a short time.
        </li>
      </ul>

      <h2>Phone permissions</h2>
      <ul>
        <li><strong>Camera</strong>: only to scan a room's QR code. Pictures are not saved or sent anywhere.</li>
        <li>
          <strong>Photos</strong>: only when you tap "Use a photo". The system photo picker gives the app just the one picture you choose;
          ZipPlay can't see the rest of your gallery.
        </li>
        <li>
          <strong>Local network</strong>: Local Play hosts and finds games on your Wi-Fi or hotspot. That traffic goes directly between the
          phones and never reaches our servers.
        </li>
        <li><strong>Motion sensors</strong>: Charades uses the tilt of your phone. Nothing is recorded.</li>
      </ul>
      <p>Your settings, your sign-in and any stats waiting to be sent are stored on your own device.</p>

      <h2>Who processes the data</h2>
      <p>
        Our server runs on Render, the database on MongoDB Atlas, the website on Vercel, and profile photos are stored on
        Cloudinary. Google handles Google sign-in. They store data for us under their
        own security and privacy terms, and may do so outside Nigeria. All connections are encrypted (HTTPS).
      </p>

      <h2>Deleting your data</h2>
      <ul>
        <li>
          <strong>Host account:</strong> in the app, open your account and tap <strong>Delete account</strong>, or use
          the <Link to="/account/delete" className="font-semibold text-accent">delete account page</Link>. Your email, name,
          password and profile photos are removed immediately, and any feedback you sent is no longer linked to you. You can also email
          us from your account's address and we'll delete it within 7 days.
        </li>
        <li>Room data deletes itself after 24 hours. Photos uploaded without an account delete themselves after 30 days.</li>
        <li>
          Anonymous stats can't be traced back to a person, so they stay in the totals. Reinstalling the app or clearing its data
          gives your device a new random ID.
        </li>
      </ul>

      <h2>Children</h2>
      <p>
        ZipPlay is not directed at children under 13, and host accounts are for adults (18+). Content marked After Dark is shown only
        to groups that choose it and confirm everyone is 18 or older. If you believe a child has created an account, email us and we'll
        delete it.
      </p>

      <h2>Changes</h2>
      <p>If this policy changes, we'll update this page and the date at the top.</p>
    </Doc>
  );
}

export function Terms() {
  return (
    <Doc title="Terms and community rules">
      <p>
        By using ZipPlay you agree to these terms. ZipPlay is provided by ZipTech Limited, Nigeria. Contact: <Mail />.
      </p>

      <h2>Community rules</h2>
      <p>These apply everywhere, and especially in public rooms, where you play with people you don't know. Don't:</p>
      <ul>
        <li>harass, threaten, bully or hate on anyone, including through your nickname;</li>
        <li>post sexual content, or anything involving minors, in a room not set to After Dark (and never in a public room);</li>
        <li>share other people's private information, or your own contact details with strangers;</li>
        <li>spam, cheat, or impersonate someone else;</li>
        <li>use ZipPlay for anything illegal.</li>
      </ul>
      <p>
        Public rooms are always Clean, and swear words are masked automatically. Anyone can report a player from inside a room.
        Players reported by several people are removed from the room automatically, and we review reports. Hosts can remove
        players at any time. We may close rooms or accounts that break these rules.
      </p>

      <h2>Accounts and age</h2>
      <ul>
        <li>You need an account only to open public rooms or keep a profile picture. You must be 18 or older to create one (with email or Google), and you're responsible for keeping your password safe.</li>
        <li>Only upload a profile photo of yourself, or one you have the right to use. No nudity, violence or offensive images; we remove them and may close the account.</li>
        <li>After Dark content is for adults only. The host confirms everyone playing is 18 or older before it's shown.</li>
        <li>You can delete your account at any time. See the <Link to="/privacy" className="font-semibold text-accent">privacy policy</Link>.</li>
      </ul>

      <h2>The service</h2>
      <p>
        ZipPlay is free and provided as it is. We work to keep it running, but can't promise it will always be available or
        error-free. Play responsibly: the dares and challenges are suggestions, so skip anything unsafe. To the extent the law
        allows, ZipTech Limited isn't liable for what players say or do during a game.
      </p>
      <p>These terms are governed by the laws of the Federal Republic of Nigeria.</p>
    </Doc>
  );
}
