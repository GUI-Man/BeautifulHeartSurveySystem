package com.example.beautiful.common.sql.dao;

import com.example.beautiful.common.pojo.LoginPojo;
import org.apache.ibatis.annotations.Param;

public interface UserDao {
    void initAdmin(LoginPojo admin);
    LoginPojo selectByusername(@Param("username") String username);
    void registerUser(LoginPojo user);
}
