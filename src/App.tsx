import { useEffect, useRef, useState } from 'react';
import { Download, LogIn, LogOut } from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { auth, db, googleProvider } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreErrors';
import { LostItemForm } from './components/LostItemForm';
import { LostItemList } from './components/LostItemList';
import { StorageCalculator } from './components/StorageCalculator';
import type { LostItem } from './types';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [items, setItems] = useState<LostItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [snapshotError, setSnapshotError] = useState<Error | null>(null);
  const itemNameInputRef = useRef<HTMLInputElement | null>(null);

  if (snapshotError) {
    throw snapshotError;
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setItems([]);
        setLoadingItems(false);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!authReady || !uid) return;
    setLoadingItems(true);
    const collectionPath = 'lostItems';
    const itemsQuery = query(
      collection(db, collectionPath),
      where('ownerId', '==', uid),
      limit(100),
    );

    const unsubscribe = onSnapshot(
      itemsQuery,
      (snapshot) => {
        const nextItems: LostItem[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: String(data.ownerId ?? ''),
            itemName: String(data.itemName ?? ''),
            category: String(data.category ?? ''),
            foundLocation: String(data.foundLocation ?? ''),
            status: data.status === '반환 완료' ? '반환 완료' : '보관중',
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
            returnedAt: data.returnedAt ?? null,
          };
        });

        nextItems.sort((a, b) => {
          const aTime = a.createdAt ? a.createdAt.toMillis() : Date.now();
          const bTime = b.createdAt ? b.createdAt.toMillis() : Date.now();
          return bTime - aTime;
        });

        setItems(nextItems);
        setLoadingItems(false);
      },
      (error) => {
        setLoadingItems(false);
        try {
          handleFirestoreError(error, OperationType.LIST, collectionPath);
        } catch (wrappedError) {
          setSnapshotError(
            wrappedError instanceof Error ? wrappedError : new Error(String(wrappedError)),
          );
        }
      },
    );

    return unsubscribe;
  }, [authReady, uid]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const message = error instanceof Error ? error.message : '로그인 중 오류가 발생했습니다.';
      if (!message.includes('popup-closed-by-user')) {
        setAuthError('Google 로그인에 실패했습니다. 팝업 차단을 해제한 뒤 다시 시도해 주세요.');
      }
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    await signOut(auth);
  };

  const handleFocusForm = () => {
    itemNameInputRef.current?.focus();
    itemNameInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            id="top"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            분실물 보관·반환 관리소
          </a>

          <nav aria-label="주요 메뉴" className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#register" className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              분실물 등록
            </a>
            <a href="#calculator" className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              보관 기한 계산
            </a>
            <a href="#list" className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              보관 목록
            </a>
          </nav>

          <div className="shrink-0">
            {authReady && user ? (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>로그아웃</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignIn()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Google 로그인</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="max-w-2xl">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              분실물 접수·반환 및 보관 기한 관리
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              분실물을 Firestore에 실시간으로 기록하고, 보관 기한에 따른 이관 대상을 바로 계산합니다.
              {user?.email ? (
                <span className="ml-1.5 text-slate-500">· 로그인 계정: {user.email}</span>
              ) : null}
            </p>
          </div>

          <a
            href="/lost-found-standalone.html"
            download="index.html"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>단일 HTML 파일 저장 (GitHub Pages용)</span>
          </a>
        </div>

        {authError && (
          <div role="alert" className="mt-4 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            {authError}
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-6">
            <LostItemForm
              user={user}
              itemNameInputRef={itemNameInputRef}
              onRequireSignIn={() => void handleSignIn()}
            />
            <StorageCalculator />
          </div>

          <div className="lg:col-span-7">
            <LostItemList
              user={user}
              authReady={authReady}
              items={items}
              loading={loadingItems}
              onSignIn={() => void handleSignIn()}
              onFocusForm={handleFocusForm}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>분실물 보관·반환 관리소</span>
          <span>정적 단일 HTML 문서(/docs/index.html) 지원 · 외부 AI/API 미사용</span>
        </div>
      </footer>
    </div>
  );
}
