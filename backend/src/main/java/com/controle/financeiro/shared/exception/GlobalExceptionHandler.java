package com.controle.financeiro.shared.exception;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.*;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

import java.util.stream.Collectors;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private static final java.util.Set<String> CONFLICT_CODES = java.util.Set.of(
        "EMAIL_TAKEN", "CATEGORY_NAME_TAKEN"
    );
    private static final java.util.Set<String> NOT_FOUND_CODES = java.util.Set.of(
        "CATEGORY_NOT_FOUND", "TRANSACTION_NOT_FOUND", "CARD_NOT_FOUND", "PURCHASE_NOT_FOUND",
        "BUDGET_NOT_FOUND"
    );

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ApiError> handleBusiness(BusinessException ex) {
        HttpStatus status;
        if (CONFLICT_CODES.contains(ex.getCode())) {
            status = HttpStatus.CONFLICT;
        } else if (NOT_FOUND_CODES.contains(ex.getCode())) {
            status = HttpStatus.NOT_FOUND;
        } else {
            status = HttpStatus.BAD_REQUEST;
        }
        return ResponseEntity.status(status).body(ApiError.of(ex.getCode(), ex.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiError> handleValidation(MethodArgumentNotValidException ex) {
        String message = ex.getBindingResult().getFieldErrors().stream()
            .map(FieldError::getDefaultMessage)
            .collect(Collectors.joining(", "));
        return ResponseEntity.badRequest().body(ApiError.of("VALIDATION_ERROR", message));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> handleGeneric(Exception ex) {
        log.error("Unhandled exception", ex);
        return ResponseEntity.internalServerError()
            .body(ApiError.of("INTERNAL_ERROR", "Erro interno do servidor"));
    }
}
