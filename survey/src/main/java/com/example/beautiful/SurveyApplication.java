package com.example.beautiful;

import com.example.beautiful.common.crypto.HashUtil;
import com.example.beautiful.common.pojo.LoginPojo;
import com.example.beautiful.common.sql.service.UserService;
import org.mybatis.spring.annotation.MapperScan;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@SpringBootApplication
@MapperScan("com.example.beautiful.common.sql.dao")
public class SurveyApplication {
    @Value("${app.admin.password}")
    private String adminPassword;
    @Autowired
    private UserService userService;
    public static void main(String[] args) {

        SpringApplication.run(SurveyApplication.class, args);
    }
    @Bean
    public CommandLineRunner init(){
        return args ->{
            LoginPojo loginPojo = new LoginPojo();
            loginPojo.setUsername("admin");
            loginPojo.setPassword(HashUtil.sm3Hex(adminPassword.getBytes()));
            userService.initAdmin(loginPojo);
        };
    }
}
