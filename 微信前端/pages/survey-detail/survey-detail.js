Page({
  data: {
    id: '',
    uploader:wx.getStorageSync("username"),
    title: '问卷详情',
    description: '',
    questions: [],
    loading: false,
    showAnswers: false
  },

  fetchSurveyList() {
    this.setData({ loading: true })
    wx.request({
      url: 'http://47.97.35.122:11451/survey/questions',
      method: 'POST',
      data:{
        id:this.data.id,
        title:this.data.title
      },
      header:{'content-type':'application/json'},
      success: (res) => {
        const raw = Array.isArray(res.data.result) ? res.data.result : []
        const questions = raw.map(item => ({
          id: item.id,
          name: item.name,
          content: item.content,
          type: item.type,
          options: (item.options || []).map((op) => ({
            ...op,
            selected: false
          })),
          orderNo: item.orderNo,
          picUrl: item.picUrl,
          referenceAnswer: item.referenceAnswer,
          typeLabel: this.getTypeLabel(item.type),
          imageUrls: this.getImageUrls(item.picUrl),
          selectedOptionKey: '',
          selectedOptionKeys: [],
          answerText: '',
          judgeValue: '',
          isCorrect: null
        }))
        this.setData({ questions })
        console.log('问卷列表：', res)
      },
      fail: (err) => {
        console.error('请求失败：', err)
        // this.setData({ surveys: [] })
      },
      complete: () => {
        this.setData({ loading: false })
      }
    })
  },

  getTypeLabel(type) {
    const map = {
      text: '简答题',
      single: '选择题',
      multi: '多选题',
      judge: '判断题'
    }
    return map[type] || '题目'
  },

  getImageUrls(picUrl) {
    if (!picUrl) return []
    const baseUrl = 'https://niyiwencb.com/'
    console.log(String(picUrl)
    .split(';')
    .map((url) => url.trim())
    .filter((url) => url)
    .map((url) => (url.startsWith('http') ? url : `${baseUrl}${url}`)));
    return String(picUrl)
      .split(';')
      .map((url) => url.trim())
      .filter((url) => url)
      .map((url) => (url.startsWith('http') ? url : `${baseUrl}${url}`))
  },

  handleSingleSelect(e) {
    const { qid, key } = e.currentTarget.dataset
    const questions = this.data.questions.map((q) =>
      String(q.id) === String(qid) ? { ...q, selectedOptionKey: key } : q
    )
    this.setData({ questions })
  },

  handleMultiToggle(e) {
    const { qid, key } = e.currentTarget.dataset
    const questions = this.data.questions.map((q) => {
      if (String(q.id) !== String(qid)) return q
      const exists = q.selectedOptionKeys.includes(key)
      const next = exists
        ? q.selectedOptionKeys.filter((k) => k !== key)
        : [...q.selectedOptionKeys, key]
      const options = q.options.map((op) => ({
        ...op,
        selected: next.includes(op.optionKey)
      }))
      return { ...q, selectedOptionKeys: next, options }
    })
    this.setData({ questions })
  },

  handleTextInput(e) {
    const { qid } = e.currentTarget.dataset
    const value = e.detail.value || ''
    const questions = this.data.questions.map((q) =>
      String(q.id) === String(qid) ? { ...q, answerText: value } : q
    )
    this.setData({ questions })
  },

  handleJudgeSelect(e) {
    const { qid, value } = e.currentTarget.dataset
    const questions = this.data.questions.map((q) =>
      String(q.id) === String(qid) ? { ...q, judgeValue: value } : q
    )
    this.setData({ questions })
  },

  normalizeMultiAnswer(value) {
    if (!value) return []
    return String(value)
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s)
      .sort()
  },

  compareAnswers() {
    const questions = this.data.questions.map((q) => {
      const ref = q.referenceAnswer || ''
      let isCorrect = null
      if (q.type === 'single') {
        isCorrect = q.selectedOptionKey && ref
          ? q.selectedOptionKey === ref
          : false
      } else if (q.type === 'multi') {
        const refArr = this.normalizeMultiAnswer(ref)
        const selArr = [...q.selectedOptionKeys].sort()
        isCorrect =
          refArr.length > 0 &&
          selArr.length === refArr.length &&
          selArr.every((v, i) => v === refArr[i])
      } else if (q.type === 'judge') {
        isCorrect = q.judgeValue && ref
          ? q.judgeValue === ref
          : false
      } else if (q.type === 'text') {
        const answer = (q.answerText || '').trim()
        const refText = String(ref).trim()
        isCorrect = refText ? answer === refText : false
      }
      return { ...q, isCorrect }
    })
    this.setData({ questions })
  },

  handleSubmit() {
    this.compareAnswers()
    this.setData({ showAnswers: true })
    wx.showLoading({
      title: '提交中....',
    })
    wx.request({
      url:'http://47.97.35.122:11451/survey/submitQuestions',
      method:'POST',
      timeout:10000,
      data:{
        id:this.data.id,
        surveyId:this.data.id,
        title:this.data.title,
        uploader:wx.getStorageSync("username"),
        questions:this.data.questions
      },
      success:(res)=>{
        console.log('提交成功 statusCode:', res.statusCode)
        console.log('提交成功 data:', res.data)
        if (res.statusCode >= 200 && res.statusCode < 300) {
          wx.showToast({ title: '提交成功', icon: 'success' })
        } else {
          wx.showToast({ title: '提交失败', icon: 'none' })
        }
      },
      fail: (err) => {
        console.error('提交失败 err:', err)
        wx.showToast({ title: '网络异常', icon: 'none' })
      },
      complete: () => {
        wx.hideLoading()
      }
    })
    wx.showToast({ title: '已显示参考答案', icon: 'none' })
  },
  onLoad(query) {
    const id = query.id || ''
    const title = query.title ? decodeURIComponent(query.title) : '问卷详情'
    const description = query.description ? decodeURIComponent(query.description) : ''
    this.setData({ id, title, description })
    this.fetchSurveyList()
  }
})
