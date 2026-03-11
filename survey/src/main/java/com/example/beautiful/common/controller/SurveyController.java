package com.example.beautiful.common.controller;

import com.example.beautiful.common.jwt.JwtTokenUtil;
import com.example.beautiful.common.pojo.*;
import com.example.beautiful.common.sql.pojo.SurveyPojo;
import com.example.beautiful.common.sql.service.SurveyService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.multipart.MultipartHttpServletRequest;
import java.io.IOException;
import java.math.BigInteger;
import java.nio.file.*;
import java.nio.file.attribute.BasicFileAttributes;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.*;

@RestController
@RequestMapping("/survey")
public class SurveyController {
    @Autowired
    private SurveyService surveyService;
    @Autowired
    private JwtTokenUtil jwtTokenUtil;

    @GetMapping()
    public String testV(){
        return "hello";
    }
    @PostMapping("/create")
    public Object create(
            @RequestHeader(value="Authorization",required = false) String authorization,
            @RequestBody SurveyPojo surveyPojo){
        String username = jwtTokenUtil.parseUsername(authorization);
        surveyPojo.setAuthor(username);
        return surveyService.createSurvey(surveyPojo);

    }
    @GetMapping("/surveys")
    public List<SurveyPojo> testSurvey(){
        return surveyService.ListSurveys();
    }
    @GetMapping("/list")
    public Object list(
            @RequestHeader(value="Authorization",required = false) String authorization
    ){
        String username=jwtTokenUtil.parseUsername(authorization);
        return surveyService.list(username);
    }
    @GetMapping("/listAll")
    public Object listAl(){
        return surveyService.listall();
    }

    public static void deleteSurveyUploadDir(Integer surveyId) {
        if (surveyId == null) return;

        Path root = Paths.get(System.getProperty("user.dir"))
                .resolve("uploads")
                .resolve(String.valueOf(surveyId));

        if (!Files.exists(root)) return;

        try {
            Files.walkFileTree(root, new SimpleFileVisitor<>() {
                @Override
                public FileVisitResult visitFile(Path file, BasicFileAttributes attrs) throws IOException {
                    Files.deleteIfExists(file);
                    return FileVisitResult.CONTINUE;
                }

                @Override
                public FileVisitResult postVisitDirectory(Path dir, IOException exc) throws IOException {
                    Files.deleteIfExists(dir);
                    return FileVisitResult.CONTINUE;
                }
            });
        } catch (IOException e) {
            throw new RuntimeException("删除问卷图片目录失败: " + root, e);
        }
    }
    public static String saveImageFile(MultipartFile file, Integer surveyId, Integer questionId, String imageField) {
        try {
            // 项目启动目录（通常就是后端项目根目录）
            Path projectRoot = Paths.get(System.getProperty("user.dir"));

            // 目标目录: {项目根}/uploads/{surveyId}/{questionId}/{imageField}
            Path dir = projectRoot
                    .resolve("uploads")
                    .resolve(String.valueOf(surveyId))
                    .resolve(String.valueOf(questionId))
                    .resolve(imageField);

            // 不存在就创建
            Files.createDirectories(dir);

            String original = file.getOriginalFilename();
            String ext = "";
            if (original != null && original.contains(".")) {
                ext = original.substring(original.lastIndexOf("."));
            }

            String filename = UUID.randomUUID() + ext;
            Path target = dir.resolve(filename);

            // 用绝对路径保存
            file.transferTo(target.toFile());

            // 返回相对路径，便于存库和前端拼接
            return Paths.get("uploads")
                    .resolve(String.valueOf(surveyId))
                    .resolve(String.valueOf(questionId))
                    .resolve(imageField)
                    .resolve(filename)
                    .toString()
                    .replace("\\", "/");
        } catch (Exception e) {
            throw new RuntimeException("图片保存失败", e);
        }
    }

