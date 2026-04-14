package com.controle.financeiro.modules.forecasts.application;

import com.controle.financeiro.modules.forecasts.application.dto.ProjectionResponse;

import java.util.UUID;

public interface ProjectionService {
    ProjectionResponse project(UUID userId);
}
