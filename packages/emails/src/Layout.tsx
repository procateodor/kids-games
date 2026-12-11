/** @jsxRuntime automatic */
/** @jsxImportSource react */
import type { ReactNode } from 'react';
import { Body, Button, Container, Head, Heading, Hr, Html, Link, Preview, Section, Text } from 'react-email';
import colors from '@poiana/tokens/email.json' with { type: 'json' };
import type { Locale } from './copy';

/**
 * The frame of every message (doc 22 §8): one column, system fonts, the email colours of the token build, no image,
 * no remote resource, no tracking. The wordmark is text.
 */
const font = "-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export function Layout(p: { locale: Locale; preview: string; heading: string; children: ReactNode; footer: string; signature: string }) {
  return (
    <Html lang={p.locale} dir="ltr">
      <Head />
      <Preview>{p.preview}</Preview>
      <Body style={{ backgroundColor: colors['surface-page'], color: colors['text-primary'], fontFamily: font, margin: 0, padding: '24px 0' }}>
        <Container style={{ backgroundColor: colors['surface-card'], border: `1px solid ${colors['border-subtle']}`, borderRadius: 12, maxWidth: 560, padding: '32px 28px' }}>
          <Text style={{ fontSize: 20, fontWeight: 700, margin: '0 0 24px', color: colors['text-primary'] }}>Poiana</Text>
          <Heading as="h1" style={{ fontSize: 24, lineHeight: '32px', margin: '0 0 16px' }}>{p.heading}</Heading>
          {p.children}
          <Text style={{ fontSize: 16, lineHeight: '24px', margin: '24px 0 0' }}>{p.signature}</Text>
          <Hr style={{ borderColor: colors['border-subtle'], margin: '24px 0' }} />
          <Text style={{ fontSize: 13, lineHeight: '20px', color: colors['text-secondary'], margin: 0 }}>{p.footer}</Text>
        </Container>
      </Body>
    </Html>
  );
}

export const Paragraph = ({ children }: { children: ReactNode }) => (
  <Text style={{ fontSize: 16, lineHeight: '24px', margin: '0 0 16px' }}>{children}</Text>
);

/** The call to action and, below it, the same address as text, for clients that block buttons. */
export function Action(p: { href: string; label: string; fallback: string }) {
  return (
    <Section style={{ margin: '8px 0 16px' }}>
      <Button href={p.href} style={{ backgroundColor: colors['action-face'], color: colors['action-label'], borderRadius: 10, fontSize: 16, fontWeight: 700, padding: '14px 22px', textDecoration: 'none' }}>
        {p.label}
      </Button>
      <Text style={{ fontSize: 13, lineHeight: '20px', color: colors['text-secondary'], margin: '16px 0 0' }}>{p.fallback}</Text>
      <Text style={{ fontSize: 13, lineHeight: '20px', margin: '4px 0 0', wordBreak: 'break-all' }}>
        <Link href={p.href} style={{ color: colors['text-link'] }}>{p.href}</Link>
      </Text>
    </Section>
  );
}
