import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import request from '../utils/request'

type QuestionType = 'single' | 'multi' | 'judge' | 'text'

interface SurveyListItem {
  id: number
  author: string
  createdAt: string
  title: string
  updatedAt: string
}

interface QuestionOption {
  optionKey: string
  optionText: string
}

interface QuestionItem {
  name: string
  type: QuestionType
  referenceAnswer: string
  orderNo: number
  content: string
  options: QuestionOption[]
  picUrl?: string
}

function SurveyDetailPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const survey = location.state?.survey as SurveyListItem | undefined
  const [questionList, setQuestionList] = useState<QuestionItem[]>([])
  const [statusText, setStatusText] = useState('')

  const questionTypeLabel = useMemo(
    () => ({ single: '单选题', multi: '多选题', judge: '判断题', text: '简答题' }),
    [],
  )
  const basePath = (import.meta.env.VITE_BASE_PATH || '').replace(/\/+$/, '')

  const getImageUrls = (picUrl?: string) => {
    if (!picUrl) return []
    const normalized = picUrl.replace(/\\/g, '/').trim()
    if (!normalized) return []

    const segmentsBySemicolon = normalized
      .split(';')
      .map((item) => item.trim())
      .filter(Boolean)

    const segments =
      segmentsBySemicolon.length > 1
        ? segmentsBySemicolon
        : (normalized.match(/uploads\/.*?(?=uploads\/|$)/g) || [])
            .map((item) => item.trim())
            .filter(Boolean)

    const finalSegments = segments.length > 0 ? segments : [normalized]
    return finalSegments.map((item) =>
      item.startsWith('http') ? item : `${basePath}/${item.replace(/^\/+/, '')}`,
    )
  }

  useEffect(() => {
    if (!survey?.id || !survey?.title) {
      return
    }

    request
      .post('/survey/questions', { title: survey.title, id: survey.id })
      .then((res) => {
        const list = (res.data?.result || []) as QuestionItem[]
        setQuestionList(list)
        setStatusText(list.length ? '' : '当前问卷还没有题目')
      })
      .catch((error) => {
        const errorText =
          (error as { response?: { data?: { message?: string } }; message?: string })?.response?.data
            ?.message ||
          (error as { message?: string })?.message ||
          '加载题目失败'
        setStatusText(errorText)
      })
  }, [survey?.id, survey?.title])

  return (
    <main className="simple-page">
      <section className="survey-list-card">
        <h1>问卷详情页面</h1>
        {!survey && <p>没有接收到问卷信息，请返回列表后重试。</p>}
        {survey && (
          <table className="survey-table">
            <thead>
              <tr>
                <th>问卷ID</th>
                <th>作者</th>
                <th>创建时间</th>
                <th>标题</th>
                <th>最后一次更新时间</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{survey.id}</td>
                <td>{survey.author}</td>
                <td>{survey.createdAt}</td>
                <td>{survey.title}</td>
                <td>{survey.updatedAt}</td>
              </tr>
            </tbody>
          </table>
        )}

        {survey && (
          <>
            <h2>题目列表</h2>
            <table className="survey-table">
              <thead>
                <tr>
                  <th>顺序</th>
                  <th>题目名字</th>
                  <th>题型</th>
                  <th>题目内容</th>
                  <th>题目图片</th>
                  <th>选项</th>
                  <th>参考答案</th>
                </tr>
              </thead>
              <tbody>
                {questionList.length === 0 && (
                  <tr>
                    <td colSpan={7}>还没有可展示的题目</td>
                  </tr>
                )}
                {questionList.map((item) => (
                  <tr key={item.orderNo}>
                    <td>{item.orderNo}</td>
                    <td>{item.name}</td>
                    <td>{questionTypeLabel[item.type]}</td>
                    <td>{item.content}</td>
                    <td>
                      <div className="question-image-list">
                        {getImageUrls(item.picUrl).length === 0 && <span>-</span>}
                        {getImageUrls(item.picUrl).map((url) => (
                          <img key={url} src={url} alt={item.name} className="question-image-thumb" />
                        ))}
                      </div>
                    </td>
                    <td>
                      {item.options?.length
                        ? item.options.map((opt) => `${opt.optionKey}.${opt.optionText}`).join(' | ')
                        : '-'}
                    </td>
                    <td>{item.referenceAnswer || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        <div className="survey-list-actions">
          <button type="button" onClick={() => navigate('/survey-answer-detail', { state: { survey } })}>
            查看问卷作答详情
          </button>
          <button type="button" onClick={() => navigate('/surveyinfo')}>
            返回问卷列表
          </button>
          <button type="button" onClick={() => navigate('/home')}>
            返回功能页
          </button>
        </div>
        <p className="survey-status-text">{statusText}</p>
      </section>
    </main>
  )
}

export default SurveyDetailPage
