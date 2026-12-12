import Link from "next/link";

type Props = { onClear: () => void; onPlay?: () => void };

export default function DemoHeader({ onClear, onPlay }: Props) {
  return (
    <header className="demo-header">
      <Link href="/">Back</Link>
      {onPlay && <button type="button" onClick={onPlay}>Play</button>}
      <button type="button" className="clear-button" onClick={onClear}>Clear</button>
    </header>
  );
}
