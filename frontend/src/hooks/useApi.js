import { useState, useCallback } from 'react'

export function useApi(apiFunc) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const execute = useCallback(async (...args) => {
    setLoading(true)
    setError(null)
    try {
      const response = await apiFunc(...args)
      setData(response.data)
      return response.data
    } catch (err) {
      const message = err.response?.data?.error || err.response?.data?.detail || 'An error occurred'
      setError(message)
      throw err
    } finally {
      setLoading(false)
    }
  }, [apiFunc])

  return { data, loading, error, execute, setData }
}

export function usePagination(apiFunc) {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [pagination, setPagination] = useState({
    count: 0,
    next: null,
    previous: null,
    page: 1,
    pageSize: 20,
  })

  const fetch = useCallback(async (params = {}) => {
    setLoading(true)
    setError(null)
    try {
      const response = await apiFunc({ ...params, page: params.page || 1 })
      setData(response.data.results)
      setPagination((prev) => ({
        ...prev,
        count: response.data.count,
        next: response.data.next,
        previous: response.data.previous,
        page: params.page || 1,
      }))
      return response.data
    } catch (err) {
      const message = err.response?.data?.error || err.response?.data?.detail || 'An error occurred'
      setError(message)
      throw err
    } finally {
      setLoading(false)
    }
  }, [apiFunc])

  return { data, loading, error, pagination, fetch, setData }
}
