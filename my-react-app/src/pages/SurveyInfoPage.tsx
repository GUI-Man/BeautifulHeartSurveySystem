import { useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import request from '../utils/request'

interface SurveyListItem {
  id: number
  author: string
  createdAt: string
  title: string
  description: string
  updatedAt: string
}

function SurveyInfoPage() {
  const navigate = useNavigate()
  const [surveyList, setSurveyList] = useState<SurveyListItem[]>([])
  const [statusText, setStatusText] = useState('')

  useEffect(() => {
    request
      .get('/survey/list')
      .then((res) => {
        const list = (res.data?.result || []) as SurveyListItem[]
        setSurveyList(list)
      })
      .catch((error) => {
        const errorText =
          (error as { response?: { data?: { message?: string } }; message?: string })?.response?.data
            ?.message ||
          (error as { message?: string })?.message ||
          '加载问卷列表失败'
        setStatusText(errorText)
      })
  }, [])

  return (
    <main className="simple-page">
      <section className="survey-list-card">
        <h1>查看问卷页面</h1>
        <div className="survey-list-actions">
          <button type="button" onClick={() => navigate('/home')}>
            返回功能页
          </button>
        </div>

        <table className="survey-table">
          <thead>
            <tr>
              <th>作者</th>
              <th>创建时间</th>
              <th>标题</th>
              <th>问卷描述</th>
              <th>最后一次更新时间</th>
            </tr>
          </thead>
          <tbody>
            {surveyList.length === 0 && (
              <tr>
                <td colSpan={4}>暂无问卷数据</td>
              </tr>
            )}
            {surveyList.map((item) => (
              <tr key={item.id}>
                <td>{item.author}</td>
                <td>{item.createdAt}</td>

                <td>
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => navigate('/survey-detail', { state: { survey: item } })}
                  >
                    {item.title}
                  </button>
                </td>
                <td>{item.description}</td>
                <td>{item.updatedAt}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="survey-status-text">{statusText}</p>
      </section>
    </main>
  )
}

export default SurveyInfoPage
