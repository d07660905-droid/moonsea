export type ThemeMode = 'day' | 'night';

export interface ThemeScheme {
  /** 与 global.css 里的 html[data-theme="…"] 对应 */
  id: string;
  label: string;
  mode: ThemeMode;
  /** 该配色的正文字色，用作菜单色块的填充色（与 global.css 中的 --text 一致） */
  swatch: string;
}

/**
 * 菜单里的顺序 = 这里的顺序。
 * 数值来自颜色实验室（白1 白3 白4 白5 白6 夜1 夜2 夜3）。
 */
export const DAY_SCHEMES: ThemeScheme[] = [
  { id: 'white6', label: '白6', mode: 'day', swatch: '#444444' },
  { id: 'white5', label: '白5', mode: 'day', swatch: '#222222' },
  { id: 'white4', label: '白4', mode: 'day', swatch: '#374151' },
  { id: 'white3', label: '白3', mode: 'day', swatch: '#89c2ff' },
  { id: 'white1', label: '白1', mode: 'day', swatch: '#f8b5d0' },
];

export const NIGHT_SCHEMES: ThemeScheme[] = [
  { id: 'night2', label: '夜2', mode: 'night', swatch: '#e8e4dd' },
  { id: 'night3', label: '夜3', mode: 'night', swatch: '#eeeeee' },
  { id: 'night1', label: '夜1', mode: 'night', swatch: '#e5e5e5' },
];

export const ALL_SCHEMES: ThemeScheme[] = [...DAY_SCHEMES, ...NIGHT_SCHEMES];

export const DEFAULT_DAY = 'white6';
export const DEFAULT_NIGHT = 'night2';
