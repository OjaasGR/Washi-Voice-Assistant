package com.Ojas.Washi;

import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.io.IOException;

@Component
@Order(1)
public class CspFilter implements Filter {

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        
        HttpServletResponse httpResponse = (HttpServletResponse) response;
        
        // Set Content Security Policy header with unsafe-eval for Web Speech API
        // Note: unsafe-eval is required for Web Speech API (SpeechRecognition, SpeechSynthesis) to work properly
        // Using more permissive policy to ensure Web Speech API works
        String cspPolicy = 
            "default-src 'self' *; " +
            "script-src 'self' 'unsafe-inline' 'unsafe-eval' * blob: data:; " +
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://fonts.gstatic.com *; " +
            "font-src 'self' https://fonts.gstatic.com data: *; " +
            "img-src 'self' data: https: *; " +
            "connect-src 'self' http://localhost:* https://api.groq.com * ws: wss:; " +
            "media-src 'self' * blob:; " +
            "object-src 'none'; " +
            "base-uri 'self'; " +
            "frame-ancestors 'none';";
        
        // Remove any existing CSP headers first to avoid conflicts
        httpResponse.setHeader("Content-Security-Policy", "");
        httpResponse.setHeader("X-Content-Security-Policy", "");
        httpResponse.setHeader("Content-Security-Policy-Report-Only", "");
        
        // Set Content-Security-Policy header with unsafe-eval
        // This is REQUIRED for Web Speech API to work
        httpResponse.setHeader("Content-Security-Policy", cspPolicy);
        
        // Also set for older browsers
        httpResponse.setHeader("X-Content-Security-Policy", cspPolicy);
        
        // Debug: Log CSP for verification (can be removed in production)
        if (request instanceof jakarta.servlet.http.HttpServletRequest) {
            jakarta.servlet.http.HttpServletRequest httpRequest = (jakarta.servlet.http.HttpServletRequest) request;
            String path = httpRequest.getRequestURI();
            if (path.endsWith(".html") || path.endsWith(".js")) {
                System.out.println("CSP set for: " + path);
                System.out.println("CSP Policy: " + cspPolicy);
            }
        }
        
        chain.doFilter(request, response);
    }
}

