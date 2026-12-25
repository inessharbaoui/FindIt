package com.example.findit.Model;
import java.time.LocalDateTime;
import jakarta.persistence.*;
import jakarta.validation.constraints.*;
@Entity
public class Claim {
  @Id @GeneratedValue public Long id;
  @ManyToOne public Item item;
  @NotBlank public String name;
  @NotBlank @Email public String email;
  @NotBlank @Size(min=10, max=500) @Column(length=500) public String proof;
  public String status = "PENDING";
  public LocalDateTime createdAt = LocalDateTime.now();
}
