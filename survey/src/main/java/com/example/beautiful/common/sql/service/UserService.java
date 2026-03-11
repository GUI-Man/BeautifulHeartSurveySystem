package com.example.beautiful.common.sql.service;

import com.example.beautiful.common.crypto.HashUtil;
import com.example.beautiful.common.jwt.JwtTokenUtil;
import com.example.beautiful.common.pojo.LoginPojo;
import com.example.beautiful.common.pojo.Response;
import com.example.beautiful.common.sql.dao.UserDao;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Service
public class UserService {
    @Autowired
    UserDao userDao;

    @Autowired
    private JwtTokenUtil jwtTokenUtil;

    @Value("${app.jwt.expire-seconds}")
    private long expireSeconds;

    public void initAdmin(LoginPojo login){
        userDao.initAdmin(login);
    }
    public Object login(LoginPojo login){
        if (login == null || login.getUsername() == null || login.getPassword() == null) {
            return Response.failed("用户名或密码不能为空");
        }
        LoginPojo loginPojo = userDao.selectByusername(login.getUsername());
        if (loginPojo == null) return Response.failed("用户不存在");
        String passwordHash = loginPojo.getPassword();

        if (HashUtil.sm3Hex(login.getPassword().getBytes()).equals(passwordHash)) {
            String token = jwtTokenUtil.generateAccessToken(loginPojo.getUsername());
            loginPojo.setAccessToken(token);
            return Response.success("登录成功", loginPojo);
        } else {
            return Response.failed("密码错误");
        }
    }
    public Object register(LoginPojo register){
        LoginPojo test=userDao.selectByusername(register.getUsername());
        if(test!=null){
            return Response.failed("用户名重复");
        }else{
//            return Response.success("可以注册");
            register.setPassword(HashUtil.sm3Hex(register.getPassword().getBytes()));
            userDao.registerUser(register);
            String token = jwtTokenUtil.generateAccessToken(register.getUsername());
            register.setAccessToken(token);
            register.setPassword(null);
            return Response.success("注册成功！",register);
        }
    }
}
