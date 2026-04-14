package com.controle.financeiro.modules.cards.application;

import com.controle.financeiro.modules.cards.application.dto.CreditCardRequest;
import com.controle.financeiro.modules.cards.application.dto.CreditCardResponse;
import com.controle.financeiro.modules.cards.domain.CreditCard;
import com.controle.financeiro.modules.cards.domain.CreditCardRepository;
import com.controle.financeiro.shared.exception.BusinessException;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
public class CreditCardServiceImpl implements CreditCardService {

    private final CreditCardRepository creditCardRepository;

    public CreditCardServiceImpl(CreditCardRepository creditCardRepository) {
        this.creditCardRepository = creditCardRepository;
    }

    @Override
    public CreditCardResponse create(UUID userId, CreditCardRequest request) {
        CreditCard card = new CreditCard(
            UUID.randomUUID(), userId, request.name(),
            request.closingDay(), request.dueDay(), request.creditLimit()
        );
        return CreditCardResponse.from(creditCardRepository.save(card));
    }

    @Override
    public List<CreditCardResponse> findByUser(UUID userId) {
        return creditCardRepository.findByUserId(userId)
            .stream().map(CreditCardResponse::from).toList();
    }

    @Override
    public void delete(UUID userId, UUID cardId) {
        CreditCard card = creditCardRepository.findById(cardId)
            .filter(c -> c.getUserId().equals(userId))
            .orElseThrow(() -> new BusinessException("CARD_NOT_FOUND", "Cartão não encontrado"));
        creditCardRepository.deleteById(card.getId());
    }
}
