/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  TrendingUp,
  AlertTriangle,
  AlertCircle,
  RotateCcw,
  Trash2,
  Pencil,
  Check,
} from 'lucide-react';

type JudgmentType = '목표 달성' | '목표 근접' | '목표 미달';

interface EvaluationResult {
  monthlyTarget: number;
  currentSales: number;
  additionalContract: number;
  expectedTotal: number;
  judgment: JudgmentType;
  shortfall: number;
  achievementRate: number;
}

interface HistoryEntry extends EvaluationResult {
  id: string;
  evaluatedAt: string;
}

const CREATOR_STORAGE_KEY = 'sales_evaluator_creator_name';
const HISTORY_STORAGE_KEY = 'sales_evaluator_history';

function formatAmount(value: number): string {
  const normalized = Math.round(value * 10000) / 10000;
  return normalized.toLocaleString('ko-KR', {
    maximumFractionDigits: 2,
  });
}

function parseNumericInput(raw: string): number | null {
  const trimmed = raw.trim().replace(/,/g, '');
  if (trimmed === '') {
    return null;
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return null;
  }
  return parsed;
}

function evaluateSales(
  monthlyTarget: number,
  currentSales: number,
  additionalContract: number
): EvaluationResult {
  const expectedTotal =
    Math.round((currentSales + additionalContract) * 10000) / 10000;

  let judgment: JudgmentType;
  if (expectedTotal >= monthlyTarget) {
    judgment = '목표 달성';
  } else if (expectedTotal * 10 >= monthlyTarget * 9) {
    judgment = '목표 근접';
  } else {
    judgment = '목표 미달';
  }

  const shortfall =
    judgment === '목표 달성'
      ? 0
      : Math.max(0, Math.round((monthlyTarget - expectedTotal) * 10000) / 10000);

  const achievementRate =
    monthlyTarget === 0
      ? 100
      : Math.round((expectedTotal / monthlyTarget) * 1000) / 10;

  return {
    monthlyTarget,
    currentSales,
    additionalContract,
    expectedTotal,
    judgment,
    shortfall,
    achievementRate,
  };
}

