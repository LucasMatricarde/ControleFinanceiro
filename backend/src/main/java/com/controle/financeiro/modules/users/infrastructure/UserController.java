package com.controle.financeiro.modules.users.infrastructure;

import com.controle.financeiro.modules.users.application.UserService;
import com.controle.financeiro.modules.users.application.dto.*;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/auth/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request,
                                                  HttpServletResponse response) {
        AuthResponse auth = userService.register(request);
        setRefreshCookie(response, auth.refreshToken());
        return ResponseEntity.status(201).body(auth);
    }

    @PostMapping("/auth/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request,
                                               HttpServletResponse response) {
        AuthResponse auth = userService.login(request);
        setRefreshCookie(response, auth.refreshToken());
        return ResponseEntity.ok(auth);
    }

    @PostMapping("/auth/refresh")
    public ResponseEntity<AuthResponse> refresh(
            @CookieValue(name = "refreshToken", required = false) String refreshToken) {
        if (refreshToken == null) {
            return ResponseEntity.status(401).build();
        }
        return ResponseEntity.ok(userService.refresh(refreshToken));
    }

    @GetMapping("/users/me")
    public ResponseEntity<UserProfileResponse> getProfile(@AuthenticationPrincipal String userId) {
        return ResponseEntity.ok(userService.getProfile(UUID.fromString(userId)));
    }

    @PutMapping("/users/me/name")
    public ResponseEntity<UserProfileResponse> updateName(
            @AuthenticationPrincipal String userId,
            @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(userService.updateName(UUID.fromString(userId), body.get("name")));
    }

    @PutMapping("/users/me/password")
    public ResponseEntity<Void> updatePassword(
            @AuthenticationPrincipal String userId,
            @RequestBody Map<String, String> body) {
        userService.updatePassword(
            UUID.fromString(userId),
            body.get("currentPassword"),
            body.get("newPassword")
        );
        return ResponseEntity.noContent().build();
    }

    private void setRefreshCookie(HttpServletResponse response, String refreshToken) {
        Cookie cookie = new Cookie("refreshToken", refreshToken);
        cookie.setHttpOnly(true);
        cookie.setSecure(false); // true em produção com HTTPS
        cookie.setPath("/api/auth/refresh");
        cookie.setMaxAge(7 * 24 * 60 * 60);
        response.addCookie(cookie);
    }
}
