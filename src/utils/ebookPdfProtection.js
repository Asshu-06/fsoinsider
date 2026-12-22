import { supabase } from '../lib/supabase'

export const invokeEbookPdfFunction = async (action, payload = {}) => {
  const { data, error } = await supabase.functions.invoke('protected-ebook-pdf', {
    body: { action, ...payload },
  })

  if (error) {
    let message = error.message || 'Could not prepare this PDF.'
    try {
      const response = error.context
      if (response && typeof response.json === 'function') {
        const body = await response.json()
        if (body?.error) message = body.error
      }
    } catch {
      // Keep the SDK message when the response body is unavailable.
    }
    throw new Error(message)
  }

  if (data?.error) throw new Error(data.error)
  return data
}
