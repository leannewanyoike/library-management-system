import { api } from './client.js'

// Reviews API (see the README's API table)

// GET /books/:bookId/reviews -> { book, data, meta, summary: { average, count, distribution } }
export const getBookReviews = (bookId, { page = 1, limit = 5, sort = 'newest' } = {}, signal) =>
  api.get(`/books/${bookId}/reviews`, { params: { page, limit, sort }, signal }).then((res) => res.data)

// POST /books/:bookId/reviews { rating, comment? } -> 409 if this user already reviewed the book
export const createReview = (bookId, { rating, comment }) =>
  api.post(`/books/${bookId}/reviews`, { rating, comment }).then((res) => res.data)

// PATCH /reviews/:id: the author or a librarian
export const updateReview = (id, { rating, comment }) =>
  api.patch(`/reviews/${id}`, { rating, comment }).then((res) => res.data)

// DELETE /reviews/:id: the author or a librarian
export const deleteReview = (id) => api.delete(`/reviews/${id}`)

// GET /reviews/mine -> the logged-in user's reviews, each with its book
export const getMyReviews = (signal) => api.get('/reviews/mine', { signal }).then((res) => res.data)
