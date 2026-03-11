import {useLocation, useNavigate} from 'react-router-dom'
import {useEffect, useState} from "react";
import request from '../utils/request'
interface SurveyListItem {
  id: number
  title: string
  author: string
  createdAt: string
  updatedAt: string
}

interface OptionItem {
  optionKey: string | null
  number: number | null
}

interface SurveyResultItem {
  orderNo: number
  name: string | null
  content: string | null
  correctNumber: number | null
  wrongNumber: number | null
  referenceAnswer: string | null
  questionType: string | null
  type: string | null
  selectOptions: OptionItem[] | null
}

function SurveyAnswerDetailPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const survey = (location.state as { survey?: SurveyListItem })?.survey
  const [resultList, setResultList] = useState<SurveyResultItem[]>([])
  const [errorText, setErrorText] = useState('')
  const [expandedMap, setExpandedMap] = useState<Record<number, boolean>>({})

  useEffect(() => {
    if (!survey?.id || !survey?.title) {
      return
    }

    request
        .get('/survey/result', { params:{ surveyID: survey.id} })
        .then((res) => {
            const list = (res?.data?.result ?? []) as SurveyResultItem[]
            setResultList(list)
        })
        .catch((error) => {
          const message =
              (error as { response?: { data?: { message?: string } }; message?: string })?.response?.data
                  ?.message ||
              (error as { message?: string })?.message ||
              '加载题目失败'
          setErrorText(message)
        })
  }, [survey?.id, survey?.title])

  const sortedResultList = [...resultList].sort((a, b) => (a.orderNo ?? 0) - (b.orderNo ?? 0))

  const toggleQuestionDetail = (orderNo: number) => {
    setExpandedMap((prev) => ({
      ...prev,
      [orderNo]: !prev[orderNo],
    }))
  }

  const tableStyle = {
    width: '100%',
    borderCollapse: 'collapse' as const,
    marginTop: 10,
    backgroundColor: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: 6,
    overflow: 'hidden',
  }

  const thStyle = {
    textAlign: 'left' as const,
    backgroundColor: '#f5f7fb',
    color: '#111827',
    padding: '10px 12px',
    borderBottom: '1px solid #e5e7eb',
    fontWeight: 600,
    fontSize: 14,
  }

  const tdStyle = {
    padding: '10px 12px',
    borderBottom: '1px solid #f0f2f5',
    fontSize: 14,
    color: '#374151',
  }

  const detailButtonStyle = {
    marginTop: 6,
    backgroundColor: '#16a34a',
    color: '#ffffff',
    border: 'none',
    borderRadius: 6,
    padding: '8px 14px',
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: 600,
  }

  return (
    <main className="simple-page">
      <section className="survey-list-card">
        <h1>问卷作答详情页面</h1>
        <p>这里用于展示问卷作答详情数据。</p>

        {errorText ? <p>{errorText}</p> : null}

        {sortedResultList.map((question) => {
          const key = question.orderNo ?? 0
          const isTextQuestion = question.questionType === 'text'
          const isExpanded = !!expandedMap[key]
          const options = question.selectOptions ?? []

          return (
            <article key={key} style={{border: '1px solid #ddd', borderRadius: 8, padding: 12, marginBottom: 12}}>
              <p>题号：{question.orderNo ?? '-'}</p>
              <p>题目名字：{question.name || '-'}</p>
              <p>题目内容：{question.content || '-'}</p>
              <p>正确答案数量：{question.correctNumber ?? 0}</p>
              <p>错误答案数量：{question.wrongNumber ?? 0}</p>
              <p>参考答案：{question.referenceAnswer || '-'}</p>
              <p>题目类型：{question.type || question.questionType || '-'}</p>

              <button type="button" style={detailButtonStyle} onClick={() => toggleQuestionDetail(key)}>
                {isExpanded ? '收起具体答案数据' : '查看具体答案数据'}
              </button>

              {isExpanded ? (
                <div style={{marginTop: 8}}>
                  {isTextQuestion ? (
                    <table style={tableStyle}>
                      <thead>
                        <tr>
                          <th style={thStyle}>序号</th>
                          <th style={thStyle}>答案内容</th>
                        </tr>
                      </thead>
                      <tbody>
                        {options.length === 0 ? (
                          <tr>
                            <td style={tdStyle} colSpan={2}>暂无答案数据</td>
                          </tr>
                        ) : (
                          options.map((option, index) => (
                            <tr key={`${key}-text-${index}`} style={{backgroundColor: index % 2 === 0 ? '#ffffff' : '#fafbfc'}}>
                              <td style={tdStyle}>{index + 1}</td>
                              <td style={tdStyle}>{option.optionKey || '-'}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  ) : (
                    <table style={tableStyle}>
                      <thead>
                        <tr>
                          <th style={thStyle}>选项</th>
                          <th style={thStyle}>作答人数</th>
                        </tr>
                      </thead>
                      <tbody>
                        {options.length === 0 ? (
                          <tr>
                            <td style={tdStyle} colSpan={2}>暂无答案数据</td>
                          </tr>
                        ) : (
                          options.map((option, index) => (
                            <tr key={`${key}-option-${index}`} style={{backgroundColor: index % 2 === 0 ? '#ffffff' : '#fafbfc'}}>
                              <td style={tdStyle}>{option.optionKey || '-'}</td>
                              <td style={tdStyle}>{option.number ?? 0}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  )}
                </div>
              ) : null}
            </article>
          )
        })}

        <div className="survey-list-actions">
          <button
            type="button"
            onClick={() => navigate('/survey-answer-item-detail', { state: { survey } })}
          >
            查看每一份问卷的详情
          </button>
          <button type="button" onClick={() => navigate('/surveyinfo')}>
            返回查看问卷
          </button>
          <button type="button" onClick={() => navigate('/home')}>
            返回功能页
          </button>
        </div>
      </section>
    </main>
  )
}

export default SurveyAnswerDetailPage
