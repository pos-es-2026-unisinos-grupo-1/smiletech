interface SmileTechLogoProps {
  size?: number;
}

const SmileTechLogo: React.FC<SmileTechLogoProps> = ({ size = 72 }) => (
  <div className="smiletech-logo" style={{ width: size, height: size }}>
    <svg viewBox="0 0 72 72" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="72" height="72" rx="18" fill="#ffffff" />
      <path
        d="M36 18C28.5 18 23 23.2 23 30.5C23 34.8 25.1 38.4 28.2 40.5C26.4 42.1 25 44.4 24.2 47H47.8C47 44.4 45.6 42.1 43.8 40.5C46.9 38.4 49 34.8 49 30.5C49 23.2 43.5 18 36 18Z"
        fill="#0d9488"
      />
      <path
        d="M30 47H42C41.2 50.8 38.8 54 36 54C33.2 54 30.8 50.8 30 47Z"
        fill="#0f766e"
      />
      <circle cx="31" cy="30" r="2.5" fill="#ffffff" />
      <circle cx="41" cy="30" r="2.5" fill="#ffffff" />
      <path
        d="M31 36.5C32.8 38.2 35 39.2 36 39.2C37 39.2 39.2 38.2 41 36.5"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  </div>
);

export default SmileTechLogo;
