import React from 'react'

/**
 * Dashboard Statistic Card Component
 * Displays key metrics with navy/teal/gold theming
 */
const StatCard = ({ 
  title, 
  value, 
  icon: Icon,
  className = ''
}) => {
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
        <div className="flex-shrink-0 w-12 h-12 bg-[#168C91] bg-opacity-10 rounded-lg flex items-center justify-center">
          <Icon className="w-6 h-6 text-[#168C91]" />
        </div>
      </div>
    </div>
  )
}

export default StatCard
