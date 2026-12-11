import { Component, type ReactNode } from 'react';
import { ErrorPanel } from '@/ui/ErrorPanel';
import { getI18n } from '@/platform/i18n/init';

/** An exception inside the host or a Scene: „Hopa, ceva n-a mers.” (doc 05 §14). Nothing is sent anywhere. */
export class PlayErrorBoundary extends Component<{ children: ReactNode; onRestart(): void; onBack(): void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) { console.error(error); }
  render() {
    if (!this.state.failed) return this.props.children;
    const t = getI18n().t;
    return <ErrorPanel message={t('game:error.crash')} actions={[
      { label: t('game:error.restart'), onAction: () => { this.setState({ failed: false }); this.props.onRestart(); }, primary: true },
      { label: t('common:back.levels'), onAction: this.props.onBack },
    ]} />;
  }
}
