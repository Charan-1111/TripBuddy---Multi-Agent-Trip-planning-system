export function TripBuddyMark({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M58 8L7 28L23 35L25 53L34 43L49 54L58 8Z" fill="#11382B" />
      <path d="M7 28L23 35L33 28L7 28Z" fill="#EA6542" />
      <path d="M25 53L34 43L49 54L33 28L25 53Z" fill="#EA6542" />
      <path d="M33 28L54 11L39 27L52 40L37 31L31 46L32 31L18 25L31 26L25 14L34 24L33 28Z" fill="#F48361" />
      <path d="M33 28L43 20L36 28L41 35L33 30L29 37L31 29L24 26L33 28Z" fill="#11382B" opacity=".45" />
    </svg>
  );
}
