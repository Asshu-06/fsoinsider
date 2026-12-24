const EbookCourseTag = ({ courseNames = [], className = '' }) => {
  const names = Array.from(new Set((Array.isArray(courseNames) ? courseNames : [courseNames]).filter(Boolean)))

  if (names.length === 0) return null

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`.trim()} aria-label="Belongs to course">
      <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Course:</span>
      {names.map((name) => (
        <span
          key={name}
          className="inline-flex max-w-full items-center rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold leading-tight text-blue-700 ring-1 ring-inset ring-blue-200"
          title={name}
        >
          {name}
        </span>
      ))}
    </div>
  )
}

export default EbookCourseTag
