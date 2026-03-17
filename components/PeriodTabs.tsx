'use client'

import { useRouter } from 'next/navigation'

const PERIODS = [
  { label: '7d', value: '7d' },
  { label: '30d', value: '30d' },
  { label: 'All', value: 'all' },
] as const

export function PeriodTabs({ current, basePath }: { current: string; basePath: string }) {
  const router = useRouter()
  return (
    <div className="flex gap-1 bg-gray-900 border border-gray-800 rounded-lg p-1">
      {PERIODS.map(p => (
        <button
          key={p.value}
          onClick={() => router.push(`${basePath}?period=${p.value}`)}
          className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
            current === p.value
              ? 'bg-gray-700 text-white'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          {p.label}
        </button>
      ))}
    </div>
  )
}
