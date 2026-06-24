import type { Question, UserProgress } from '../types';
import { toggleFavorite } from '../utils/quiz';

interface FavoritePageProps {
  questions: Question[];
  progress: UserProgress;
  setProgress: (progress: UserProgress) => void;
  onPractice: (questionIds: number[]) => void;
  onBackHome: () => void;
}

export default function FavoritePage({ questions, progress, setProgress, onPractice, onBackHome }: FavoritePageProps) {
  const questionById = new Map(questions.map((question) => [question.id, question]));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={onBackHome} className="rounded-full bg-slate-800 px-4 py-2 text-sm text-slate-100">
          返回首页
        </button>
        <button onClick={() => onPractice(progress.favoriteIds)} className="rounded-full bg-brand-500 px-4 py-2 text-sm font-medium text-white">
          只刷收藏题
        </button>
      </div>

      <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-4">
        <h2 className="text-xl font-semibold">收藏题</h2>
        <p className="mt-2 text-sm text-slate-400">当前已收藏 {progress.favoriteIds.length} 道题。</p>
      </div>

      <div className="space-y-3">
        {progress.favoriteIds.length === 0 ? (
          <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 text-slate-300">暂无收藏题。</div>
        ) : (
          progress.favoriteIds.map((id) => {
            const question = questionById.get(id);
            if (!question) {
              return null;
            }
            return (
              <div key={id} className="rounded-3xl border border-slate-800 bg-slate-900/80 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm text-slate-400">题号 {id}</div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => onPractice([id], id)}
                      className="rounded-full bg-brand-500 px-3 py-2 text-xs font-medium text-white"
                    >
                      练习
                    </button>
                    <button
                      onClick={() => setProgress(toggleFavorite(progress, id))}
                      className="rounded-full bg-slate-800 px-3 py-2 text-xs text-slate-100"
                    >
                      取消收藏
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
