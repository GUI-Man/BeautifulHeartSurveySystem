package com.example.beautiful.common.pojo;

import lombok.Data;
import lombok.experimental.Accessors;

import java.time.LocalDateTime;

@Data
@Accessors(chain = true)
public class SubmissionPojo {
    private Integer id;
    private Integer surveyId;
    private String uploader;
    private LocalDateTime submittedAt;
}
