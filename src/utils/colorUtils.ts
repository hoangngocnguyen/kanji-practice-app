/**
 * Phối màu sắc cấp độ JLPT hài hòa, tinh tế (dải màu Tailwind nhã nhặn: emerald, teal, sky, blue, indigo)
 */
export function getJlptBadgeClass(jlpt?: string): string {
  switch (jlpt?.toUpperCase()) {
    case 'N5':
      return 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70 font-semibold';
    case 'N4':
      return 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800/70 font-semibold';
    case 'N3':
      return 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800/70 font-semibold';
    case 'N2':
      return 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800/70 font-semibold';
    case 'N1':
      return 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/70 font-semibold';
    default:
      return 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700/80 font-medium';
  }
}

/**
 * Phối màu nhẹ nhàng, đồng nhất cho các nút văn bản mẫu có sẵn
 */
export function getPresetBadgeClass(idx: number): {
  btn: string;
  dot: string;
} {
  switch (idx) {
    case 0:
      return {
        btn: 'bg-slate-50 dark:bg-slate-900 hover:bg-emerald-50/80 dark:hover:bg-emerald-950/50 text-slate-700 dark:text-slate-200 hover:text-emerald-800 dark:hover:text-emerald-300 border-slate-200 dark:border-slate-700/80 hover:border-emerald-300 dark:hover:border-emerald-700',
        dot: 'bg-emerald-500',
      };
    case 1:
      return {
        btn: 'bg-slate-50 dark:bg-slate-900 hover:bg-teal-50/80 dark:hover:bg-teal-950/50 text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700',
        dot: 'bg-teal-500',
      };
    case 2:
      return {
        btn: 'bg-slate-50 dark:bg-slate-900 hover:bg-blue-50/80 dark:hover:bg-blue-950/50 text-slate-700 dark:text-slate-200 hover:text-blue-800 dark:hover:text-blue-300 border-slate-200 dark:border-slate-700/80 hover:border-blue-300 dark:hover:border-blue-700',
        dot: 'bg-blue-500',
      };
    case 3:
      return {
        btn: 'bg-slate-50 dark:bg-slate-900 hover:bg-indigo-50/80 dark:hover:bg-indigo-950/50 text-slate-700 dark:text-slate-200 hover:text-indigo-800 dark:hover:text-indigo-300 border-slate-200 dark:border-slate-700/80 hover:border-indigo-300 dark:hover:border-indigo-700',
        dot: 'bg-indigo-500',
      };
    default:
      return {
        btn: 'bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700/80',
        dot: 'bg-slate-400',
      };
  }
}
