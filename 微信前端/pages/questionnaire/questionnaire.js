Page({
  data: {
    surveys: [],
    loading: false
  },

  onLoad() {
    console.log('问卷调查页面加载')
    this.fetchSurveyList()
  },

  fetchSurveyList() {
    this.setData({ loading: true })
    wx.request({
      url: 'http://47.97.35.122:11451/survey/listAll',
      method: 'GET',
      success: (res) => {
        const payload = res.data && res.data.result ? res.data.result : res.data
        const surveys = Array.isArray(payload) ? payload : []
        const decorated = surveys.map((item, index) => ({
          ...item,
          cardBg: this.getGradientForIndex(index),
          formattedCreatedAt: this.formatDateTime(item.createdAt)
        }))
        this.setData({ surveys: decorated })
        console.log('问卷列表：', surveys)
      },
      fail: (err) => {
        console.error('请求失败：', err)
        this.setData({ surveys: [] })
      },
      complete: () => {
        this.setData({ loading: false })
      }
    })
  },

  getGradientForIndex(index) {
    const gradients = [
      'linear-gradient(135deg, #ff9a9e 0%, #fad0c4 100%)',
      'linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)',
      'linear-gradient(135deg, #fbc2eb 0%, #a6c1ee 100%)',
      'linear-gradient(135deg, #fddb92 0%, #d1fdff 100%)',
      'linear-gradient(135deg, #cfd9df 0%, #e2ebf0 100%)',
      'linear-gradient(135deg, #d4fc79 0%, #96e6a1 100%)',
      'linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)',
      'linear-gradient(135deg, #fccb90 0%, #d57eeb 100%)'
    ]
    return gradients[index % gradients.length]
  },

  formatDateTime(value) {
    if (!value) return ''
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return String(value)
    const pad = (n) => (n < 10 ? `0${n}` : `${n}`)
    const y = date.getFullYear()
    const m = pad(date.getMonth() + 1)
    const d = pad(date.getDate())
    const hh = pad(date.getHours())
    const mm = pad(date.getMinutes())
    return `${y}-${m}-${d} ${hh}:${mm}`
  },

  handleSurveyTap(e) {
    const { id, title, description, descrption } = e.currentTarget.dataset
    const finalDescription = description || descrption || ''
    wx.navigateTo({
      url: `/pages/survey-detail/survey-detail?id=${id}&title=${encodeURIComponent(title || '')}&description=${encodeURIComponent(finalDescription)}`
    })
  }
})
