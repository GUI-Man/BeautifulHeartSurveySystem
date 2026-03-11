// index.js
Page({
  data: {
    // 滚动图片列表（接口预留，暂时为空数组）
    bannerList: [],
    username: '',
    isEditingName: false,
    tempUsername: ''
  },

  onLoad() {
    this.loadUsername()
    // 这里可以调用接口获取滚动图片
    // this.loadBannerImages()
  },

  loadUsername() {
    const username = wx.getStorageSync('username') || ''
    this.setData({ username, tempUsername: username })
  },

  useWechatNickname() {
    wx.getUserProfile({
      desc: '用于展示您的用户名',
      success: (res) => {
        const nickName = (res.userInfo && res.userInfo.nickName) || ''
        if (!nickName) {
          wx.showToast({ title: '未获取到昵称', icon: 'none' })
          return
        }
        wx.setStorageSync('username', nickName)
        this.setData({
          username: nickName,
          tempUsername: nickName,
          isEditingName: false
        })
        wx.showToast({ title: '昵称已保存', icon: 'success' })
      },
      fail: () => {
        wx.showToast({ title: '你已取消授权', icon: 'none' })
      }
    })
  },

  startEditName() {
    this.setData({
      isEditingName: true,
      tempUsername: this.data.username || ''
    })
  },

  onNameInput(e) {
    this.setData({ tempUsername: e.detail.value || '' })
  },

  saveCustomName() {
    const name = (this.data.tempUsername || '').trim()
    if (!name) {
      wx.showToast({ title: '请输入用户名', icon: 'none' })
      return
    }
    wx.setStorageSync('username', name)
    this.setData({
      username: name,
      isEditingName: false
    })
    wx.showToast({ title: '用户名已保存', icon: 'success' })
  },

  cancelEditName() {
    this.setData({
      isEditingName: false,
      tempUsername: this.data.username || ''
    })
  },

  // 加载滚动图片（接口预留）
  loadBannerImages() {
    // wx.request({
    //   url: 'your-api-url',
    //   success: (res) => {
    //     this.setData({
    //       bannerList: res.data.bannerList
    //     })
    //   }
    // })
  },

  // 跳转到问卷调查页面
  navigateToQuestionnaire() {
    wx.navigateTo({
      url: '/pages/questionnaire/questionnaire'
    })
  },

  // 跳转到视频学习页面
  navigateToVideo() {
    wx.navigateTo({
      url: '/pages/video/video'
    })
  },

  // 跳转到心理小游戏页面
  navigateToGame() {
    wx.navigateTo({
      url: '/pages/game/game'
    })
  },

  // 跳转到在线求助页面
  navigateToHelp() {
    wx.navigateTo({
      url: '/pages/help/help'
    })
  }
})
