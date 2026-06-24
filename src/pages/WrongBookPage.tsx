import type { Question, UserProgress } from '../types';
import { removeFromWrongBook, sortWrongBookByFrequency } from '../utils/quiz';

interface WrongBookPageProps {
  questions: Question[];
  progress: UserProgress;
  setProgress: (progress: UserProgress) => void;
  onPractice: (questionIds: number[]) => void;
  onBackHome: () => void;
}

export default function WrongBookPage({ questions, progress, setProgress, onPractice, onBackHome }: WrongBookPageProps) {
  const questionById = new Map(questions.map((question) => [question.id, question]));
  const sortedIds = sortWrongBookByFrequency(progress.wrongBook, progress.wrongCountMap);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={onBackHome} className="rounded-full bg-slate-800 px-4 py-2 text-sm text-slate-100">
          返回首页
        </button>
        <button onClick={() => onPractice(sortedIds)} className="rounded-full bg-brand-500 px-4 py-2 text-sm font-medium text-white">
          重新刷错题
        </button>
      </div>

      <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-4">
        <h2 className="text-xl font-semibold">错题本</h2>
        <p className="mt-2 text-sm text-slate-400">当前共有 {sortedIds.length} 道错题，可按错误次数排序复习。</p>
      </div>

      <div className="space-y-3">
        {sortedIds.length === 0 ? (
          <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 text-slate-300">暂无错题。</div>
        ) : (
          sortedIds.map((id) => {
            const question = questionById.get(id);
            if (!question) {
              return null;
            }
            return (
              <div key={id} className="rounded-3xl border border-slate-800 bg-slate-900/80 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm text-slate-400">题号 {id} · 错误次数 {progress.wrongCountMap[String(id)] ?? 0}</div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => onPractice([id])}
                      className="rounded-full bg-brand-500 px-3 py-2 text-xs font-medium text-white"
                    >
                      练习
                    </button>
                    <button
                      onClick={() => setProgress(removeFromWrongBook(progress, id))}
                      className="rounded-full bg-slate-800 px-3 py-2 text-xs text-slate-100"
                    >
                      移出
                    </button>
                  </div>
                </div>
                <div className="mt-3 line-clamp-3 text-sm leading-6 text-slate-200">{question.stem}</div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
