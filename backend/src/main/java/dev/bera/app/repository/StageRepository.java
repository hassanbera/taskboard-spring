package dev.bera.app.repository;

import dev.bera.app.model.Stage;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StageRepository extends JpaRepository<Stage, UUID> {
  List<Stage> findByBoardIdOrderByPosition(UUID id);
}
