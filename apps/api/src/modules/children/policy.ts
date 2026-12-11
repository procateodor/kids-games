import { CHILDREN_MAX } from '@poiana/shared';

/**
 * Child profiles (doc 17 §6, D-079): a family's children, each a class of one. Only with `profiles.children` (resolved by
 * `modules/entitlements`), and at most CHILDREN_MAX per adult. Fields beyond the three are refused by the schema.
 */
export const mayAddChild = (existing: number, capability: boolean) =>
  !capability ? 'capability.required' as const : existing >= CHILDREN_MAX ? 'limit.reached' as const : null;
