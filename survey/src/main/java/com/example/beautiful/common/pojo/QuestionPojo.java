package com.example.beautiful.common.pojo;

import lombok.Data;
import lombok.experimental.Accessors;

import java.util.List;
@Data
@Accessors(chain = true)
public class QuestionPojo {
    private Integer id;
    private String name;
    private String content;
    private String type;
    private String referenceAnswer;
    private Integer orderNo;
    private List<OptionPojo> options;
    private Integer surveyID;
    private List<String> imageFields;
    private String picUrl;
    private Boolean clearImages;
    private Boolean isCorrect;
    private String selectedOptionKey;
    private List<String> selectedOptionKeys;
    private String answerText;
    private String judgeValue;
}
