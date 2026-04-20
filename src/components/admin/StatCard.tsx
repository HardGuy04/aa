'use client'

interface StatCardProps {
  title: string
  value: string | number
  unit?: string
  trend?: string
}

export default function StatCard({
  title,
  value,
  unit = '',
  trend
}: StatCardProps) {

  const isNegative = trend?.startsWith('-')

  return (

    <div className="stat-card">

      {/* title */}
      <p className="stat-title">
        {title}
      </p>

      {/* value */}
      <p className="stat-value">
        {value}
        {unit && (
          <span className="stat-unit">
            {unit}
          </span>
        )}
      </p>

      {/* trend */}
      {trend && (
        <p className={`stat-growth ${isNegative ? 'down' : 'up'}`}>
          {isNegative ? '▼' : '▲'} {trend}
        </p>
      )}

    </div>

  )
}