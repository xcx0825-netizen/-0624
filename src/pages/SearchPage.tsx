import { useState } from 'react';
import type { Question, SearchResultItem } from '../types';
import { searchQuestions, summarizeText } from '../utils/quiz';

interface SearchPageProps {
  questions: Question[];
  onPractice: (questionIds: number[], focusQuestionId?: number) => void;
  onBackHome: () => void;
}

export default function SearchPage({ questions, onPractice, onBackHome }: SearchPageProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [jumpId, setJumpId] = useState('');

  const handleSearch = () => {
    setResults(searchQuestions(questions, query));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={onBackHome} className="rounded-full bg-slate-800 px-4 py-2 text-sm text-slate-100">
          返回首页
        </button>
      </div>

      <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-4">
        <h2 className="text-xl font-semibold">搜索题目</h2>
        <div className="mt-4 flex flex-col gap-3 md:flex-row">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="输入关键词，支持题干、选项、题号"
            className="flex-1 rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none"
          />
          <button onClick={handleSearch} className="rounded-2xl bg-brand-500 px-5 py-3 text-sm font-medium text-white">
            搜索
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center">
          <input
            value={jumpId}
            onChange={(event) => setJumpId(event.target.value)}
            placeholder="按题号快速跳转"
            className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none md:w-64"
          />
          <button
            onClick={() => {
              const id = Number(jumpId);
              if (Number.isFinite(id)) {
                onPractice([id], id);
              }
            }}
            className="rounded-2xl bg-slate-800 px-5 py-3 text-sm text-slate-100"
          >
            进入题目
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {results.map((item) => (
          <div key={item.question.id} className="rounded-3xl border border-slate-800 bg-slate-900/80 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm text-slate-400">题号 {item.question.id}</div>
                <div className="mt-1 text-base font-medium text-slate-100">{summarizeText(item.question.stem, 90)}</div>
              </div>
              <button
                onClick={() => onPractice([item.question.id], item.question.id)}
                className="rounded-full bg-brand-500 px-3 py-2 text-xs font-medium text-white"
              >
                去刷题
              </button>
            </div>
            <div className="mt-3 text-sm text-slate-400">{item.snippet}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
