import { useState } from 'react'

/**
 * Single-series vertical bar chart in plain HTML/CSS.
 * One hue (identity is the axis label, not colour), thin bars with 4px rounded tops anchored
 * to the baseline, recessive gridlines, per-bar hover tooltip and a table view for accessibility.
 */
export default function BarChart({ data, valueKey, labelKey, format = (v) => v, secondary, height = 220, title }) {
  const [hover, setHover] = useState(null)
  const [asTable, setAsTable] = useState(false)
  const max = Math.max(1, ...data.map((d) => Number(d[valueKey]) || 0))
  const ticks = [1, 0.5, 0]

  return (
    <div>
      <div className="flex justify-end mb-2">
        <button type="button" onClick={() => setAsTable((v) => !v)} className="text-xs font-semibold text-stone-500 hover:text-ink underline underline-offset-2">
          {asTable ? 'Show chart' : 'View as table'}
        </button>
      </div>
      {asTable ? (
        <table className="w-full text-sm">
          <caption className="sr-only">{title}</caption>
          <thead><tr className="text-left text-xs text-stone-500"><th className="py-1.5 font-semibold">{labelKey}</th><th className="py-1.5 font-semibold text-right">Value</th>{secondary && <th className="py-1.5 font-semibold text-right">{secondary.label}</th>}</tr></thead>
          <tbody>{data.map((d) => (
            <tr key={d[labelKey]} className="border-t border-stone-100">
              <td className="py-1.5 text-stone-700">{d[labelKey]}</td>
              <td className="py-1.5 text-right tabular-nums text-ink font-medium">{format(d[valueKey])}</td>
              {secondary && <td className="py-1.5 text-right tabular-nums text-stone-600">{d[secondary.key]}</td>}
            </tr>
          ))}</tbody>
        </table>
      ) : (
        <div className="relative" role="img" aria-label={title}>
          <div className="absolute inset-x-0 top-0" style={{ height }}>
            {ticks.map((t) => (
              <div key={t} className="absolute inset-x-0 border-t border-stone-200/70" style={{ top: `${(1 - t) * 100}%` }}>
                <span className="absolute -top-2.5 left-0 text-[10px] text-stone-400 bg-white pr-1 tabular-nums">{t === 0 ? '' : format(max * t)}</span>
              </div>
            ))}
          </div>
          <div className="relative flex items-end gap-[2px] pl-14" style={{ height }}>
            {data.map((d, i) => {
              const v = Number(d[valueKey]) || 0
              return (
                <div key={d[labelKey]} className="relative flex-1 h-full flex items-end justify-center group"
                  onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                  <div className={`w-full max-w-[28px] rounded-t-[4px] transition-colors ${hover === i ? 'bg-primary-700' : 'bg-primary-500'}`}
                    style={{ height: `${Math.max(v > 0 ? 2 : 0, (v / max) * 100)}%` }} />
                  {hover === i && (
                    <div className="absolute bottom-full mb-2 z-10 whitespace-nowrap rounded-lg bg-ink text-paper px-2.5 py-1.5 text-xs shadow-glass-lg pointer-events-none"
                      style={{ bottom: `${(v / max) * 100}%` }}>
                      <p className="font-semibold">{d[labelKey]}</p>
                      <p className="tabular-nums">{format(v)}</p>
                      {secondary && <p className="text-paper/60 tabular-nums">{d[secondary.key]} {secondary.label.toLowerCase()}</p>}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          <div className="flex gap-[2px] pl-14 mt-2">
            {data.map((d, i) => (
              <span key={d[labelKey]} className={`flex-1 text-center text-[10px] tabular-nums ${hover === i ? 'text-ink font-semibold' : 'text-stone-500'}`}>{d[labelKey].split(' ')[0]}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
