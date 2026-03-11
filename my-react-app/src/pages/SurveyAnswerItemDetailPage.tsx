import { useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import request from '../utils/request';
interface SurveyListItem {
  id: number
  title: string
  author: string
  createdAt: string
  updatedAt: string
}

interface SubmissionItem {
  id: number
  submittedAt: string | null
  surveyId: number
  uploader: string | null
}

interface SubmissionQuestionResultItem {
  answerJudge: string
  answerMultiKeys: string
  answerSingleKey: string
  answerText: string
  content: string
  isCorrect: boolean
  name: string
  orderNo: number
  questionType: string
  referenceAnswer: string
}

function SurveyAnswerItemDetailPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const survey = (location.state as { survey?: SurveyListItem })?.survey
  const [submissionList, setSubmissionList] = useState<SubmissionItem[]>([])
  const [errorText, setErrorText] = useState('')
  const [loadingMap, setLoadingMap] = useState<Record<number, boolean>>({})
  const [detailResponseMap, setDetailResponseMap] = useState<Record<number, string>>({})
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<number | null>(null)
  const [selectedUploader, setSelectedUploader] = useState<string>('')
  const [selectedSubmissionDetail, setSelectedSubmissionDetail] = useState<SubmissionQuestionResultItem[]>([])

  useEffect(() => {
    if (!survey?.id || !survey?.title) {
      return
    }

    request
        .get('/survey/allSubmissionId', { params:{ surveyID: survey.id} })
        .then((res) => {
          const list = (res?.data?.result ?? []) as SubmissionItem[]
          setSubmissionList(list)
          setErrorText('')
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

  const handleFetchSubmissionDetail = (item: SubmissionItem) => {
    setLoadingMap((prev) => ({ ...prev, [item.id]: true }))

    request
      .get('/survey/detailedResult', { params: { id: item.id, surveyId: item.surveyId } })
      .then((res) => {
        const payload = (res?.data?.result ?? []) as SubmissionQuestionResultItem[]
        setSelectedSubmissionId(item.id)
        setSelectedUploader(item.uploader || '未知用户')
        setSelectedSubmissionDetail(payload)
        setDetailResponseMap((prev) => ({
          ...prev,
          [item.id]: `请求成功，返回 ${payload.length} 条数据`,
        }))
      })
      .catch((error) => {
        const message =
          (error as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message ||
          (error as { message?: string })?.message ||
          '加载该份问卷详情失败'
        setDetailResponseMap((prev) => ({
          ...prev,
          [item.id]: message,
        }))
      })
      .finally(() => {
        setLoadingMap((prev) => ({ ...prev, [item.id]: false }))
      })
  }

  const getAnswerTextByType = (item: SubmissionQuestionResultItem) => {
    if (item.questionType === 'single') return item.answerSingleKey || '-'
    if (item.questionType === 'multi') return item.answerMultiKeys || '-'
    if (item.questionType === 'judge') return item.answerJudge || '-'
    if (item.questionType === 'text') return item.answerText || '-'
    return '-'
  }

  const sortedSelectedDetail = [...selectedSubmissionDetail].sort((a, b) => (a.orderNo ?? 0) - (b.orderNo ?? 0))

  return (
    <main className="simple-page">
      <section className="survey-list-card">
        <h1>每一份问卷详情页面</h1>
        <p>这里用于展示每一份问卷的详细作答信息。</p>

        {survey ? (
          <table className="survey-table">
            <thead>
              <tr>
                <th>问卷ID</th>
                <th>标题</th>
                <th>作者</th>
                <th>创建时间</th>
                <th>更新时间</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{survey.id}</td>
                <td>{survey.title}</td>
                <td>{survey.author}</td>
                <td>{survey.createdAt}</td>
                <td>{survey.updatedAt}</td>
              </tr>
            </tbody>
          </table>
        ) : (
          <p>没有接收到问卷信息，请返回后重试。</p>
        )}

        {errorText ? <p>{errorText}</p> : null}

        <h2>作答提交列表</h2>
        <table className="survey-table">
          <thead>
            <tr>
              <th>提交ID</th>
              <th>问卷ID</th>
              <th>提交人</th>
              <th>提交时间</th>
              <th>操作</th>
              <th>请求结果</th>
            </tr>
          </thead>
          <tbody>
            {submissionList.length === 0 ? (
              <tr>
                <td colSpan={6}>暂无提交数据</td>
              </tr>
            ) : (
              submissionList.map((item) => (
                <tr key={item.id}>
                  <td>{item.id}</td>
                  <td>{item.surveyId}</td>
                  <td>{item.uploader || '-'}</td>
                  <td>{item.submittedAt || '-'}</td>
                  <td>
                    <button type="button" onClick={() => handleFetchSubmissionDetail(item)} disabled={!!loadingMap[item.id]}>
                      {loadingMap[item.id] ? '加载中...' : '查看该份详情'}
                    </button>
                  </td>
                  <td>{detailResponseMap[item.id] || '-'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {selectedSubmissionId ? (
          <>
            <h2 style={{ marginTop: 20 }}>
              学生作答详情（提交ID：{selectedSubmissionId}，提交人：{selectedUploader}）
            </h2>
            {sortedSelectedDetail.length === 0 ? (
              <p>该份提交暂无题目作答数据。</p>
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                {sortedSelectedDetail.map((item) => (
                  <article
                    key={`${selectedSubmissionId}-${item.orderNo}-${item.name}`}
                    style={{
                      border: `1px solid ${item.isCorrect ? '#16a34a' : '#dc2626'}`,
                      backgroundColor: item.isCorrect ? '#f0fdf4' : '#fef2f2',
                      borderRadius: 8,
                      padding: 12,
                    }}
                  >
                    <p>题目编号：{item.orderNo ?? '-'}</p>
                    <p>题目名字：{item.name || '-'}</p>
                    <p>题目内容：{item.content || '-'}</p>
                    <p>题目类型：{item.questionType || '-'}</p>
                    <p>参考答案：{item.referenceAnswer || '-'}</p>
                    <p>学生答案：{getAnswerTextByType(item)}</p>
                    <p>作答结果：{item.isCorrect ? '正确' : '错误'}</p>
                  </article>
                ))}
              </div>
            )}
          </>
        ) : null}

        <div className="survey-list-actions">
          <button type="button" onClick={() => navigate('/survey-answer-detail', { state: { survey } })}>
            返回问卷作答详情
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

export default SurveyAnswerItemDetailPage
