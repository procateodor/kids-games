/** Martinel, the bear cub (doc 03 §7.3): box 220 × 260. */
export type MartinelMouth = 'smile' | 'open' | 'oh';

export function MartinelArt({ mouth = 'smile' }: { mouth?: MartinelMouth }) {
  return (
    <>
      <g data-part="leg-left"><ellipse cx="74" cy="240" rx="30" ry="20" fill="var(--bear-500)" /><ellipse cx="74" cy="244" rx="14" ry="9" fill="var(--muzzle-200)" /></g>
      <g data-part="leg-right"><ellipse cx="146" cy="240" rx="30" ry="20" fill="var(--bear-500)" /><ellipse cx="146" cy="244" rx="14" ry="9" fill="var(--muzzle-200)" /></g>
      <g data-part="body">
        <ellipse cx="114" cy="184" rx="70" ry="72" fill="var(--bear-700)" />
        <ellipse cx="108" cy="178" rx="68" ry="70" fill="var(--bear-500)" />
        <ellipse data-part="belly" cx="110" cy="190" rx="42" ry="46" fill="var(--muzzle-200)" />
      </g>
      <g data-part="arm-left" style={{ transformOrigin: '52px 140px' }}><rect x="37" y="135" width="30" height="70" rx="15" fill="var(--bear-500)" /></g>
      <g data-part="arm-right" style={{ transformOrigin: '168px 140px' }}><rect x="153" y="135" width="30" height="70" rx="15" fill="var(--bear-500)" /></g>
      <g data-part="head-group" style={{ transformOrigin: '110px 136px' }}>
        <g data-part="ear-left" style={{ transformOrigin: '56px 36px' }}><circle cx="56" cy="36" r="22" fill="var(--bear-500)" /><circle cx="56" cy="36" r="12" fill="var(--muzzle-200)" /></g>
        <g data-part="ear-right" style={{ transformOrigin: '164px 36px' }}><circle cx="164" cy="36" r="22" fill="var(--bear-500)" /><circle cx="164" cy="36" r="12" fill="var(--muzzle-200)" /></g>
        <ellipse cx="114" cy="88" rx="66" ry="58" fill="var(--bear-700)" />
        <ellipse data-part="head" cx="108" cy="82" rx="64" ry="56" fill="var(--bear-500)" />
        <ellipse data-part="muzzle" cx="110" cy="102" rx="30" ry="22" fill="var(--muzzle-200)" />
        <path data-part="nose" d="M100 88 h20 l-10 12 z" fill="var(--ink-900)" stroke="var(--ink-900)" strokeWidth="4" strokeLinejoin="round" />
        <g data-part="eye-left" style={{ transformOrigin: '86px 76px' }}><ellipse cx="86" cy="76" rx="8" ry="10" fill="var(--ink-900)" /><circle cx="83" cy="72" r="3" fill="var(--white)" /></g>
        <g data-part="eye-right" style={{ transformOrigin: '134px 76px' }}><ellipse cx="134" cy="76" rx="8" ry="10" fill="var(--ink-900)" /><circle cx="131" cy="72" r="3" fill="var(--white)" /></g>
        <path data-part="brow-left" d="M78 60 q8 -6 16 0" fill="none" stroke="var(--bear-700)" strokeWidth="4" strokeLinecap="round" style={{ transformOrigin: '86px 60px' }} />
        <path data-part="brow-right" d="M126 60 q8 -6 16 0" fill="none" stroke="var(--bear-700)" strokeWidth="4" strokeLinecap="round" style={{ transformOrigin: '134px 60px' }} />
        <g data-part="mouth" data-mouth={mouth}>
          <path data-shape="smile" d="M100 110 q10 9 20 0" fill="none" stroke="var(--ink-900)" strokeWidth="3" strokeLinecap="round" />
          <ellipse data-shape="open" cx="110" cy="113" rx="10" ry="8" fill="var(--apple-700)" />
          <circle data-shape="oh" cx="110" cy="114" r="7" fill="var(--ink-900)" />
        </g>
      </g>
    </>
  );
}
export const MARTINEL_BOX = { width: 220, height: 260 } as const;
