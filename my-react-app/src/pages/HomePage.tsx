import { useNavigate } from 'react-router-dom'

const TOKEN_KEY = '美丽心灵登录token'

function HomePage() {
  const navigate = useNavigate()

  return (
    <main className="menu-page">
      <section className="menu-card" aria-label="系统功能菜单">
        <h1>问卷系统功能页</h1>
        <p>请选择你要进行的操作</p>

        <div className="menu-actions">
          <button type="button" onClick={() => navigate('/newsurvey')}>
            新建问卷
          </button>
          <button type="button" onClick={() => navigate('/surveyinfo')}>
            查看问卷
          </button>
          <button type="button" onClick={() => navigate('/modifyinfo')}>
            修改问卷
          </button>
          <button
            type="button"
            className="danger-button"
            onClick={() => {
              localStorage.removeItem(TOKEN_KEY)
              navigate('/login', { replace: true })
            }}
          >
            退出登录
          </button>
        </div>
      </section>
    </main>
  )
}

export default HomePage
