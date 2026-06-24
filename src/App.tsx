import { useEffect, useMemo, useRef, useState } from 'react';
import type { PracticeContext, Question, UserProgress } from './types';
import { getStats } from './utils/quiz';
import { downloadProgress, importProgress, loadProgress, resetProgress, saveProgress } from './utils/storage';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import PracticePage from './pages/PracticePage';
import ExamPage from './pages/ExamPage';
import WrongBookPage from './pages/WrongBookPage';
import FavoritePage from './pages/FavoritePage';
import SearchPage from './pages/SearchPage';

type PageKey = 'home' | 'practice' | 'exam' | 'wrongbook' | 'favorites' | 'search';

const NAV_ITEMS: Array<{ key: PageKey; label: string }> = [
  { key: 'home', label: '首页' },
  { key: 'practice', label: '顺序' },
  { key: 'exam', label: '考试' },
  { key: 'wrongbook', label: '错题' },
  { key: 'favorites', label: '收藏' },
  { key: 'search', label: '搜索' },
];

const DEFAULT_PRACTICE_CONTEXT: PracticeContext = {
  source: 'all',
  title: '顺序刷题',
};

export default function App() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState<PageKey>('home');
  const [practiceContext, setPracticeContext] = useState<PracticeContext>(DEFAULT_PRACTICE_CONTEXT);
  const [progress, setProgressState] = useState<UserProgress>(() => loadProgress());
  const importInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const questionsUrl = `${import.meta.env.BASE_URL}questions.json`;
    fetch(questionsUrl)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`题库加载失败：${response.status}`);
        }
        return response.json();
      })
      .then((data: unknown) => {
        if (!Array.isArray(data)) {
          throw new Error('questions.json 格式不正确');
        }
        setQuestions(data as Question[]);
        setError('');
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : '题库加载失败');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const stats = useMemo(() => getStats(questions, progress), [progress, questions]);

  const setProgress = (next: UserProgress) => {
    setProgressState(next);
  };

  const nav = (
    <div className="flex flex-wrap gap-2">
      {NAV_ITEMS.map((item) => (
        <button
          key={item.key}
          onClick={() => {
            if (item.key === 'practice') {
              setPracticeContext({ source: 'all', title: '顺序刷题' });
            }
            setPage(item.key);
          }}
          className={`rounded-full px-4 py-2 text-sm transition ${
            page === item.key ? 'bg-brand-500 text-white' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );

  const handlePractice = (questionIds: number[], focusQuestionId?: number) => {
    setPracticeContext({
      source: 'custom',
      title: '定向刷题',
      questionIds,
      focusQuestionId: focusQuestionId ?? questionIds[0] ?? null,
    });
    setPage('practice');
  };

  const handleSequentialPractice = (randomMode = false) => {
    setPracticeContext({
      source: 'all',
      title: randomMode ? '随机刷题' : '顺序刷题',
      randomMode,
      onlyUnanswered: false,
    });
    setPage('practice');
  };

  const handleResetProgress = () => {
    if (window.confirm('确定要清空所有学习记录吗？此操作不可恢复。')) {
      const next = resetProgress();
      setProgress(next);
    }
  };

  const handleExport = () => {
    downloadProgress(progress);
  };

  const handleImportClick = () => {
    importInputRef.current?.click();
  };

  const handleImportFile = async (file: File | null) => {
    if (!file) {
      return;
    }
    const text = await file.text();
    const imported = importProgress(text);
    setProgress(imported);
    alert('学习记录已导入');
  };

  if (loading) {
    return (
      <Layout title="医师定期考核刷题应用" subtitle="正在加载题库..." nav={nav}>
        <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 text-slate-300">正在加载题库，请稍候。</div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout title="医师定期考核刷题应用" subtitle="题库加载失败" nav={nav}>
        <div className="rounded-3xl border border-rose-500/40 bg-rose-500/10 p-6 text-rose-100">
          <div className="text-lg font-semibold">题库加载失败</div>
          <div className="mt-2 text-sm leading-6">{error}</div>
          <div className="mt-4 text-sm text-slate-300">请先运行 `python scripts/parse_docx_to_json.py` 生成 `public/questions.json`。</div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="医师定期考核刷题应用" subtitle="本地刷题、错题复习、模拟考试" nav={nav}>
      <input
        ref={importInputRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={(event) => {
          void handleImportFile(event.target.files?.[0] ?? null);
          event.currentTarget.value = '';
        }}
      />
      {page === 'home' ? (
        <HomePage
          stats={stats}
          progress={progress}
          onNavigate={(nextPage) => {
            if (nextPage === 'practice') {
              handleSequentialPractice(false);
              return;
            }
            if (nextPage === 'random') {
              handleSequentialPractice(true);
              return;
            }
            setPage(nextPage as PageKey);
          }}
          onClearProgress={handleResetProgress}
          onExportProgress={handleExport}
          onImportProgress={handleImportClick}
          onToggleAutoRemove={(value) => setProgress({ ...progress, settings: { ...progress.settings, autoRemoveWrongOnCorrect: value } })}
        />
      ) : null}
      {page === 'practice' ? (
        <PracticePage
          questions={questions}
          progress={progress}
          setProgress={setProgress}
          context={practiceContext}
          onBackHome={() => setPage('home')}
        />
      ) : null}
      {page === 'exam' ? (
        <ExamPage questions={questions} progress={progress} setProgress={setProgress} onBackHome={() => setPage('home')} />
      ) : null}
      {page === 'wrongbook' ? (
        <WrongBookPage
          questions={questions}
          progress={progress}
          setProgress={setProgress}
          onPractice={handlePractice}
          onBackHome={() => setPage('home')}
        />
      ) : null}
      {page === 'favorites' ? (
        <FavoritePage
          questions={questions}
          progress={progress}
          setProgress={setProgress}
          onPractice={handlePractice}
          onBackHome={() => setPage('home')}
        />
      ) : null}
      {page === 'search' ? <SearchPage questions={questions} onPractice={handlePractice} onBackHome={() => setPage('home')} /> : null}

      {page === 'home' ? (
        <div className="mt-6 rounded-3xl border border-slate-800 bg-slate-900/60 p-4 text-xs leading-6 text-slate-400">
          <div>已加载题库：{questions.length} 题</div>
          <div>学习记录保存在本地浏览器 localStorage 中。</div>
        </div>
      ) : null}
    </Layout>
  );
}
