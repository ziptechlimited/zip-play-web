import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Page } from '../components/ui';

// The app stores link to these pages (/privacy, /terms), so keep the paths stable.
export const CONTACT_EMAIL = 'info@ziptechlimited.com';
const UPDATED = '1 December 2026';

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
        <li>You can play without an account. We only ask for an email address if you want to host public rooms.</li>
        <li>No ads, no advertising IDs, and no third-party analytics or tracking tools.</li>
        <li>We never sell your data.</li>
      </ul>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Online rooms.</strong> The nickname you type and what you enter during a game (clues, answers, votes) are held on our
          server so everyone in the room can play. A room is deleted 24 hours after its last activity.
        </li>
        <li>
          <strong>Host accounts</strong> (optional, only for public rooms): your email address, the name you choose and your password,
          which is stored as a one-way hash and never in readable form. Kept until you delete the account.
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
          <strong>Local network</strong>: Local Play hosts and finds games on your Wi-Fi or hotspot. That traffic goes directly between the
          phones and never reaches our servers.
        </li>
        <li><strong>Motion sensors</strong>: Charades uses the tilt of your phone. Nothing is recorded.</li>
      </ul>
      <p>Your settings, your sign-in and any stats waiting to be sent are stored on your own device.</p>

      <h2>Who processes the data</h2>
      <p>
        Our server runs on Render, the database on MongoDB Atlas and the website on Vercel. They store data for us under their
        own security and privacy terms, and may do so outside Nigeria. All connections are encrypted (HTTPS).
      </p>

      <h2>Deleting your data</h2>
      <ul>
        <li>
          <strong>Host account:</strong> in the app, open your account and tap <strong>Delete account</strong>, or use
          the <Link to="/account/delete" className="font-semibold text-accent">delete account page</Link>. Your email, name and
          password are removed immediately. You can also email us from your account's address and we'll delete it within 7 days.
        </li>
        <li>Room data deletes itself after 24 hours.</li>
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
        <li>You need a host account only to open public rooms. You must be 18 or older to create one, and you're responsible for keeping your password safe.</li>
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
