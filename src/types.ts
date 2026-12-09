import type { Timestamp } from 'firebase/firestore';

export type LostItemStatus = '보관중' | '반환 완료';

export interface LostItem {
  id: string;
  ownerId: string;
  itemName: string;
  category: string;
  foundLocation: string;
  status: LostItemStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  returnedAt?: Timestamp | null;
}

export interface StorageCalcResult {
  elapsedDays: number;
  retentionDays: number;
  isTransferTarget: boolean;
  remainingDays: number;
  foundDate: string;
  baseDate: string;
}

export const LOST_ITEM_LIMITS = {
  itemNameMax: 120,
  categoryMax: 60,
  foundLocationMax: 160,
} as const;

export const CATEGORY_SUGGESTIONS = [
  '지갑/카드',
  '전자기기',
  '가방/파우치',
  '우산',
  '열쇠',
  '의류/잡화',
  '신분증/서류',
  '기타',
] as const;
