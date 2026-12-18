package com.rms.repository;

import com.rms.entity.AvailabilityStatus;
import com.rms.entity.DietaryLabel;
import com.rms.entity.MenuItem;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MenuItemRepository extends JpaRepository<MenuItem, Long> {

    boolean existsByItemCodeIgnoreCase(String itemCode);

    boolean existsByItemCodeIgnoreCaseAndMenuItemIdNot(String itemCode, Long menuItemId);

    boolean existsByCategoryCategoryId(Long categoryId);

    long countByCategoryCategoryId(Long categoryId);

    long countByAvailabilityStatusAndCategoryActiveTrue(AvailabilityStatus availabilityStatus);

    @EntityGraph(attributePaths = {"category"})
    @Query("""
        SELECT m FROM MenuItem m
        WHERE (:q IS NULL OR :q = ''
               OR LOWER(m.itemName) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(m.itemCode) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(m.category.categoryName) LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:categoryId IS NULL OR m.category.categoryId = :categoryId)
          AND (:dietaryLabel IS NULL OR m.dietaryLabel = :dietaryLabel)
          AND (:availabilityStatus IS NULL OR m.availabilityStatus = :availabilityStatus)
          AND (:includeInactiveCategories = true OR m.category.active = true)
        """)
    Page<MenuItem> search(
        @Param("q") String q,
        @Param("categoryId") Long categoryId,
        @Param("dietaryLabel") DietaryLabel dietaryLabel,
        @Param("availabilityStatus") AvailabilityStatus availabilityStatus,
        @Param("includeInactiveCategories") boolean includeInactiveCategories,
        Pageable pageable
    );
}
