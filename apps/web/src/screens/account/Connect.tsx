import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { PAIRING_MINUTES, type PairingStart } from '@poiana/shared';
import { ApiError, claimPairing, NetworkError, startPairing } from '@/platform/api/client';
import { useDevice } from '@/platform/session/deviceStore';
import { useSession } from '@/platform/session/sessionStore';
import { pairWith, unpair } from '@/platform/sync/device';
import { grants, useEntitlements } from '@/platform/entitlements/store';
import { Button } from '@/ui/Button';
import { Loader } from '@/ui/Loader';
import { ErrorBanner, StatusBanner } from '@/ui/adult/ErrorBanner';
import { PairingCode } from '@/ui/adult/PairingCode';
import { Modal } from '@/ui/overlays/Modal';
import { showToast } from '@/ui/toastStore';
import type { AuthFailure } from '@/platform/session/authApi';
import { failureOf } from './failure';
import { OfflinePackButton } from './components/OfflinePackButton';
import css from './account.module.css';

export const POLL_MS = 3000;

/**
 * „Conectează tabla” (doc 13 Phase 16, doc 17 §7): the board shows a code and waits; an adult approves it on their
 * phone. The board never holds an adult's account: once paired it shows its class's name and nothing of the teacher.
 */
export function Connect() {
  const { t, i18n } = useTranslation('account');
  const navigate = useNavigate();
  const signedIn = useSession((s) => !!s.profile);
  const device = useDevice((s) => s.device);
  const plus = useEntitlements((s) => grants(s.data, 'content.plus'));
  const fmt = (at: number) => new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'ro-RO', { dateStyle: 'medium' }).format(new Date(at));
  const [pairing, setPairing] = useState<(PairingStart & { deadline: number }) | null>(null);
  const [expired, setExpired] = useState(false);
  const [waitingNet, setWaitingNet] = useState(false);
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const [confirm, setConfirm] = useState(false);
  const done = useRef(false);

  const start = async () => {
    setFailure(null); setExpired(false);
    // The deadline is counted on this board's own clock from the code's lifetime: a board whose clock is wrong would
    // otherwise see every code as expired (or never expired). The server's answer is final either way.
    try { setPairing({ ...(await startPairing()), deadline: Date.now() + PAIRING_MINUTES * 60_000 }); } catch (e) { setFailure(failureOf(e)); }
  };

  useEffect(() => {
    if (!pairing) return;
    let stop = false;
    const tick = async () => {
      if (stop || done.current) return;
      if (Date.now() >= pairing.deadline) { setExpired(true); setPairing(null); return; }
      try {
        const s = await claimPairing(pairing.id, pairing.secret);
        setWaitingNet(false);
        if (s.status === 'paired' && !stop) {
          done.current = true;
          await pairWith(s.device);
          showToast({ tone: 'success', text: t('connect.paired', { name: s.device.className }) });
          navigate('/jocuri', { replace: true });
          return;
        }
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) { setExpired(true); setPairing(null); return; }
        setWaitingNet(e instanceof NetworkError);
      }
      if (!stop) timer = window.setTimeout(() => void tick(), POLL_MS);
    };
    let timer = window.setTimeout(() => void tick(), POLL_MS);
    return () => { stop = true; window.clearTimeout(timer); };
  }, [pairing, navigate, t]);

  if (device) {
    return (
      <>
        <h1 className={css.title}>{t('connect.title')}</h1>
        <section className={css.section} aria-labelledby="con-paired">
          <h2 id="con-paired" className={css.sectionTitle}>{t('connect.pairedTitle')}</h2>
          <p data-testid="paired-class">{t('connect.pairedFor', { name: device.className })}</p>
          <p className={css.note}>{t('connect.pairedNote')}</p>
          <div><Button variant="secondary" onClick={() => setConfirm(true)}>{t('connect.disconnect')}</Button></div>
        </section>
        {plus && (
          <section className={css.section} aria-labelledby="con-pack">
            <h2 id="con-pack" className={css.sectionTitle}>{t('pack.title')}</h2>
            <p className={css.note}>{t('pack.intro')}</p>
            <OfflinePackButton format={fmt} />
          </section>
        )}
        <Modal open={confirm} onClose={() => setConfirm(false)} role="alertdialog" title={t('connect.disconnectTitle')}
          footer={<><Button variant="quiet" autoFocus onClick={() => setConfirm(false)}>{t('classes.cancel')}</Button>
            <Button variant="destructive" onClick={() => void unpair(true).then(() => { setConfirm(false); showToast({ tone: 'success', text: t('connect.disconnected') }); })}>{t('connect.disconnect')}</Button></>}>
          <p>{t('connect.disconnectBody')}</p>
        </Modal>
      </>
    );
  }

  const url = pairing ? `${location.origin}/cont/asociaza?cod=${pairing.code}` : '';
  return (
    <>
      <h1 className={css.title}>{t('connect.title')}</h1>
      <p className={css.intro}>{t('connect.intro')}</p>
      <ErrorBanner failure={failure} />
      {signedIn ? <StatusBanner tone="info">{t('connect.signedIn')}</StatusBanner> : pairing ? (
        <section className={css.section} aria-labelledby="con-code">
          <h2 id="con-code" className={css.sectionTitle}>{t('connect.codeTitle')}</h2>
          <PairingCode code={pairing.code} url={url} label={t('connect.codeLabel')} />
          <ol className={css.steps}>
            <li>{t('connect.step1')}</li>
            <li>{t('connect.step2', { code: pairing.code })}</li>
            <li>{t('connect.step3')}</li>
          </ol>
          {/* Doc 13 Phase 16 §11: the waiting state is the shell loader; success is the standard toast. */}
          <Loader delayMs={0} text={t(waitingNet ? 'connect.offline' : 'connect.waiting')} />
          <div><Button variant="quiet" onClick={() => setPairing(null)}>{t('classes.cancel')}</Button></div>
        </section>
      ) : (
        <section className={css.section} aria-labelledby="con-start">
          <h2 id="con-start" className={css.sectionTitle}>{t('connect.startTitle')}</h2>
          {expired && <StatusBanner tone="info">{t('connect.expired')}</StatusBanner>}
          <p className={css.note}>{t('connect.startNote')}</p>
          <div><Button onClick={() => void start()}>{t(expired ? 'connect.newCode' : 'connect.start')}</Button></div>
        </section>
      )}
    </>
  );
}
