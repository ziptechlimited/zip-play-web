import { ChevronRight, Globe, LogIn, PartyPopper, Settings as SettingsIcon } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { GROUPS, GROUP_POLICY, allowedTiers } from '@shared/engine';
import { APP_NAME, GROUP_COLOR } from '../lib/content';
import { useSession } from '../lib/session';
import { GROUP_ICON } from '../components/icons';
import { IconBadge, Page, Tile } from '../components/ui';

/** Step 1 of every session: what kind of group is playing? */
export default function Home() {
  const { session, chooseGroup } = useSession();
  const navigate = useNavigate();
  return (
    <Page>
      <div className="flex items-center gap-3">
        <IconBadge color="#8b5cf6" size={40}><PartyPopper size={22} /></IconBadge>
        <span className="flex-1 text-xl font-bold">{APP_NAME}</span>
        <button type="button" aria-label="Settings" onClick={() => navigate('/settings')} className="rounded-full p-2.5 text-subtle hover:bg-surface hover:text-ink">
          <SettingsIcon size={22} />
        </button>
        <button type="button" onClick={() => navigate('/join')}
          className="inline-flex items-center gap-2 rounded-2xl border-2 border-line px-4 py-2.5 font-bold hover:bg-surface">
          <LogIn size={18} /> Join a game
        </button>
      </div>
      <button type="button" onClick={() => navigate('/public')} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-subtle hover:text-ink">
        <Globe size={16} /> Browse public rooms
      </button>
      <h1 className="mt-6 text-[32px] font-extrabold leading-tight tracking-tight">Who's playing tonight?</h1>
      <p className="mt-2 text-subtle">We pick the games and keep the content right for your group.</p>
      <div className="mt-6 grid gap-3">
        {GROUPS.map((g) => {
          const policy = GROUP_POLICY[g];
          const Icon = GROUP_ICON[g];
          const color = GROUP_COLOR[g];
          return (
            <Tile
              key={g}
              selected={session?.group === g}
              onClick={() => {
                chooseGroup(g);
                navigate(allowedTiers(g, false).length > 1 ? '/tier' : '/games');
              }}
            >
              <div className="flex items-center gap-4">
                <IconBadge color={color} size={56}><Icon size={30} /></IconBadge>
                <div className="flex-1">
                  <div className="text-xl font-bold">{policy.label}</div>
                  <div className="text-subtle">{policy.blurb}</div>
                  <div className="mt-1.5 text-[13px] font-semibold" style={{ color }}>
                    {policy.maxTier === 'clean' ? 'Clean content only' : 'You choose the content level'}
                  </div>
                </div>
                <ChevronRight className="text-faint" />
              </div>
            </Tile>
          );
        })}
      </div>
      <footer className="mt-10 flex justify-center gap-5 text-sm text-faint">
        <Link to="/privacy" className="hover:text-ink">Privacy</Link>
        <Link to="/terms" className="hover:text-ink">Terms</Link>
        <Link to="/feedback" className="hover:text-ink">Feedback</Link>
        <a href="https://www.ziptechlimited.com" className="hover:text-ink">By ZipTech</a>
      </footer>
    </Page>
  );
}
