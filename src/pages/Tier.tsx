import { useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import { GROUP_POLICY, TIER_INFO, allowedTiers, type Tier as TierT } from '@shared/engine';
import { GROUP_COLOR } from '../lib/content';
import { useSession } from '../lib/session';
import { GROUP_ICON, TIER_ICON } from '../components/icons';
import { Confirm, IconBadge, Page, Pill, Tile } from '../components/ui';

/** Step 2: content level, limited to what the group allows. */
export default function Tier() {
  const { session, chooseTier } = useSession();
  const navigate = useNavigate();
  const [gate, setGate] = useState<TierT | null>(null);
  if (!session) return <Navigate to="/" replace />;
  const color = GROUP_COLOR[session.group];
  const GroupIcon = GROUP_ICON[session.group];

  const pick = (tier: TierT) => {
    if (TIER_INFO[tier].ageGate) return setGate(tier);
    chooseTier(tier);
    navigate('/games');
  };

  return (
    <Page>
      <button type="button" aria-label="Back" onClick={() => navigate('/')} className="-ml-2 mb-3 rounded-full p-2 hover:bg-surface">
        <ArrowLeft />
      </button>
      <Pill color={color}><GroupIcon size={16} />{GROUP_POLICY[session.group].label}</Pill>
      <h1 className="mt-4 text-[32px] font-extrabold leading-tight tracking-tight">How wild should it get?</h1>
      <p className="mt-2 text-subtle">Cards above this level are hidden. You can change it any time.</p>
      <div className="mt-6 grid gap-3">
        {allowedTiers(session.group, false).map((tier) => {
          const Icon = TIER_ICON[tier];
          return (
            <Tile key={tier} selected={session.tier === tier} onClick={() => pick(tier)}>
              <div className="flex items-center gap-4">
                <IconBadge color={tier === 'afterDark' ? '#ff5c6c' : color}><Icon size={26} /></IconBadge>
                <div className="flex-1">
                  <div className="text-xl font-bold">{TIER_INFO[tier].label}</div>
                  <div className="text-subtle">{TIER_INFO[tier].blurb}</div>
                </div>
                {session.tier === tier && <CheckCircle2 style={{ color }} />}
              </div>
            </Tile>
          );
        })}
      </div>
      {gate && (
        <Confirm
          title="Everyone here is 18+?"
          body="After Dark has sexual themes, flirty questions and bold dares that can involve other players. Only continue if every player is an adult and up for it."
          ok="We're all 18+"
          onCancel={() => setGate(null)}
          onOk={() => {
            chooseTier(gate);
            navigate('/games');
          }}
        />
      )}
    </Page>
  );
}
