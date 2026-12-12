import React from 'react'

const COLOR_MAP = {
  blue:   { bg: 'bg-blue-100',   icon: 'text-blue-600' },
  green:  { bg: 'bg-green-100',  icon: 'text-green-600' },
  purple: { bg: 'bg-purple-100', icon: 'text-purple-600' },
  teal:   { bg: 'bg-teal-100',   icon: 'text-teal-600' },
  orange: { bg: 'bg-orange-100', icon: 'text-orange-600' },
  pink:   { bg: 'bg-pink-100',   icon: 'text-pink-600' },
  gold:   { bg: 'bg-yellow-100', icon: 'text-yellow-600' },
  red:    { bg: 'bg-red-100',    icon: 'text-red-600' },
  indigo: { bg: 'bg-indigo-100', icon: 'text-indigo-600' },
  cyan:   { bg: 'bg-cyan-100',   icon: 'text-cyan-600' },
  violet: { bg: 'bg-violet-100', icon: 'text-violet-600' },
  rose:   { bg: 'bg-rose-100',   icon: 'text-rose-600' },
}

const StatCard = ({
  title,
  value,
  icon: Icon,
  color = 'teal',
  className = ''
}) => {
  const colors = COLOR_MAP[color] || COLOR_MAP.teal

  return (
    <div
      className={`
        bg-white rounded-xl border border-[#E2E8F0] shadow-sm
        hover:shadow-md transition-shadow duration-200
        p-4 md:p-5
        min-h-[110px] md:min-h-[120px]
        ${className}
      `}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-sm text-[#64748B] font-medium font-['DM_Sans'] mb-2">
            {title}
          </p>
          <p className="text-2xl md:text-3xl font-bold text-[#102A3A] font-['DM_Sans'] truncate">
            {value}
          </p>
        </div>
        <div className={`flex-shrink-0 w-12 h-12 ${colors.bg} rounded-lg flex items-center justify-center`}>
          <Icon className={`w-6 h-6 ${colors.icon}`} />
        </div>
      </div>
    </div>
  )
}

export default StatCard
