import { useEffect, useState } from 'react'
import { getMeetingDefaultTexts } from '../services/meetingService'

const EMPTY_DEFAULT_TEXTS = { announcement: '', legal_terms: '' }

export const useMeetingDefaultTexts = () => {
  const [result, setResult] = useState({ defaultTexts: EMPTY_DEFAULT_TEXTS, isLoading: true, hasError: false })

  useEffect(() => {
    let ignore = false
    getMeetingDefaultTexts()
      .then((defaultTexts) => {
        if (!ignore) setResult({ defaultTexts, isLoading: false, hasError: false })
      })
      .catch(() => {
        if (!ignore) setResult({ defaultTexts: EMPTY_DEFAULT_TEXTS, isLoading: false, hasError: true })
      })
    return () => {
      ignore = true
    }
  }, [])

  return result
}
