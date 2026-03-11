import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import request from '../utils/request'

function NewSurveyPage() {
  const navigate = useNavigate()
  const [showCreator, setShowCreator] = useState(false)
  const [title, setTitle] = useState('')
  const [statusText, setStatusText] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const createSurvey = async () => {
    if (!title.trim()) {
      setStatusText('请输入问卷名称')
      return
    }

    try {
      setIsSubmitting(true)
      const res = await request.post('/survey/create', { title: title.trim() })
      if (res.data.code !== '200') {
        setStatusText(res.data.message || '问卷创建失败')
        return
      }

      const surveyId = res.data?.result?.id
      const surveyTitle = res.data?.result?.title || title.trim()
      const author = res.data?.result?.author || ''
      setStatusText(res?.data?.message || '问卷创建成功')
      navigate('/survey-editor', {
        replace: true,
        state: {
          surveyId,
          title: surveyTitle,
          author,
        },
      })
    } catch (error) {
      const errorText =
        (error as { response?: { data?: { message?: string } }; message?: string })?.response?.data
          ?.message ||
        (error as { message?: string })?.message ||
        '创建失败，请稍后重试'
      setStatusText(errorText)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="simple-page">
      <section className="survey-builder-card">
        <h1>新建问卷页面</h1>

        <div className="survey-builder-actions">
          <button type="button" onClick={() => setShowCreator((value) => !value)}>
            添加问卷
          </button>
          <button type="button" onClick={() => navigate('/home')}>
            返回功能页
          </button>
        </div>

        {showCreator && (
          <div className="survey-create-row">
            <input
              type="text"
              placeholder="请输入问卷名称"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
            <button type="button" onClick={createSurvey} disabled={isSubmitting}>
              {isSubmitting ? '创建中...' : '创建'}
            </button>
          </div>
        )}

        <p className="survey-status-text">{statusText}</p>
      </section>
    </main>
  )
}

export default NewSurveyPage
