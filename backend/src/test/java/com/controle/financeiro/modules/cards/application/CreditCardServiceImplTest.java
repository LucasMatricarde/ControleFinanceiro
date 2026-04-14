package com.controle.financeiro.modules.cards.application;

import com.controle.financeiro.modules.cards.application.dto.CreditCardRequest;
import com.controle.financeiro.modules.cards.application.dto.CreditCardResponse;
import com.controle.financeiro.modules.cards.domain.CreditCard;
import com.controle.financeiro.modules.cards.domain.CreditCardRepository;
import com.controle.financeiro.shared.exception.BusinessException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CreditCardServiceImplTest {

    @Mock CreditCardRepository creditCardRepository;
    @InjectMocks CreditCardServiceImpl creditCardService;

    private UUID userId;
    private CreditCard existingCard;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        existingCard = new CreditCard(
            UUID.randomUUID(), userId, "Nubank", 15, 2, new BigDecimal("5000.00")
        );
    }

    @Test
    void create_shouldSaveAndReturnCard() {
        CreditCardRequest req = new CreditCardRequest("Nubank", 15, 2, new BigDecimal("5000.00"));
        when(creditCardRepository.save(any(CreditCard.class))).thenAnswer(i -> i.getArgument(0));

        CreditCardResponse response = creditCardService.create(userId, req);

        assertThat(response.name()).isEqualTo("Nubank");
        assertThat(response.closingDay()).isEqualTo(15);
        assertThat(response.dueDay()).isEqualTo(2);
        assertThat(response.creditLimit()).isEqualByComparingTo(new BigDecimal("5000.00"));
        verify(creditCardRepository).save(any(CreditCard.class));
    }

    @Test
    void findByUser_shouldReturnListOfCards() {
        when(creditCardRepository.findByUserId(userId)).thenReturn(List.of(existingCard));

        List<CreditCardResponse> result = creditCardService.findByUser(userId);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).name()).isEqualTo("Nubank");
    }

    @Test
    void delete_shouldDeleteWhenOwnedByUser() {
        when(creditCardRepository.findById(existingCard.getId())).thenReturn(Optional.of(existingCard));

        creditCardService.delete(userId, existingCard.getId());

        verify(creditCardRepository).deleteById(existingCard.getId());
    }

    @Test
    void delete_shouldThrowWhenCardBelongsToAnotherUser() {
        UUID otherId = UUID.randomUUID();
        when(creditCardRepository.findById(existingCard.getId())).thenReturn(Optional.of(existingCard));

        assertThatThrownBy(() -> creditCardService.delete(otherId, existingCard.getId()))
            .isInstanceOf(BusinessException.class)
            .hasMessageContaining("não encontrado");
    }

    @Test
    void delete_shouldThrowWhenCardNotFound() {
        UUID cardId = UUID.randomUUID();
        when(creditCardRepository.findById(cardId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> creditCardService.delete(userId, cardId))
            .isInstanceOf(BusinessException.class)
            .hasMessageContaining("não encontrado");
    }
}
