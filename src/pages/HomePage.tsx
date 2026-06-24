import type { QuizStats, UserProgress } from '../types';
import StatsPanel from '../components/StatsPanel';

interface HomePageProps {
  stats: QuizStats;
  progress: UserProgress;
  onNavigate: (page: string) => void;
  onClearProgress: () => void;
  onExportProgress: () => void;
  onImportProgress: () => void;
  onToggleAutoRemove: (value: boolean) => void;
}

export default function HomePage({
  stats,
  progress,
  onNavigate,
  onClearProgress,
  onExportProgress,
  onImportProgress,
  onToggleAutoRemove,
}: HomePageProps) {
  const actions = [
    { key: 'practice', label: '顺序刷题', primary: true },
    { key: 'random', label: '随机刷题' },
    { key: 'exam', label: '模拟考试' },
    { key: 'wrongbook', label: '错题本' },
    { key: 'favorites', label: '收藏题' },
    { key: 'search', label: '搜索题目' },
  ];

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 shadow-soft">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold">医师定期考核刷题网页应用</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
              本地题库 + localStorage 学习记录，适合手机和电脑刷题、模拟考试、错题复盘和收藏整理。
            </p>
          </div>
          <label className="inline-flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-slate-200">
            <input
              type="checkbox"
              checked={progress.settings.autoRemoveWrongOnCorrect}
              onChange={(event) => onToggleAutoRemove(event.target.checked)}
              className="h-4 w-4 rounded border-slate-700 bg-slate-900"
            />
            本轮答对后自动移出错题本
          </label>
        </div>
      </section>

      <StatsPanel stats={stats} />

      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {actions.map((action) => (
          <button
            key={action.key}
            onClick={() => onNavigate(action.key)}
            className={`rounded-3xl border px-5 py-5 text-left transition ${
              action.primary
                ? 'border-brand-500 bg-brand-500/15 text-brand-50'
                : 'border-slate-800 bg-slate-900/80 text-slate-100 hover:border-slate-600 hover:bg-slate-800'
            }`}
          >
            <div className="text-base font-semibold">{action.label}</div>
            <div className="mt-2 text-sm text-slate-400">
              {action.key === 'practice' ? '从上次位置继续刷题' : '点击进入'}
            </div>
          </button>
        ))}
      </section>

      <section className="grid gap-3 md:grid-cols-3">
        <button
          onClick={onClearProgress}
          className="rounded-3xl border border-rose-500/40 bg-rose-500/10 px-5 py-4 text-sm font-medium text-rose-100"
        >
          清空学习记录
        </button>
        <button
          onClick={onExportProgress}
          className="rounded-3xl border border-slate-800 bg-slate-900 px-5 py-4 text-sm font-medium text-slate-100"
        >
          导出学习记录
        </button>
        <button
          onClick={onImportProgress}
          className="rounded-3xl border border-slate-800 bg-slate-900 px-5 py-4 text-sm font-medium text-slate-100"
        >
          导入学习记录
        </button>
      </section>
    </div>
  );
}
