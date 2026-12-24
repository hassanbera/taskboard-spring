package dev.bera.app.repository;

import dev.bera.app.model.Card;
import java.util.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

public interface CardRepository extends JpaRepository<Card, UUID> {
  List<Card> findByStageIdOrderByPosition(UUID stageId);

  @Query(
    "select s.boardId from Card c join Stage s on s.id = c.stageId where c.id = :id"
  )
  Optional<UUID> boardId(@Param("id") UUID id);
}
