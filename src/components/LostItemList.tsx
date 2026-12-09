import { useMemo, useState } from 'react';
import { CheckCircle2, Clock, LogIn, Search, Trash2 } from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, updateDoc, type Timestamp } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from '../firebase';
import { handleFirestoreError, OperationType } from '../firestoreErrors';
import type { LostItem, LostItemStatus } from '../types';

type FilterStatus = 'all' | LostItemStatus;

interface LostItemListProps {
  user: User | null;
  authReady: boolean;
  items: LostItem[];
  loading: boolean;
  onSignIn: () => void;
  onFocusForm: () => void;
}

function formatTimestamp(ts: Timestamp | null | undefined): string {
  if (!ts) return '방금 전';
  const date = ts.toDate();
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}.${m}.${d} ${hh}:${mm}`;
}

export function LostItemList({
  user,
  authReady,
  items,
  loading,
  onSignIn,
  onFocusForm,
}: LostItemListProps) {
  const [filter, setFilter] = useState<FilterStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const stored = items.filter((item) => item.status === '보관중').length;
    const returned = items.filter((item) => item.status === '반환 완료').length;
    return {
      total: items.length,
      stored,
      returned,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (filter !== 'all' && item.status !== filter) return false;
      if (!q) return true;
      return (
        item.itemName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.foundLocation.toLowerCase().includes(q)
      );
    });
  }, [items, filter, searchQuery]);

  const handleMarkReturned = async (item: LostItem) => {
    if (!user || item.status === '반환 완료') return;
    setUpdatingId(item.id);
    const itemPath = `lostItems/${item.id}`;
    try {
      await updateDoc(doc(db, 'lostItems', item.id), {
        status: '반환 완료',
        updatedAt: serverTimestamp(),
        returnedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, itemPath);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (item: LostItem) => {
    if (!user) return;
    setDeletingId(item.id);
    const itemPath = `lostItems/${item.id}`;
    try {
      await deleteDoc(doc(db, 'lostItems', item.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, itemPath);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section id="list" className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">분실물 보관 목록</h2>
          <p className="mt-1 text-sm text-slate-600">
            Firestore에 실시간 저장된 분실물 현황입니다.
          </p>
        </div>

        <dl className="flex items-center gap-5 text-sm shrink-0">
          <div>
            <dt className="text-xs text-slate-500">전체</dt>
            <dd className="font-semibold text-slate-900 tabular-nums">{counts.total}건</dd>
          </div>
          <div className="h-7 w-px bg-slate-200" aria-hidden="true" />
          <div>
            <dt className="text-xs text-slate-500">보관중</dt>
            <dd className="font-semibold text-amber-700 tabular-nums">{counts.stored}건</dd>
          </div>
          <div className="h-7 w-px bg-slate-200" aria-hidden="true" />
          <div>
            <dt className="text-xs text-slate-500">반환 완료</dt>
            <dd className="font-semibold text-emerald-700 tabular-nums">{counts.returned}건</dd>
          </div>
        </dl>
      </div>

      {!authReady ? (
        <div className="mt-5 space-y-3" aria-busy="true" aria-label="인증 상태 확인 중">
          <div className="h-12 bg-slate-100 rounded-lg animate-pulse" />
          <div className="h-12 bg-slate-100 rounded-lg animate-pulse" />
          <div className="h-12 bg-slate-100 rounded-lg animate-pulse" />
        </div>
      ) : !user ? (
        <div className="mt-6 py-10 px-4 text-center border border-dashed border-slate-200 rounded-lg bg-slate-50/50">
          <p className="text-sm font-medium text-slate-900">
            분실물을 Firestore에 저장하고 목록을 확인하려면 로그인이 필요합니다.
          </p>
          <p className="mt-1.5 text-sm text-slate-600">
            Google 계정으로 로그인하면 본인 계정의 분실물 보관 대장이 안전하게 동기화됩니다.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>Google 로그인</span>
          </button>
        </div>
      ) : (
        <>
          <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
              {(
                [
                  { key: 'all', label: '전체' },
                  { key: '보관중', label: '보관중' },
                  { key: '반환 완료', label: '반환 완료' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    filter === tab.key
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative flex-1 sm:max-w-xs">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="물품명, 분류, 장소 검색"
                aria-label="분실물 검색"
                className="w-full pl-9 pr-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          </div>

          {loading ? (
            <div className="mt-5 space-y-2.5" aria-busy="true" aria-label="분실물 목록 불러오는 중">
              <div className="h-14 bg-slate-100 rounded-lg animate-pulse" />
              <div className="h-14 bg-slate-100 rounded-lg animate-pulse" />
              <div className="h-14 bg-slate-100 rounded-lg animate-pulse" />
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="mt-6 py-10 px-4 text-center border border-dashed border-slate-200 rounded-lg bg-slate-50/50">
              <p className="text-sm font-medium text-slate-900">
                {items.length === 0
                  ? '아직 등록된 분실물이 없습니다.'
                  : '검색 또는 필터 조건에 일치하는 분실물이 없습니다.'}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {items.length === 0
                  ? '왼쪽 입력칸에 물품명, 분류, 발견 장소를 입력해 첫 분실물을 등록해 보세요.'
                  : '검색어를 지우거나 다른 상태 탭을 선택해 보세요.'}
              </p>
              {items.length === 0 && (
                <button
                  type="button"
                  onClick={onFocusForm}
                  className="mt-4 inline-flex items-center px-4 py-2 text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  첫 분실물 등록하기
                </button>
              )}
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th scope="col" className="py-2.5 pr-4">
                      물품 정보
                    </th>
                    <th scope="col" className="py-2.5 px-3 whitespace-nowrap">
                      등록일
                    </th>
                    <th scope="col" className="py-2.5 px-3 whitespace-nowrap">
                      상태
                    </th>
                    <th scope="col" className="py-2.5 pl-3 text-right whitespace-nowrap">
                      처리
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredItems.map((item) => {
                    const isReturned = item.status === '반환 완료';
                    const isUpdating = updatingId === item.id;
                    const isDeleting = deletingId === item.id;

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 pr-4 align-middle">
                          <div className="font-medium text-slate-900 break-words">{item.itemName}</div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                            <span>{item.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.foundLocation}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 align-middle text-xs text-slate-500 tabular-nums whitespace-nowrap">
                          {formatTimestamp(item.createdAt)}
                        </td>
                        <td className="py-3 px-3 align-middle whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                              isReturned ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {isReturned ? (
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            ) : (
                              <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            )}
                            <span>{item.status}</span>
                          </span>
                        </td>
                        <td className="py-3 pl-3 align-middle text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-2">
                            {!isReturned ? (
                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() => void handleMarkReturned(item)}
                                className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                              >
                                {isUpdating ? '처리 중...' : '반환 완료'}
                              </button>
                            ) : (
                              <span className="text-xs text-slate-400 tabular-nums">
                                {item.returnedAt ? formatTimestamp(item.returnedAt) : '완료됨'}
                              </span>
                            )}
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => void handleDelete(item)}
                              aria-label={`${item.itemName} 삭제`}
                              title="목록에서 삭제"
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-red-50 disabled:opacity-50 transition-colors shrink-0"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}
