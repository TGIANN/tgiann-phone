/** React-rendered time in fixed-width character cells (see digitCells.ts), for readouts that tick each second. */
export default function FixedDigits({ text }: { text: string }) {
  return (
    <>
      {Array.from(text).map((char, i) => (
        <span key={i} className="inline-block text-center" style={{ width: /\d/.test(char) ? "0.6em" : "0.3em" }}>
          {char}
        </span>
      ))}
    </>
  );
}
