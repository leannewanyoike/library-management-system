import { Navigate, Route, Routes } from 'react-router-dom'
import MergeNotice from './components/MergeNotice.jsx'
import Navbar from './components/Navbar.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import { ReadingListProvider } from './context/ReadingListContext.jsx'
import BookDetail from './pages/BookDetail.jsx'
import HomePage from './pages/HomePage.jsx'
import AdminBookingsPage from './pages/admin/AdminBookingsPage.jsx'
import AdminBooksPage from './pages/admin/AdminBooksPage.jsx'
import AdminBorrowRequestsPage from './pages/admin/AdminBorrowRequestsPage.jsx'
import AdminWaitlistPage from './pages/admin/AdminWaitlistPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import MyLibraryPage from './pages/MyLibraryPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import ReadingListPage from './pages/ReadingListPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import SpaceBookingPage from './pages/SpaceBookingPage.jsx'

function App() {
  return (
    // Everything inside can read the reading list with useReadingList(),
    // e.g. the Navbar's count badge and the + Reading list buttons.
    <ReadingListProvider>
      <div className="min-h-screen">
        <Navbar />
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <MergeNotice />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/books/:id" element={<BookDetail />} />
            <Route path="/reading-list" element={<ReadingListPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            {/* Logged-in users only */}
            <Route
              path="/book-space"
              element={
                <ProtectedRoute>
                  <SpaceBookingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-library"
              element={
                <ProtectedRoute>
                  <MyLibraryPage />
                </ProtectedRoute>
              }
            />
            {/* Librarians only */}
            <Route path="/admin" element={<Navigate to="/admin/borrow-requests" replace />} />
            <Route
              path="/admin/borrow-requests"
              element={
                <ProtectedRoute role="LIBRARIAN">
                  <AdminBorrowRequestsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/bookings"
              element={
                <ProtectedRoute role="LIBRARIAN">
                  <AdminBookingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/waitlist"
              element={
                <ProtectedRoute role="LIBRARIAN">
                  <AdminWaitlistPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/books"
              element={
                <ProtectedRoute role="LIBRARIAN">
                  <AdminBooksPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
      </div>
    </ReadingListProvider>
  )
}

export default App