export default function PetMemoriesLogo({ size = 44, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="PetMemories logo"
    >
      {/* Fondo crema cálido */}
      <circle cx="60" cy="60" r="56" fill="#FBF4E3" />
      {/* Aro dorado exterior */}
      <circle
        cx="60"
        cy="60"
        r="52"
        stroke="#C9932B"
        strokeWidth="5.5"
      />
      <circle
        cx="60"
        cy="60"
        r="46"
        stroke="#E4C680"
        strokeWidth="1.5"
      />

      {/* Silueta perro (izquierda) */}
      <path
        d="M36 58C35 52 36 46 39 42C41 39 42 36 41 33C44 33 46 35 47 38C50 38 53 40 53 44C53 47 51 50 49 52C50 55 51 58 51 60H36V58Z"
        fill="#2B241E"
      />
      {/* Silueta gato (centro-derecha) */}
      <path
        d="M57 60C57 54 58 49 60 45L59 38L64 41C66 40 68 40 70 41L74 37L74 44C76 48 77 54 77 60H57Z"
        fill="#2B241E"
      />
      {/* Silueta ave (derecha) */}
      <path
        d="M81 58C81 53 84 48 89 45C88 43 89 41 91 41C93 41 94 42 94 44L97 45L94 47C94 52 91 57 86 60H81V58Z"
        fill="#2B241E"
      />

      {/* Cinta cálida central */}
      <rect
        x="11"
        y="55"
        width="98"
        height="25"
        rx="6"
        fill="#F8EBC7"
        stroke="#C9932B"
        strokeWidth="2.5"
      />
      <text
        x="60"
        y="72"
        textAnchor="middle"
        fill="#2B241E"
        fontSize="15.5"
        fontWeight="700"
        fontFamily="Georgia, serif"
        letterSpacing="-0.2"
      >
        PetMemories
      </text>

      {/* Pequeño detalle inferior */}
      <path
        d="M42 92C48 97 72 97 78 92"
        stroke="#C9932B"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="60" cy="88" r="2.2" fill="#C9932B" />
    </svg>
  );
}
