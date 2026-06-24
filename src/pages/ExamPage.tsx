import { useMemo, useState } from 'react';
import type { AnswerKey, ExamAnswerDetail, Question, UserProgress } from '../types';
import { buildExamQuestionIds, createExamHistoryEntry, evaluateAnswer } from '../utils/quiz';
import { saveProgress } from '../utils/storage';
import QuestionCard from '../components/QuestionCard';

interface ExamPageProps {
  questions: Question[];
  progress: UserProgress;
  setProgress: (progress: UserProgress) => void;
  onBackHome: () => void;
}

export default function ExamPage({ questions, progress, setProgress, onBackHome }: ExamPageProps) {
  const [size, setSize] = useState<number>(50);
  const [customSize, setCustomSize] = useState<string>('80');
  const [questionIds, setQuestionIds] = useState<number[]>([]);
  const [answers, setAnswers] = useState<Record<number, AnswerKey | null>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [report, setReport] = useState<{
    correct: number;
    wrong: number;
    score: number;
    details: ExamAnswerDetail[];
  } | null>(null);

  const currentQuestion = useMemo(() => questions.find((question) => question.id === questionIds[currentIndex]), [currentIndex, questionIds, questions]);

  const startExam = (count: number) => {
    const nextIds = buildExamQuestionIds(questions, count);
    setQuestionIds(nextIds);
    setAnswers({});
    setCurrentIndex(0);
    setSubmitted(false);
    setReport(null);
  };

  const submitExam = () => {
    const details = questionIds
      .map((id) => questions.find((question) => question.id === id))
      .filter((item): item is Question => Boolean(item))
      .map((question) => {
        const result = evaluateAnswer(question, answers[question.id] ?? null);
        return result;
      });
    const correct = details.filter((item) => item.isCorrect).length;
    const wrong = details.length - correct;
    const score = details.length === 0 ? 0 : Math.round((correct / details.length) * 100);
    const historyEntry = createExamHistoryEntry(questionIds, details);
    const nextProgress = {
      ...progress,
      examHistory: [historyEntry, ...progress.examHistory].slice(0, 20),
      wrongBook: Array.from(new Set([...progress.wrongBook, ...details.filter((item) => !item.isCorrect).map((item) => item.questionId)])),
      wrongCountMap: details.reduce<Record<string, number>>((acc, item) => {
        if (!item.isCorrect) {
          acc[String(item.questionId)] = (progress.wrongCountMap[String(item.questionId)] ?? 0) + 1;
        }
        return acc;
      }, { ...progress.wrongCountMap }),
    };
    setProgress(nextProgress);
    saveProgress(nextProgress);
    setSubmitted(true);
    setReport({
      correct,
      wrong,
      score,
      details,
    });
  };

  if (questionIds.length === 0) {
    return (
      <div className="space-y-4">
        <button onClick={onBackHome} className="rounded-full bg-slate-800 px-4 py-2 text-sm text-slate-100">
          返回首页
        </button>
        <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5">
          <h2 className="text-xl font-semibold">模拟考试</h2>
          <p className="mt-2 text-sm text-slate-400">请选择考试题量。</p>
          <div className="mt-5 grid gap-3 md:grid-cols-4">
            {[50, 100, 200].map((item) => (
              <button key={item} onClick={() => setSize(item)} className={`rounded-2xl px-4 py-3 ${size === item ? 'bg-brand-500 text-white' : 'bg-slate-800 text-slate-100'}`}>
                {item} 题
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <input
              type="number"
              min={1}
              value={customSize}
              onChange={(event) => setCustomSize(event.target.value)}
              className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none"
            />
            <button onClick={() => setSize(Math.max(1, Number(customSize) || 1))} className="rounded-2xl bg-slate-800 px-4 py-3 text-sm text-slate-100">
              应用自定义题量
            </button>
            <button onClick={() => startExam(size)} className="rounded-2xl bg-brand-500 px-5 py-3 text-sm font-medium text-white">
              开始考试
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentSelected = answers[currentQuestion?.id ?? -1] ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={onBackHome} className="rounded-full bg-slate-800 px-4 py-2 text-sm text-slate-100">
          返回首页
        </button>
        {!submitted ? (
          <button onClick={submitExam} className="rounded-full bg-brand-500 px-4 py-2 text-sm font-medium text-white">
            交卷
          </button>
        ) : null}
        <button onClick={() => startExam(questionIds.length || size)} className="rounded-full bg-slate-800 px-4 py-2 text-sm text-slate-100">
          重新抽题
        </button>
      </div>

      {!submitted ? (
        <>
          <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-4">
            <div className="text-sm text-slate-400">
              模拟考试 · 第 {currentIndex + 1} / {questionIds.length} 题
            </div>
            <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
              {questionIds.map((id, index) => (
                <button
                  key={id}
                  onClick={() => setCurrentIndex(index)}
                  className={`h-10 min-w-10 rounded-full px-3 text-sm ${
                    index === currentIndex ? 'bg-brand-500 text-white' : answers[id] ? 'bg-emerald-500/20 text-emerald-100' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {index + 1}
                </button>
              ))}
            </div>
          </div>

          {currentQuestion ? (
            <QuestionCard
              question={currentQuestion}
              selectedAnswer={currentSelected}
              submitted={false}
              correctAnswer={null}
              onSelectAnswer={(answer) => setAnswers((prev) => ({ ...prev, [currentQuestion.id]: answer }))}
            />
          ) : null}

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <button
              onClick={() => setCurrentIndex((value) => Math.max(0, value - 1))}
              className="rounded-2xl bg-slate-800 px-4 py-3 text-sm text-slate-100"
            >
              上一题
            </button>
            <button
              onClick={() => setCurrentIndex((value) => Math.min(questionIds.length - 1, value + 1))}
              className="rounded-2xl bg-slate-800 px-4 py-3 text-sm text-slate-100"
            >
              下一题
            </button>
            <button
              onClick={() => setAnswers((prev) => ({ ...prev, [currentQuestion?.id ?? -1]: null }))}
              className="rounded-2xl bg-slate-800 px-4 py-3 text-sm text-slate-100"
            >
              清除本题
            </button>
            <button onClick={() => startExam(questionIds.length)} className="rounded-2xl bg-slate-800 px-4 py-3 text-sm text-slate-100">
              重置试卷
            </button>
          </div>
        </>
      ) : report ? (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <div className="text-xs text-slate-400">总题数</div>
              <div className="mt-2 text-2xl font-semibold">{questionIds.length}</div>
            </div>
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <div className="text-xs text-emerald-200">正确题数</div>
              <div className="mt-2 text-2xl font-semibold text-emerald-50">{report.correct}</div>
            </div>
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4">
              <div className="text-xs text-rose-200">错误题数</div>
              <div className="mt-2 text-2xl font-semibold text-rose-50">{report.wrong}</div>
            </div>
            <div className="rounded-2xl border border-brand-500/30 bg-brand-500/10 p-4">
              <div className="text-xs text-brand-200">得分</div>
              <div className="mt-2 text-2xl font-semibold text-brand-50">{report.score}%</div>
            </div>
          </div>
          <div className="space-y-3">
            {report.details.map((detail, index) => {
              const question = questions.find((item) => item.id === detail.questionId);
              if (!question) {
                return null;
              }
              return (
                <div key={detail.questionId} className="rounded-3xl border border-slate-800 bg-slate-900/80 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm text-slate-400">
                      第 {index + 1} 题 · {detail.isCorrect ? '正确' : '错误'}
                    </div>
                  <div className="text-sm text-slate-300">
                    你的答案：{detail.selectedAnswer ?? '未作答'} · 正确答案：{detail.correctAnswer}
                  </div>
                  </div>
                  <div className="mt-3 text-sm leading-6 text-slate-200">{question.stem}</div>
                  <div className="mt-2 text-xs text-slate-400">解析：{question.explanation || '暂无解析'}</div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
