package com.example.beautiful.common.pojo;

import lombok.Data;
import lombok.experimental.Accessors;

import java.util.List;

@Data
@Accessors(chain = true)
public class SubmitQuestionPojo {
    private Integer submissionId;
    private Integer surveyId;
    private Integer questionId;
    private String questionType;
    private String answerText;
    private String answerJudge;
    private String answerSingleKey;
    private String answerMultiKeys;
    private String referenceAnswer;
    private Boolean isCorrect;
    private String name;
    private String content;
    private Integer orderNo;
}
