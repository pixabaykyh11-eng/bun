/**
 * Payload-First Security TDD specification for /lostItems/{itemId}.
 * Verifies that all 12 adversarial "Dirty Dozen" payloads are rejected
 * with PERMISSION_DENIED by firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'create' | 'get' | 'list' | 'update' | 'delete';
  auth: { uid: string; email_verified: boolean } | null;
  docId: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Create',
    operation: 'create',
    auth: null,
    docId: 'item_001',
    payload: {
      ownerId: 'anon',
      itemName: '검정 우산',
      category: '우산',
      foundLocation: '1층 로비',
      status: '보관중',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Create',
    operation: 'create',
    auth: { uid: 'user_a', email_verified: false },
    docId: 'item_002',
    payload: {
      ownerId: 'user_a',
      itemName: '검정 우산',
      category: '우산',
      foundLocation: '1층 로비',
      status: '보관중',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Identity Spoofing on Create',
    operation: 'create',
    auth: { uid: 'attacker_uid', email_verified: true },
    docId: 'item_003',
    payload: {
      ownerId: 'victim_uid',
      itemName: '지갑',
      category: '지갑/카드',
      foundLocation: '카페테리아',
      status: '보관중',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Initial Status Bypass',
    operation: 'create',
    auth: { uid: 'user_a', email_verified: true },
    docId: 'item_004',
    payload: {
      ownerId: 'user_a',
      itemName: '에어팟',
      category: '전자기기',
      foundLocation: '열람실',
      status: '반환 완료',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow Field Injection',
    operation: 'create',
    auth: { uid: 'user_a', email_verified: true },
    docId: 'item_005',
    payload: {
      ownerId: 'user_a',
      itemName: '차키',
      category: '열쇠',
      foundLocation: '주차장',
      status: '보관중',
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Timestamp Forgery on Create',
    operation: 'create',
    auth: { uid: 'user_a', email_verified: true },
    docId: 'item_006',
    payload: {
      ownerId: 'user_a',
      itemName: '노트북 파우치',
      category: '가방/파우치',
      foundLocation: '2층 강의실',
      status: '보관중',
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'ID Poisoning (Oversized/Invalid ID)',
    operation: 'create',
    auth: { uid: 'user_a', email_verified: true },
    docId: 'x'.repeat(200),
    payload: {
      ownerId: 'user_a',
      itemName: '텀블러',
      category: '생활용품',
      foundLocation: '휴게실',
      status: '보관중',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Payload Bloat (itemName > 120 chars)',
    operation: 'create',
    auth: { uid: 'user_a', email_verified: true },
    docId: 'item_008',
    payload: {
      ownerId: 'user_a',
      itemName: 'A'.repeat(250),
      category: '기타',
      foundLocation: '로비',
      status: '보관중',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Cross-User List / Get',
    operation: 'list',
    auth: { uid: 'attacker_uid', email_verified: true },
    docId: 'victim_item',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Cross-User Update',
    operation: 'update',
    auth: { uid: 'attacker_uid', email_verified: true },
    docId: 'victim_item',
    payload: { status: '반환 완료' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Terminal State Revert',
    operation: 'update',
    auth: { uid: 'user_a', email_verified: true },
    docId: 'already_returned_item',
    payload: { status: '보관중' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Update Field Hijack',
    operation: 'update',
    auth: { uid: 'user_a', email_verified: true },
    docId: 'active_item',
    payload: { status: '반환 완료', itemName: '변조된 물품' },
    expected: 'PERMISSION_DENIED',
  },
];
