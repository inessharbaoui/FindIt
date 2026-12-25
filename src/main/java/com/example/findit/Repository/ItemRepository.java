package com.example.findit.Repository;
import org.springframework.data.jpa.repository.JpaRepository;
import com.example.findit.Model.Item;
public interface ItemRepository extends JpaRepository<Item, Long> {}
