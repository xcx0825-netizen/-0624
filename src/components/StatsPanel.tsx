import type { QuizStats } from '../types';

interface StatsPanelProps {
  stats: QuizStats;
}

export function StatsPanel({ stats }: StatsPanelProps) {
  const items = [
    { label: '题库总数', value: stats.totalQuestions },
    { label: '已做题数', value: stats.answeredCount },
    { label: '正确题数', value: stats.correctCount },
    { label: '错题数', value: stats.wrongCount },
    { label: '收藏题数', value: stats.favoriteCount },
    { label: '正确率', value: `${stats.accuracy}%` },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      {items.map((item) => (
        <div key={item.label} className="rounded-3xl border border-white/10 bg-white/5 p-4 shadow-soft">
          <p className="text-xs text-slate-400">{item.label}</p>
          <p className="mt-2 text-2xl font-semibold text-white">{item.value}</p>
        </div>
      ))}
    </div>
  );
}

