package com.example.beautiful.common.sql.service;

import com.example.beautiful.common.controller.SurveyController;
import com.example.beautiful.common.pojo.*;
import com.example.beautiful.common.sql.dao.SurveyDao;
import com.example.beautiful.common.sql.pojo.SurveyPojo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class SurveyService {
    private static final String SURVEY_LIST_CACHE_KEY = "survey:list:all";

    @Autowired
    private SurveyDao surveyDao;

    @Autowired
    private StringRedisTemplate stringRedisTemplate;

    @Autowired
    private ObjectMapper objectMapper;
    //这里删掉survey:list:all相关的内容
    private void evicySurveyListCache(){
        try {
            stringRedisTemplate.delete(SURVEY_LIST_CACHE_KEY);
        }
        catch (Exception ignored){

        }
    }
    private void evictLatestQuestionsSurveyIdCache(Integer surveyId){
        String key="survey:questions:latestsurveyId:"+surveyId;
        try {
            stringRedisTemplate.delete(key);
        }
        catch (Exception ignored){

        }
    }
    public void evictLatestSubmissionIdCache(Integer surveyId, String uploader) {
        String key = "survey:submission:latestId:" + surveyId + ":" + uploader;
        try {
            stringRedisTemplate.delete(key);
        }
        catch (Exception ignored){

        }
    }
    public Object insertQuestion(QuestionPojo questionPojo){
        surveyDao.insertQuestion(questionPojo);
        Integer questionId = surveyDao.getQuestionId(questionPojo);
        List<OptionPojo> options = questionPojo.getOptions();
        for(int index=0;index<options.size();index++){
            surveyDao.insertOption(options.get(index).setQuestionId(questionId));
            evictLatestQuestionsSurveyIdCache(questionPojo.getSurveyID());
        }
        return null;
    }
    @Transactional
    public void insertSurveySubmission(SubmitSurveyPojo pojo){
        surveyDao.insertSurveySubmission(pojo);
        evictLatestSubmissionIdCache(pojo.getSurveyId(),pojo.getUploader());
    }
    //已经加入Redis功能了
    public Integer selectSubmissionId(SubmitSurveyPojo pojo){
        String key = "survey:submission:latestId:" + pojo.getSurveyId() + ":" + pojo.getUploader();
        try {
            String cached=stringRedisTemplate.opsForValue().get(key);
            if(StringUtils.hasText(cached)){
                try{
                    int v = Integer.parseInt(cached);
                    return v == -1 ? null : v;
                }catch(Exception ex){
                    stringRedisTemplate.delete(key);
                }
            }
        }catch(Exception ignored){
            //Redis不可用时直接降级走数据库
        }
        Integer id = surveyDao.selectSubmissionId(pojo);
        try{
            if(id==null){
                stringRedisTemplate.opsForValue().set(key,"-1",Duration.ofMinutes(1));
            }else {
                stringRedisTemplate.opsForValue().set(key, String.valueOf(id), Duration.ofMinutes(5));
            }
        }catch (Exception ignored){

        }
        return id;
    }
    public void insertSurveyStats(Integer surveyId){
        surveyDao.insertSurveyStats(surveyId);
    }
    public void updateSurveyStats(Integer surveyId){
        surveyDao.updateSurveyStats(surveyId);
    }
    public void insertSurveyQuestionStats(QuestionPojo pojo){
        surveyDao.insertSurveyQuestionStats(pojo);
    }
    public void insertSurveySubmissionAnswer(SubmitQuestionPojo pojo){
        surveyDao.insertSurveySubmissionAnswer(pojo);
    }
    public  void update_question_stats_correct(QuestionPojo pojo){
        surveyDao.update_question_stats_correct(pojo);
    }
    public  void update_question_stats_wrong(QuestionPojo pojo){
        surveyDao.update_question_stats_wrong(pojo);
    }
    @Transactional
    public Object modifyQuestion(QuestionPojo questionPojo, Map<String, MultipartFile> files){
        if(questionPojo.getId().equals(-1)){
            surveyDao.insertQuestion(questionPojo);
            Integer questionId = questionPojo.getId();
            questionPojo.setId(questionId);
            if(questionPojo.getImageFields()!=null){
                List<String> imageFields = questionPojo.getImageFields();
                String picUrl="";
                for(int index=0;index<imageFields.size();index++) {
                    String relativepath = SurveyController.saveImageFile(files.get(imageFields.get(index)),
                            questionPojo.getSurveyID(),
                            questionPojo.getId(),
                            imageFields.get(index));
                    picUrl+=relativepath;
                }
                questionPojo.setPicUrl(picUrl);
                surveyDao.updateQuestionPic(questionPojo);
                surveyDao.insertSurveyQuestionStats(questionPojo);
            }
        }else{
            surveyDao.updateQuestion(questionPojo);
            Integer id = questionPojo.getId();
            surveyDao.deleteOptionByQuestionId(id);
            if(questionPojo.getClearImages()&&(questionPojo.getImageFields()!=null)){
                //需要写删除也原来的图片
                List<String> imageFields = questionPojo.getImageFields();
                String picUrl="";

                for(int index=0;index<imageFields.size();index++) {
                    String relativepath = SurveyController.saveImageFile(files.get(imageFields.get(index)),
                            questionPojo.getSurveyID(),
                            questionPojo.getId(),
                            imageFields.get(index));
                    picUrl+=relativepath;
                }
                questionPojo.setPicUrl(picUrl);
                surveyDao.updateQuestionPic(questionPojo);
            }
        }
        List<OptionPojo> options = questionPojo.getOptions();
        for(int index=0;index<options.size();index++){
            surveyDao.insertOption(options.get(index).setQuestionId(questionPojo.getId()));
        }
        evictLatestQuestionsSurveyIdCache(questionPojo.getSurveyID());
        return null;
    }
//    public Object updateQuestion(QuestionPojo questionPojo){
//        surveyDao.updateQuestion(questionPojo);
//        return null;
//    }
    public void updateSurveyDesc(SubmitSurveyPojo pojo){
        surveyDao.updateSurveyDesc(pojo);
        evicySurveyListCache();
        return;
    }
    public Object deleteQuestion(Integer id,Integer surveyId){
        surveyDao.deleteQuestion(id);
        evictLatestQuestionsSurveyIdCache(surveyId);
        return null;
    }
    public Object deleteOption(Integer id){
        surveyDao.deleteOption(id);
        return null;
    }
    public List<SubmitQuestionPojo> selectSubmissionAnswer(QuestionPojo pojo){
        return surveyDao.selectSubmissionAnswer(pojo);
    }
    public List<SubmissionPojo> selectSurveySubmission(Integer surveyId){
        return surveyDao.selectSurveySubmission(surveyId);
    }
    public Object deleteSurvey(Integer id){
        surveyDao.deleteSurvey(id);
        evicySurveyListCache();
        return null;
    }
    public List<SubmitQuestionPojo> selectUploaderAnswer(SubmitQuestionPojo pojo){
        return surveyDao.selectUploaderAnswer(pojo);
    }
    public List<SubmissionPojo> selectAllSubmissionId(Integer surveyId){
        return surveyDao.selectAllSubmissionId(surveyId);
    }
    public Object createSurvey(SurveyPojo surveyPojo){
        SurveyPojo test = surveyDao.searchSuvey(surveyPojo.getTitle());
        if(test!=null){
            return Response.failed("问卷重复","");
        }
        surveyDao.createSurvey(surveyPojo);

        test = surveyDao.searchSuvey(surveyPojo.getTitle());
        evicySurveyListCache();
        return Response.success("问卷创建成功",test);
    }
    public Object list(String username){
        List<SurveyPojo> list = surveyDao.list(username);
        return Response.success("查询成功",list);
    }
    public Object listall(){
        List<SurveyPojo> listAll=surveyDao.listall();
        return Response.success("查询成功",listAll);
    }
    public List<QuestionPojo> getQuestions(Integer surveyId){
        String key="survey:questions:latestsurveyId:"+surveyId;
        try{
            String cachedJson=stringRedisTemplate.opsForValue().get(key);
            if(StringUtils.hasText(cachedJson)){
                try{
                    return objectMapper.readValue(cachedJson, new TypeReference<List<QuestionPojo>>() {});
                }catch(Exception ex){
                    stringRedisTemplate.delete(key);
                }
            }
        }catch (Exception ignored){

        }
        List<QuestionPojo> questions = surveyDao.getQuestions(surveyId);
        try{
            String json=objectMapper.writeValueAsString(questions);
            stringRedisTemplate.opsForValue().set(key,json,Duration.ofMinutes(5));
        }catch (Exception ignored){

        }
        return questions;
    }
    public List<OptionPojo> getOptions(Integer questionId){
        String key="survey:options:latestquestionId:"+questionId;

        return surveyDao.getOptions(questionId);
    }
//    public Integer getQuestionId(QuestionPojo questionPojo){
//        return surveyDao.getQuestionId(questionPojo);
//    }
    public void updateQuestionPic(QuestionPojo questionPojo){
        surveyDao.updateQuestionPic(questionPojo);
        evictLatestQuestionsSurveyIdCache(questionPojo.getSurveyID());
    }
    public List<SurveyPojo> ListSurveys() {
        try {
            String cachedJson = stringRedisTemplate.opsForValue().get(SURVEY_LIST_CACHE_KEY);
            if (StringUtils.hasText(cachedJson)) {
                try {
                    return objectMapper.readValue(cachedJson, new TypeReference<List<SurveyPojo>>() {});
                } catch (Exception ex) {
                    stringRedisTemplate.delete(SURVEY_LIST_CACHE_KEY);
                }
            }
        } catch (Exception ignored) {
            // Redis 不可用时直接降级走数据库
        }

        List<SurveyPojo> surveys = surveyDao.surveyNames();
        try {
            String json = objectMapper.writeValueAsString(surveys);
            stringRedisTemplate.opsForValue().set(SURVEY_LIST_CACHE_KEY, json, Duration.ofMinutes(5));
        } catch (Exception ignored) {
            // 缓存失败不影响主流程，直接返回数据库结果
        }
        return surveys;
    }
    public void deleteSurveySubmission(Integer surveyId){
        surveyDao.deleteSurveySubmission(surveyId);
        //按模式删除该问卷下所有uploader的LatestId缓存
        String pattern="survey:submission:latestId:"+surveyId+":*";
        Set<String> keys=stringRedisTemplate.keys(pattern);
        if(keys!=null && !keys.isEmpty()){
            stringRedisTemplate.delete(keys);
        }
    }
    public void deleteSurveyStats(Integer surveyId){
        surveyDao.deleteSurveyStats(surveyId);
    }
    public void deleteSurveySubmissionAnswer(Integer surveyId){
        surveyDao.deleteSurveySubmissionAnswer(surveyId);
    }
    public void deleteSurveyQuestionStats(Integer surveyId){
        surveyDao.deleteSurveyQuestionStats(surveyId);
    }
}
