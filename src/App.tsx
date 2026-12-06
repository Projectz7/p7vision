import { Navigate, Route, Routes } from 'react-router-dom'
import DashboardPage from './pages/DashboardPage'
import AccessPage from './pages/AccessPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<DashboardPage />} />
      <Route path="/access/:token" element={<AccessPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
