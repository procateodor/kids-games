import { CHILDREN_MAX } from '@poiana/shared';
import { CAPABILITIES } from '../classes/policy';

/**
 * Child profiles (doc 17 §6, D-079): a family's children, each a class of one. Only with `profiles.children` (a
 * constant until Phase 17), and at most CHILDREN_MAX per adult. Fields beyond the three are refused by the schema.
 */
export const mayAddChild = (existing: number, capability: boolean = CAPABILITIES['profiles.children']) =>
  !capability ? 'capability.required' as const : existing >= CHILDREN_MAX ? 'limit.reached' as const : null;
