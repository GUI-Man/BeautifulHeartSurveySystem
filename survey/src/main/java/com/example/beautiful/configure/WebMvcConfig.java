package com.example.beautiful.configure;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;
import java.nio.file.Paths;

@Configuration
public class WebMvcConfig implements WebMvcConfigurer {

    @Autowired
    private JwtAuthInterceptor jwtAuthInterceptor;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(jwtAuthInterceptor)
                .addPathPatterns("/**")
                .excludePathPatterns("/user/login",
                        "/error",
                        "/user/register",
                        "/uploads/**",
                        "/survey/listAll",
                        "/survey/questions",
                        "/survey/submitQuestions");
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // 映射 URL: /uploads/** -> 磁盘目录: {user.dir}/uploads/
        Path uploadRoot = Paths.get(System.getProperty("user.dir")).resolve("uploads");
        String location = uploadRoot.toUri().toString(); // 自动生成 file:///... 格式

        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(location);
    }
}
