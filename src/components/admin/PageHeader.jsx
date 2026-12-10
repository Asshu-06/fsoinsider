import React from 'react'

/**
 * Responsive Page Header Component
 * Handles title, description, and primary action button layout
 */
const PageHeader = ({ 
  title, 
  description,
  count,
  action,
  children 
}) => {
  return (
    <div className="mb-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        {/* Title and Description */}
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#062C45] font-['Merriweather'] mb-2">
            {title}
          </h1>
          {(description || count !== undefined) && (
            <p className="text-sm text-[#64748B] font-['DM_Sans']">
              {description}
              {count !== undefined && ` (${count})`}
            </p>
          )}
        </div>

        {/* Action Button */}
        {action && (
          <div className="flex-shrink-0 w-full sm:w-auto">
            {action}
          </div>
        )}
      </div>

      {/* Additional Content */}
      {children && (
        <div className="mt-4">
          {children}
        </div>
      )}
    </div>
  )
}

export default PageHeader
