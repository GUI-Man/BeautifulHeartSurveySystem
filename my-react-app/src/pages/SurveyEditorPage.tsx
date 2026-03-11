import { useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import request from '../utils/request'

type QuestionType = 'single' | 'multi' | 'judge' | 'text'

interface DraftOption {
  optionKey: string
  optionText: string
}

interface QuestionItem {
  name: string
  content: string
  type: QuestionType
  referenceAnswer: string
  orderNo: number
  options: DraftOption[]
  imageFiles: File[]
  imageFields: string[]
}

function SurveyEditorPage() {
  const navigate = useNavigate()
  const location = useLocation()
  //接受传递给来的信息
  const surveyId = location.state?.surveyId as number | undefined
  const surveyTitle = (location.state?.title as string | undefined) || '未命名问卷'
  const surveyAuthor = (location.state?.author as string | undefined) || ''
  const [surveyDescription, setSurveyDescription] = useState('')

  const [name, setName] = useState('')
  const [content, setContent] = useState('')
  const [type, setType] = useState<QuestionType>('single')
  const [textAnswer, setTextAnswer] = useState('')
  const [judgeAnswer, setJudgeAnswer] = useState<'true' | 'false'>('true')
  const [singleAnswer, setSingleAnswer] = useState('A')
  const [multiAnswer, setMultiAnswer] = useState<string[]>([])
  const [imageFiles, setImageFiles] = useState<File[]>([])
  const [options, setOptions] = useState<DraftOption[]>([
    { optionKey: 'A', optionText: '' },
    { optionKey: 'B', optionText: '' },
  ])
  const [questions, setQuestions] = useState<QuestionItem[]>([])
  const [statusText, setStatusText] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const questionTypeLabel = useMemo(
    () => ({ single: '单选题', multi: '多选题', judge: '判断题', text: '简答题' }),
    [],
  )

  const resetDraft = () => {
    setName('')
    setContent('')
    setType('single')
    setTextAnswer('')
    setJudgeAnswer('true')
    setSingleAnswer('A')
    setMultiAnswer([])
    setImageFiles([])
    setOptions([
      { optionKey: 'A', optionText: '' },
      { optionKey: 'B', optionText: '' },
    ])
  }

  const handleOptionTextChange = (index: number, optionText: string) => {
    //这里有这么个语法
    //const map = { A: 1, B: 2 }
    // const map2 = { ...map, B: 3 }
    //map2 = { A: 1, B: 3 }
    setOptions((prev) => prev.map((item, i) => (i === index ? { ...item, optionText } : item)))
  }

  const addOption = () => {
    if (options.length >= 6) {
      setStatusText('最多添加 6 个选项')
      return
    }
    const nextKey = String.fromCharCode(65 + options.length)
    setOptions((prev) => [...prev, { optionKey: nextKey, optionText: '' }])
  }
  //includes的作用是判断数组里面是否包含某个值，filter 是数组方法，用来“按条件筛选元素”，返回一个新数组。
  //这里的意思是也就是说如果多选题的选项是未选择的，就添加，否则删除
  const toggleMultiAnswer = (optionKey: string) => {
    setMultiAnswer((prev) =>
      prev.includes(optionKey) ? prev.filter((key) => key !== optionKey) : [...prev, optionKey],
    )
  }

  const buildReferenceAnswer = () => {
    if (type === 'single') return singleAnswer
    if (type === 'multi') return multiAnswer.join(',')
    if (type === 'judge') return judgeAnswer
    return textAnswer.trim()
  }

  const addQuestion = () => {
    if (!name.trim() || !content.trim()) {
      setStatusText('请输入题目名称和题目内容')
      return
    }

    const optionTypes = type === 'single' || type === 'multi'
    if (optionTypes) {
      const validOptions = options.filter((item) => item.optionText.trim())
      if (validOptions.length < 2) {
        setStatusText('单选题和多选题至少需要两个选项')
        return
      }
      if (type === 'multi' && multiAnswer.length === 0) {
        setStatusText('请为多选题设置至少一个答案')
        return
      }
    }

    if (type === 'text' && !textAnswer.trim()) {
      setStatusText('请为简答题设置参考答案')
      return
    }

    const currentOrderNo = questions.length + 1
    const questionImageFields = imageFiles.map((_, index) => `questionImage_${currentOrderNo}_${index + 1}`)

    const question: QuestionItem = {
      name: name.trim(),
      content: content.trim(),
      type,
      referenceAnswer: buildReferenceAnswer(),
      orderNo: currentOrderNo,
      options:
        type === 'single' || type === 'multi'
          ? options
              .filter((item) => item.optionText.trim())
              .map((item, index) => ({ ...item, optionKey: String.fromCharCode(65 + index) }))
          : [],
      imageFiles,
      imageFields: questionImageFields,
    }

    setQuestions((prev) => [...prev, question])
    setStatusText(`已添加第 ${questions.length + 1} 题`)
    resetDraft()
  }

  const submitAllQuestions = async () => {
    if (questions.length === 0) {
      setStatusText('请先添加至少一道题目')
      return
    }
    if (!surveyId) {
      setStatusText('缺少问卷 ID，请重新创建问卷后再提交题目')
      return
    }

    try {
      setIsSubmitting(true)
      const payload = {
        surveyId,
        title: surveyTitle,
        author: surveyAuthor,
        description: surveyDescription.trim(),
        questions: questions.map((item, index) => ({
          name: item.name,
          content: item.content,
          type: item.type,
          referenceAnswer: item.referenceAnswer,
          orderNo: index + 1,
          imageFields: item.imageFields,
          options: item.options.map((opt, optIndex) => ({
            optionKey: opt.optionKey,
            optionText: opt.optionText,
            orderNo: optIndex + 1,
          })),
        })),
      }

      const formData = new FormData()
      formData.append(
        'payload',
        new Blob([JSON.stringify(payload)], {
          type: 'application/json',
        }),
      )
      questions.forEach((item) => {
        item.imageFiles.forEach((file, index) => {
          const fieldName = item.imageFields[index] || `questionImage_${item.orderNo}_${index + 1}`
          formData.append(fieldName, file)
        })
      })

      const res = await request.post('/survey/submitSurvey', formData)
      setStatusText(res?.data?.message || '题目提交成功')
      if (res.data?.code === '200') {
        navigate('/home')
      }
    } catch (error) {
      const errorText =
        (error as { response?: { data?: { message?: string } }; message?: string })?.response?.data
          ?.message ||
        (error as { message?: string })?.message ||
        '题目提交失败，请稍后重试'
      setStatusText(errorText)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="simple-page">
      <section className="survey-editor-card">
        <h1>问卷题目编辑</h1>
        <p>
          当前问卷：{surveyTitle}
          {surveyAuthor ? `（作者：${surveyAuthor}）` : ''}
        </p>

        <label className="question-content-block">
          问卷描述
          <textarea
            value={surveyDescription}
            onChange={(event) => setSurveyDescription(event.target.value)}
            placeholder="请输入问卷描述"
          />
        </label>

        <div className="question-draft-grid">
          <label>
            题目名字
            <input value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <label>
            题目类型
            <select value={type} onChange={(event) => setType(event.target.value as QuestionType)}>
              <option value="single">单选题</option>
              <option value="multi">多选题</option>
              <option value="judge">判断题</option>
              <option value="text">简答题</option>
            </select>
          </label>
        </div>

        <label className="question-content-block">
          题目内容
          <textarea value={content} onChange={(event) => setContent(event.target.value)} />
        </label>

        <label className="question-content-block">
          题目图片（可选，可多选）
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(event) => setImageFiles(Array.from(event.target.files || []))}
          />
        </label>

        {(type === 'single' || type === 'multi') && (
          <div className="question-options-block">
            <div className="options-head">
              <strong>选项设置</strong>
              <button type="button" onClick={addOption}>
                添加选项
              </button>
            </div>
            {options.map((item, index) => (
              <div className="option-row" key={item.optionKey}>
                <span>{item.optionKey}</span>
                <input
                  placeholder={`请输入${item.optionKey}选项内容`}
                  value={item.optionText}
                  onChange={(event) => handleOptionTextChange(index, event.target.value)}
                />
                {type === 'single' ? (
                  <input
                    type="radio"
                    name="single-answer"
                    checked={singleAnswer === item.optionKey}
                    onChange={() => setSingleAnswer(item.optionKey)}
                  />
                ) : (
                  <input
                    type="checkbox"
                    checked={multiAnswer.includes(item.optionKey)}
                    onChange={() => toggleMultiAnswer(item.optionKey)}
                  />
                )}
              </div>
            ))}
          </div>
        )}

        {type === 'judge' && (
          <div className="answer-block">
            <strong>正确答案</strong>
            <label>
              <input
                type="radio"
                name="judge-answer"
                checked={judgeAnswer === 'true'}
                onChange={() => setJudgeAnswer('true')}
              />
              对
            </label>
            <label>
              <input
                type="radio"
                name="judge-answer"
                checked={judgeAnswer === 'false'}
                onChange={() => setJudgeAnswer('false')}
              />
              错
            </label>
          </div>
        )}

        {type === 'text' && (
          <label className="question-content-block">
            参考答案
            <textarea value={textAnswer} onChange={(event) => setTextAnswer(event.target.value)} />
          </label>
        )}

        <div className="editor-actions">
          <button type="button" onClick={addQuestion}>
            添加题目
          </button>
          <button type="button" onClick={submitAllQuestions} disabled={isSubmitting}>
            {isSubmitting ? '提交中...' : '提交全部题目'}
          </button>
          <button type="button" onClick={() => navigate('/home')}>
            返回功能页
          </button>
        </div>

        <h2>当前题目列表</h2>
        <div className="question-list">
          {questions.length === 0 && <p>还没有添加题目</p>}
          {questions.map((item) => (
            <article className="question-card" key={item.orderNo}>
              <h3>
                第 {item.orderNo} 题 - {questionTypeLabel[item.type]}
              </h3>
              <p>
                <strong>题目名字：</strong>
                {item.name}
              </p>
              <p>
                <strong>题目内容：</strong>
                {item.content}
              </p>
              {item.options.length > 0 && (
                <p>
                  <strong>选项：</strong>
                  {item.options.map((opt) => `${opt.optionKey}.${opt.optionText}`).join(' | ')}
                </p>
              )}
              <p>
                <strong>答案：</strong>
                {item.referenceAnswer}
              </p>
              <p>
                <strong>图片：</strong>
                {item.imageFiles.length > 0 ? item.imageFiles.map((file) => file.name).join(' | ') : '无'}
              </p>
            </article>
          ))}
        </div>

        <p className="survey-status-text">{statusText}</p>
      </section>
    </main>
  )
}

export default SurveyEditorPage
