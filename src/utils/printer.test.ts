import {expect,it} from 'vitest';
import {duplicateCode,testCode} from '../../shared/retail-labels.mjs';
import {effectiveGrants} from '../../shared/employee-access.mjs';
import {printerDefaults,testBars,testLabelLayout,validPrinter} from './printer';
import type {Product} from '../types/database';

it('reserves the Code 128 identifier across catalogue keys',()=>{
  expect(testBars.format).toBe('CODE128');
  expect(duplicateCode([{barcode:testCode,sku:'Q'} as Product],[])).toBe(true);
  expect(duplicateCode([{barcode:'012345',sku:testCode.toLowerCase()} as Product],[])).toBe(true);
});
it('rejects unusable paper, fractional copies and margin conflicts',()=>{
  expect(validPrinter({...printerDefaults,paper:'bad'})).toBe(false);
  expect(validPrinter({...printerDefaults,copies:1.5})).toBe(false);
  expect(testLabelLayout({...printerDefaults,width:40,height:20},true).barHeight).toBeGreaterThanOrEqual(5);
  expect(testLabelLayout({...printerDefaults,width:30},true).error).toBeTruthy();
});
it('delegates synthetic printer access without any other page, posting or price grant',()=>{
  expect(effectiveGrants({role:'cashier',permissions:['printer.test','page.shop']})).toEqual(['printer.test']);
});
