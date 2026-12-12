const LEAF = 'M0 0 C14 -9 38 -9 54 0 C38 9 14 9 0 0 Z'

type Tone = 'ink' | 'light'

function palette(tone: Tone) {
  return tone === 'ink'
    ? { ink: '#26292b', stalk: '#5b8c51', node: '#3f6b3a', leaf: '#79a865', ring: undefined }
    : { ink: '#fbfaf4', stalk: '#9cc285', node: '#5b8c51', leaf: '#c6dfb4', ring: '#fbfaf4' }
}

/** Custom 한수 lettering: ㅎ's circle is a stone face, ㅏ and ㅜ stems are bamboo. */
export function HansuHangul({ width = 182, tone = 'ink' }: { width?: number; tone?: Tone }) {
  const c = palette(tone)
  return (
    <svg viewBox="0 0 280 200" width={width} height={(width * 200) / 280} role="img" aria-label="한수">
      <rect x="48" y="20" width="10" height="16" rx="5" fill={c.ink} />
      <rect x="26" y="40" width="54" height="10" rx="5" fill={c.ink} />
      <circle cx="53" cy="86" r="28" fill="#26292b" stroke={c.ring} strokeWidth={c.ring ? 4 : undefined} />
      <path d="M40 85 q4.5 -5.5 9 0" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" fill="none" />
      <path d="M57 85 q4.5 -5.5 9 0" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" fill="none" />
      <ellipse cx="38" cy="94" rx="4.5" ry="3" fill="#e9a07a" />
      <ellipse cx="68" cy="94" rx="4.5" ry="3" fill="#e9a07a" />
      <path d="M49 96 q4 4.5 8 0" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <rect x="98" y="18" width="14" height="110" rx="7" fill={c.stalk} />
      <rect x="96" y="52" width="18" height="4" rx="2" fill={c.node} />
      <rect x="96" y="94" width="18" height="4" rx="2" fill={c.node} />
      <rect x="108" y="66" width="26" height="10" rx="5" fill={c.stalk} />
      <path transform="translate(110 22) rotate(-35) scale(0.6)" d={LEAF} fill={c.leaf} />
      <rect x="34" y="136" width="10" height="42" rx="5" fill={c.ink} />
      <rect x="34" y="168" width="92" height="10" rx="5" fill={c.ink} />
      <path d="M206 24 L176 78" stroke={c.ink} strokeWidth="10" strokeLinecap="round" fill="none" />
      <path d="M199 40 L236 78" stroke={c.ink} strokeWidth="10" strokeLinecap="round" fill="none" />
      <rect x="160" y="100" width="94" height="10" rx="5" fill={c.ink} />
      <rect x="200" y="112" width="14" height="66" rx="7" fill={c.stalk} />
      <rect x="198" y="140" width="18" height="4" rx="2" fill={c.node} />
      <path transform="translate(214 128) rotate(-30) scale(0.5)" d={LEAF} fill={c.leaf} />
    </svg>
  )
}

/** Custom HANSU lettering: H stems are bamboo, U is a bamboo bowl holding a stone. */
export function HansuLatin({ width = 92, tone = 'ink' }: { width?: number; tone?: Tone }) {
  const c = palette(tone)
  const stroke = { stroke: c.ink, strokeWidth: 12, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' }
  return (
    <svg viewBox="0 0 306 80" width={width} height={(width * 80) / 306} role="img" aria-label="HANSU">
      <rect x="10" y="10" width="12" height="60" rx="6" fill={c.stalk} />
      <rect x="40" y="10" width="12" height="60" rx="6" fill={c.stalk} />
      <rect x="18" y="36" width="26" height="10" rx="5" fill={c.ink} />
      <path d="M70 70 L92 12 L114 70" {...stroke} />
      <path d="M81 50 H103" {...stroke} strokeWidth={10} />
      <path d="M134 70 V12 L170 70 V12" {...stroke} />
      <path d="M226 20 C220 10 194 10 193 25 C192 40 228 38 228 54 C228 72 198 72 190 62" {...stroke} />
      <path d="M248 12 V44 A23 23 0 0 0 294 44 V12" {...stroke} stroke={c.stalk} />
      <circle cx="271" cy="46" r="13" fill="#26292b" stroke={c.ring} strokeWidth={c.ring ? 2.5 : undefined} />
      <circle cx="266" cy="44" r="2" fill="#fff" />
      <circle cx="276" cy="44" r="2" fill="#fff" />
    </svg>
  )
}
