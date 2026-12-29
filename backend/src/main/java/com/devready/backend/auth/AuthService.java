
package com.devready.backend.auth;

import com.devready.backend.auth.AuthDtos.AuthResponse;
import com.devready.backend.auth.AuthDtos.ChangePasswordRequest;
import com.devready.backend.auth.AuthDtos.LoginRequest;
import com.devready.backend.auth.AuthDtos.RegisterRequest;
import com.devready.backend.auth.AuthDtos.UpdateProfileRequest;
import com.devready.backend.auth.AuthDtos.UserResponse;
import com.devready.backend.common.ApiException;

import java.util.Locale;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final org.springframework.jdbc.core.JdbcTemplate db;

    public AuthService(
            UserRepository users,
            PasswordEncoder encoder,
            JwtService jwt,
            org.springframework.jdbc.core.JdbcTemplate db) {
        this.users = users;
        this.encoder = encoder;
        this.jwt = jwt;
        this.db = db;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String email = normalise(req.email());

        if (users.existsByEmail(email)) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "Email is already registered"
            );
        }

        Short year = req.yearOfStudy() == null
                ? null
                : req.yearOfStudy().shortValue();

        User user;

        try {
            user = users.saveAndFlush(
                    new User(
                            email,
                            encoder.encode(req.password()),
                            req.fullName().trim(),
                            year
                    )
            );
        } catch (DataIntegrityViolationException e) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "Email is already registered"
            );
        }

        return tokenFor(user);
    }

    @Transactional
    public AuthResponse login(LoginRequest req) {

        User user = users.findByEmail(normalise(req.email()))
                .filter(u -> encoder.matches(
                        req.password(),
                        u.getPasswordHash()
                ))
                .orElseThrow(() -> new ApiException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid email or password"
                ));

        // Check whether the account is active
        Boolean active = db.queryForObject(
                "SELECT active FROM users WHERE id = ?",
                Boolean.class,
                user.getId()
        );

        if (!Boolean.TRUE.equals(active)) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "Your account has been deactivated. Please contact the administrator."
            );
        }

        // Record second login event for active sessions
        db.update("""
                INSERT INTO anticheat_events(session_id, type, severity)
                SELECT id, 'SECOND_LOGIN', 'INFO'
                FROM sessions
                WHERE user_id = ?
                  AND status = 'IN_PROGRESS'
                  AND deadline_at > now()
                """, user.getId());

        return tokenFor(user);
    }

    @Transactional
    public UserResponse updateProfile(Long userId, UpdateProfileRequest req) {
        String name = req.fullName().trim();
        if (name.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Full name cannot be blank");
        }
        User user = users.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Account no longer exists"));
        Short year = req.yearOfStudy() == null ? null : req.yearOfStudy().shortValue();
        user.updateProfile(name, year);
        return UserResponse.from(users.saveAndFlush(user));
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest req) {
        User user = users.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Account no longer exists"));
        if (!encoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }
        if (req.currentPassword().equals(req.newPassword())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "New password must be different from the current password");
        }
        user.changePassword(encoder.encode(req.newPassword()));
        users.saveAndFlush(user);
    }

    private AuthResponse tokenFor(User user) {
        JwtService.Token t = jwt.issue(
                user.getId(),
                user.getEmail(),
                user.getRole()
        );

        return new AuthResponse(
                t.value(),
                "Bearer",
                t.expiresInSec()
        );
    }

    private static String normalise(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
