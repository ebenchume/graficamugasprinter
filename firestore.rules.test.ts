// Security Rules Verification Suite (Phase 0 TDD Spec for @firebase/rules-unit-testing)
// Covers the 12 adversarial payloads defined in /security_spec.md.

export const DIRTY_DOZEN_TESTS = [
  {
    id: 'DD-01',
    name: 'Shadow Ghost Field on Product Create',
    collection: 'products',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    name: 'Unverified Admin Email Spoof',
    collection: 'sales',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    name: 'Self-Assigned Admin Escalation',
    collection: 'admins',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    name: 'Public Scraping of Private Orders',
    collection: 'orders',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    name: 'Public Enumeration of Tracking Codes',
    collection: 'publicTracking',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    name: 'Orphaned Order Without Tracking Doc',
    collection: 'orders',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    name: 'Status Shortcutting on Public Order',
    collection: 'orders',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    name: 'ID Poisoning with Invalid Characters',
    collection: 'publicTracking',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    name: 'Denial-of-Wallet Oversized String',
    collection: 'orders',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    name: 'Client-Forged Timestamp',
    collection: 'orders',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    name: 'Unbounded Array Injection on statusLog',
    collection: 'publicTracking',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    name: 'Public Tampering with Tracking Status',
    collection: 'publicTracking',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
] as const;
