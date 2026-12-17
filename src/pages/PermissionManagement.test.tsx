// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PreferencesProvider } from '../locales/Preferences';
import PermissionManagement from './PermissionManagement';
import type { AtlasConnection } from '../repositories/atlasRepository';
import type { AccountProfile } from '../repositories/firebaseAuth';

const staff: AccountProfile = {
  firebaseUid:'qa-staff', fullName:'QA Repairer', email:'repairer@example.invalid', role:'repairer',
  status:'active', permissionMode:'explicit', permissionVersion:1, permissions:[],
};
const owner: AccountProfile = {
  firebaseUid:'qa-owner', fullName:'QA Owner', email:'owner@example.invalid', role:'admin',
  status:'active', permissionMode:'protected', permissionVersion:0,
};

const wait = () => Promise.resolve();
beforeEach(() => {
  Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true});
  localStorage.clear();
  vi.spyOn(window,'confirm').mockReturnValue(true);
});
afterEach(() => { vi.restoreAllMocks(); document.body.textContent=''; });

async function interact(mount:HTMLElement,selector:string,work:(node:HTMLElement)=>void) {
  const node = mount.querySelector<HTMLElement>(selector);
  if (!node) throw new Error('Missing control: ' + selector);
  await act(async () => { work(node); await wait(); });
}

async function render(language:'en'|'ta') {
  localStorage.setItem('mobile-store-pos-preferences-v1',JSON.stringify({schemaVersion:1,language}));
  const request = vi.fn(async (action:string,input?:{grants:string[]}) => action === 'account:permissions'
    ? {...staff,permissionVersion:2,permissions:input?.grants}
    : {events:[]});
  const reload = vi.fn(async () => {});
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const router = createMemoryRouter([{path:'/',element:<PermissionManagement connection={{request} as unknown as AtlasConnection}
    profiles={[owner,staff]} employees={[]} templates={{repairer:['page.repairs','repairs.intake']}} templateVersion={0} reload={reload}/>}]);
  await act(async () => root.render(<PreferencesProvider><RouterProvider router={router}/></PreferencesProvider>));
  const button = (copy:string) => [...host.querySelectorAll('button')].find((node)=>node.textContent===copy)!;
  const select = async (uid:string) => interact(host,'select',(node)=>{
    (node as HTMLSelectElement).value=uid;
    node.dispatchEvent(new Event('change',{bubbles:true}));
  });
  return {host,root,request,button,select,reload};
}

describe('Permission management controls',()=>{
  it('applies a template, confirms a versioned save and reports success',async()=>{
    const work = await render('en');
    try {
      await work.select(staff.firebaseUid);
      expect(work.host.textContent).toContain('QA Repairer');
      await act(async () => work.button('Apply role template').click());
      const repairs = [...work.host.querySelectorAll('fieldset')].find((node)=>node.querySelector('legend')?.textContent==='Repairs');
      expect(repairs?.querySelector<HTMLInputElement>('input')?.checked).toBe(true);
      const reason = work.host.querySelector('textarea')!;
      await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value')?.set?.call(reason,'Synthetic test');
        reason.dispatchEvent(new Event('input',{bubbles:true}));
      });
      await act(async () => { work.button('Save permissions').click(); await wait(); });
      expect(work.request).toHaveBeenCalledWith('account:permissions',{
        uid:staff.firebaseUid,version:1,grants:['page.repairs','repairs.intake'],reason:'Synthetic test',
      });
      expect(work.reload).toHaveBeenCalledOnce();
      expect(work.host.textContent).toContain('Permissions saved.');
    } finally { await act(async () => work.root.unmount()); }
  });

  it('shows Tamil labels and locks all Owner permissions',async()=>{
    const work = await render('ta');
    try {
      await work.select(owner.firebaseUid);
      expect(work.host.textContent).toContain('அனுமதி மேலாண்மை');
      expect(work.host.textContent).toContain('பாதுகாக்கப்பட்ட உரிமையாளர் கணக்கு');
      const checks = [...work.host.querySelectorAll<HTMLInputElement>('input[type=checkbox]')];
      expect(checks.length).toBeGreaterThan(20);
      expect(checks.every((entry)=>entry.disabled && entry.checked)).toBe(true);
      expect(work.host.querySelector('textarea')).toBeNull();
    } finally { await act(async () => work.root.unmount()); }
  });
});
