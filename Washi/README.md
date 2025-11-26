# Washi - Voice Assistant for AIML & DS Department

A complete voice assistant system built for the AIML & Data Science Department stall at Christ University. The assistant activates on the wake phrase "Washi O Washi" and provides information about the department, achievements, future plans, and stall layout.

## 🎯 System Overview

**Washi** is a Spring Boot-based voice assistant that:
- Activates on wake phrase: **"Washi O Washi"**
- Provides information exclusively from `department_data.txt`
- Uses Groq API (Llama 3.2 90B) for natural language processing
- Features browser-based speech recognition and synthesis
- Designed for public stall interactions

## 📋 Requirements Met

✅ **Wake Word Detection**: "Washi O Washi"  
✅ **Greeting**: "Hello! What would you like to know about the AI, ML & Data Science Department?"  
✅ **Domain Restriction**: Answers only from `department_data.txt`  
✅ **Groq Integration**: Uses `llama-3.2-90b-text-preview`  
✅ **Voice-Friendly**: Short, clear, engaging responses  
✅ **Public Stall Design**: New interaction on each wake word  
✅ **Complete Lifecycle**: Wake → Greet → Listen → Process → Speak → Reset  

## 🏗️ Architecture

### Backend (Spring Boot)
- **AssistantController**: REST endpoints for wake word and questions
- **KnowledgeBaseService**: Loads and serves content from `department_data.txt`
- **LlmService**: Integrates with Groq API for answer generation
- **CorsConfig**: Enables CORS for frontend communication

### Frontend (HTML + JavaScript)
- **Wake Word Detection**: Continuous listening for "Washi O Washi"
- **Speech Recognition**: Web Speech API for user input
- **Speech Synthesis**: Text-to-speech for responses
- **Conversation Flow**: Manages interaction lifecycle
- **Modern UI**: Responsive, accessible interface

## 📁 Project Structure

```
Washi/
├── src/
│   ├── main/
│   │   ├── java/com/Ojas/Washi/
│   │   │   ├── WashiApplication.java          # Spring Boot entry point
│   │   │   ├── AssistantController.java        # REST API endpoints
│   │   │   ├── KnowledgeBaseService.java       # Department data loader
│   │   │   ├── LlmService.java                 # Groq API integration
│   │   │   └── CorsConfig.java                 # CORS configuration
│   │   └── resources/
│   │       ├── application.properties          # Configuration (Groq API key)
│   │       ├── department_data.txt             # Knowledge base
│   │       └── static/
│   │           └── voice_assistant.html        # Frontend UI
│   └── test/
├── pom.xml                                      # Maven dependencies
└── README.md                                    # This file
```

## 🚀 How to Run

### Prerequisites
- Java 21 or higher
- Maven 3.6+
- Groq API key (already configured in `application.properties`)
- Modern browser with Web Speech API support (Chrome, Edge, Safari)

### Steps

1. **Navigate to project directory**:
   ```bash
   cd "D:\Maarpu\Spring boot projects\Washi"
   ```

2. **Build the project**:
   ```bash
   mvn clean install
   ```

3. **Run the application**:
   ```bash
   mvn spring-boot:run
   ```
   Or use your IDE to run `WashiApplication.java`

4. **Access the frontend**:
   - Open browser and navigate to: `http://localhost:8080/voice_assistant.html`
   - Grant microphone permissions when prompted

5. **Use the assistant**:
   - Say **"Washi O Washi"** to activate
   - Wait for greeting
   - Ask your question about the department
   - Listen to the response
   - Say "Washi O Washi" again for a new conversation

## 🔧 Configuration

### API Key
The Groq API key is configured in `src/main/resources/application.properties`:
```properties
GROQ_API_KEY=your_api_key_here
```

### Server Port
Default port is 8080. Change in `application.properties`:
```properties
server.port=8080
```

### Knowledge Base
Edit `src/main/resources/department_data.txt` to update the assistant's knowledge.

## 🎤 Usage Flow

1. **Wake**: User says "Washi O Washi"
2. **Greet**: Assistant greets and asks what they'd like to know
3. **Listen**: Assistant listens for user question
4. **Process**: Question sent to backend → Groq API → Answer generated
5. **Speak**: Assistant speaks the answer
6. **Reset**: Returns to wake word detection mode

## 🔒 Security Notes

- API key is stored in `application.properties` (consider using environment variables in production)
- CORS is currently open (`*`) - restrict in production
- Microphone access requires user permission

## 🐛 Troubleshooting

### Speech Recognition Not Working
- Ensure browser supports Web Speech API (Chrome/Edge recommended)
- Check microphone permissions in browser settings
- Use HTTPS in production (required by some browsers)

### API Errors
- Verify Groq API key is valid
- Check internet connection
- Review console logs for detailed error messages

### Wake Word Not Detecting
- Speak clearly: "Washi O Washi"
- Ensure microphone is working
- Check browser console for errors

## 📝 API Endpoints

### POST `/api/wake`
Activates the assistant and returns greeting.

**Response**:
```json
{
  "status": "awake",
  "greeting": "Hello! What would you like to know about the AI, ML & Data Science Department?"
}
```

### POST `/api/ask`
Processes user question and returns answer.

**Request**:
```json
{
  "question": "What are the achievements?"
}
```

**Response**:
```json
{
  "answer": "Our department has won SIH 2024 with Garuda, finished in top 10 in Hackathon 2023, and published 12 research papers."
}
```

## 🎨 Features

- ✅ Continuous wake word detection
- ✅ Natural conversation flow
- ✅ Voice-friendly responses (2-3 sentences)
- ✅ Domain-restricted answers
- ✅ Modern, responsive UI
- ✅ Error handling and recovery
- ✅ Conversation logging
- ✅ Visual status indicators

## 📚 Dependencies

- Spring Boot 4.0.0
- Jackson (JSON processing)
- OkHttp (HTTP client for Groq API)
- Web Speech API (browser-native)

## 🔄 Future Enhancements

- Multi-language support
- Conversation history
- Analytics dashboard
- Offline mode with local LLM
- Custom wake word training

## 📄 License

This project is developed for Christ University AIML & DS Department.

---

**Built with ❤️ for the AIML & Data Science Department, Christ University**

