import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import request from './utils/request'

function Login() {
  const navigate = useNavigate()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [account, setAccount] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [errorToast, setErrorToast] = useState('')
  const isRegister = (mode === 'register')
  // const rememberMe = false

  const showErrorToast = (text: string) => {
    setErrorToast(text)
    window.setTimeout(() => {
      setErrorToast('')
    }, 2000)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!account.trim() || !password.trim()) {
      setMessage('请输入账号和密码')
      return
    }
    //
    request
      .put(isRegister ? '/user/register' : '/user/login', {
        username: account,
        password,
      })
      .then((res) => {
        console.log(res.data)
        if (res.data.message === '登录成功' || res.data.message === '注册成功') {
          localStorage.setItem('美丽心灵登录token', res.data.result.accessToken)
          console.log(res.data.result.accessToken)
          navigate('/home', { replace: true })
          return
        }
        showErrorToast('登录或注册失败：' + res.data.message)
      })
      .catch((err) => {
      console.error('request failed:', err)
      console.error('response:', err?.response)
      const errorText = err?.response?.data?.message || err?.message || String(err)
      showErrorToast('请求失败：' + errorText)
    })

    setMessage(isRegister ? `注册成功，欢迎你，${account}` : `欢迎回来，${account}`)
  }

  return (
    <main className="login-page">
      {errorToast && (
        <div className="error-toast" role="alert">
          {errorToast}
        </div>
      )}
      <section className="login-card" aria-label="登录卡片">
        <div className="auth-toggle">
          <button
            type="button"
            onClick={() => {
              setMode(isRegister ? 'login' : 'register')
              setMessage('')
            }}
          >
            {isRegister ? '切换到登录' : '切换到注册'}
          </button>
        </div>

        <div className="login-header">
          <h1>{isRegister?'后台注册':'后台登录'}</h1>
          <p>美丽心灵月捐系统后台管理平台</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <label htmlFor="account">账号</label>
          <input
            id="account"
            name="account"
            type="text"
            placeholder="请输入手机号或邮箱"
            value={account}
            onChange={(event) => setAccount(event.target.value)}
            autoComplete="username"
          />

          <label htmlFor="password">密码</label>
          <input
            id="password"
            name="password"
            type="password"
            placeholder="请输入密码"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
          />

          <button type="submit">{isRegister ? '注册' : '登录'}</button>
        </form>

        <p className="message" role="status">
          {message || `请输入账号密码后点击${isRegister ? '注册' : '登录'}`}
        </p>
      </section>
    </main>
  )
}

export default Login
