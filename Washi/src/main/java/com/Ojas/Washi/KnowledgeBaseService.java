package com.Ojas.Washi;

import org.springframework.stereotype.Service;

import java.io.IOException;

@Service
public class KnowledgeBaseService {

    private final String data;

    public KnowledgeBaseService() throws IOException {
        this.data = new String(
                getClass().getClassLoader()
                        .getResourceAsStream("department_data.txt")
                        .readAllBytes()
        );
    }

    public String getContext() {
        return data;
    }
}
