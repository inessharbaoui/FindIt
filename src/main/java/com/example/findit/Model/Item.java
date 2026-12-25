package com.example.findit.Model;
import java.time.LocalDate;
import jakarta.persistence.*;
import jakarta.validation.constraints.*;
@Entity
public class Item {
  @Id @GeneratedValue public Long id;
  @NotNull @Pattern(regexp="LOST|FOUND") public String type;
  @NotBlank @Size(max=80) public String title;
  @NotBlank public String category;
  @NotBlank public String color;
  @NotBlank public String location;
  @NotBlank @Size(max=500) @Column(length=500) public String description;
  @NotNull @PastOrPresent public LocalDate date;
  @NotBlank @Email public String contact;
  @Size(max=1000) @Column(length=1000) public String imageUrl;
  public String status = "OPEN"; // OPEN or RETURNED, set by the server
}
