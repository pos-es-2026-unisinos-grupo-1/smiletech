import { describe, it, expect } from 'vitest';
import { generateCheckinQrValue } from '../checkin-qr';

describe('generateCheckinQrValue', () => {
  it('should generate the correct static check-in string format', () => {
    const clinicId = '123e4567-e89b-12d3-a456-426614174000';
    const expected = `smiletech-checkin:${clinicId}`;
    expect(generateCheckinQrValue(clinicId)).toBe(expected);
  });

  it('should handle whitespace by trimming clinicId', () => {
    const clinicId = '  123e4567-e89b-12d3-a456-426614174000  ';
    const expected = 'smiletech-checkin:123e4567-e89b-12d3-a456-426614174000';
    expect(generateCheckinQrValue(clinicId)).toBe(expected);
  });

  it('should throw an error or return empty string if clinicId is falsy', () => {
    expect(generateCheckinQrValue('')).toBe('');
    expect(generateCheckinQrValue(undefined as unknown as string)).toBe('');
  });
});
