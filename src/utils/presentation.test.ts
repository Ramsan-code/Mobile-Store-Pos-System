import { describe, expect, it } from 'vitest';
import { formatLKR } from './presentation';

describe('LKR presentation', () => {
  it.each([
    [0, 'Rs. 0.00'],
    [-0, 'Rs. 0.00'],
    [100, 'Rs. 100.00'],
    [1500, 'Rs. 1,500.00'],
    [55000, 'Rs. 55,000.00'],
    [2500.5, 'Rs. 2,500.50'],
    [8882.53, 'Rs. 8,882.53'],
    [1000000, 'Rs. 1,000,000.00'],
    [-5000, 'Rs. -5,000.00'],
    [99999999999.99, 'Rs. 99,999,999,999.99'],
  ])('formats %s as %s', (value, expected) => {
    expect(formatLKR(value as number)).toBe(expected);
  });

  it.each([undefined, null, NaN, Infinity, -Infinity, '1500', ''])('renders %s as unavailable', (value) => {
    expect(formatLKR(value as number | null | undefined)).toBe('—');
  });
});
