import type { KnightIcon as Icon } from "@/modules/core";

export function KnightIcon({
  icon,
  size = 16,
  color = "currentColor",
}: {
  icon: Icon;
  size?: number;
  color?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      aria-hidden="true"
      fill="none"
      stroke={color}
      strokeWidth={1.4}
    >
      {icon.circle && <circle cx={icon.circle.cx} cy={icon.circle.cy} r={icon.circle.r} />}
      <path d={icon.path} />
    </svg>
  );
}
