package com.example.beautiful.common.pojo;

import lombok.Data;
import lombok.experimental.Accessors;

@Data
@Accessors(chain = true)
public class OptionResultPojo {
    private Integer id;
    private String optionKey;
    private String optionText;
    private Integer orderNo;
    private Integer questionId;
    private Integer number=0;
}
