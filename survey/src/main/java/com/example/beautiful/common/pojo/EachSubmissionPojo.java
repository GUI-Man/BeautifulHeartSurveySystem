package com.example.beautiful.common.pojo;

import lombok.Data;
import lombok.experimental.Accessors;

import java.util.List;
@Data
@Accessors(chain = true)
public class EachSubmissionPojo {
    String uploader;
    List<SubmitQuestionPojo> Answer;
}
