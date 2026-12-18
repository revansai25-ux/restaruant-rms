package com.rms.repository;

import com.rms.entity.MenuCategory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MenuCategoryRepository extends JpaRepository<MenuCategory, Long> {

    boolean existsByCategoryNameIgnoreCase(String categoryName);

    boolean existsByCategoryNameIgnoreCaseAndCategoryIdNot(String categoryName, Long categoryId);

    @Query("""
        SELECT c FROM MenuCategory c
        WHERE (:q IS NULL OR :q = ''
               OR LOWER(c.categoryName) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(COALESCE(c.description, '')) LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:activeOnly = false OR c.active = true)
        """)
    Page<MenuCategory> search(
        @Param("q") String q,
        @Param("activeOnly") boolean activeOnly,
        Pageable pageable
    );
}
