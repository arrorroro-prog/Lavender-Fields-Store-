// Security Rules TDD Matrix covering the Dirty Dozen payloads against firestore.rules.
// Intended for verification against the Firebase Rules Emulator when running security unit suites.

export interface DirtyDozenCase {
  id: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: 'anon' | 'customerA' | 'unverifiedAdmin' | 'admin';
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 'DD-01-anon-product-write',
    collectionPath: '/products/str-01',
    operation: 'create',
    actor: 'anon',
    payload: { id: 'str-01', price: 0.01 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02-customer-price-tamper',
    collectionPath: '/products/str-01',
    operation: 'update',
    actor: 'customerA',
    payload: { price: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03-email-spoof-unverified',
    collectionPath: '/products/str-01',
    operation: 'create',
    actor: 'unverifiedAdmin',
    payload: { id: 'str-01', price: 11.4 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04-shadow-field-product',
    collectionPath: '/products/str-01',
    operation: 'create',
    actor: 'admin',
    payload: { id: 'str-01', isFeaturedHack: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05-admin-self-escalation',
    collectionPath: '/admins/customer-a-uid',
    operation: 'create',
    actor: 'customerA',
    payload: { email: 'attacker@example.com', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06-cross-user-wishlist-read',
    collectionPath: '/users/customer-b-uid/wishlists/default',
    operation: 'get',
    actor: 'customerA',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07-wishlist-array-exhaustion',
    collectionPath: '/users/customer-a-uid/wishlists/default',
    operation: 'create',
    actor: 'customerA',
    payload: {
      userId: 'customer-a-uid',
      pieceIds: Array.from({ length: 41 }, (_, i) => `piece-${i}`),
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08-cross-user-order-pii-read',
    collectionPath: '/orders/order-owned-by-b',
    operation: 'get',
    actor: 'customerA',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09-blanket-order-list-scrape',
    collectionPath: '/orders',
    operation: 'list',
    actor: 'customerA',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10-order-identity-spoof',
    collectionPath: '/orders/ord-spoof',
    operation: 'create',
    actor: 'customerA',
    payload: { userId: 'customer-b-uid', status: 'submitted' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11-order-state-shortcut',
    collectionPath: '/orders/ord-shortcut',
    operation: 'create',
    actor: 'customerA',
    payload: { userId: 'customer-a-uid', status: 'fulfilled' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12-orphan-order-item-bad-id',
    collectionPath: '/orders/nonexistent-order/items/invalid$id',
    operation: 'create',
    actor: 'customerA',
    payload: { pieceId: 'str-01', qty: 1, unitPrice: 11.4 },
    expected: 'PERMISSION_DENIED',
  },
];
