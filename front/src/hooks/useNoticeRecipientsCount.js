import { useEffect, useState } from 'react'
import { fetchNoticeRecipientsCount } from '../services/meetingService'

export const useNoticeRecipientsCount = () => {
  const [recipientCount, setRecipientCount] = useState(null)

  useEffect(() => {
    let ignore = false
    fetchNoticeRecipientsCount()
      .then((count) => {
        if (!ignore) setRecipientCount(count)
      })
      .catch(() => {
        if (!ignore) setRecipientCount(null)
      })
    return () => {
      ignore = true
    }
  }, [])

  return recipientCount
}
