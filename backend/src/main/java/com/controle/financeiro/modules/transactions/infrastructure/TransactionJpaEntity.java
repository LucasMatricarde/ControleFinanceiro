package com.controle.financeiro.modules.transactions.infrastructure;

import com.controle.financeiro.modules.transactions.domain.Transaction;
import com.controle.financeiro.modules.transactions.domain.TransactionType;
import jakarta.persistence.*;
import org.springframework.data.domain.Persistable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "transactions")
public class TransactionJpaEntity implements Persistable<UUID> {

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

    @Column(nullable = false)
    private LocalDate date;

    @Column(name = "is_imported", nullable = false)
    private boolean imported;

    @Column(name = "card_installment_id")
    private UUID cardInstallmentId;

    @Column(name = "financing_installment_id")
    private UUID financingInstallmentId;

    @Column(name = "recurring_transaction_id")
    private UUID recurringTransactionId;

    protected TransactionJpaEntity() {}

    public static TransactionJpaEntity from(Transaction t) {
        TransactionJpaEntity e = new TransactionJpaEntity();
        e.id = t.getId();
        e.userId = t.getUserId();
        e.categoryId = t.getCategoryId();
        e.type = t.getType();
        e.amount = t.getAmount();
        e.description = t.getDescription();
        e.date = t.getDate();
        e.imported = t.isImported();
        e.cardInstallmentId = t.getCardInstallmentId();
        e.financingInstallmentId = t.getFinancingInstallmentId();
        e.recurringTransactionId = t.getRecurringTransactionId();
        return e;
    }

    public static TransactionJpaEntity newEntity(Transaction t) {
        TransactionJpaEntity e = from(t);
        e.isNew = true;
        return e;
    }

    public Transaction toDomain() {
        return new Transaction(id, userId, categoryId, type, amount, description, date,
            imported, cardInstallmentId, financingInstallmentId, recurringTransactionId);
    }

    @Override public UUID getId()    { return id; }
    @Override public boolean isNew() { return isNew; }
}
