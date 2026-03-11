package com.example.beautiful.common.sql.dao;

import com.example.beautiful.common.pojo.*;
import com.example.beautiful.common.sql.pojo.SurveyPojo;
import org.springframework.stereotype.Service;

import java.util.List;
public interface SurveyDao {
    List<SurveyPojo> surveyNames();
    void createSurvey(SurveyPojo surveyPojo);
    SurveyPojo searchSuvey(String title);
    void insertQuestion(QuestionPojo questionPojo);
    Integer getQuestionId(QuestionPojo questionPojo);
    void insertOption(OptionPojo optionPojo);
    List<SurveyPojo> list(String username);
    List<SurveyPojo> listall();
    List<QuestionPojo> getQuestions(Integer surveyId);
    List<OptionPojo> getOptions(Integer questionId);
    void deleteQuestion(Integer ID);
    void deleteOption(Integer ID);
    void deleteSurvey(Integer ID);
    void updateQuestion(QuestionPojo questionPojo);
    void updateQuestionPic(QuestionPojo questionPojo);
    void deleteOptionByQuestionId(Integer ID);
    void updateSurveyDesc(SubmitSurveyPojo pojo);
    void insertSurveySubmission(SubmitSurveyPojo pojo);
    void insertSurveyStats(Integer surveyId);
    void updateSurveyStats(Integer surveyId);
    void deleteSurveySubmission(Integer surveyId);
    void deleteSurveyStats(Integer surveyId);
    void deleteSurveySubmissionAnswer(Integer surveyId);
    void deleteSurveyQuestionStats(Integer surveyId);
    void insertSurveyQuestionStats(QuestionPojo pojo);
    void insertSurveySubmissionAnswer(SubmitQuestionPojo pojo);
    Integer selectSubmissionId(SubmitSurveyPojo pojo);
    void update_question_stats_correct(QuestionPojo pojo);
    void update_question_stats_wrong(QuestionPojo pojo);
    List<SubmissionPojo> selectSurveySubmission(Integer surveyId);
    List<SubmitQuestionPojo> selectSubmissionAnswer(QuestionPojo pojo);
    List<SubmitQuestionPojo> selectUploaderAnswer(SubmitQuestionPojo pojo);
    List<SubmissionPojo> selectAllSubmissionId(Integer surveyId);
}
