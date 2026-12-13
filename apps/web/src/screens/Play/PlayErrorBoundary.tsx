import { Component, type ReactNode } from 'react';
import { ErrorPanel } from '@/ui/ErrorPanel';
import { Backdrop } from '@/engine-kit/stage/Backdrop';
import { getI18n } from '@/platform/i18n/init';
import css from '../Play.module.css';

/** An exception inside the host or a Scene: „Hopa, ceva n-a mers.” (doc 05 §14), on the glade, without alarm (D-102). Nothing is sent anywhere. */
export class PlayErrorBoundary extends Component<{ children: ReactNode; onRestart(): void; onBack(): void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) { console.error(error); }
  render() {
    if (!this.state.failed) return this.props.children;
    const t = getI18n().t;
    return (
      <div className={css.scene}>
        <Backdrop theme="meadow-morning" animated={false} />
        <div className={css.sheet}>
          <ErrorPanel tone="broken" message={t('game:error.crash')} actions={[
            { label: t('game:error.restart'), onAction: () => { this.setState({ failed: false }); this.props.onRestart(); }, primary: true },
            { label: t('common:back.levels'), onAction: this.props.onBack },
          ]} />
        </div>
      </div>
    );
  }
}
