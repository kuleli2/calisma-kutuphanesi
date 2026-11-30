export default function Avatar({ color = "#4CC9F0", emoji = "🕵️", size = 44 }: { color?: string; emoji?: string; size?: number }) {
  return (
    <span className="avatar" style={{ width: size, height: size, background: color, fontSize: size * 0.55 }} aria-hidden>
      {emoji}
    </span>
  );
}
