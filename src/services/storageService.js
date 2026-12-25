import { getSupabase } from '../lib/supabase'
import { command, idPath } from './apiClient'
export const storageService = {
  resolve: async (asset_ref) => {
    if (!asset_ref?.startsWith('asset:')) return asset_ref
    const result = await command('/v1/storage/resolve', { asset_ref })
    return result.read_url
  },
  async upload({ deckId, path, file, onProgress }) {
    if (!file || file.size > 25 * 1024 * 1024)
      throw new Error('الملف أكبر من الحد المسموح')
    const types = { pdf: 'application/pdf', json: 'application/json', txt: 'text/plain', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' }
    const contentType = file.type || types[file.name?.split('.').pop().toLowerCase()] || 'application/octet-stream'
    const ticket = await command('/v1/storage/uploads', {
      deck_id: deckId || null,
      path,
      content_type: contentType,
    })
    onProgress?.(0)
    const { error } = await getSupabase()
      .storage.from(ticket.bucket)
      .uploadToSignedUrl(ticket.path, ticket.token, file, {
        contentType,
        cacheControl: '3600',
      })
    if (error) throw new Error('تعذر رفع الملف')
    onProgress?.(100)
    const completed = await command(
      `/v1/storage/uploads/${idPath(ticket.upload_id)}/complete`,
    )
    if (!completed.asset_ref) throw new Error('تعذر تأكيد حفظ الملف')
    return completed.asset_ref
  },
}
