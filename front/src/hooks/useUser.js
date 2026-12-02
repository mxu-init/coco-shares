import { useEffect, useState } from 'react'
import { getUserById } from '../services/userService'

export const useUser = (userId) => {
  const [result, setResult] = useState({ userId: null, user: null, errorStatus: null })

  useEffect(() => {
    let ignore = false
    getUserById(userId)
      .then((user) => {
        if (!ignore) setResult({ userId, user, errorStatus: null })
      })
      .catch((error) => {
        if (!ignore) setResult({ userId, user: null, errorStatus: error.cause?.response?.status ?? 0 })
      })
    return () => {
      ignore = true
    }
  }, [userId])

  const replaceUser = (user) => setResult({ userId, user, errorStatus: null })

  return {
    user: result.user,
    errorStatus: result.errorStatus,
    isLoading: result.userId !== userId,
    replaceUser,
  }
}
