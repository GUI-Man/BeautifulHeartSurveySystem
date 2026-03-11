import './App.css'
import { Navigate, Route, Routes } from 'react-router-dom'
import Login from './login'
import HomePage from './pages/HomePage'
import ModifyInfoPage from './pages/ModifyInfoPage'
import SurveyDetailPage from './pages/SurveyDetailPage'
import SurveyAnswerDetailPage from './pages/SurveyAnswerDetailPage'
import SurveyAnswerItemDetailPage from './pages/SurveyAnswerItemDetailPage'
import NewSurveyPage from './pages/NewSurveyPage'
import SurveyEditorPage from './pages/SurveyEditorPage'
import SurveyInfoPage from './pages/SurveyInfoPage'
import Survey_Editor2 from './pages/Survey_Editor2.tsx'
const TOKEN_KEY = '美丽心灵登录token'

function parseJwtPayload(token: string) {
  try {
    const payloadPart = token.split('.')[1]
    if (!payloadPart) return null
    const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    return JSON.parse(window.atob(padded)) as { exp?: number }
  } catch {
    return null
  }
}

function isAuthed() {
  const token = localStorage.getItem(TOKEN_KEY)
  if (!token) return false
  const payload = parseJwtPayload(token)
  if (!payload || typeof payload.exp !== 'number') return true
  const expired = Date.now() >= payload.exp * 1000
  if (expired) {
    localStorage.removeItem(TOKEN_KEY)
    return false
  }
  return true
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/home" element={isAuthed() ? <HomePage /> : <Navigate to="/login" replace />} />
      <Route path="/newsurvey" element={isAuthed() ? <NewSurveyPage /> : <Navigate to="/login" replace />} />
      <Route path="/survey-editor" element={isAuthed() ? <SurveyEditorPage /> : <Navigate to="/login" replace />} />
      <Route path="/surveyinfo" element={isAuthed() ? <SurveyInfoPage /> : <Navigate to="/login" replace />} />
      <Route path="/survey-answer-detail" element={isAuthed() ? <SurveyAnswerDetailPage /> : <Navigate to="/login" replace />} />
      <Route path="/survey-answer-item-detail" element={isAuthed() ? <SurveyAnswerItemDetailPage /> : <Navigate to="/login" replace />} />
      <Route path="/survey-detail" element={isAuthed() ? <SurveyDetailPage /> : <Navigate to="/login" replace />} />
      <Route path="/modifyinfo" element={isAuthed() ? <ModifyInfoPage /> : <Navigate to="/login" replace />} />
        <Route path="/survey-editor2" element={isAuthed() ? <Survey_Editor2 /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to={isAuthed() ? '/home' : '/login'} replace />} />
    </Routes>
  )
}

export default App
