import type { AnswerKey, Question } from '../types';
import { OptionButton } from './OptionButton';

interface QuestionCardProps {
  question: Question;
  selectedAnswer: AnswerKey | null;
  submittedAnswer: AnswerKey | null;
  showAnswer: boolean;
  onSelect: (answer: AnswerKey) => void;
  onSubmit: () => void;
  onToggleFavorite: () => void;
  favorite: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  prevDisabled?: boolean;
  nextDisabled?: boolean;
}

const ANSWERS: AnswerKey[] = ['A', 'B', 'C', 'D', 'E'];

export function QuestionCard({
  question,
  selectedAnswer,
  submittedAnswer,
  showAnswer,
  onSelect,
  onSubmit,
  onToggleFavorite,
  favorite,
  onPrev,
  onNext,
  prevDisabled,
  nextDisabled,
}: QuestionCardProps) {
  return (
    <section className="rounded-3xl border border-white/10 bg-white/5 p-4 shadow-soft backdrop-blur sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-cyan-200/70">题号 {question.id}</p>
          <h2 className="mt-2 text-lg font-semibold leading-8 text-white sm:text-xl">{question.stem}</h2>
          <p className="mt-2 text-sm text-slate-400">分类：{question.category || '未分类'}</p>
        </div>
        <button
          type="button"
          onClick={onToggleFavorite}
          className="rounded-full border border-white/10 bg-black/20 px-4 py-2 text-sm text-slate-100 transition hover:bg-white/10"
        >
          {favorite ? '取消收藏' : '收藏题目'}
        </button>
      </div>

      <div className="mt-5 grid gap-3">
        {ANSWERS.map((answerKey) => {
          const text = question.options[answerKey];
          const correct = showAnswer && question.answer === answerKey;
          const wrong = showAnswer && submittedAnswer === answerKey && submittedAnswer !== question.answer;
          return (
            <OptionButton
              key={answerKey}
              label={answerKey}
              text={text}
              selected={selectedAnswer === answerKey}
              correct={correct}
              wrong={wrong}
              disabled={showAnswer}
              onClick={() => onSelect(answerKey)}
            />
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onSubmit}
          className="rounded-2xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          提交答案
        </button>
        {onPrev ? (
          <button
            type="button"
            onClick={onPrev}
            disabled={prevDisabled}
            className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-100 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            上一题
          </button>
        ) : null}
        {onNext ? (
          <button
            type="button"
            onClick={onNext}
            disabled={nextDisabled}
            className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-100 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            下一题
          </button>
        ) : null}
      </div>

      {showAnswer ? (
        <div className="mt-5 rounded-2xl border border-white/10 bg-black/20 p-4 text-sm leading-6 text-slate-100">
          <p>
            正确答案：<span className="font-semibold text-emerald-300">{question.answer}</span>
          </p>
          <p className="mt-1">{submittedAnswer === question.answer ? '本题答对了。' : `你的选择：${submittedAnswer ?? '未选择'}。`}</p>
        </div>
      ) : null}
    </section>
  );
}

