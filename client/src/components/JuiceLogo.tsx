import { cn } from "@/lib/utils";

interface JuiceLogoProps {
  size?: number;
  className?: string;
  animated?: boolean;
  "data-testid"?: string;
}

export default function JuiceLogo({
  size = 24,
  className,
  animated = false,
  "data-testid": dataTestId,
}: JuiceLogoProps) {
  const id = `juice-logo-${size}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn(animated && "juice-logo-animated", className)}
      data-testid={dataTestId}
      aria-label="Juice logo"
      role="img"
    >
      <circle cx="16" cy="8" r="3" fill="#FF5A1F" />
      <circle cx="8" cy="20" r="3" fill="#FF5A1F" />
      <circle cx="24" cy="20" r="3" fill="#FF5A1F" />
      <circle cx="16" cy="28" r="2.5" fill="#FF5A1F" opacity="0.6" />

      <line x1="16" y1="11" x2="10" y2="18" stroke="#FF5A1F" strokeWidth="1.5" opacity="0.5">
        {animated && (
          <animate
            attributeName="opacity"
            values="0.3;0.7;0.3"
            dur="2.4s"
            repeatCount="indefinite"
            calcMode="spline"
            keySplines="0 0 0.58 1;0 0 0.58 1"
          />
        )}
      </line>
      <line x1="16" y1="11" x2="22" y2="18" stroke="#FF5A1F" strokeWidth="1.5" opacity="0.5">
        {animated && (
          <animate
            attributeName="opacity"
            values="0.3;0.7;0.3"
            dur="2.4s"
            begin="0.3s"
            repeatCount="indefinite"
            calcMode="spline"
            keySplines="0 0 0.58 1;0 0 0.58 1"
          />
        )}
      </line>
      <line x1="8" y1="22" x2="24" y2="22" stroke="#FF5A1F" strokeWidth="1.5" opacity="0.35">
        {animated && (
          <animate
            attributeName="opacity"
            values="0.2;0.5;0.2"
            dur="2.4s"
            begin="0.6s"
            repeatCount="indefinite"
            calcMode="spline"
            keySplines="0 0 0.58 1;0 0 0.58 1"
          />
        )}
      </line>
      <line x1="8" y1="22" x2="16" y2="28" stroke="#FF5A1F" strokeWidth="1.2" opacity="0.3">
        {animated && (
          <animate
            attributeName="opacity"
            values="0.15;0.45;0.15"
            dur="2.4s"
            begin="0.9s"
            repeatCount="indefinite"
            calcMode="spline"
            keySplines="0 0 0.58 1;0 0 0.58 1"
          />
        )}
      </line>
      <line x1="24" y1="22" x2="16" y2="28" stroke="#FF5A1F" strokeWidth="1.2" opacity="0.3">
        {animated && (
          <animate
            attributeName="opacity"
            values="0.15;0.45;0.15"
            dur="2.4s"
            begin="1.2s"
            repeatCount="indefinite"
            calcMode="spline"
            keySplines="0 0 0.58 1;0 0 0.58 1"
          />
        )}
      </line>
    </svg>
  );
}
