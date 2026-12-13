import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { ChoiceGrid } from './ChoiceGrid';
import { Select } from './forms/Select';
import { Slider } from './Slider';

const meta: Meta = { title: 'Library/Choices' };
export default meta;

/** Tabular selection: one choice (a radio group) in two columns, with glyphs; and a one-column list. */
export const Single: StoryObj = {
  render: function Render() {
    const [look, setLook] = useState<'system' | 'light' | 'dark' | 'contrast'>('system');
    const [hints, setHints] = useState<'auto' | 'on' | 'off'>('auto');
    return (
      <div style={{ display: 'grid', gap: 24, maxWidth: 420 }}>
        <ChoiceGrid columns={2} label="Aspect" value={look} onChange={setLook} helper="Se aplică pe acest dispozitiv."
          options={[{ value: 'system', label: 'Ca sistemul', icon: 'auto' }, { value: 'light', label: 'Luminos', icon: 'sun' },
            { value: 'dark', label: 'Întunecat', icon: 'moon' }, { value: 'contrast', label: 'Contrast mare', icon: 'contrast' }]} />
        <ChoiceGrid columns={1} label="Indicii automate" value={hints} onChange={setHints}
          options={[{ value: 'auto', label: 'Automat', detail: 'Acasă pornite, în clasă la cerere' }, { value: 'on', label: 'Pornite' }, { value: 'off', label: 'Oprite' }]} />
      </div>
    );
  },
};

/** Several choices (checkboxes): the filters sheet's classes and areas. */
export const Multiple: StoryObj = {
  render: function Render() {
    const [grades, setGrades] = useState<string[]>(['prep']);
    return (
      <div style={{ maxWidth: 420 }}>
        <ChoiceGrid multiple columns={2} label="Clasă / grupă" value={grades} onChange={setGrades}
          options={[{ value: 'mica', label: 'Grupa mică' }, { value: 'mare', label: 'Grupa mare' }, { value: 'prep', label: 'Clasa pregătitoare' },
            { value: 'c1', label: 'Clasa I' }, { value: 'c2', label: 'Clasa a II-a' }, { value: 'c3', label: 'Clasa a III-a' }]} />
      </div>
    );
  },
};

/** A dropdown (a native select drawn as our field) and the slider. */
export const SelectAndSlider: StoryObj = {
  render: function Render() {
    const [cls, setCls] = useState('c1');
    const [vol, setVol] = useState(70);
    return (
      <div style={{ display: 'grid', gap: 24, maxWidth: 420 }}>
        <Select label="Clasa" value={cls} onChange={setCls} helper="Alegeți clasa pentru raport."
          options={[{ value: 'prep', label: 'Clasa pregătitoare' }, { value: 'c1', label: 'Clasa I' }, { value: 'c2', label: 'Clasa a II-a' }]} />
        <Slider label="Volumul efectelor" value={vol} onChange={setVol} iconStart="sound-off" iconEnd="sound-on" format={(v) => `${v}%`} />
      </div>
    );
  },
};
