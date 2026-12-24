import { supabase } from '../lib/supabase'

const normalizeCourseNames = (courseRows = []) => {
  return courseRows
    .flatMap((row) => {
      const courses = row?.course || row?.courses || []
      return Array.isArray(courses) ? courses : [courses]
    })
    .map((course) => course?.title)
    .filter(Boolean)
}

export const enrichEbooksWithCourses = async (ebooks = []) => {
  const sourceEbooks = Array.isArray(ebooks) ? ebooks : []
  const ebookIds = sourceEbooks.map((ebook) => ebook?.id).filter(Boolean)

  if (ebookIds.length === 0) return sourceEbooks

  const { data, error } = await supabase
    .from('course_ebooks')
    .select('ebook_id, course:courses(id, title)')
    .in('ebook_id', ebookIds)

  if (error) {
    console.error('Error loading e-book course tags:', error)
    return sourceEbooks
  }

  const namesByEbookId = new Map()
  ;(data || []).forEach((row) => {
    const names = normalizeCourseNames([row])
    if (!namesByEbookId.has(row.ebook_id)) namesByEbookId.set(row.ebook_id, [])
    namesByEbookId.set(row.ebook_id, Array.from(new Set([
      ...namesByEbookId.get(row.ebook_id),
      ...names
    ])))
  })

  return sourceEbooks.map((ebook) => ({
    ...ebook,
    courseNames: namesByEbookId.get(ebook.id) || ebook.courseNames || []
  }))
}

export const getPrimaryEbookCourseName = (ebook) => ebook?.courseNames?.[0] || ''
