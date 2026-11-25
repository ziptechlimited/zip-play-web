import {
  Armchair, Ban, BookOpen, Briefcase, Brush, Church, CircleHelp, Dices, Drama, Flame, GraduationCap, Hand, IdCard,
  Laugh, Lightbulb, ListChecks, Moon, PartyPopper, ShieldCheck, Smile, Split, Timer, UserSearch, Vote, Wrench, Zap,
  type LucideIcon,
} from 'lucide-react';
import type { GroupType, Tier } from '@shared/engine';

export const GROUP_ICON: Record<GroupType, LucideIcon> = {
  friends: PartyPopper,
  office: Briefcase,
  church: Church,
  campus: GraduationCap,
};

export const TIER_ICON: Record<Tier, LucideIcon> = { clean: ShieldCheck, regular: Smile, afterDark: Moon };

const GAME_ICON: Record<string, LucideIcon> = {
  charades: Drama,
  'forbidden-words': Ban,
  'truth-or-dare': Flame,
  'never-have-i-ever': Hand,
  'would-you-rather': Split,
  'hot-seat': Armchair,
  'five-second': Timer,
  'draw-it': Brush,
  'finish-the-verse': BookOpen,
  toolkit: Wrench,
  imposter: UserSearch,
  'most-likely-to': Vote,
  'two-truths': ListChecks,
  'twenty-questions': CircleHelp,
  trivia: Lightbulb,
  'guess-the-colleague': IdCard,
  'hot-takes': Zap,
  'funny-answers': Laugh,
  mafia: Moon,
};

export const gameIcon = (id: string): LucideIcon => GAME_ICON[id] ?? Dices;
