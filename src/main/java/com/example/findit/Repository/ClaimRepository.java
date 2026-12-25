package com.example.findit.Repository;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.example.findit.Model.Claim;
public interface ClaimRepository extends JpaRepository<Claim, Long> {
  List<Claim> findByItemId(Long itemId);
}
