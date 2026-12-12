export type FaceMood = 'basic' | 'happy' | 'love' | 'surprised' | 'thinking' | 'sad'

const HEART = 'M0 3 C0 -1 5 -2 6 2 C7 -2 12 -1 12 3 C12 7 6 10 6 12 C6 10 0 7 0 3 Z'

/** Decorative stone character used in cards, buttons and headers (not the board stones). */
export default function FaceStone({
  mood = 'basic',
  color = 'black',
  size = 44,
  label,
}: {
  mood?: FaceMood
  color?: 'black' | 'white'
  size?: number
  label?: string
}) {
  const black = color === 'black'
  const face = black ? '#ffffff' : '#26292b'
  const line = { stroke: face, strokeWidth: 5, strokeLinecap: 'round' as const, fill: 'none' }
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ flexShrink: 0, display: 'block' }}
    >
      {black ? (
        <circle cx="60" cy="60" r="52" fill="#26292b" />
      ) : (
        <circle cx="60" cy="60" r="50" fill="#fbfaf4" stroke="#26292b" strokeWidth="5" />
      )}
      {black && <path d="M28 44 A36 36 0 0 1 46 24" stroke="#fff" strokeOpacity="0.35" strokeWidth="6" strokeLinecap="round" fill="none" />}

      {mood === 'happy' && (
        <>
          <path d="M36 58 q8 -9 16 0" {...line} />
          <path d="M68 58 q8 -9 16 0" {...line} />
          <path d="M50 72 q10 13 20 0 Z" fill="#e9a07a" />
        </>
      )}
      {mood === 'love' && (
        <>
          <path transform="translate(34 46) scale(1.3)" d={HEART} fill="#f08a8a" />
          <path transform="translate(70 46) scale(1.3)" d={HEART} fill="#f08a8a" />
          <path d="M52 76 q8 7 16 0" {...line} strokeWidth={4} />
        </>
      )}
      {mood === 'surprised' && (
        <>
          <circle cx="43" cy="56" r="7" fill={face} />
          <circle cx="77" cy="56" r="7" fill={face} />
          {black && <circle cx="43" cy="57" r="3" fill="#26292b" />}
          {black && <circle cx="77" cy="57" r="3" fill="#26292b" />}
          <circle cx="60" cy="80" r="6" stroke={face} strokeWidth="3.5" fill="none" />
        </>
      )}
      {mood === 'thinking' && (
        <>
          <circle cx="42" cy="54" r="5" fill={face} />
          <circle cx="72" cy="54" r="5" fill={face} />
          <path d="M54 76 h12" {...line} strokeWidth={4} />
        </>
      )}
      {mood === 'sad' && (
        <>
          <path d="M36 48 l12 4" {...line} strokeWidth={3.5} />
          <path d="M84 48 l-12 4" {...line} strokeWidth={3.5} />
          <circle cx="44" cy="61" r="4.5" fill={face} />
          <circle cx="76" cy="61" r="4.5" fill={face} />
          <path d="M50 79 q5 -4 10 0 q5 4 10 0" {...line} strokeWidth={3.5} />
        </>
      )}
      {mood === 'basic' && (
        <>
          <circle cx="43" cy="58" r="6" fill={face} />
          <circle cx="77" cy="58" r="6" fill={face} />
          <path d="M52 74 q8 7 16 0" {...line} strokeWidth={4} />
        </>
      )}
      {mood !== 'sad' && mood !== 'surprised' && (
        <>
          <ellipse cx="34" cy="74" rx="8" ry="5" fill="#e9a07a" />
          <ellipse cx="86" cy="74" rx="8" ry="5" fill="#e9a07a" />
        </>
      )}
    </svg>
  )
}
