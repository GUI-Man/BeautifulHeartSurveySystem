package com.example.beautiful.common.pojo;

import lombok.Data;
import lombok.experimental.Accessors;

import java.util.List;

@Data
@Accessors(chain = true)
public class SubmitQuestionResultPojo {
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
    private Integer number=0;
    private Integer correctNumber=0;
    private Integer wrongNumber=0;
    private double correctionRate;
    private String content;
    private String type;
    private Integer orderNo;
    private String name;
    private String picUrl;
    private List<OptionResultPojo> selectOptions;
}
