import { PERMISSIONS } from './permissions';

type Permissions = typeof PERMISSIONS;

/**
 * Prefixes that have all four CRUD permissions, such as `INVENTORY_TRANSACTION`
 * for `INVENTORY_TRANSACTION_VIEW` … `_DELETE`. A prefix missing one of them is
 * not assignable, so a typo cannot reach a page.
 */
export type CrudPermissionPrefix = {
  [K in keyof Permissions]: K extends `${infer P}_VIEW`
    ? `${P}_CREATE` extends keyof Permissions
      ? `${P}_EDIT` extends keyof Permissions
        ? `${P}_DELETE` extends keyof Permissions
          ? P
          : never
        : never
      : never
    : never;
}[keyof Permissions];

export interface CrudPermissions {
  view: string;
  create: string;
  edit: string;
  delete: string;
}

/**
 * The `permissions` block a list or details page declares, from one prefix:
 *
 * ```ts
 * permissions: crudPermissions('INVENTORY_TRANSACTION'),
 * ```
 */
export function crudPermissions(prefix: CrudPermissionPrefix): CrudPermissions {
  return {
    view: PERMISSIONS[`${prefix}_VIEW` as keyof Permissions],
    create: PERMISSIONS[`${prefix}_CREATE` as keyof Permissions],
    edit: PERMISSIONS[`${prefix}_EDIT` as keyof Permissions],
    delete: PERMISSIONS[`${prefix}_DELETE` as keyof Permissions],
  };
}
