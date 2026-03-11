package com.example.beautiful.common.controller;

import com.example.beautiful.common.pojo.LoginPojo;
import com.example.beautiful.common.sql.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/user")
public class UserController {
    @Autowired
    UserService userService;
    @PutMapping("/login")
    public Object login(@RequestBody LoginPojo login){
        return userService.login(login);
    }
    @PutMapping("/register")
    public Object register(@RequestBody LoginPojo register){
        return userService.register(register);
    }
}
