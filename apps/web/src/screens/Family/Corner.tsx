import { useEffect, useReducer } from 'react';
import { useLocation } from 'react-router';
import type { DeviceAccounts } from '@/platform/account/device';
import { accounts } from '@/platform/account/load';
import { useGate } from '@/platform/session/gate';
import { Frame } from './Frame';
import { Fresh } from './Fresh';
import { Gate } from './Gate';
import { useGateGuard } from './guard';
import { Home } from './Home';
import { Forgot, Renew } from './Password';
import { SignIn } from './SignIn';
import { SignUp } from './SignUp';
import { Start } from './Start';

/**
 * The adults' corner of the static site (`/cont` and what is under it): the gate, then the page asked for, as far as it
 * makes sense: nobody signed in meets the way in, and a device without an account what one is good for. Leaving closes
 * the gate behind the adult.
 */
export function Corner() {
  const passed = useGate((g) => g.passed);
  const { pathname } = useLocation();
  const [, again] = useReducer((n: number) => n + 1, 0);
  useEffect(() => () => useGate.getState().close(), []);
  useGateGuard();
  return <Frame>{passed ? <Page path={pathname.replace(/^\/cont\/?|\/$/g, '')} again={again} /> : <Gate />}</Frame>;
}

function Page({ path, again }: { path: string; again(): void }) {
  const back = accounts() as DeviceAccounts;
  const state = back.state();
  if (path === 'progres') return <Fresh />;
  if (path === 'creare') return <SignUp key="up" />;
  if (state === 'locked') {
    if (path === 'resetare') return <Forgot />;
    if (path === 'parola-noua') return <Renew />;
    if (!back.open()) return <SignIn />;
  }
  return back.open() ? <Home back={back} onClosed={again} /> : <Start back={back} onOpen={again} />;
}
