import bundleJson from '@shared/content/bundle.json';
import type { ContentBundle, GroupType } from '@shared/engine';

export const bundle = bundleJson as unknown as ContentBundle;
export const APP_NAME = 'ZipPlay';

export const GROUP_COLOR: Record<GroupType, string> = {
  friends: '#ff4d8d',
  office: '#4d9bff',
  church: '#ffc23d',
  campus: '#2edb8a',
};

export const findGame = (id: string) => bundle.games.find((g) => g.id === id);
