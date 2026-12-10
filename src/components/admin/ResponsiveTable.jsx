import React from 'react'
import { MoreVertical } from 'lucide-react'

/**
 * Responsive Table/Card Component
 * Displays as table on desktop, cards on mobile
 */
const ResponsiveTable = ({ 
  data = [],
  columns = [], // { key, label, render }
  actions = [], // { label, icon, onClick, variant }
  emptyMessage = 'No data available',
  loading = false
}) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-[#64748B] font-['DM_Sans']">Loading...</div>
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-12 text-center">
        <p className="text-[#64748B] font-['DM_Sans']">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <>
      {/* Desktop Table View */}
      <div className="hidden md:block bg-white rounded-xl border border-[#E2E8F0] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
              <tr>
                {columns.map((column) => (
                  <th
                    key={column.key}
                    className="px-6 py-4 text-left text-sm font-semibold text-[#102A3A] font-['DM_Sans']"
                  >
                    {column.label}
                  </th>
                ))}
                {actions.length > 0 && (
                  <th className="px-6 py-4 text-right text-sm font-semibold text-[#102A3A] font-['DM_Sans']">
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {data.map((row, index) => (
                <tr key={row.id || index} className="hover:bg-[#F8FAFC] transition-colors">
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className="px-6 py-4 text-sm text-[#102A3A] font-['DM_Sans']"
                    >
                      {column.render ? column.render(row) : row[column.key]}
                    </td>
                  ))}
                  {actions.length > 0 && (
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {actions.map((action, actionIndex) => {
                          const Icon = action.icon
                          const baseClasses = "px-3 py-1.5 rounded-lg text-sm font-medium font-['DM_Sans'] transition-colors inline-flex items-center gap-2"
                          const variantClasses = {
                            primary: 'bg-[#062C45] text-white hover:bg-[#032235]',
                            secondary: 'bg-[#F5C542] text-[#062C45] hover:bg-[#e5b532]',
                            danger: 'bg-red-500 text-white hover:bg-red-600',
                            ghost: 'bg-transparent text-[#062C45] hover:bg-[#F8FAFC] border border-[#E2E8F0]'
                          }
                          
                          return (
                            <button
                              key={actionIndex}
                              onClick={() => action.onClick(row)}
                              className={`${baseClasses} ${variantClasses[action.variant || 'ghost']}`}
                            >
                              {Icon && <Icon className="w-4 h-4" />}
                              {action.label}
                            </button>
                          )
                        })}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Card View */}
      <div className="md:hidden space-y-3">
        {data.map((row, index) => (
          <div
            key={row.id || index}
            className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm p-4"
          >
            {columns.map((column) => (
              <div key={column.key} className="mb-3 last:mb-0">
                <div className="text-xs text-[#64748B] font-medium font-['DM_Sans'] mb-1">
                  {column.label}
                </div>
                <div className="text-sm text-[#102A3A] font-['DM_Sans']">
                  {column.render ? column.render(row) : row[column.key]}
                </div>
              </div>
            ))}
            
            {actions.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-[#E2E8F0]">
                {actions.map((action, actionIndex) => {
                  const Icon = action.icon
                  const baseClasses = "px-3 py-2 rounded-lg text-sm font-medium font-['DM_Sans'] transition-colors inline-flex items-center justify-center gap-2 flex-1 min-w-[80px]"
                  const variantClasses = {
                    primary: 'bg-[#062C45] text-white hover:bg-[#032235]',
                    secondary: 'bg-[#F5C542] text-[#062C45] hover:bg-[#e5b532]',
                    danger: 'bg-red-500 text-white hover:bg-red-600',
                    ghost: 'bg-transparent text-[#062C45] hover:bg-[#F8FAFC] border border-[#E2E8F0]'
                  }
                  
                  return (
                    <button
                      key={actionIndex}
                      onClick={() => action.onClick(row)}
                      className={`${baseClasses} ${variantClasses[action.variant || 'ghost']}`}
                    >
                      {Icon && <Icon className="w-4 h-4" />}
                      {action.label}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  )
}

export default ResponsiveTable
