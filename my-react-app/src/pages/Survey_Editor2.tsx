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
  id: number
  name: string
  type: QuestionType
  referenceAnswer: string
  orderNo: number
  content: string
  options: QuestionOption[]
  picUrl?: string
}

interface ModifiedQuestionPayload {
  id: number
  orderNo: number
  name: string
  type: QuestionType
  content: string
  referenceAnswer: string
  options: QuestionOption[]
  imageFields: string[]
  clearImages: boolean
}

interface PendingImageUpload {
  localKey: string
  imageFields: string[]
  files: File[]
}

function SurveyDetailPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const survey = location.state?.survey as SurveyListItem | undefined
  const [questionList, setQuestionList] = useState<QuestionItem[]>([])
  const [modifiedQuestions, setModifiedQuestions] = useState<ModifiedQuestionPayload[]>([])
  const [pendingImageUploads, setPendingImageUploads] = useState<PendingImageUpload[]>([])
  const [editingQuestionId, setEditingQuestionId] = useState<number | null>(null)
  const [isCreatingNewQuestion, setIsCreatingNewQuestion] = useState(false)
  const [nextTempId, setNextTempId] = useState(-1)
  const [draftName, setDraftName] = useState('')
  const [draftType, setDraftType] = useState<QuestionType>('single')
  const [draftContent, setDraftContent] = useState('')
  const [draftReferenceAnswer, setDraftReferenceAnswer] = useState('')
  const [draftJudgeAnswer, setDraftJudgeAnswer] = useState<'true' | 'false'>('true')
  const [draftSingleAnswer, setDraftSingleAnswer] = useState('A')
  const [draftMultiAnswer, setDraftMultiAnswer] = useState<string[]>([])
  const [draftOptions, setDraftOptions] = useState<QuestionOption[]>([])
  const [draftExistingImageUrls, setDraftExistingImageUrls] = useState<string[]>([])
  const [draftImageFiles, setDraftImageFiles] = useState<File[]>([])
  const [draftClearImages, setDraftClearImages] = useState(false)
  const [isSubmittingModify, setIsSubmittingModify] = useState(false)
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

    // 兼容后端把多个 "uploads/..." 路径直接拼接在一起的情况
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

  const startEditQuestion = (item: QuestionItem) => {
    setIsCreatingNewQuestion(false)
    setEditingQuestionId(item.id)
    setDraftName(item.name)
    setDraftType(item.type)
    setDraftContent(item.content)
    setDraftReferenceAnswer(item.referenceAnswer || '')
    setDraftOptions(item.options?.map((opt) => ({ ...opt })) || [])
    setDraftJudgeAnswer(item.referenceAnswer === 'false' ? 'false' : 'true')
    setDraftSingleAnswer(item.referenceAnswer || item.options?.[0]?.optionKey || 'A')
    setDraftMultiAnswer(
      item.referenceAnswer
        ? item.referenceAnswer
            .split(',')
            .map((value) => value.trim())
            .filter(Boolean)
        : [],
    )
    setDraftExistingImageUrls(getImageUrls(item.picUrl))
    setDraftImageFiles([])
    setDraftClearImages(false)
    setStatusText(`正在修改第 ${item.orderNo} 题`)
  }

  const startCreateQuestion = () => {
    setIsCreatingNewQuestion(true)
    setEditingQuestionId(-1)
    setDraftName('')
    setDraftType('single')
    setDraftContent('')
    setDraftReferenceAnswer('')
    setDraftJudgeAnswer('true')
    setDraftSingleAnswer('A')
    setDraftMultiAnswer([])
    setDraftOptions([
      { optionKey: 'A', optionText: '' },
      { optionKey: 'B', optionText: '' },
    ])
    setDraftExistingImageUrls([])
    setDraftImageFiles([])
    setDraftClearImages(false)
    setStatusText('正在新增题目')
  }

  const handleDraftOptionChange = (index: number, optionText: string) => {
    setDraftOptions((prev) => prev.map((item, i) => (i === index ? { ...item, optionText } : item)))
  }

  const handleDraftTypeChange = (nextType: QuestionType) => {
    setDraftType(nextType)
    if ((nextType === 'single' || nextType === 'multi') && draftOptions.length === 0) {
      setDraftOptions([
        { optionKey: 'A', optionText: '' },
        { optionKey: 'B', optionText: '' },
      ])
    }
    if (nextType === 'single') {
      setDraftSingleAnswer(draftOptions[0]?.optionKey || 'A')
      setDraftMultiAnswer([])
      setDraftJudgeAnswer('true')
      setDraftReferenceAnswer('')
    } else if (nextType === 'multi') {
      setDraftMultiAnswer([])
      setDraftSingleAnswer(draftOptions[0]?.optionKey || 'A')
      setDraftJudgeAnswer('true')
      setDraftReferenceAnswer('')
    } else if (nextType === 'judge') {
      setDraftJudgeAnswer('true')
      setDraftSingleAnswer('A')
      setDraftMultiAnswer([])
      setDraftReferenceAnswer('')
    } else {
      setDraftReferenceAnswer('')
      setDraftSingleAnswer('A')
      setDraftMultiAnswer([])
      setDraftJudgeAnswer('true')
    }
  }

  const addDraftOption = () => {
    if (draftOptions.length >= 6) {
      setStatusText('最多添加 6 个选项')
      return
    }
    const nextKey = String.fromCharCode(65 + draftOptions.length)
    setDraftOptions((prev) => [...prev, { optionKey: nextKey, optionText: '' }])
  }

  const toggleDraftMultiAnswer = (optionKey: string) => {
    setDraftMultiAnswer((prev) =>
      prev.includes(optionKey) ? prev.filter((key) => key !== optionKey) : [...prev, optionKey],
    )
  }

  const buildDraftReferenceAnswer = () => {
    if (draftType === 'single') return draftSingleAnswer
    if (draftType === 'multi') return draftMultiAnswer.join(',')
    if (draftType === 'judge') return draftJudgeAnswer
    return draftReferenceAnswer.trim()
  }

  const saveEditedQuestion = () => {
    if (editingQuestionId === null) {
      setStatusText('请先选择要修改的题目')
      return
    }
    if (!draftName.trim() || !draftContent.trim()) {
      setStatusText('题目名字和题目内容不能为空')
      return
    }

    const normalizedOptions = draftOptions
      .map((opt) => ({ ...opt, optionText: opt.optionText.trim() }))
      .filter((opt) => opt.optionText)
    const optionKeys = normalizedOptions.map((item) => item.optionKey)

    if ((draftType === 'single' || draftType === 'multi') && normalizedOptions.length < 2) {
      setStatusText('单选题和多选题至少需要两个有效选项')
      return
    }
    if (draftType === 'single' && !optionKeys.includes(draftSingleAnswer)) {
      setStatusText('请勾选一个有效的单选答案')
      return
    }
    if (draftType === 'multi') {
      const validMultiAnswer = draftMultiAnswer.filter((item) => optionKeys.includes(item))
      if (validMultiAnswer.length === 0) {
        setStatusText('请至少勾选一个有效的多选答案')
        return
      }
      setDraftMultiAnswer(validMultiAnswer)
    }
    if (draftType === 'text' && !draftReferenceAnswer.trim()) {
      setStatusText('请填写简答题参考答案')
      return
    }

    const nextReferenceAnswer = buildDraftReferenceAnswer()
    const isCreateAction = isCreatingNewQuestion && editingQuestionId === -1
    const nextOrderNo =
      questionList.length === 0 ? 1 : Math.max(...questionList.map((item) => item.orderNo)) + 1
    const currentOrderNo = isCreateAction
      ? nextOrderNo
      : questionList.find((item) => item.id === editingQuestionId)?.orderNo || nextOrderNo
    const localKey = `${isCreateAction ? -1 : editingQuestionId}_${currentOrderNo}`

    const imageFields =
      draftImageFiles.length > 0
        ? draftImageFiles.map((_, index) => `modifyImage_${Date.now()}_${currentOrderNo}_${index + 1}`)
        : []

    if (isCreateAction) {
      setQuestionList((prev) => [
        ...prev,
        {
          id: nextTempId,
          orderNo: currentOrderNo,
          name: draftName.trim(),
          type: draftType,
          content: draftContent.trim(),
          referenceAnswer: nextReferenceAnswer,
          options: normalizedOptions,
          picUrl: '',
        },
      ])
      setNextTempId((prev) => prev - 1)
    } else {
      setQuestionList((prev) =>
        prev.map((item) =>
          item.id === editingQuestionId
            ? {
                ...item,
                name: draftName.trim(),
                type: draftType,
                content: draftContent.trim(),
                referenceAnswer: nextReferenceAnswer,
                options: normalizedOptions,
                picUrl: draftClearImages ? '' : item.picUrl,
              }
            : item,
        ),
      )
    }

    const modifyItem: ModifiedQuestionPayload = {
      id: isCreateAction ? -1 : editingQuestionId,
      orderNo: currentOrderNo,
      name: draftName.trim(),
      type: draftType,
      content: draftContent.trim(),
      referenceAnswer: nextReferenceAnswer,
      options: normalizedOptions,
      imageFields,
      clearImages: draftClearImages,
    }

    setModifiedQuestions((prev) => {
      if (modifyItem.id === -1) {
        return [...prev, modifyItem]
      }
      const idx = prev.findIndex((item) => item.id === editingQuestionId)
      if (idx === -1) return [...prev, modifyItem]
      return prev.map((item) => (item.id === editingQuestionId ? modifyItem : item))
    })

    setPendingImageUploads((prev) => {
      const next = prev.filter((item) => item.localKey !== localKey)
      if (draftImageFiles.length > 0) {
        next.push({ localKey, imageFields, files: draftImageFiles })
      }
      return next
    })

    setStatusText(isCreateAction ? '已新增并保存题目' : '已保存题目修改')
    setIsCreatingNewQuestion(false)
    setEditingQuestionId(null)
    setDraftName('')
    setDraftType('single')
    setDraftContent('')
    setDraftReferenceAnswer('')
    setDraftJudgeAnswer('true')
    setDraftSingleAnswer('A')
    setDraftMultiAnswer([])
    setDraftOptions([])
    setDraftExistingImageUrls([])
    setDraftImageFiles([])
    setDraftClearImages(false)
  }

  const submitModifications = async () => {
    if (modifiedQuestions.length === 0) {
      setStatusText('请先修改至少一道题目')
      return
    }
    if (!survey?.id) {
      setStatusText('缺少问卷ID，无法提交修改')
      return
    }
    try {
      setIsSubmittingModify(true)
      const payload = {
        surveyId: survey.id,
        questions: modifiedQuestions,
      }
      const formData = new FormData()
      formData.append(
        'payload',
        new Blob([JSON.stringify(payload)], {
          type: 'application/json',
        }),
      )
      pendingImageUploads.forEach((uploadItem) => {
        uploadItem.files.forEach((file, index) => {
          const field = uploadItem.imageFields[index]
          if (field) {
            formData.append(field, file)
          }
        })
      })

      const res = await request.post('/survey/modify', formData)
      setStatusText(res.data?.message || '修改提交成功')
    } catch (error) {
      const errorText =
        (error as { response?: { data?: { message?: string } }; message?: string })?.response?.data
          ?.message ||
        (error as { message?: string })?.message ||
        '提交修改失败，请稍后重试'
      setStatusText(errorText)
    } finally {
      setIsSubmittingModify(false)
    }
  }

  return (
    <main className="simple-page">
      <section className="survey-list-card">
        <h1>问卷修改详情页面</h1>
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
            <div className="survey-list-actions">
              <h2>题目列表</h2>
              <button type="button" onClick={startCreateQuestion}>
                新增题目
              </button>
            </div>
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
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {questionList.length === 0 && (
                  <tr>
                    <td colSpan={8}>还没有可展示的题目</td>
                  </tr>
                )}
                {questionList.map((item) => (
                  <tr key={item.id || item.orderNo}>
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
                    <td>
                      <button type="button" onClick={() => startEditQuestion(item)}>
                        修改题目
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {editingQuestionId !== null && (
          <section className="question-options-block">
            <h2>{isCreatingNewQuestion ? '新增题目编辑框' : '题目编辑框'}</h2>
            <div className="question-draft-grid">
              <label>
                题目名字
                <input value={draftName} onChange={(event) => setDraftName(event.target.value)} />
              </label>
              <label>
                题目类型
                <select
                  value={draftType}
                  onChange={(event) => handleDraftTypeChange(event.target.value as QuestionType)}
                >
                  <option value="single">单选题</option>
                  <option value="multi">多选题</option>
                  <option value="judge">判断题</option>
                  <option value="text">简答题</option>
                </select>
              </label>
            </div>
            {draftType === 'text' && (
              <div className="question-draft-grid">
                <label>
                  参考答案
                  <input
                    value={draftReferenceAnswer}
                    onChange={(event) => setDraftReferenceAnswer(event.target.value)}
                  />
                </label>
              </div>
            )}
            {draftType === 'judge' && (
              <div className="answer-block">
                <strong>参考答案</strong>
                <label>
                  <input
                    type="radio"
                    name="judge-answer-edit"
                    checked={draftJudgeAnswer === 'true'}
                    onChange={() => setDraftJudgeAnswer('true')}
                  />
                  正确
                </label>
                <label>
                  <input
                    type="radio"
                    name="judge-answer-edit"
                    checked={draftJudgeAnswer === 'false'}
                    onChange={() => setDraftJudgeAnswer('false')}
                  />
                  错误
                </label>
              </div>
            )}
            <label className="question-content-block">
              题目内容
              <textarea value={draftContent} onChange={(event) => setDraftContent(event.target.value)} />
            </label>

            {draftClearImages && (
              <label className="question-content-block">
                题目图片（可多选）
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(event) => setDraftImageFiles(Array.from(event.target.files || []))}
                />
              </label>
            )}

            {draftExistingImageUrls.length > 0 && !draftClearImages && (
              <div className="question-image-list">
                {draftExistingImageUrls.map((url) => (
                  <img key={url} src={url} alt="当前题目图片" className="question-image-thumb" />
                ))}
              </div>
            )}
            {draftImageFiles.length > 0 && (
              <p className="survey-status-text">已选择新图片：{draftImageFiles.map((f) => f.name).join(' | ')}</p>
            )}

            {(draftType === 'single' || draftType === 'multi') && (
              <div className="question-options-block">
                <div className="options-head">
                  <strong>选项编辑</strong>
                  <button type="button" onClick={addDraftOption}>
                    添加选项
                  </button>
                </div>
                {draftOptions.map((item, index) => (
                  <div className="option-row" key={item.optionKey}>
                    <span>{item.optionKey}</span>
                    <input
                      value={item.optionText}
                      onChange={(event) => handleDraftOptionChange(index, event.target.value)}
                    />
                    {draftType === 'single' ? (
                      <input
                        type="radio"
                        name="single-answer-edit"
                        checked={draftSingleAnswer === item.optionKey}
                        onChange={() => setDraftSingleAnswer(item.optionKey)}
                      />
                    ) : (
                      <input
                        type="checkbox"
                        checked={draftMultiAnswer.includes(item.optionKey)}
                        onChange={() => toggleDraftMultiAnswer(item.optionKey)}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="editor-actions">
              <button type="button" onClick={saveEditedQuestion}>
                保存题目
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftExistingImageUrls([])
                  setDraftImageFiles([])
                  setDraftClearImages(true)
                  setStatusText('图片已重置，请重新选择图片后保存')
                }}
              >
                重置图片
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingQuestionId(null)
                  setIsCreatingNewQuestion(false)
                }}
              >
                取消编辑
              </button>
            </div>
          </section>
        )}

        <div className="survey-list-actions">
          <button type="button" onClick={submitModifications} disabled={isSubmittingModify}>
            {isSubmittingModify ? '提交中...' : '添加修改'}
          </button>
          <button type="button" onClick={() => navigate('/modifyinfo')}>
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
