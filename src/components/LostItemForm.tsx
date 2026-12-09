import { useState, type FormEvent, type RefObject } from 'react';
import { Plus } from 'lucide-react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from '../firebase';
import { handleFirestoreError, OperationType } from '../firestoreErrors';
import { CATEGORY_SUGGESTIONS, LOST_ITEM_LIMITS } from '../types';

interface LostItemFormProps {
  user: User | null;
  itemNameInputRef: RefObject<HTMLInputElement | null>;
  onRequireSignIn: () => void;
}

export function LostItemForm({ user, itemNameInputRef, onRequireSignIn }: LostItemFormProps) {
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState('');
  const [foundLocation, setFoundLocation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [successNote, setSuccessNote] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setValidationError(null);
    setSuccessNote(null);

    if (!user) {
      onRequireSignIn();
      return;
    }

    const trimmedName = itemName.trim().slice(0, LOST_ITEM_LIMITS.itemNameMax);
    const trimmedCategory = category.trim().slice(0, LOST_ITEM_LIMITS.categoryMax);
    const trimmedLocation = foundLocation.trim().slice(0, LOST_ITEM_LIMITS.foundLocationMax);

    if (!trimmedName || !trimmedCategory || !trimmedLocation) {
      setValidationError('물품명, 분류, 발견 장소를 모두 입력해 주세요.');
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'lostItems'), {
        ownerId: user.uid,
        itemName: trimmedName,
        category: trimmedCategory,
        foundLocation: trimmedLocation,
        status: '보관중',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setItemName('');
      setCategory('');
      setFoundLocation('');
      setSuccessNote(`‘${trimmedName}’ 항목이 보관중 상태로 등록되었습니다.`);
      itemNameInputRef.current?.focus();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'lostItems');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="register" className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="pb-4 border-b border-slate-100">
        <h2 className="text-lg font-semibold text-slate-900">분실물 등록</h2>
        <p className="mt-1 text-sm text-slate-600">
          등록 시 초기 상태는 <span className="font-medium text-slate-900">보관중</span>으로 저장됩니다.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
        <div>
          <label htmlFor="item-name" className="block text-sm font-medium text-slate-700 mb-1.5">
            물품명
          </label>
          <input
            ref={itemNameInputRef}
            id="item-name"
            type="text"
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            maxLength={LOST_ITEM_LIMITS.itemNameMax}
            placeholder="예: 검정색 가죽 반지갑"
            required
            className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
          />
        </div>

        <div>
          <label htmlFor="item-category" className="block text-sm font-medium text-slate-700 mb-1.5">
            분류
          </label>
          <input
            id="item-category"
            type="text"
            list="category-suggestions"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            maxLength={LOST_ITEM_LIMITS.categoryMax}
            placeholder="예: 지갑/카드, 전자기기, 우산"
            required
            className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
          />
          <datalist id="category-suggestions">
            {CATEGORY_SUGGESTIONS.map((option) => (
              <option key={option} value={option} />
            ))}
          </datalist>
        </div>

        <div>
          <label htmlFor="found-location" className="block text-sm font-medium text-slate-700 mb-1.5">
            발견 장소
          </label>
          <input
            id="found-location"
            type="text"
            value={foundLocation}
            onChange={(e) => setFoundLocation(e.target.value)}
            maxLength={LOST_ITEM_LIMITS.foundLocationMax}
            placeholder="예: 본관 1층 안내데스크 앞"
            required
            className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
          />
        </div>

        {validationError && (
          <p role="alert" className="text-sm text-red-600 font-medium">
            {validationError}
          </p>
        )}

        {successNote && (
          <p role="status" className="text-sm text-emerald-700 font-medium">
            {successNote}
          </p>
        )}

        <div className="pt-1">
          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{submitting ? '등록 중...' : '등록하기'}</span>
          </button>
        </div>
      </form>
    </section>
  );
}