export default function App() {
  const [monthlyTargetInput, setMonthlyTargetInput] = useState<string>('');
  const [currentSalesInput, setCurrentSalesInput] = useState<string>('');
  const [additionalContractInput, setAdditionalContractInput] = useState<string>('');

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<EvaluationResult | null>(null);

  const [creatorName, setCreatorName] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(CREATOR_STORAGE_KEY);
      return saved && saved.trim() && saved !== '홍길동' ? saved : '김호수';
    } catch {
      return '김호수';
    }
  });
  const [isEditingCreator, setIsEditingCreator] = useState<boolean>(false);
  const [creatorDraft, setCreatorDraft] = useState<string>(creatorName);

  const [history, setHistory] = useState<HistoryEntry[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
      }
      return [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage write errors
    }
  }, [history]);

  const handleSaveCreator = () => {
    const cleaned = creatorDraft.trim();
    const nextName = cleaned || '김호수';
    setCreatorName(nextName);
    setCreatorDraft(nextName);
    setIsEditingCreator(false);
    try {
      localStorage.setItem(CREATOR_STORAGE_KEY, nextName);
    } catch {
      // Ignore storage write errors
    }
  };

  const handleCalculate = (e: React.FormEvent) => {
    e.preventDefault();

    const monthlyTarget = parseNumericInput(monthlyTargetInput);
    const currentSales = parseNumericInput(currentSalesInput);
    const additionalContract = parseNumericInput(additionalContractInput);

    if (
      monthlyTarget === null ||
      currentSales === null ||
      additionalContract === null
    ) {
      setErrorMessage('값을 확인해 주세요');
      setResult(null);
      return;
    }

    const evaluated = evaluateSales(
      monthlyTarget,
      currentSales,
      additionalContract
    );
    setErrorMessage(null);
    setResult(evaluated);

    const now = new Date();
    const timeLabel = now.toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });

    const newEntry: HistoryEntry = {
      ...evaluated,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      evaluatedAt: timeLabel,
    };

    setHistory((prev) => [newEntry, ...prev].slice(0, 8));
  };

  const handleReset = () => {
    setMonthlyTargetInput('');
    setCurrentSalesInput('');
    setAdditionalContractInput('');
    setErrorMessage(null);
    setResult(null);
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  const currentRatio = result
    ? result.monthlyTarget === 0
      ? 100
      : Math.min(100, (result.currentSales / result.monthlyTarget) * 100)
    : 0;

  const additionalRatio = result
    ? result.monthlyTarget === 0
      ? 0
      : Math.min(
          Math.max(0, 100 - currentRatio),
          (result.additionalContract / result.monthlyTarget) * 100
        )
    : 0;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col">
      {/* 맨 위 제목 줄: 앱 제목+유형(왼쪽) 및 제작자 표기(오른쪽 끝) */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            월 목표 매출 달성 판정기(C형)
          </h1>

          <div className="flex items-center shrink-0">
            {isEditingCreator ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSaveCreator();
                }}
                className="flex items-center gap-1.5"
              >
                <span className="text-sm font-medium text-slate-600 whitespace-nowrap">
                  제작자:
                </span>
                <input
                  type="text"
                  value={creatorDraft}
                  onChange={(e) => setCreatorDraft(e.target.value)}
                  aria-label="제작자 이름 입력"
                  className="w-24 px-2 py-1 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  autoFocus
                />
                <button
                  type="submit"
                  aria-label="제작자 이름 저장"
                  className="p-1.5 text-slate-700 hover:text-blue-700 hover:bg-slate-100 rounded transition-colors"
                >
                  <Check className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setCreatorDraft(creatorName);
                  setIsEditingCreator(true);
                }}
                title="클릭하여 제작자 이름 변경"
                className="group inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-slate-950 whitespace-nowrap shrink-0 rounded px-1.5 py-1 -mr-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <span>제작자: {creatorName}</span>
                <Pencil className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* 본문 워크스페이스 */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-8 sm:py-10 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* 왼쪽: 매출 입력 패널 */}
          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="pb-4 mb-6 border-b border-slate-200 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    매출 입력
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    모든 금액은 만원 단위로 입력합니다
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>초기화</span>
                </button>
              </div>

              <form onSubmit={handleCalculate} noValidate className="space-y-5">
                <div>
                  <label
                    htmlFor="monthly-target"
                    className="block text-sm font-semibold text-slate-800 mb-1.5"
                  >
                    월 목표 매출
                  </label>
                  <div className="relative">
                    <input
                      id="monthly-target"
                      type="text"
                      inputMode="decimal"
                      value={monthlyTargetInput}
                      onChange={(e) => setMonthlyTargetInput(e.target.value)}
                      placeholder="예: 5000"
                      className="w-full h-11 pl-3.5 pr-14 text-right font-numeric text-base text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 pointer-events-none">
                      만원
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="current-sales"
                    className="block text-sm font-semibold text-slate-800 mb-1.5"
                  >
                    현재 달성 매출
                  </label>
                  <div className="relative">
                    <input
                      id="current-sales"
                      type="text"
                      inputMode="decimal"
                      value={currentSalesInput}
                      onChange={(e) => setCurrentSalesInput(e.target.value)}
                      placeholder="예: 3800"
                      className="w-full h-11 pl-3.5 pr-14 text-right font-numeric text-base text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 pointer-events-none">
                      만원
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="additional-contract"
                    className="block text-sm font-semibold text-slate-800 mb-1.5"
                  >
                    추가 계약 매출
                  </label>
                  <div className="relative">
                    <input
                      id="additional-contract"
                      type="text"
                      inputMode="decimal"
                      value={additionalContractInput}
                      onChange={(e) => setAdditionalContractInput(e.target.value)}
                      placeholder="예: 900"
                      className="w-full h-11 pl-3.5 pr-14 text-right font-numeric text-base text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 pointer-events-none">
                      만원
                    </span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full h-12 px-5 bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-600"
                  >
                    계산하기
                  </button>
                </div>
              </form>
            </div>
          </section>

          {/* 오른쪽: 판정 결과 패널 */}
          <section
            aria-live="polite"
            className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
          >
            <div>
              <div className="pb-4 mb-6 border-b border-slate-200 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    판정 결과
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    예상 총매출과 월 목표 달성 여부를 판정합니다
                  </p>
                </div>
                {result && (
                  <span className="font-numeric text-xs font-semibold text-slate-600 whitespace-nowrap shrink-0">
                    달성률 {result.achievementRate.toFixed(1)}%
                  </span>
                )}
              </div>

              {errorMessage ? (
                <div
                  role="alert"
                  className="py-10 px-6 bg-red-50 border border-red-200 rounded-lg flex flex-col items-center text-center gap-3"
                >
                  <AlertCircle className="w-9 h-9 text-red-600" />
                  <p className="text-lg font-bold text-red-700">
                    {errorMessage}
                  </p>
                  <p className="text-sm text-red-600/90 max-w-sm">
                    빈칸이 있거나 음수(0 미만)가 입력되었습니다. 세 항목 모두 0
                    이상의 숫자를 입력한 뒤 다시 계산하기를 눌러주세요.
                  </p>
                </div>
              ) : result ? (
                <div className="space-y-6">
                  {/* 핵심 판정 및 예상 총매출 */}
                  <div
                    className={`p-5 rounded-lg border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${
                      result.judgment === '목표 달성'
                        ? 'bg-emerald-50/80 border-emerald-200'
                        : result.judgment === '목표 근접'
                          ? 'bg-amber-50/80 border-amber-200'
                          : 'bg-red-50/80 border-red-200'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="text-xs font-medium text-slate-600">
                        예상 총매출
                      </div>
                      <div className="font-numeric text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
                        {formatAmount(result.expectedTotal)}
                        <span className="text-lg font-semibold text-slate-600 ml-1">
                          만원
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:items-end gap-1.5">
                      <div className="inline-flex items-center gap-2">
                        {result.judgment === '목표 달성' ? (
                          <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0" />
                        ) : result.judgment === '목표 근접' ? (
                          <TrendingUp className="w-6 h-6 text-amber-700 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-6 h-6 text-red-700 shrink-0" />
                        )}
                        <span
                          className={`text-xl font-bold whitespace-nowrap ${
                            result.judgment === '목표 달성'
                              ? 'text-emerald-800'
                              : result.judgment === '목표 근접'
                                ? 'text-amber-800'
                                : 'text-red-800'
                          }`}
                        >
                          {result.judgment}
                        </span>
                      </div>

                      {result.judgment !== '목표 달성' && (
                        <p className="text-sm font-semibold text-slate-800 font-numeric">
                          목표까지 {formatAmount(result.shortfall)}만원 부족
                        </p>
                      )}
                    </div>
                  </div>

                  {/* 목표 대비 진행 바 */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span>목표 대비 진행 현황</span>
                      <span className="font-numeric">
                        기준선: 목표의 90% (
                        {formatAmount(
                          Math.round(result.monthlyTarget * 0.9 * 10000) / 10000
                        )}
                        만원)
                      </span>
                    </div>
                    <div className="relative h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                      <div
                        className="absolute inset-y-0 left-0 bg-slate-800 transition-all duration-200"
                        style={{ width: `${currentRatio}%` }}
                      />
                      <div
                        className="absolute inset-y-0 bg-blue-600 transition-all duration-200"
                        style={{
                          left: `${currentRatio}%`,
                          width: `${additionalRatio}%`,
                        }}
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-y-0 w-0.5 bg-amber-600 z-10"
                        style={{ left: '90%' }}
                        title="목표 근접 기준 (90%)"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 bg-slate-800 rounded-xs inline-block" />
                        현재 달성 매출
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 bg-blue-600 rounded-xs inline-block" />
                        추가 계약 매출
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-0.5 h-3 bg-amber-600 inline-block" />
                        목표 근접 기준(90%)
                      </span>
                    </div>
                  </div>

                  {/* 세부 내역 표 */}
                  <div className="border-t border-slate-200 divide-y divide-slate-100 text-sm">
                    <div className="py-2.5 flex items-center justify-between">
                      <span className="text-slate-600">월 목표 매출</span>
                      <span className="font-numeric font-semibold text-slate-900">
                        {formatAmount(result.monthlyTarget)}만원
                      </span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between">
                      <span className="text-slate-600">현재 달성 매출</span>
                      <span className="font-numeric font-medium text-slate-800">
                        {formatAmount(result.currentSales)}만원
                      </span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between">
                      <span className="text-slate-600">추가 계약 매출</span>
                      <span className="font-numeric font-medium text-blue-700">
                        + {formatAmount(result.additionalContract)}만원
                      </span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between">
                      <span className="font-semibold text-slate-900">
                        예상 총매출
                      </span>
                      <span className="font-numeric font-bold text-slate-900">
                        {formatAmount(result.expectedTotal)}만원
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-8 space-y-6">
                  <div className="text-center space-y-1.5">
                    <p className="text-sm font-semibold text-slate-800">
                      왼쪽 입력칸에 매출 금액을 입력한 후 계산하기를 눌러주세요
                    </p>
                    <p className="text-xs text-slate-500">
                      예상 총매출(현재 달성 매출 + 추가 계약 매출)을 계산해
                      아래 기준으로 판정합니다.
                    </p>
                  </div>

                  <div className="border border-slate-200 rounded-lg divide-y divide-slate-200 text-sm">
                    <div className="px-4 py-3 flex items-center justify-between gap-4">
                      <span className="inline-flex items-center gap-2 font-semibold text-emerald-800">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                        목표 달성
                      </span>
                      <span className="text-xs sm:text-sm text-slate-600">
                        예상 총매출 ≥ 월 목표 매출 (부족분 미표시)
                      </span>
                    </div>
                    <div className="px-4 py-3 flex items-center justify-between gap-4">
                      <span className="inline-flex items-center gap-2 font-semibold text-amber-800">
                        <TrendingUp className="w-4 h-4 text-amber-700" />
                        목표 근접
                      </span>
                      <span className="text-xs sm:text-sm text-slate-600">
                        월 목표 매출의 90% 이상 ~ 100% 미만 (부족분 안내)
                      </span>
                    </div>
                    <div className="px-4 py-3 flex items-center justify-between gap-4">
                      <span className="inline-flex items-center gap-2 font-semibold text-red-800">
                        <AlertTriangle className="w-4 h-4 text-red-700" />
                        목표 미달
                      </span>
                      <span className="text-xs sm:text-sm text-slate-600">
                        월 목표 매출의 90% 미만 (부족분 안내)
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* 최근 판정 내역 (기록이 있을 때만 표시) */}
        {history.length > 0 && (
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  최근 판정 내역
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClearHistory}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>내역 삭제</span>
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4 whitespace-nowrap">시각</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">
                      월 목표 매출
                    </th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">
                      현재 달성 매출
                    </th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">
                      추가 계약 매출
                    </th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">
                      예상 총매출
                    </th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">
                      부족분
                    </th>
                    <th className="py-2.5 px-4 whitespace-nowrap">판정</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((entry) => (
                    <tr
                      key={entry.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-2.5 px-4 font-numeric text-xs text-slate-500 whitespace-nowrap">
                        {entry.evaluatedAt}
                      </td>
                      <td className="py-2.5 px-4 text-right font-numeric text-slate-700 whitespace-nowrap">
                        {formatAmount(entry.monthlyTarget)}만원
                      </td>
                      <td className="py-2.5 px-4 text-right font-numeric text-slate-700 whitespace-nowrap">
                        {formatAmount(entry.currentSales)}만원
                      </td>
                      <td className="py-2.5 px-4 text-right font-numeric text-slate-700 whitespace-nowrap">
                        {formatAmount(entry.additionalContract)}만원
                      </td>
                      <td className="py-2.5 px-4 text-right font-numeric font-semibold text-slate-900 whitespace-nowrap">
                        {formatAmount(entry.expectedTotal)}만원
                      </td>
                      <td className="py-2.5 px-4 text-right font-numeric text-slate-600 whitespace-nowrap">
                        {entry.judgment === '목표 달성'
                          ? '-'
                          : `${formatAmount(entry.shortfall)}만원 부족`}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                            entry.judgment === '목표 달성'
                              ? 'text-emerald-700'
                              : entry.judgment === '목표 근접'
                                ? 'text-amber-700'
                                : 'text-red-700'
                          }`}
                        >
                          {entry.judgment === '목표 달성' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : entry.judgment === '목표 근접' ? (
                            <TrendingUp className="w-3.5 h-3.5" />
                          ) : (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          )}
                          {entry.judgment}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
