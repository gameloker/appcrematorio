export default function PetMemoriesLogo({ size = 44, className = "" }) {
  return (
    <img
      src="/logo.svg"
      width={size}
      height={size}
      alt="PetMemories logo"
      className={`object-contain shrink-0 ${className}`.trim()}
      style={{ width: size, height: size }}
    />
  );
}
