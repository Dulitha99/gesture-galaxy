export default function PromptOverlay({ text }) {
  if (!text) {
    return null;
  }

  return (
    <div className="prompt-overlay">
      <div className="prompt-pill">{text}</div>
    </div>
  );
}
