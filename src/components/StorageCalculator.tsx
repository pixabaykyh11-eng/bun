import { useState, type FormEvent } from 'react';
import { Calculator, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { StorageCalcResult } from '../types';

function formatDateInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseUtcDayMs(dateStr: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return Date.UTC(year, month - 1, day);
}

export function StorageCalculator() {
  const today = new Date();
  const sevenDaysAgo = new Date(today.getTime() - 5 * 86400000);

  const [foundDate, setFoundDate] = useState<string>(formatDateInput(sevenDaysAgo));
  const [baseDate, setBaseDate] = useState<string>(formatDateInput(today));
  const [retentionDaysInput, setRetentionDaysInput] = useState<string>('7');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<StorageCalcResult | null>(null);

  const handleCalculate = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const foundMs = parseUtcDayMs(foundDate);
    const baseMs = parseUtcDayMs(baseDate);
    const retentionDays = Number(retentionDaysInput);

    if (foundMs === null || baseMs === null) {
      setError('습득일과 기준일을 올바르게 선택해 주세요.');
      setResult(null);
      return;
    }

    if (!Number.isFinite(retentionDays) || retentionDays < 0 || !Number.isInteger(retentionDays)) {
      setError('보관 기한(일)은 0 이상의 정수로 입력해 주세요.');
      setResult(null);
      return;
    }

    const elapsedDays = Math.round((baseMs - foundMs) / 86400000);

    if (elapsedDays < 0) {
      setError('기준일은 습득일보다 이전 날짜일 수 없습니다.');
      setResult(null);
      return;
    }

    const isTransferTarget = elapsedDays >= retentionDays;
    const remainingDays = retentionDays - elapsedDays;

    setResult({
      elapsedDays,
      retentionDays,
      isTransferTarget,
      remainingDays,
      foundDate,
      baseDate,
    });
  };

  return (
    <section id="calculator" className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="pb-4 border-b border-slate-100">
        <h2 className="text-lg font-semibold text-slate-900">보관 기한 계산기</h2>
        <p className="mt-1 text-sm text-slate-600">
          경과일(기준일 − 습득일)을 기준으로 보관 상태와 이관 여부를 판정합니다.
        </p>
      </div>

      <form onSubmit={handleCalculate} className="mt-5 space-y-4" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="calc-found-date" className="block text-sm font-medium text-slate-700 mb-1.5">
              습득일
            </label>
            <input
              id="calc-found-date"
              type="date"
              value={foundDate}
              onChange={(e) => setFoundDate(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div>
            <label htmlFor="calc-base-date" className="block text-sm font-medium text-slate-700 mb-1.5">
              기준일
            </label>
            <input
              id="calc-base-date"
              type="date"
              value={baseDate}
              onChange={(e) => setBaseDate(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            />
          </div>
        </div>

        <div>
          <label htmlFor="calc-retention-days" className="block text-sm font-medium text-slate-700 mb-1.5">
            보관 기한(일)
          </label>
          <input
            id="calc-retention-days"
            type="number"
            min={0}
            step={1}
            value={retentionDaysInput}
            onChange={(e) => setRetentionDaysInput(e.target.value)}
            placeholder="예: 7"
            required
            className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg tabular-nums placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-600 font-medium">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          <Calculator className="w-4 h-4" aria-hidden="true" />
          <span>계산하기</span>
        </button>
      </form>

      {result && (
        <div
          aria-live="polite"
          className={`mt-5 pt-5 border-t border-slate-100`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2">
              {result.isTransferTarget ? (
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
              )}
              <span
                className={`text-base font-bold ${
                  result.isTransferTarget ? 'text-red-700' : 'text-emerald-700'
                }`}
              >
                {result.isTransferTarget ? '이관 대상' : '보관 중'}
              </span>
            </div>

            {!result.isTransferTarget && (
              <span className="text-sm font-semibold text-slate-900 tabular-nums">
                남은 일수 {result.remainingDays}일
              </span>
            )}
          </div>

          <dl className="mt-3 grid grid-cols-3 gap-3 text-sm bg-slate-50 border border-slate-200 rounded-lg p-3.5">
            <div>
              <dt className="text-xs text-slate-500">경과일</dt>
              <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums">{result.elapsedDays}일</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">보관 기한</dt>
              <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums">{result.retentionDays}일</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">
                {result.isTransferTarget ? '초과 일수' : '남은 일수'}
              </dt>
              <dd
                className={`mt-0.5 font-semibold tabular-nums ${
                  result.isTransferTarget ? 'text-red-700' : 'text-emerald-700'
                }`}
              >
                {result.isTransferTarget
                  ? `${result.elapsedDays - result.retentionDays}일 경과`
                  : `${result.remainingDays}일`}
              </dd>
            </div>
          </dl>
        </div>
      )}
    </section>
  );
}
