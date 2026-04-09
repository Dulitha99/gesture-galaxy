import { useEffect, useState } from "react"

const EMPTY_INFO = {}

export default function DebugPanel({ infoRef }) {
  const [info, setInfo] = useState(EMPTY_INFO)

  useEffect(() => {
    const update = () => {
      const next = infoRef?.current ?? EMPTY_INFO
      setInfo({ ...next })
    }

    update()
    const interval = window.setInterval(update, 180)

    return () => window.clearInterval(interval)
  }, [infoRef])

  return (
    <div
      style={{
        position: "fixed",
        bottom: 10,
        left: 10,
        padding: "6px 10px",
        fontSize: 12,
        color: "#9fe8ff",
        background: "rgba(0,0,0,0.35)",
        borderRadius: 6,
        fontFamily: "monospace",
        pointerEvents: "none"
      }}
    >
      <div>dev mode</div>
      {Object.entries(info).map(([k, v]) => (
        <div key={k}>{k}: {String(v)}</div>
      ))}
    </div>
  )
}
