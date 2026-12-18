import type { ComponentType } from 'react';
import { Foundations } from './Foundations';
import { Themes } from './Themes';
import { Buttons } from './Buttons';
import { CHARACTERS_SECTIONS } from './Characters';
import { FORMS_SECTIONS } from './Forms';
import { OVERLAYS_SECTIONS } from './Overlays';
import { LEARNING_SECTIONS } from './Learning';

/** Every runbook section, in reading order; `group` builds the sidebar. Each group's file adds its sections here. */
export interface RunbookSection { id: string; title: string; group: string; Component: ComponentType }
export const SECTIONS: RunbookSection[] = [
  { id: 'foundations', title: 'Foundations', group: 'Design system', Component: Foundations },
  { id: 'themes', title: 'Themes', group: 'Design system', Component: Themes },
  { id: 'buttons', title: 'Buttons', group: 'Actions', Component: Buttons },
  ...FORMS_SECTIONS,
  ...OVERLAYS_SECTIONS,
  ...LEARNING_SECTIONS,
  ...CHARACTERS_SECTIONS,
];