    @PostMapping("/questions")
    public Object questions(@RequestBody SurveyPojo title){
        int id = title.getId();
        List<QuestionPojo> questions = surveyService.getQuestions(id);
        for(int index=0;index<questions.size();index++){
            Integer id_q = questions.get(index).getId();
            List<OptionPojo> options = surveyService.getOptions(id_q);
            questions.get(index).setOptions(options);
        }
        return Response.success("问卷获得成功",questions);
    }
    @PostMapping("/submitQuestions")
    public Object submitQuestions(@RequestBody  SubmitSurveyPojo req){
        surveyService.insertSurveySubmission(req);
        Integer submissionId = surveyService.selectSubmissionId(req);
        surveyService.updateSurveyStats(req.getSurveyId());
        List<QuestionPojo> questions = req.getQuestions();
        for(int index=0;index<questions.size();index++){
            QuestionPojo questionPojo = questions.get(index);
            questionPojo.setSurveyID(req.getSurveyId());
            SubmitQuestionPojo temp=new SubmitQuestionPojo();
            temp.setQuestionId(questionPojo.getId())
                    .setSurveyId(req.getSurveyId())
                    .setQuestionType(questionPojo.getType())
                    .setAnswerJudge(questionPojo.getJudgeValue())
                    .setAnswerMultiKeys(String.join(",",questionPojo.getSelectedOptionKeys()))
                    .setAnswerSingleKey(questionPojo.getSelectedOptionKey())
                    .setSubmissionId(submissionId)
                    .setIsCorrect(questionPojo.getIsCorrect())
                    .setReferenceAnswer(questionPojo.getReferenceAnswer())
                    .setAnswerText(questionPojo.getAnswerText());
            if(questionPojo.getIsCorrect()){
                surveyService.update_question_stats_correct(questionPojo);
            }else{
                surveyService.update_question_stats_wrong(questionPojo);
            }
//                    .setAnswerJudge(questionPojo.get)
            surveyService.insertSurveySubmissionAnswer(temp);

        }
        return Response.success();
    }
    @PostMapping(value="/submitSurvey", consumes = "multipart/form-data")
    public Object submitAll(@RequestPart("payload") SubmitSurveyPojo req,
                            MultipartHttpServletRequest request) {
        // req.getQuestions() 就是你前端传的 questions 数组
        Map<String, MultipartFile> files = request.getFileMap(); // 这里能拿到 questionImage_1 等
        if(req.getDescription()==null){
            req.setDescription("暂无描述");
        }
        surveyService.updateSurveyDesc(req);
        List<QuestionPojo> questions = req.getQuestions();
        Integer surveyId = req.getSurveyId();
        for(int index=0;index<questions.size();index++){
            QuestionPojo questionPojo = questions.get(index);
            questionPojo.setSurveyID(surveyId);
            surveyService.insertQuestion(questionPojo);
            String imageFieldsAll="";
            Integer questionId = questionPojo.getId();
            if(questionPojo.getImageFields()!=null){
                List<String> imageFields = questionPojo.getImageFields();
                for(int index2=0;index2<imageFields.size();index2++){
                    MultipartFile file = files.get(imageFields.get(index2));
                    if (file == null || file.isEmpty()) continue;
                    String relativePath = saveImageFile(file, surveyId, questionId, imageFields.get(index2));
                    imageFieldsAll+=(relativePath+";");
                }
            }
            questionPojo.setPicUrl(imageFieldsAll).setId(questionId);
            surveyService.updateQuestionPic(questionPojo);
            surveyService.insertSurveyQuestionStats(questionPojo);
        }
        surveyService.insertSurveyStats(surveyId);
        return Response.success("","问卷上传成功");
    }
    @PostMapping(value="/modify", consumes = "multipart/form-data")
    public Object modify(@RequestPart("payload") SubmitSurveyPojo req, MultipartHttpServletRequest request) {
        // req.getQuestions() 就是你前端传的 questions 数组
        Map<String, MultipartFile> files = request.getFileMap(); // 这里能拿到 questionImage_1 等

        List<QuestionPojo> questions = req.getQuestions();
        Integer surveyId = req.getSurveyId();
        for(int index=0;index<questions.size();index++){
            QuestionPojo questionPojo = questions.get(index);
            questionPojo.setSurveyID(surveyId);
            surveyService.modifyQuestion(questionPojo,files);
        }

        return Response.success("","修改提交成功");
    }
    @GetMapping("/allSubmissionId")
    public Object allSubmissionId(@RequestParam Integer surveyID){
        return Response.success(surveyService.selectAllSubmissionId(surveyID));
    }
    @GetMapping("/detailedResult")
    public Object detailedResult(@RequestParam Integer id, @RequestParam Integer surveyId){
        SubmitQuestionPojo pojo=new SubmitQuestionPojo();
        pojo.setSubmissionId(id).setSurveyId(surveyId);
        List<SubmitQuestionPojo> submitQuestionPojos = surveyService.selectUploaderAnswer(pojo);
        List<QuestionPojo> questions = surveyService.getQuestions(surveyId);
        Map<Integer,QuestionPojo>  questionMap=new HashMap<>();
        for(int index=0;index<questions.size();index++){
            questionMap.put(questions.get(index).getId(),questions.get(index));
        }
        for(int index=0;index<submitQuestionPojos.size();index++){
            SubmitQuestionPojo submitQuestionPojo = submitQuestionPojos.get(index);
            Integer questionId = submitQuestionPojo.getQuestionId();
            submitQuestionPojo.setName(questionMap.get(questionId).getName())
                    .setContent(questionMap.get(questionId).getContent())
                    .setOrderNo(questionMap.get(questionId).getOrderNo());
        }
        return Response.success(submitQuestionPojos);
    }
    @GetMapping("/result")
    public Object result(@RequestParam Integer surveyID){
        List<SubmissionPojo> submissionPojos = surveyService.selectSurveySubmission(surveyID);
        List<Integer> submissionIds=new ArrayList<>();
        List<Integer> questionIds=new ArrayList<>();

        for(int index=0;index<submissionPojos.size();index++){
            SubmissionPojo submissionPojo = submissionPojos.get(index);
            submissionIds.add(submissionPojo.getId());
        }
        List<QuestionPojo> questions = surveyService.getQuestions(surveyID);
        List<String> referenceAnswers=new ArrayList<>();
        List<SubmitQuestionResultPojo> questionResult=new ArrayList<>();
        for(int index=0;index<questions.size();index++){
            SubmitQuestionResultPojo submitQuestionResultPojo = new SubmitQuestionResultPojo();

            QuestionPojo questionPojo = questions.get(index);
            submitQuestionResultPojo.setName(questionPojo.getName())
                    .setQuestionType(questionPojo.getType())
                            .setContent(questionPojo.getContent())
                                    .setPicUrl(questionPojo.getPicUrl())
                    .setOrderNo(questionPojo.getOrderNo())
                    .setReferenceAnswer(questionPojo.getReferenceAnswer());
            questionIds.add(questionPojo.getId());
            List<SubmitQuestionPojo> submitQuestionPojos = surveyService.selectSubmissionAnswer(questionPojo);
            List<OptionResultPojo> submitOptionResultPojos=new ArrayList<>();
            String referenceAnswer = questionPojo.getReferenceAnswer();
            if(questionPojo.getType().equals("single")||questionPojo.getType().equals("multi")||questionPojo.getType().equals("judge")) {
                for (int index2 = 0; index2 < submitQuestionPojos.size(); index2++) {
                    SubmitQuestionPojo submitQuestionPojo = submitQuestionPojos.get(index2);
                    Boolean OptionExist = false;
                    for(int index3=0;index3<submitOptionResultPojos.size();index3++){
                        OptionResultPojo optionResultPojo = submitOptionResultPojos.get(index3);
                        if(optionResultPojo.getOptionKey().equals(submitQuestionPojo.getAnswerSingleKey())
                        ||optionResultPojo.getOptionKey().equals(submitQuestionPojo.getAnswerJudge())
                        ||optionResultPojo.getOptionKey().equals(submitQuestionPojo.getAnswerMultiKeys())){
                            submitOptionResultPojos.get(index3).setNumber(
                                    submitOptionResultPojos.get(index3).getNumber()+1);
                            OptionExist=true;
                        }

                    }
                    if(!OptionExist){
                        OptionResultPojo optionResultPojo1 = new OptionResultPojo();
                        optionResultPojo1.setOptionKey(submitQuestionPojo.getAnswerJudge()
                        +submitQuestionPojo.getAnswerSingleKey()
                        +submitQuestionPojo.getAnswerMultiKeys()+"")
                                .setNumber(1);
                        submitOptionResultPojos.add(optionResultPojo1);
                    }
                    if(submitQuestionPojo.getIsCorrect()){
                        submitQuestionResultPojo.setNumber(submitQuestionResultPojo.getNumber()+1)
                                .setCorrectNumber(submitQuestionResultPojo.getCorrectNumber()+1);
                    }else{
                        submitQuestionResultPojo.setNumber(submitQuestionResultPojo.getNumber()+1)
                                .setWrongNumber(submitQuestionResultPojo.getWrongNumber()+1);
                    }
                }
            }else{
                for (int index2 = 0; index2 < submitQuestionPojos.size(); index2++) {
                    SubmitQuestionPojo submitQuestionPojo = submitQuestionPojos.get(index2);
                    OptionResultPojo optionResultPojo = new OptionResultPojo();
                    submitOptionResultPojos.add(optionResultPojo.setOptionKey(
                            submitQuestionPojos.get(index2).getAnswerText()
                    ));
                    if(submitQuestionPojo.getIsCorrect()){
                        submitQuestionResultPojo.setNumber(submitQuestionResultPojo.getNumber()+1)
                                .setCorrectNumber(submitQuestionResultPojo.getCorrectNumber()+1);
                    }else{
                        submitQuestionResultPojo.setNumber(submitQuestionResultPojo.getNumber()+1)
                                .setWrongNumber(submitQuestionResultPojo.getWrongNumber()+1);
                    }
                }
            }
            submitQuestionResultPojo.setSelectOptions(submitOptionResultPojos);
            questionResult.add(submitQuestionResultPojo);
        }

        return Response.success(questionResult);
    }
    @PostMapping("/delete")
    public Object delete(@RequestBody SurveyPojo delete){
        int id = delete.getId();
        surveyService.deleteSurveyQuestionStats(id);
        surveyService.deleteSurveySubmissionAnswer(id);
        surveyService.deleteSurveySubmission(id);
        List<QuestionPojo> questions = surveyService.getQuestions(id);
        for(int index=0;index<questions.size();index++){
            List<OptionPojo> options = surveyService.getOptions(questions.get(index).getId());
            for(int index2=0;index2<options.size();index2++){
                surveyService.deleteOption(options.get(index2).getId());
            }
            surveyService.deleteQuestion(questions.get(index).getId(),id);
        }
        surveyService.deleteSurveyStats(id);


        surveyService.deleteSurvey(id);
        deleteSurveyUploadDir(id);
        return Response.success();
    }
}
