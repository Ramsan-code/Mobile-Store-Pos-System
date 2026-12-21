import type { ComponentPropsWithoutRef } from 'react';
import { LKR_PREFIX } from '../utils/presentation';

export default function MoneyInput(props: ComponentPropsWithoutRef<'input'>) {
  return (
    <span className="money-input">
      <span className="money-input-prefix" aria-hidden="true" data-prefix={LKR_PREFIX}/>
      <input {...props} type="number"/>
    </span>
  );
}
