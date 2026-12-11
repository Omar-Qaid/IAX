import { describe, it, expect } from 'vitest';
import { ApiError } from '@core/api/apiError';
import type { ApiResponse } from '@core/api/apiResponse';
import { apiDataRequirer, requireApiArray, requireApiData } from '@core/api/apiResponseData';

const ok = <T>(data: T): ApiResponse<T> => ({ data, success: true, message: '' });
const refused = <T>(message = ''): ApiResponse<T> => ({ data: null, success: false, message });

describe('requireApiData', () => {
  it('returns the payload of a successful envelope', () => {
    expect(requireApiData(ok({ recId: 1 }), 'site')).toEqual({ recId: 1 });
  });

  it('returns falsy payloads that are not null', () => {
    expect(requireApiData(ok(false), 'deletion')).toBe(false);
    expect(requireApiData(ok(0), 'count')).toBe(0);
  });

  it('prefers the message the server sent', () => {
    expect(() => requireApiData(refused('Site is in use.'), 'site')).toThrowError(
      'Site is in use.'
    );
  });

  it('names the resource when the server sent no message', () => {
    expect(() => requireApiData(refused(), 'site')).toThrowError(
      'The site response did not contain data.'
    );
  });

  it('throws 500 by default and the given status otherwise', () => {
    const fail = (status?: number) => {
      try {
        requireApiData(refused(), 'site', status === undefined ? {} : { status });
        return null;
      } catch (error) {
        return error as ApiError;
      }
    };
    expect(fail()?.status).toBe(500);
    expect(fail(400)?.status).toBe(400);
  });

  it('refuses an envelope whose success flag is false even with data', () => {
    expect(() => requireApiData({ data: [1], success: false, message: '' }, 'list')).toThrowError(
      ApiError
    );
  });
});

describe('requireApiArray', () => {
  it('returns an array payload', () => {
    expect(requireApiArray(ok([1, 2]), 'rows')).toEqual([1, 2]);
  });

  it('refuses a payload that is not an array', () => {
    const response = { data: { rows: [] }, success: true, message: '' } as unknown as ApiResponse<
      number[]
    >;
    expect(() => requireApiArray(response, 'rows')).toThrowError(
      'The rows response did not contain data.'
    );
  });
});

describe('apiDataRequirer', () => {
  it('applies the wording and status declared once for the file', () => {
    const requireData = apiDataRequirer({ message: 'Item group request failed.', status: 400 });
    try {
      requireData(refused());
      expect.unreachable();
    } catch (error) {
      expect((error as ApiError).message).toBe('Item group request failed.');
      expect((error as ApiError).status).toBe(400);
    }
  });

  it('lets a call state its own message', () => {
    const requireData = apiDataRequirer({ status: 400 });
    expect(() => requireData(refused(), 'Barcode could not be created.')).toThrowError(
      'Barcode could not be created.'
    );
  });

  it('keeps the file status when a call overrides only the message', () => {
    const requireData = apiDataRequirer({ status: 400 });
    try {
      requireData(refused(), 'Barcode could not be created.');
      expect.unreachable();
    } catch (error) {
      expect((error as ApiError).status).toBe(400);
    }
  });

  it('checks arrays through .array', () => {
    const requireData = apiDataRequirer({ status: 400 });
    expect(requireData.array(ok([1]))).toEqual([1]);
    const notAnArray = { data: 1, success: true, message: '' } as unknown as ApiResponse<number[]>;
    expect(() => requireData.array(notAnArray, 'Barcodes could not be loaded.')).toThrowError(
      'Barcodes could not be loaded.'
    );
  });

  it('takes a per-call status override', () => {
    const requireData = apiDataRequirer({ status: 400 });
    try {
      requireData.array(refused<number[]>(), 'Legal entities could not be loaded.', {
        status: 500,
      });
      expect.unreachable();
    } catch (error) {
      expect((error as ApiError).status).toBe(500);
    }
  });
});
