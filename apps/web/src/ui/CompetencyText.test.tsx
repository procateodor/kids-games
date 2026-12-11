import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithI18n } from '@/test/i18n';
import { CompetencyText } from './CompetencyText';

const text = 'Text oficial, citat întocmai.';
const gloss = 'Our own English gloss.';

describe('CompetencyText (doc 19 §5.5)', () => {
  it('Romanian: the official text only, marked lang="ro"', async () => {
    await renderWithI18n(<CompetencyText text={text} gloss={gloss} />, 'ro');
    expect(screen.getByText(text).getAttribute('lang')).toBe('ro');
    expect(screen.queryByText(gloss)).toBeNull();
  });
  it('English: the gloss labelled as unofficial, the official Romanian text one tap away', async () => {
    await renderWithI18n(<CompetencyText text={text} gloss={gloss} />, 'en');
    expect(screen.getByText(gloss)).toBeTruthy();
    expect(screen.getByText('(unofficial translation)')).toBeTruthy();
    expect(screen.getByText('Official text (Romanian)').tagName).toBe('SUMMARY');
    expect(screen.getByText(text).getAttribute('lang')).toBe('ro');
  });
});
