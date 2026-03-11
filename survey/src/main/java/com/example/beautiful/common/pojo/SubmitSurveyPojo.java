package com.example.beautiful.common.pojo;

import lombok.Data;
import lombok.experimental.Accessors;

import java.util.List;
@Data
@Accessors(chain = true)
public class SubmitSurveyPojo {
    private Integer surveyId;
    private String title;
    private String author;
    private String uploader;
    private String description;
    private List<QuestionPojo> questions;
}
