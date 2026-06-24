import { useEffect, useMemo, useState } from 'react';
import type { AnswerKey, PracticeContext, Question, UserProgress } from '../types';
import {
  appendRecentRandomIds,
  getQuestionById,
  markPracticeResult,
  orderedQuestions,
  pickRandomQuestionId,
  toggleFavorite,
} from '../utils/quiz';
import QuestionCard from '../components/QuestionCard';

interface PracticePageProps {
  questions: Question[];
  progress: UserProgress;
  setProgress: (progress: UserProgress) => void;
  context: PracticeContext;
  onBackHome: () => void;
}

export default function PracticePage({ questions, progress, setProgress, context, onBackHome }: PracticePageProps) {
  const questionPool = useMemo(() => {
    if (context.questionIds && context.questionIds.length > 0) {
      return orderedQuestions(questions, context.questionIds);
    }
    return orderedQuestions(questions);
  }, [context.questionIds, questions]);

  const [currentQuestionId, setCurrentQuestionId] = useState<number | null>(() => {
    if (context.focusQuestionId) {
      return context.focusQuestionId;
    }
    if (context.randomMode) {
      return pickRandomQuestionId(questions, progress, 10, context.questionIds);
    }
    if (context.onlyUnanswered) {
      return questionPool.find((question) => !progress.answeredMap[String(question.id)])?.id ?? questionPool[0]?.id ?? null;
    }
    return progress.lastPracticeQuestionId && questionPool.some((question) => question.id === progress.lastPracticeQuestionId)
      ? progress.lastPracticeQuestionId
      : questionPool[0]?.id ?? null;
  });
  const [selectedAnswer, setSelectedAnswer] = useState<AnswerKey | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [onlyUnanswered, setOnlyUnanswered] = useState(Boolean(context.onlyUnanswered));
  const [notice, setNotice] = useState('');
  const [jumpValue, setJumpValue] = useState('');

  useEffect(() => {
    if (context.randomMode) {
      setCurrentQuestionId(pickRandomQuestionId(questions, progress, 10, context.questionIds));
      setSelectedAnswer(null);
      setSubmitted(false);
      setShowAnswer(false);
    }
    if (context.focusQuestionId) {
      setCurrentQuestionId(context.focusQuestionId);
    }
  }, [context.focusQuestionId, context.questionIds, context.randomMode, progress, questions]);

  const pool = useMemo(() => {
    if (context.randomMode) {
      return questionPool;
    }
    if (!onlyUnanswered) {
      return questionPool;
    }
    return questionPool.filter((question) => !progress.answeredMap[String(question.id)]);
  }, [context.randomMode, onlyUnanswered, progress.answeredMap, questionPool]);

  useEffect(() => {
    if (!currentQuestionId && pool.length > 0) {
      setCurrentQuestionId(pool[0].id);
    }
  }, [currentQuestionId, pool]);

  const currentIndex = currentQuestionId ? pool.findIndex((question) => question.id === currentQuestionId) : -1;
  const currentQuestion = currentQuestionId ? getQuestionById(questions, currentQuestionId) : undefined;

  useEffect(() => {
    if (currentQuestionId != null) {
      const nextProgress = context.randomMode
        ? appendRecentRandomIds(
            {
              ...progress,
              lastPracticeQuestionId: currentQuestionId,
            },
            currentQuestionId,
          )
        : {
            ...progress,
            lastPracticeQuestionId: currentQuestionId,
          };
      setProgress(nextProgress);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestionId]);

  if (!currentQuestion) {
    return (
      <div className="space-y-4">
        <button onClick={onBackHome} className="rounded-full bg-slate-800 px-4 py-2 text-sm text-slate-100">
          返回首页
        </button>
        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 text-slate-300">没有可显示的题目。</div>
      </div>
    );
  }

  const submittedCorrect = submitted && selectedAnswer === currentQuestion.answer;

  const handleSubmit = () => {
    if (!selectedAnswer) {
      setNotice('请先选择答案');
      return;
    }
    const nextProgress = markPracticeResult(progress, currentQuestion, selectedAnswer, {
      autoRemoveWrongOnCorrect: progress.settings.autoRemoveWrongOnCorrect,
    });
    nextProgress.lastPracticeQuestionId = currentQuestion.id;
    setProgress(nextProgress);
    setSubmitted(true);
    setNotice(selectedAnswer === currentQuestion.answer ? '回答正确' : `回答错误，正确答案是 ${currentQuestion.answer}`);
  };

  const handleNext = () => {
    if (context.randomMode) {
      const nextId = pickRandomQuestionId(questions, progress, 10, context.questionIds);
      setCurrentQuestionId(nextId);
      setSelectedAnswer(null);
      setSubmitted(false);
      setShowAnswer(false);
      setNotice('');
      return;
    }
    if (currentIndex >= 0 && currentIndex < pool.length - 1) {
      setCurrentQuestionId(pool[currentIndex + 1].id);
      setSelectedAnswer(null);
      setSubmitted(false);
      setShowAnswer(false);
      setNotice('');
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentQuestionId(pool[currentIndex - 1].id);
      setSelectedAnswer(null);
      setSubmitted(false);
      setShowAnswer(false);
      setNotice('');
    }
  };

  const handleToggleFavorite = () => {
    setProgress(toggleFavorite(progress, currentQuestion.id));
  };

  const handleQuestionJump = (value: string) => {
    const target = Number(value);
    if (!Number.isFinite(target)) {
      return;
    }
    const exists = questions.find((question) => question.id === target);
    if (exists) {
      setCurrentQuestionId(target);
      setSelectedAnswer(null);
      setSubmitted(false);
      setShowAnswer(false);
      setNotice('');
    } else {
      setNotice('未找到该题号');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={onBackHome} className="rounded-full bg-slate-800 px-4 py-2 text-sm text-slate-100">
          返回首页
        </button>
        <button
          onClick={handleToggleFavorite}
          className="rounded-full bg-slate-800 px-4 py-2 text-sm text-slate-100"
        >
          {progress.favoriteIds.includes(currentQuestion.id) ? '取消收藏' : '收藏题目'}
        </button>
        <button onClick={() => setShowAnswer((value) => !value)} className="rounded-full bg-slate-800 px-4 py-2 text-sm text-slate-100">
          {showAnswer ? '隐藏答案' : '查看答案'}
        </button>
      </div>

      <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-4 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-slate-400">
            {context.title} · 第 {currentIndex + 1} / {pool.length} 题
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-slate-200">
            <input
              type="checkbox"
              checked={onlyUnanswered}
              onChange={(event) => setOnlyUnanswered(event.target.checked)}
              className="h-4 w-4 rounded border-slate-700 bg-slate-900"
            />
            只刷未做题
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <input
            type="number"
            min={1}
            placeholder="按题号跳转"
            value={jumpValue}
            onChange={(event) => setJumpValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                handleQuestionJump(jumpValue);
              }
            }}
            className="w-40 rounded-2xl border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-slate-100 outline-none"
          />
          <button
            onClick={() => handleQuestionJump(jumpValue)}
            className="rounded-2xl bg-brand-500 px-4 py-2 text-sm font-medium text-white"
          >
            跳转
          </button>
        </div>
      </div>

      <QuestionCard
        question={currentQuestion}
        selectedAnswer={selectedAnswer}
        submitted={submitted}
        correctAnswer={showAnswer || submitted ? currentQuestion.answer : null}
        onSelectAnswer={(answer) => {
          setSelectedAnswer(answer);
          setNotice('');
        }}
      />

      {submitted ? (
        <div
          className={`rounded-2xl border px-4 py-3 text-sm ${
            submittedCorrect ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100' : 'border-rose-500/40 bg-rose-500/10 text-rose-100'
          }`}
        >
          {notice}
        </div>
      ) : showAnswer ? (
        <div className="rounded-2xl border border-sky-500/40 bg-sky-500/10 px-4 py-3 text-sm text-sky-100">
          正确答案：{currentQuestion.answer}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <button onClick={handlePrev} className="rounded-2xl bg-slate-800 px-4 py-3 text-sm text-slate-100">
          上一题
        </button>
        <button onClick={handleSubmit} className="rounded-2xl bg-brand-500 px-4 py-3 text-sm font-medium text-white">
          提交答案
        </button>
        <button onClick={handleNext} className="rounded-2xl bg-slate-800 px-4 py-3 text-sm text-slate-100">
          下一题
        </button>
        <button
          onClick={() => {
            if (context.randomMode) {
              const nextId = pickRandomQuestionId(questions, progress, 10, context.questionIds);
              setCurrentQuestionId(nextId);
            } else if (pool.length > 0) {
              const nextQuestion = pool[Math.max(0, currentIndex)];
              setCurrentQuestionId(nextQuestion?.id ?? null);
            }
            setSelectedAnswer(null);
            setSubmitted(false);
            setShowAnswer(false);
            setNotice('');
          }}
          className="rounded-2xl bg-slate-800 px-4 py-3 text-sm text-slate-100"
        >
          重新载入
        </button>
      </div>
    </div>
  );
}
