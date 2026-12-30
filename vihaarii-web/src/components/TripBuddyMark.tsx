export function TripBuddyMark({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="28" cy="37" r="21.5" fill="#11382B" />
      <circle cx="33" cy="32" r="6.8" fill="#EA6542" />
      <path d="M7.5 43.5L20 27.5L29.5 37.5L38 30.5L48.5 43.5Z" fill="#0F766E" />
      <path
        d="M20 27.5L23.4 31.8L20.8 31.1L18.2 32.5L16.8 31.5Z"
        fill="#F6F2EB"
      />
      <path
        d="M38 30.5L40.9 34.1L38.4 33.4L36.1 34.5L35.1 32.9Z"
        fill="#F6F2EB"
      />
      <path d="M14.5 43.5L27.5 35L39 43.5Z" fill="#0B261D" />
      <path d="M48.5 43.5A21.5 21.5 0 0 1 7.5 43.5Z" fill="#0F766E" />
      <line
        x1="7.5"
        y1="43.5"
        x2="48.5"
        y2="43.5"
        stroke="#F6F2EB"
        strokeWidth="1.2"
        strokeOpacity="0.55"
      />
      <path
        d="M14.5 48.2Q21.2 46 28 48.2T41.5 48.2"
        stroke="#F6F2EB"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeOpacity="0.88"
      />
      <path
        d="M21 53Q28 51.4 35 53"
        stroke="#F6F2EB"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeOpacity="0.6"
      />
      <path
        d="M13.5 28Q26 19.5 39.5 18.6"
        stroke="#F6F2EB"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="3.5 3.5"
        strokeOpacity="0.92"
      />
      <path
        d="M41.5 18.1L43.6 17.1"
        stroke="#EA6542"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <g className="logo-plane">
        <g transform="translate(50.5 12.2) rotate(52) scale(0.95)">
          <path
            d="M0 -9C1.4 -9 2 -7.4 2 -5.5L2 -2.2L9.5 2.4L9.5 4.4L2 2L2 6.2L4.8 8.2L4.8 9.8L0 8.4L-4.8 9.8L-4.8 8.2L-2 6.2L-2 2L-9.5 4.4L-9.5 2.4L-2 -2.2L-2 -5.5C-2 -7.4 -1.4 -9 0 -9Z"
            fill="#EA6542"
          />
        </g>
      </g>
    </svg>
  );
}
