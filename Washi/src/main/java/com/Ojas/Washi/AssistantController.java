package com.Ojas.Washi;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class AssistantController {

    private final KnowledgeBaseService knowledgeBase;
    private final LlmService llm;

    public AssistantController(KnowledgeBaseService kb, LlmService llm) {
        this.knowledgeBase = kb;
        this.llm = llm;
    }

    @PostMapping("/wake")
    public ResponseEntity<Map<String, String>> wake() {
        return ResponseEntity.ok(Map.of(
            "status", "awake",
            "greeting", "Hello! What would you like to know about the AI, ML & Data Science Department?"
        ));
    }

    @PostMapping("/ask")
    public ResponseEntity<Map<String, String>> ask(@RequestBody Map<String, String> body) throws Exception {
        String question = body.get("question");
        
        if (question == null || question.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("answer", "Please ask a question."));
        }

        // Build strict prompt that enforces domain boundaries
        String systemPrompt = """
            You are Washi, a friendly voice assistant for the AIML & Data Science Department stall at Christ University.
            
            CRITICAL RULES:
            1. Answer ONLY from the provided context about the AIML & DS Department.
            2. Keep responses SHORT (2-3 sentences max) - they will be spoken aloud.
            3. Be enthusiastic and friendly, like a real expo guide.
            4. If asked about anything NOT in the context, respond: "I can only talk about our AIML & DS Department and the stall information."
            5. Speak naturally and conversationally - avoid formal language.
            6. Focus on achievements, future plans, current projects, and stall layout.
            
            Context from department_data.txt:
            %s
            """.formatted(knowledgeBase.getContext());

        String userPrompt = "User question: " + question;

        String answer = llm.ask(systemPrompt, userPrompt);

        return ResponseEntity.ok(Map.of("answer", answer));
    }
}
