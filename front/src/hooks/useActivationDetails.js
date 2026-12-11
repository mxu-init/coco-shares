import { useEffect, useState } from 'react'
import { fetchActivationDetails } from '../services/activationService'

export const useActivationDetails = (token) => {
  const [result, setResult] = useState({ token: null, details: null, errorMessage: '' })

  useEffect(() => {
    if (!token) return undefined
    let ignore = false
    fetchActivationDetails(token)
      .then((details) => {
        if (!ignore) setResult({ token, details, errorMessage: '' })
      })
      .catch((error) => {
        if (!ignore) setResult({ token, details: null, errorMessage: error.message })
      })
    return () => {
      ignore = true
    }
  }, [token])

  return {
    details: result.details,
    errorMessage: result.errorMessage,
    isLoading: Boolean(token) && result.token !== token,
  }
}
