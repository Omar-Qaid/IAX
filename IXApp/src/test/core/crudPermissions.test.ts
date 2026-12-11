import { describe, it, expect } from 'vitest';
import { PERMISSIONS } from '@core/permissions/permissions';
import { crudPermissions } from '@core/permissions/crudPermissions';

describe('crudPermissions', () => {
  it('reads the four permissions of a prefix', () => {
    expect(crudPermissions('INVENTORY_TRANSACTION')).toEqual({
      view: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
      create: PERMISSIONS.INVENTORY_TRANSACTION_CREATE,
      edit: PERMISSIONS.INVENTORY_TRANSACTION_EDIT,
      delete: PERMISSIONS.INVENTORY_TRANSACTION_DELETE,
    });
  });

  it('resolves every value to a defined permission string', () => {
    const resolved = crudPermissions('MAIN_ACCOUNT');
    for (const value of Object.values(resolved)) {
      expect(typeof value).toBe('string');
      expect(value).not.toBe('');
    }
  });
});
