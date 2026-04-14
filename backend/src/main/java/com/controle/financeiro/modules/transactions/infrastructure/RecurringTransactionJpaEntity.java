package com.controle.financeiro.modules.transactions.infrastructure;

import com.controle.financeiro.modules.transactions.domain.RecurringFrequency;
import com.controle.financeiro.modules.transactions.domain.RecurringTransaction;
import com.controle.financeiro.modules.transactions.domain.TransactionType;
import jakarta.persistence.*;
import org.springframework.data.domain.Persistable;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "recurring_transactions")
public class RecurringTransactionJpaEntity implements Persistable<UUID> {

    @Id
    private UUID id;

    @Transient
    private boolean isNew = false;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "category_id")
    private UUID categoryId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private TransactionType type;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, length = 255)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private RecurringFrequency frequency;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @Column(name = "next_occurrence", nullable = false)
    private LocalDate nextOccurrence;

    @Column(name = "is_active", nullable = false)
    private boolean active;

    protected RecurringTransactionJpaEntity() {}

    public static RecurringTransactionJpaEntity from(RecurringTransaction r) {
        RecurringTransactionJpaEntity e = new RecurringTransactionJpaEntity();
        e.id = r.getId();
        e.userId = r.getUserId();
        e.categoryId = r.getCategoryId();
        e.type = r.getType();
        e.amount = r.getAmount();
        e.description = r.getDescription();
        e.frequency = r.getFrequency();
        e.startDate = r.getStartDate();
        e.endDate = r.getEndDate();
        e.nextOccurrence = r.getNextOccurrence();
        e.active = r.isActive();
        return e;
    }

    public RecurringTransaction toDomain() {
        return new RecurringTransaction(id, userId, categoryId, type, amount, description,
            frequency, startDate, endDate, nextOccurrence, active);
    }

    @Override public UUID getId()    { return id; }
    @Override public boolean isNew() { return isNew; }
}
